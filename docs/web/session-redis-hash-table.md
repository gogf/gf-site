---
title: "Session-Redis-HashTable"
url: "https://goframe.org/docs/web/session-redis-hash-table"
markdown_url: "https://goframe.org/docs/web/session-redis-hash-table.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / Session"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中使用StorageRedisHashTable实现基于Redis HashTable的Session分布式存储。说明其与StorageRedis的区别、单字段直连Redis读写机制、只读请求GetSession自动调用EXPIRE刷新TTL的特性、可选键前缀prefix配置以及Get方法返回字符串的注意事项，并提供包含Redis驱动导入与配置的完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "StorageRedisHashTable", "StorageRedis", "Session", "Redis存储", "HashTable", "Session管理", "gsession", "gredis", "contrib/nosql/redis", "EXPIRE", "HGet", "Session过期", "Session前缀", "Web开发"]
---

# Session-Redis-HashTable

## `StorageRedisHashTable`

与 `StorageRedis`（`Key-Value` 模式）不同，`StorageRedisHashTable` 底层使用 `Redis` 的 `HashTable`（`Hash` 数据结构）存储 `Session` 数据。每一次对 `Session` 的增删查改都是直接通过 `HSet`、`HMSet`、`HGet`、`HGetAll`、`HLen`、`HDel`、`Del` 等命令访问 `Redis` 服务完成（单字段或批量字段操作），**不会**像 `StorageRedis` 那样在请求开始时全量拉取整个 `Session` 到内存，并在请求结束时将全量数据序列化回写到 `Redis`。

这种存储方式特别适合单个用户 `Session` 数据量较大、字段较多，且单次请求通常只读写其中少量字段的分布式多节点场景。

### 工作原理与特性说明

1. **可选 `Redis Key` 前缀**：构造函数签名为 `gsession.NewStorageRedisHashTable(redis *gredis.Redis, prefix ...string)`。传入可选参数 `prefix`（例如 `gsession.NewStorageRedisHashTable(g.Redis(), "sess:")`）时，实际存储到 `Redis` 中的键名为 `prefix + sessionId`，便于与其他业务缓存键进行命名空间隔离。
2. **只读会话自动刷新 `TTL`**：由于 `StorageRedisHashTable` 不会在内存中缓存 `Session` 数据（只读请求既不会将 `Session` 标记为 `dirty`，内存中的 `s.data` 也为空），若等到请求结束的 `Close()` 阶段则无法触发 `TTL` 续期。因此，`StorageRedisHashTable.GetSession` 在会话启动时会直接向 `Redis` 发送 `EXPIRE` 命令，**同时完成会话存在性检查与 `TTL` 自动续期**，确保纯读取请求的活跃会话不会意外过期；而在存在写入修改时，`Close()` 阶段的 `SetSession` 也会执行 `EXPIRE` 刷新过期时间。

:::warning
使用 `StorageRedisHashTable` 时请注意以下两点：

1. **必须引入 `Redis` 适配器驱动并完成配置**：使用 `g.Redis()` 前，需要在项目中匿名导入社区 `Redis` 驱动 `_ "github.com/gogf/gf/contrib/nosql/redis/v2"`，并在配置文件中配置 `redis` 连接信息，否则运行时会报错找不到 `Redis` 适配器。
2. **`Get` 单字段读取返回字符串类型**：`StorageRedisHashTable.Get` 底层调用 `Redis` 的 `HGet` 获取单个字段，存在时返回的是字符串 `v.String()`（不存在时返回 `nil`）。通过 `r.Session.Get(key)` 或 `r.Session.MustGet(key)` 获取到的 `*gvar.Var` 内部包装的是字符串值，业务代码中建议使用 `*gvar.Var` 提供的类型转换方法（如 `.Int()`、`.Int64()`、`.Bool()`、`.String()` 等）读取，避免直接对 `.Val()` 进行原始类型断言。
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
	// 可通过第二个可选参数指定 Redis Key 前缀，例如：gsession.NewStorageRedisHashTable(g.Redis(), "sess:")
	s.SetSessionStorage(gsession.NewStorageRedisHashTable(g.Redis()))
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
2. 随后，访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) 可以看到该 `Session` 变量已经设置并成功获取（同时触发 `EXPIRE` 自动续期）；
3. 接着，停止程序并重新启动，再次访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get)，可以看到 `Session` 变量已经从 `Redis` 存储中恢复；如果手动修改 `Redis` 中对应的 `Hash` 字段数据，页面刷新时也会立即读取到最新的值；
4. 停止访问并等待 `1分钟` 后，再次访问 [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get)，可以看到已经无法获取该 `Session`，因为该 `Session` 已经过期。
