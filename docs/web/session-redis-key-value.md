---
title: "Session-Redis-KeyValue"
url: "https://goframe.org/docs/web/session-redis-key-value"
markdown_url: "https://goframe.org/docs/web/session-redis-key-value.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / Session"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中使用StorageRedis实现基于Redis Key-Value的分布式Session存储。解析请求级拉取、dirty写回SETEX、只读请求通过后台定时器每10秒批量异步EXPIRE续期的完整机制，说明可选键前缀prefix参数，并提供包含Redis驱动导入与config.yaml配置的完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "Redis", "Session", "KeyValue", "多节点部署", "StorageRedis", "DefaultStorageRedisLoopInterval", "JSON序列化", "SETEX", "EXPIRE", "UpdateTTL", "gredis", "contrib/nosql/redis", "StorageRedisHashTable", "Session前缀"]
---

# Session-Redis-KeyValue

## `StorageRedis`（`Key-Value` 存储）

文件存储方式在单节点部署场景下非常适用，但在多节点分布式部署场景下，各应用节点之间的本地文件无法共享，因此需要将 `Session` 存储独立剥离至集中式存储服务，`Redis` 是最常见的选择。

`gsession` 提供的 `StorageRedis` 对象以 `Key-Value` 形式将 `Session` 数据持久化到 `Redis` 中，兼顾了分布式共享与执行效率。其具体工作原理如下：

1. **请求首次访问时拉取**：在单次请求中首次操作 `Session` 时（懒初始化），`StorageRedis.GetSession` 会通过 `Redis` 的 `GET` 命令拉取该 `SessionId` 对应的最新数据，并使用 `JSON` 反序列化加载到当前请求的内存对象（`*gmap.StrAnyMap`）中；该请求后续对 `Session` 的读写操作均直接在内存中完成，无需重复访问 `Redis`。
2. **数据变更时全量写回（`dirty == true`）**：请求结束执行 `Session.Close()` 时，**仅当当前请求的 `Session` 数据发生过修改（`dirty == true`）**，才会调用 `SetSession` 将全量 `Session` 数据序列化为 `JSON`，通过 `Redis` 的 `SETEX` 命令写回 `Redis` 并重置过期时间。
3. **只读请求异步批量续期（`!dirty && size > 0`）**：如果本次请求仅读取了非空 `Session` 而未做任何修改，请求结束时**不会**重写整个 `Session` 数据，而是调用 `UpdateTTL` 将该 `SessionId` 加入内存待续期队列（要求 `TTL >= 10秒`）；后台定时器每隔 **`10秒`**（`gsession.DefaultStorageRedisLoopInterval = 10 * time.Second`）批量执行 `Redis` 的 `EXPIRE` 命令进行异步续期，从而显著降低只读高并发场景下的 `Redis` 写压力。
4. **可选 `Redis Key` 前缀**：构造函数签名为 `gsession.NewStorageRedis(redis *gredis.Redis, prefix ...string)`。传入可选参数 `prefix`（例如 `gsession.NewStorageRedis(g.Redis(), "sess:")`）即可为所有 `Session` 键添加统一前缀（实际键名为 `prefix + sessionId`），避免与 `Redis` 中其他业务键冲突。

:::tip
如果单个用户下的 `Session` 数据量不大（绝大部分常见业务场景），都推荐使用 `StorageRedis` 方式，单次请求通常最多仅需一次 `GET` 与一次写回/异步续期，网络往返开销最小。如果单个用户 `Session` 数据量非常大（例如 `>10MB`）且每次请求仅访问其中少量字段，可以参考基于 `HashTable` 的 `StorageRedisHashTable` 方式：[Session-Redis-HashTable](https://goframe.org/docs/web/session-redis-hash-table)。
:::

:::warning
使用 `g.Redis()` 前，**必须**在项目中匿名导入社区 `Redis` 驱动 `_ "github.com/gogf/gf/contrib/nosql/redis/v2"`，并在配置文件中配置 `redis` 连接信息，否则运行时会报错找不到 `Redis` 适配器。
:::

## 配置准备

在运行下方示例前，请在项目配置文件 `config.yaml` 中添加 `redis` 配置（完整配置项可参考 [Redis-配置管理](https://goframe.org/docs/components/contrib-nosql-redis-config)）：

```yaml
redis:
  default:
    address: 127.0.0.1:6379
    db:      1
```

## 使用示例

```go
package main

import (
	"time"

	_ "github.com/gogf/gf/contrib/nosql/redis/v2"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gsession"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	s := g.Server()
	s.SetSessionMaxAge(time.Minute)
	// 可通过第二个可选参数指定 Redis Key 前缀，例如：gsession.NewStorageRedis(g.Redis(), "sess:")
	s.SetSessionStorage(gsession.NewStorageRedis(g.Redis()))
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/set", func(r *ghttp.Request) {
			r.Session.MustSet("time", gtime.Timestamp())
			r.Response.Write("ok")
		})
		group.ALL("/get", func(r *ghttp.Request) {
			r.Response.Write(r.Session.MustData())
		})
		group.ALL("/del", func(r *ghttp.Request) {
			_ = r.Session.RemoveAll()
			r.Response.Write("ok")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

在该示例中，为了方便观察过期失效，我们将 `Session` 的过期时间设置为 `1分钟`。启动程序后：

1. 首先，访问 [http://127.0.0.1:8199/set](http://127.0.0.1:8199/set) 设置一个 `Session` 变量；
2. 随后，访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) 可以看到该 `Session` 变量已经设置并成功获取；
3. 接着，停止程序并重新启动，再次访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get)，可以看到 `Session` 变量已经从 `Redis` 存储中恢复；如果手动修改 `Redis` 中对应的键值数据，页面刷新时也会读取到最新的值；
4. 停止访问并等待 `1分钟` 后，再次访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get)，可以看到已经无法获取该 `Session`，因为该 `Session` 已经过期。
