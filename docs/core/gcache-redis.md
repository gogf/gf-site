---
title: "缓存管理-Redis缓存"
url: "https://goframe.org/docs/core/gcache-redis"
markdown_url: "https://goframe.org/docs/core/gcache-redis.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 缓存管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架gcache模块的Redis缓存适配器AdapterRedis，展示如何通过gcache.NewWithAdapter与gcache.NewAdapterRedis避免多余内存定时器开销并快速接入Redis，同时深入说明Clear/Size全库影响、Data/Keys/Values调用KEYS *的风险以及GetOrSetFuncLock无分布式锁等生产注意事项。"
keywords: ["GoFrame", "GoFrame框架", "缓存管理", "Redis缓存", "gcache", "AdapterRedis", "NewAdapterRedis", "NewWithAdapter", "gredis", "Session共享", "数据库查询缓存", "redis db", "分布式缓存", "KEYS命令", "分布式锁", "缓存对象"]
---

# 缓存管理-Redis缓存

## 基本介绍

缓存组件内置提供了 `gcache` 的 `Redis` 缓存适配实现 `AdapterRedis`（通过 `gcache.NewAdapterRedis(redis)` 创建）。`Redis` 缓存在多节点部署场景下保证缓存数据一致性时非常有用，常用于 `Session` 共享、数据库查询缓存等场景。

:::note
使用 `gredis` 连接 `Redis` 前，请确保项目中已按需匿名导入社区 `Redis` 驱动适配器：

```go
import _ "github.com/gogf/gf/contrib/nosql/redis/v2"
```
:::

## 使用示例

### 使用 `NewWithAdapter` 初始化（推荐）

创建基于 `Redis` 的独立缓存对象时，推荐使用 `gcache.NewWithAdapter(gcache.NewAdapterRedis(redis))` 直接构建：

```go
package main

import (
    "fmt"
    "time"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        err         error
        ctx         = gctx.New()
        redisConfig = &gredis.Config{
            Address: "127.0.0.1:6379",
            Db:      9,
        }
        cacheKey   = `key`
        cacheValue = `value`
    )
    // 创建 Redis 客户端对象
    redis, err := gredis.New(redisConfig)
    if err != nil {
        panic(err)
    }
    // 使用 NewWithAdapter 创建基于 Redis 适配器的缓存对象
    cache := gcache.NewWithAdapter(gcache.NewAdapterRedis(redis))

    // 通过缓存对象写入与读取
    err = cache.Set(ctx, cacheKey, cacheValue, time.Second)
    if err != nil {
        panic(err)
    }
    fmt.Println(cache.MustGet(ctx, cacheKey).String())

    // 直接通过 Redis 客户端读取验证
    fmt.Println(redis.MustDo(ctx, "GET", cacheKey).String())
}
```

执行后，输出结果为：

```text
value
value
```

:::tip
相比先调用 `gcache.New()` 再调用 `cache.SetAdapter(gcache.NewAdapterRedis(redis))`，使用 `gcache.NewWithAdapter` 可以避免 `gcache.New()` 默认创建一个闲置的 `AdapterMemory` 并启动无用的每秒后台过期清理定时器。
:::

### 替换已有缓存对象的适配器（`SetAdapter` / `GetAdapter`）

如果目标 `*gcache.Cache` 对象已经由框架创建（例如替换 `ORM` 的内置查询缓存对象），可以在程序启动初始化阶段使用 `SetAdapter` 替换适配器，并通过 `GetAdapter` 获取当前适配器：

```go
// 为已有缓存对象（如 g.DB().GetCache()）设置 Redis 适配器
cache.SetAdapter(gcache.NewAdapterRedis(redis))

// 获取底层适配器对象
adapter := cache.GetAdapter().(*gcache.AdapterRedis)
v, err := adapter.Get(ctx, cacheKey)
if err != nil {
    panic(err)
}
fmt.Println(v.String())
```

## 注意事项

### 关于 `Clear` / `Size` 等方法

相同的 `gredis.Config` 会连接到同一个 `redis db`，由于 `Redis` 本身不提供逻辑命名空间隔离，当多个 `gcache.Cache` 对象连接到同一个 `redis db` 时，它们共享整个 `redis db` 中的所有键。因此：

- `Clear` 底层直接执行 `FLUSHDB` 命令，会清空**整个 `redis db`** 的所有数据（且在部分云托管或高安全配置的 `Redis` 服务中 `FLUSHDB` 可能被禁用）；
- `Size` 底层直接执行 `DBSIZE` 命令，返回的是**整个 `redis db`** 的键总数。

这与内存缓存仅作用于当前 `gcache.Cache` 实例的行为存在明显差异，请务必谨慎使用。

### 生产环境避免调用 `Data` / `Keys` / `Values` 方法

`AdapterRedis` 的 `Data`、`Keys`、`Values` 方法底层均直接调用 `Redis` 的 `KEYS *` 命令（`os/gcache/gcache_adapter_redis.go`），随后 `Data` 与 `Values` 还会基于全部键执行 `MGET`。在键数量庞大的生产 `Redis` 实例中，`KEYS *` 会阻塞 `Redis` 主线程并导致严重的内存与网络开销，**生产环境应避免调用这三个方法**。

### `GetOrSetFuncLock` 与 `SetIfNotExistFuncLock` 不提供分布式锁

与内存适配器 `AdapterMemory` 不同，`AdapterRedis` 中：

- `GetOrSetFuncLock` 直接委托调用 `GetOrSetFunc`；
- `SetIfNotExistFuncLock` 先直接执行回源函数 `f(ctx)`，再调用 `SetIfNotExist`（底层基于 `SETNX`）。

两者在 `AdapterRedis` 中均**未加分布式锁**。因此在高并发的多协程或跨节点部署场景下，缓存未命中时回源函数 `f` 仍可能被同时执行多次。若业务严格要求防缓存击穿或保证回源仅执行一次，建议结合分布式互斥锁（如基于 `Redis` 的分布式锁）或进程内 `singleflight` 机制自行控制。

### 建议使用不同的 `redis db` 或键前缀区分业务

在使用 `Redis` 缓存时，建议针对不同业务单独配置独立的 `db`，避免与其他业务数据混用同一个 `db`。若部署在 `Redis Cluster` 集群模式（仅支持 `Db: 0`）或必须共享同一个 `db` 时，应通过统一的业务键名前缀进行隔离，并避免调用 `Clear`、`Size`、`Data`、`Keys`、`Values` 等全库级操作。

### 键名转换与 `Close` 行为

- `AdapterRedis` 会通过 `gconv.String(key)` 将传入的 `key` 统一转换为字符串后作为 `Redis` 键名，因此与内存缓存不同，例如整数 `1` 与字符串 `"1"` 在 `AdapterRedis` 中对应同一个键。
- `AdapterRedis.Close` 为空操作，不会关闭底层的 `*gredis.Redis` 客户端连接，客户端生命周期由调用方独立管理。
