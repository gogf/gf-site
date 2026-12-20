---
title: "Session - Redis-HashTable"
url: "https://goframe.org/en/docs/web/session-redis-hash-table"
markdown_url: "https://goframe.org/en/docs/web/session-redis-hash-table.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Session"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to distributed Session management using StorageRedisHashTable backed by Redis HashTable in GoFrame. Explains how it differs from StorageRedis, per-field direct Redis operations, automatic read-only TTL refresh via EXPIRE in GetSession, optional Redis key prefix configuration, the HGet string return behavior, and provides a runnable example with Redis driver import and config."
keywords: ["GoFrame", "GoFrame Framework", "StorageRedisHashTable", "StorageRedis", "Session", "Redis Storage", "HashTable", "Session Management", "gsession", "gredis", "contrib/nosql/redis", "EXPIRE", "HGet", "Session Expiration", "Key Prefix", "Web Development"]
---

# Session - Redis-HashTable

## `StorageRedisHashTable`

Unlike `StorageRedis` (`Key-Value` mode), `StorageRedisHashTable` stores `Session` data using a `Redis` `HashTable` (`Hash` data structure). Every read, write, or delete operation on the `Session` accesses the `Redis` server directly via `HSet`, `HMSet`, `HGet`, `HGetAll`, `HLen`, `HDel`, and `Del` (per-field or batch-field operations). It does **not** pull the entire `Session` into memory on request initialization or serialize and flush the full dataset back to `Redis` on request completion as `StorageRedis` does.

This storage implementation is well suited for distributed multi-node deployments where each user's `Session` contains a large amount of data or many fields, and individual requests typically access only a small subset of those fields.

### How It Works and Key Features

1. **Optional `Redis Key` Prefix**: The constructor signature is `gsession.NewStorageRedisHashTable(redis *gredis.Redis, prefix ...string)`. When the optional `prefix` argument is passed (for example, `gsession.NewStorageRedisHashTable(g.Redis(), "sess:")`), the actual key stored in `Redis` is `prefix + sessionId`, keeping session keys cleanly isolated from other business keys.
2. **Automatic `TTL` Refresh for Read-Only Sessions**: Because `StorageRedisHashTable` does not retain `Session` data in memory (read-only requests neither mark the `Session` as `dirty` nor populate the in-memory `s.data` map), waiting until `Session.Close()` would never trigger a `TTL` renewal. Therefore, `StorageRedisHashTable.GetSession` executes a `Redis` `EXPIRE` command when the session starts, **simultaneously verifying that the session exists and refreshing its `TTL`** so active read-only sessions do not expire prematurely. When writes occur (`dirty == true`), `SetSession` during `Close()` also calls `EXPIRE` to refresh the expiration time.

:::warning
Keep the following two details in mind when using `StorageRedisHashTable`:

1. **Import the `Redis` adapter driver and configure `redis`**: Before using `g.Redis()`, you must anonymously import the community `Redis` adapter `_ "github.com/gogf/gf/contrib/nosql/redis/v2"` and configure the `redis` connection in your configuration file; otherwise, a runtime error stating that the `Redis` adapter is not set will occur.
2. **`Get` returns a string for single-field lookups**: `StorageRedisHashTable.Get` invokes `Redis` `HGet` under the hood and returns `v.String()` when the field exists (or `nil` if it does not exist). Consequently, the `*gvar.Var` returned by `r.Session.Get(key)` or `r.Session.MustGet(key)` wraps a string value—use `*gvar.Var` conversion methods (such as `.Int()`, `.Int64()`, `.Bool()`, `.String()`) instead of type-asserting `.Val()` directly to the original Go type.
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
	// Optionally pass a Redis key prefix as the second argument, e.g.: gsession.NewStorageRedisHashTable(g.Redis(), "sess:")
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

In this example, to make expiration easy to observe, the `Session` expiration time is set to `1 minute`. After starting the server:

1. First, visit [http://127.0.0.1:8199/set](http://127.0.0.1:8199/set) to set a `Session` variable;
2. Then, visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) to verify that the `Session` variable is stored and retrieved (which also refreshes the `TTL` via `EXPIRE`);
3. Next, stop and restart the program, then visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) again. You will see that the `Session` variable has been restored from `Redis` storage. If you manually edit the corresponding `Hash` field in `Redis`, refreshing the page immediately reflects the updated value;
4. Stop accessing the endpoint and wait `1 minute`, then visit [http://127.0.0.1:8199/get](http://127.0.0.1:8199/get) again to verify that the `Session` can no longer be retrieved because it has expired.
