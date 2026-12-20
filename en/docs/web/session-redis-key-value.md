---
title: "Session - Redis-KeyValue"
url: "https://goframe.org/en/docs/web/session-redis-key-value"
markdown_url: "https://goframe.org/en/docs/web/session-redis-key-value.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Session"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to distributed Session storage using StorageRedis (Key-Value mode) in GoFrame. Explains per-request loading, dirty-only SETEX persistence, asynchronous batched EXPIRE renewal every 10 seconds for read-only requests, optional Redis key prefix support, and provides a runnable example with Redis driver import and config.yaml setup."
keywords: ["GoFrame", "GoFrame Framework", "Redis", "Session", "KeyValue", "Multi-Node Deployment", "StorageRedis", "DefaultStorageRedisLoopInterval", "JSON Serialization", "SETEX", "EXPIRE", "UpdateTTL", "gredis", "contrib/nosql/redis", "StorageRedisHashTable", "Key Prefix"]
---

# Session - Redis-KeyValue

## `StorageRedis` (`Key-Value` Storage)

File storage works well for single-node deployments, but when an application is deployed across multiple nodes, local session files cannot be shared across instances. Separating `Session` storage into a centralized backend such as `Redis` is the standard solution.

`gsession` provides `StorageRedis` to persist `Session` data in `Redis` as `Key-Value` entries, balancing distributed sharing with high runtime efficiency. It works as follows:

1. **Lazy Load on First Access**: When a request accesses `Session` for the first time (lazy initialization), `StorageRedis.GetSession` executes a `Redis` `GET` command to fetch the latest data for that `SessionId` and deserializes the `JSON` payload into a request-scoped in-memory `*gmap.StrAnyMap`. Subsequent reads and writes during the same request operate directly in memory without extra `Redis` round trips.
2. **Full Write-Back Only When Modified (`dirty == true`)**: When the request finishes (`Session.Close()`), **only if the `Session` was modified during the request (`dirty == true`)** does it call `SetSession` to serialize the full session map to `JSON` and write it back to `Redis` via `SETEX` with the configured `TTL`.
3. **Asynchronous Batched `TTL` Renewal for Read-Only Requests (`!dirty && size > 0`)**: If the request only read a non-empty `Session` without modifying it, `Session.Close()` does **not** rewrite the payload to `Redis`. Instead, it calls `UpdateTTL`, which records the `SessionId` in an in-memory renewal queue (when `TTL >= 10s`), and a background timer runs every **`10 seconds`** (`gsession.DefaultStorageRedisLoopInterval = 10 * time.Second`) to asynchronously batch-execute `Redis` `EXPIRE` commands. This greatly reduces write pressure on `Redis` under read-heavy traffic.
4. **Optional `Redis Key` Prefix**: The constructor signature is `gsession.NewStorageRedis(redis *gredis.Redis, prefix ...string)`. Passing the optional `prefix` argument (for example, `gsession.NewStorageRedis(g.Redis(), "sess:")`) prepends a unified namespace prefix to every key (`prefix + sessionId`), preventing collisions with other business keys in `Redis`.

:::tip
For most business scenarios where each user's `Session` payload is relatively small, `StorageRedis` is the recommended choice because each request requires minimal `Redis` round trips. If a single user's `Session` data is very large (for example, `>10MB`) and requests typically touch only a few fields, consider `StorageRedisHashTable`: [Session - Redis-HashTable](https://goframe.org/en/docs/web/session-redis-hash-table).
:::

:::warning
Before using `g.Redis()`, you **must** anonymously import the community `Redis` adapter `_ "github.com/gogf/gf/contrib/nosql/redis/v2"` and configure the `redis` connection in your configuration file; otherwise, a runtime error stating that the `Redis` adapter is not set will occur.
:::

## Configuration

Before running the example below, add a `redis` section to your `config.yaml` file (see [Redis - Configuration](https://goframe.org/en/docs/components/contrib-nosql-redis-config) for all options):

```yaml
redis:
  default:
    address: 127.0.0.1:6379
    db:      1
```

## Usage Example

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
	// Optionally pass a Redis key prefix as the second argument, e.g.: gsession.NewStorageRedis(g.Redis(), "sess:")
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

In this example, to make expiration easy to observe, the `Session` expiration time is set to `1 minute`. After starting the server:

1. First, visit [http://127.0.0.1:8199/set](http://127.0.0.1:8199/set) to set a `Session` variable;
2. Then, visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) to verify that the `Session` variable is stored and retrieved;
3. Next, stop and restart the program, then visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) again to see that the `Session` variable has been restored from `Redis` storage. If you manually modify the corresponding key-value data in `Redis`, refreshing the page immediately reads the updated value;
4. Stop accessing the endpoint and wait `1 minute`, then visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) again to verify that the `Session` can no longer be retrieved because it has expired.
