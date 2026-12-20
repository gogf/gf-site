---
title: "Redis-接口化设计"
url: "https://goframe.org/docs/components/contrib-nosql-redis-interface"
markdown_url: "https://goframe.org/docs/components/contrib-nosql-redis-interface.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / NoSQL Redis"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架gredis组件的接口化架构设计，完整展示Adapter、AdapterGroup、AdapterOperation与RedisRawClient接口定义，梳理RegisterAdapterFunc、NewWithAdapter、SetAdapter与GetAdapter方法及SetAdapter不重建分组对象的注意事项，并提供覆盖Do方法实现自定义Redis Adapter的完整示例。"
keywords: ["GoFrame", "GoFrame框架", "gredis", "Redis", "接口化设计", "Adapter", "AdapterOperation", "AdapterGroup", "AdapterFunc", "RedisRawClient", "RegisterAdapterFunc", "NewWithAdapter", "SetAdapter", "GetAdapter", "自定义Redis Adapter", "扩展Redis方法"]
---

# Redis-接口化设计

`gredis` 采用接口化设计，将核心接口定义（`database/gredis`）与底层驱动实现（如官方社区组件 `contrib/nosql/redis`）完全解耦，具备极强的灵活性和可扩展性。

## 接口定义

完整文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis#Adapter](https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis#Adapter)

自定义适配器需实现 `gredis.Adapter` 接口，该接口由 `AdapterGroup`（8 大分组，详见 [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group)）与 `AdapterOperation`（核心命令、连接与原生客户端访问）组合而成（见 `database/gredis/gredis_adapter.go`）：

```go
// Adapter 是通用的 Redis 操作适配器接口。
type Adapter interface {
    AdapterGroup
    AdapterOperation
}

// AdapterGroup 管理 Redis 的 8 大操作分组接口。
type AdapterGroup interface {
    GroupGeneric() IGroupGeneric
    GroupHash() IGroupHash
    GroupList() IGroupList
    GroupPubSub() IGroupPubSub
    GroupScript() IGroupScript
    GroupSet() IGroupSet
    GroupSortedSet() IGroupSortedSet
    GroupString() IGroupString
}

// RedisRawClient 表示底层原生 Redis 客户端类型。
type RedisRawClient any

// AdapterOperation 定义 Redis 最核心的底层操作方法，便于在自定义适配器中重写拦截。
type AdapterOperation interface {
    // Do 向服务端发送命令并返回结果，写入时自动对 struct/slice/map 做 JSON 序列化。
    Do(ctx context.Context, command string, args ...any) (*gvar.Var, error)

    // Conn 获取连接对象用于连续操作，使用完毕后应手动调用 Close 归还连接。
    Conn(ctx context.Context) (conn Conn, err error)

    // Close 关闭当前 Redis 客户端及其连接池并释放所有相关资源。
    Close(ctx context.Context) (err error)

    // Client 返回底层原生 Redis 客户端实例，用于访问标准适配器接口未覆盖的高级能力。
    Client() RedisRawClient
}
```

## 相关方法

`gredis` 提供以下适配器注册、注入与获取方法（见 `database/gredis/gredis.go` 与 `gredis_redis.go`）：

```go
// AdapterFunc 是根据配置创建 Redis 适配器的工厂函数类型。
type AdapterFunc func(config *Config) Adapter

// RegisterAdapterFunc 注册全局默认的 Redis 适配器工厂函数（影响后续 gredis.New / g.Redis() 创建的客户端）。
func RegisterAdapterFunc(adapterFunc AdapterFunc)

// NewWithAdapter 使用指定的自定义 Adapter 直接创建并初始化 *Redis 客户端实例。
func NewWithAdapter(adapter Adapter) (*Redis, error)

// SetAdapter 为当前 Redis 客户端替换底层适配器。
func (r *Redis) SetAdapter(adapter Adapter)

// GetAdapter 返回当前 Redis 客户端正在使用的底层适配器。
func (r *Redis) GetAdapter() Adapter
```

:::warning
**关于 `SetAdapter` 的注意事项**：`(*Redis).SetAdapter(adapter)` 仅替换了 `r.localAdapter`，**不会重建** `*Redis` 结构体中在初始化时缓存的内嵌分组对象 `r.localGroup`（即 `Set`/`Get`/`HSet` 等直接调用的 8 个 `IGroup*` 字段仍指向旧适配器）。

因此，自定义适配器**推荐优先通过 `gredis.RegisterAdapterFunc`（全局生效）或 `gredis.NewWithAdapter(adapter)`（单实例生效）进行注入**，这两个入口都会正确执行 `initGroup()` 以确保分组方法与底层 `AdapterOperation` 保持一致。
:::

## 自实现 `Redis Adapter`

框架社区组件 `github.com/gogf/gf/contrib/nosql/redis/v2` 提供了 `gredis.Adapter` 的默认实现（`*redis.Redis`）。如果开发者需要自定义 `Redis Adapter` 或拦截覆盖部分底层方法（如日志记录、耗时统计、自定义加解密或统一键前缀），可以直接内嵌 `*redis.Redis` 进行扩展。

下面示例展示如何实现自定义 `Redis Adapter` 并覆盖底层 `Do` 方法打印执行命令日志，其余逻辑继续复用社区实现：

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/container/gvar"
    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

var (
    ctx    = gctx.New()
    group  = "cache"
    config = gredis.Config{
        Address: "127.0.0.1:6379",
        Db:      1,
    }
)

// MyRedis 包装社区默认适配器，用于自定义拦截底层 Do 方法。
type MyRedis struct {
    *redis.Redis
}

// Do 实现并覆盖 AdapterOperation.Do 方法。
func (r *MyRedis) Do(ctx context.Context, command string, args ...any) (*gvar.Var, error) {
    fmt.Println("MyRedis Do:", command, args)
    return r.Redis.Do(ctx, command, args...)
}

func main() {
    gredis.RegisterAdapterFunc(func(config *gredis.Config) gredis.Adapter {
        r := &MyRedis{redis.New(config)}
        // 必须同步赋值 AdapterOperation，确保 8 大分组方法（如 Set/Get）调用到重写后的 Do
        r.AdapterOperation = r
        return r
    })
    gredis.SetConfig(&config, group)

    _, err := g.Redis(group).Set(ctx, "key", "value")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    value, err := g.Redis(group).Get(ctx, "key")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.String())
}
```

:::tip
在包装 `*redis.Redis` 时，**`r.AdapterOperation = r` 必不可少**：社区适配器中的 8 个分组对象（`GroupString`、`GroupHash` 等）底层均通过 `r.AdapterOperation.Do(...)` 发起调用，只有将其指向外层包装结构体 `r`，`Set`/`Get` 等分组方法才会经过自定义重写的 `MyRedis.Do`。
:::

执行后，终端输出：

```text
MyRedis Do: Set [key value]
MyRedis Do: Get [key]
value
```
