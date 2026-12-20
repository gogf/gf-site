---
title: "Caching - In-Memory"
url: "https://goframe.org/en/docs/core/gcache-memory"
markdown_url: "https://goframe.org/en/docs/core/gcache-memory.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Caching"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame gcache default high-speed in-memory adapter AdapterMemory, covering basic read/write usage, TTL expiration and asynchronous cleanup, GetOrSetFunc and GetOrSetFuncLock concurrency control, and synchronous LRU eviction where missed lookups do not evict live entries."
keywords: ["GoFrame", "GoFrame Framework", "Cache Management", "In-Memory Cache", "AdapterMemory", "Efficient Caching", "gcache", "Go Language", "Performance Optimization", "LRU Eviction", "Synchronous Eviction", "Concurrency Control", "GetOrSetFuncLock", "Expiration Cleanup", "Cache Penetration", "Nanosecond Cache"]
---

# Caching - In-Memory

By default, the caching component provides a high-speed in-memory cache adapter (`AdapterMemory`) with nanosecond-level CPU overhead.

## Usage Examples

### Basic Usage

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    // Create a cache object.
    // You can also use the gcache package-level functions directly.
    var (
        ctx   = gctx.New()
        cache = gcache.New()
    )

    // Set cache without expiration (0 is equivalent to gcache.DurationNoExpire)
    err := cache.Set(ctx, "k1", "v1", 0)
    if err != nil {
        panic(err)
    }

    // Get cache value
    value, err := cache.Get(ctx, "k1")
    if err != nil {
        panic(err)
    }
    fmt.Println(value)

    // Get cache size
    size, err := cache.Size(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(size)

    // Check whether the specified key exists in the cache
    b, err := cache.Contains(ctx, "k1")
    if err != nil {
        panic(err)
    }
    fmt.Println(b)

    // Remove the key and return its deleted value
    removedValue, err := cache.Remove(ctx, "k1")
    if err != nil {
        panic(err)
    }
    fmt.Println(removedValue)

    // Close the cache object to stop its background expiration timer so GC can reclaim resources
    if err = cache.Close(ctx); err != nil {
        panic(err)
    }
}
```

After execution, the output is:

```text
v1
1
true
v1
```

### Expiration Control

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx = gctx.New()
    )
    // Write when the key does not exist, with a 1000ms expiration
    _, err := gcache.SetIfNotExist(ctx, "k1", "v1", time.Second)
    if err != nil {
        panic(err)
    }

    // Print the current list of keys
    keys, err := gcache.Keys(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(keys)

    // Print the current list of values
    values, err := gcache.Values(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(values)

    // Get the value for a key, or set and return it if it does not exist
    value, err := gcache.GetOrSet(ctx, "k2", "v2", 0)
    if err != nil {
        panic(err)
    }
    fmt.Println(value)

    // Print current key-value pairs
    data1, err := gcache.Data(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(data1)

    // Wait slightly over 1 second for k1:v1 to expire automatically
    time.Sleep(1200 * time.Millisecond)

    // Print current key-value pairs again; k1:v1 has expired, leaving only k2:v2
    data2, err := gcache.Data(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(data2)
}
```

After execution, the output is:

```text
[k1]
[v1]
v2
map[k1:v1 k2:v2]
map[k2:v2]
```

:::note
In `AdapterMemory`, read operations (`Get`, `Contains`, `Size`, `Data`, `Keys`, `Values`) check each entry's expiration timestamp in real time, so expired entries become invisible immediately after their TTL elapses. Meanwhile, a background 1-second timer task (`syncEventAndClearExpired`) asynchronously synchronizes expiration sets and periodically deletes expired keys to reclaim memory.
:::

### `GetOrSetFunc*`

`GetOrSetFunc` retrieves a cached value; if the key does not exist, it executes the loader function `f gcache.Func` (i.e., `func(ctx context.Context) (value any, err error)`), caches the non-`nil` result, and returns it.

Note that `GetOrSetFunc` executes `f` **outside the cache's lock mechanism**, so nested `GetOrSetFunc` calls inside `f` are safe. However, if `f` is slow, high concurrency may invoke `f` multiple times (only the first stored result takes effect and the rest are discarded). By contrast, `GetOrSetFuncLock` executes `f` **inside the cache's write mutex lock**, guaranteeing that `f` runs only once on a cache miss under concurrency—at the cost of holding the cache write lock for the duration of `f`.

Here is an example:

```go
package main

import (
    "context"
    "fmt"
    "time"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ch    = make(chan struct{})
        ctx   = gctx.New()
        key   = `key`
        value = `value`
    )
    for i := 0; i < 10; i++ {
        go func(index int) {
            <-ch
            _, err := gcache.GetOrSetFuncLock(ctx, key, func(ctx context.Context) (any, error) {
                fmt.Println(index, "entered")
                return value, nil
            }, 0)
            if err != nil {
                panic(err)
            }
        }(i)
    }
    close(ch)
    time.Sleep(time.Second)
}
```

After execution, the terminal outputs (the goroutine index varies, but only one line is printed):

```text
9 entered
```

When multiple goroutines concurrently call `GetOrSetFuncLock`, the write-lock double-check ensures that only one goroutine executes the loader function; the remaining goroutines immediately receive the cached value without invoking `f`.

### `LRU` Cache Eviction Control

