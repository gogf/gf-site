---
title: "Caching - Redis"
url: "https://goframe.org/en/docs/core/gcache-redis"
markdown_url: "https://goframe.org/en/docs/core/gcache-redis.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Caching"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame gcache Redis adapter AdapterRedis, showing how to initialize Redis caches cleanly with gcache.NewWithAdapter and gcache.NewAdapterRedis to avoid unused memory timers, alongside production caveats for Clear/Size, KEYS * in Data/Keys/Values, and lack of distributed locking in GetOrSetFuncLock."
keywords: ["GoFrame", "GoFrame Framework", "Cache Management", "Redis Cache", "gcache", "AdapterRedis", "NewAdapterRedis", "NewWithAdapter", "gredis", "Session Sharing", "Database Query Cache", "Redis DB", "Distributed Cache", "KEYS Command", "Distributed Lock", "Cache Object"]
---

# Caching - Redis

## Introduction

The caching component provides a built-in `Redis` cache adapter implementation (`AdapterRedis`, created via `gcache.NewAdapterRedis(redis)`). `Redis` caching is particularly useful for maintaining cache consistency across multiple nodes, such as in `Session` sharing and database query caching scenarios.

:::note
Before connecting to `Redis` via `gredis`, make sure you blank-import the community `Redis` driver adapter:

```go
import _ "github.com/gogf/gf/contrib/nosql/redis/v2"
```
:::

## Usage Examples

### Initializing with `NewWithAdapter` (Recommended)

When creating a standalone `Redis`-backed cache object, prefer `gcache.NewWithAdapter(gcache.NewAdapterRedis(redis))`:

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
    // Create the Redis client object
    redis, err := gredis.New(redisConfig)
    if err != nil {
        panic(err)
    }
    // Create a cache object directly with the Redis adapter
    cache := gcache.NewWithAdapter(gcache.NewAdapterRedis(redis))

    // Set and Get using the cache object
    err = cache.Set(ctx, cacheKey, cacheValue, time.Second)
    if err != nil {
        panic(err)
    }
    fmt.Println(cache.MustGet(ctx, cacheKey).String())

    // Verify directly with the Redis client
    fmt.Println(redis.MustDo(ctx, "GET", cacheKey).String())
}
```

After execution, the output is:

```text
value
value
```

:::tip
Compared to calling `gcache.New()` followed by `cache.SetAdapter(gcache.NewAdapterRedis(redis))`, using `gcache.NewWithAdapter` avoids creating an unused default `AdapterMemory` instance and starting an idle 1-second background expiration timer.
:::

### Replacing the Adapter on an Existing Cache (`SetAdapter` / `GetAdapter`)

When a `*gcache.Cache` object is already created by the framework (for example, replacing the built-in ORM query cache), use `SetAdapter` during startup initialization and `GetAdapter` to retrieve the active adapter:

```go
// Replace the adapter on an existing cache (e.g., g.DB().GetCache())
cache.SetAdapter(gcache.NewAdapterRedis(redis))

// Retrieve the underlying adapter instance
adapter := cache.GetAdapter().(*gcache.AdapterRedis)
v, err := adapter.Get(ctx, cacheKey)
if err != nil {
    panic(err)
}
fmt.Println(v.String())
```

## Notes

### On `Clear` and `Size` Methods

Identical `gredis.Config` configurations connect to the same `Redis` database (`db`). Because `Redis` does not provide built-in logical keyspace isolation within a single DB, multiple `gcache.Cache` instances connected to the same `redis db` share all keys in that database:

- `Clear` directly executes `FLUSHDB`, wiping the **entire `redis db`** (note that `FLUSHDB` may also be disabled on managed or hardened Redis servers);
- `Size` directly executes `DBSIZE`, returning the key count of the **entire `redis db`**.

This differs significantly from the in-memory cache (which is scoped to a single `gcache.Cache` instance), so use these methods with caution.

### Avoid `Data`, `Keys`, and `Values` in Production

`AdapterRedis.Data`, `Keys`, and `Values` directly invoke the `Redis` `KEYS *` command under the hood (`os/gcache/gcache_adapter_redis.go`), and `Data` / `Values` additionally run `MGET` across all returned keys. On large production `Redis` instances, `KEYS *` can block the Redis server and cause significant memory and network overhead. **Avoid calling these three methods in production.**

### No Distributed Lock in `GetOrSetFuncLock` and `SetIfNotExistFuncLock`

Unlike the in-memory adapter `AdapterMemory`, in `AdapterRedis`:

- `GetOrSetFuncLock` simply delegates to `GetOrSetFunc`;
- `SetIfNotExistFuncLock` runs the loader `f(ctx)` first and then calls `SetIfNotExist` (backed by `SETNX`).

Neither method acquires a **distributed lock**. Under high concurrency across multiple goroutines or service nodes, the loader function `f` may execute multiple times on a cache miss. If your workload strictly requires cache-stampede protection or single-flight loading, coordinate access explicitly using a distributed mutex lock (e.g., a Redis-based lock) or an in-process `singleflight` mechanism.

### Use Separate `redis db` or Key Prefixes by Business Domain

Configure separate `redis db` indices for distinct business cache domains rather than sharing a DB with unrelated application data. When running on `Redis Cluster` (which only supports `Db: 0`) or when a DB must be shared, isolate entries with consistent key prefixes and avoid whole-DB operations such as `Clear`, `Size`, `Data`, `Keys`, and `Values`.

### Key Conversion and `Close` Behavior

- `AdapterRedis` converts every `key` to a string using `gconv.String(key)`. Unlike `AdapterMemory`, keys such as integer `1` and string `"1"` map to the same Redis key.
- `AdapterRedis.Close` is a no-op and does not close the underlying `*gredis.Redis` client; manage the Redis client lifecycle separately.