Calling `gcache.New(lruCap)` (which uses `gcache.NewAdapterMemoryLru(lruCap)` under the hood) enables `LRU` (Least Recently Used) eviction for the in-memory cache, capping the maximum number of stored entries at `lruCap`.

`AdapterMemory`'s `LRU` mechanism works as follows:

1. **Synchronous immediate eviction on write and hit**: Whenever an entry is written (`Set`, `SetMap`, or a `GetOrSet*` / `SetIfNotExist*` call that actually stores a value) or accessed on a cache hit (`Get`, `GetExpire`, `Update`, `UpdateExpire`), `AdapterMemory` synchronously updates the `LRU` list via `handleLruKey` -> `lru.SaveAndEvict`. If the number of entries exceeds `lruCap`, the least recently used key is **evicted immediately** without waiting for any background timer.
2. **Missed lookups do not pollute the `LRU`**: Looking up a nonexistent or expired key via `Get`, or calling `GetOrSetFunc`, `GetOrSetFuncLock`, `SetIfNotExistFunc`, or `SetIfNotExistFuncLock` when the loader returns `nil` or an `error` (so nothing is stored), does **not** insert the key into the `LRU` list and will not evict live cached entries.
3. **Role of the 1-second background timer**: `AdapterMemory`'s 1-second background timer (`syncEventAndClearExpired`) is only responsible for asynchronously synchronizing expiration sets and cleaning up TTL-expired keys (removing them from the `LRU` list as well); it is not what drives `LRU` capacity eviction.

Here is a complete example:

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx   = gctx.New()
        cache = gcache.New(2) // Set LRU capacity limit to 2
    )
    defer cache.Close(ctx)

    // Insert 0..9; LRU eviction happens synchronously on write, leaving only 8 and 9
    for i := 0; i < 10; i++ {
        if err := cache.Set(ctx, i, i, 0); err != nil {
            panic(err)
        }
    }
    size, err := cache.Size(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println("size after set 0..9:", size)

    // Key 1 was already evicted; a missed Get returns nil and does not enter the LRU list
    v1, err := cache.Get(ctx, 1)
    if err != nil {
        panic(err)
    }
    fmt.Println("get evicted key 1:", v1.Val())

    // A GetOrSetFunc returning nil stores nothing and does not evict existing keys 8 and 9
    vMiss, err := cache.GetOrSetFunc(ctx, "miss", func(ctx context.Context) (any, error) {
        return nil, nil
    }, 0)
    if err != nil {
        panic(err)
    }
    fmt.Println("getOrSetFunc nil:", vMiss.Val())

    // Hitting key 8 promotes it to most recently used (LRU order: 8 newest, 9 oldest)
    v8, err := cache.Get(ctx, 8)
    if err != nil {
        panic(err)
    }
    fmt.Println("get key 8:", v8)

    // Inserting key 10 immediately evicts the least recently used key 9, keeping 8 and 10
    if err = cache.Set(ctx, 10, 10, 0); err != nil {
        panic(err)
    }
    fmt.Println("contains 8:", cache.MustContains(ctx, 8))
    fmt.Println("contains 9:", cache.MustContains(ctx, 9))
    fmt.Println("contains 10:", cache.MustContains(ctx, 10))
    fmt.Println("final size:", cache.MustSize(ctx))
}
```

After execution, the output is:

```text
size after set 0..9: 2
get evicted key 1: <nil>
getOrSetFunc nil: <nil>
get key 8: 8
contains 8: true
contains 9: false
contains 10: true
final size: 2
```

## Performance Testing

### Test Environment

```text
CPU: Intel(R) Core(TM) i5-4460  CPU @ 3.20GHz
MEM: 8GB
SYS: Ubuntu 16.04 amd64
```

### Test Results

```text
john@john-B85M:~/Workspace/Go/GOPATH/src/github.com/gogf/gf/v2/os/gcache$ go test *.go -bench=".*" -benchmem
goos: linux
goarch: amd64
Benchmark_CacheSet-4                       2000000        897 ns/op      249 B/op        4 allocs/op
Benchmark_CacheGet-4                       5000000        202 ns/op       49 B/op        1 allocs/op
Benchmark_CacheRemove-4                   50000000       35.7 ns/op        0 B/op        0 allocs/op
Benchmark_CacheLruSet-4                    2000000        880 ns/op      399 B/op        4 allocs/op
Benchmark_CacheLruGet-4                    3000000        212 ns/op       33 B/op        1 allocs/op
Benchmark_CacheLruRemove-4                50000000       35.9 ns/op        0 B/op        0 allocs/op
Benchmark_InterfaceMapWithLockSet-4        3000000        477 ns/op       73 B/op        2 allocs/op
Benchmark_InterfaceMapWithLockGet-4       10000000        149 ns/op        0 B/op        0 allocs/op
Benchmark_InterfaceMapWithLockRemove-4    50000000       39.8 ns/op        0 B/op        0 allocs/op
Benchmark_IntMapWithLockWithLockSet-4      5000000        304 ns/op       53 B/op        0 allocs/op
Benchmark_IntMapWithLockGet-4             20000000        164 ns/op        0 B/op        0 allocs/op
Benchmark_IntMapWithLockRemove-4          50000000       33.1 ns/op        0 B/op        0 allocs/op
PASS
ok   command-line-arguments 47.503s
```
