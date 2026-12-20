---
title: "Caching - Methods"
url: "https://goframe.org/en/docs/core/gcache-funcs"
markdown_url: "https://goframe.org/en/docs/core/gcache-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Caching"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete reference of exported types, constants, constructors, adapters, and methods in GoFrame v2.10.6 gcache package, covering Func, DurationNoExpire, New/NewWithAdapter, memory and Redis adapters, SetIfNotExistFunc/Lock, GetOrSetFunc/Lock mutex semantics, Close behavior, and all Must* methods."
keywords: ["GoFrame", "GoFrame Framework", "cache management", "gcache", "methods reference", "Func", "DurationNoExpire", "NewWithAdapter", "NewAdapterMemory", "NewAdapterMemoryLru", "NewAdapterRedis", "SetIfNotExistFunc", "SetIfNotExistFuncLock", "GetOrSetFuncLock", "MustGet", "cache adapter"]
---

# Caching - Methods

:::tip
This reference covers exported types, constants, and commonly used methods of `gcache` in `GoFrame v2.10.6`. For the full and latest API documentation, see: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache).

Except for `SetAdapter`, `GetAdapter`, `Clear`, and `Close` (which are methods on `*gcache.Cache` only), all other data operations also have matching package-level functions (such as `gcache.Set`, `gcache.Get`, and `gcache.MustGet`) that operate on the lazily initialized global default cache instance.
:::

## Types and Constants

### `Func`

- Description: Callback function type used to compute and return a cache value on a miss in `SetIfNotExistFunc`, `SetIfNotExistFuncLock`, `GetOrSetFunc`, `GetOrSetFuncLock`, and their `Must*` variants. Nothing is written to the cache when `value == nil` or `err != nil`.
- Definition:

```go
type Func = func(ctx context.Context) (value any, err error)
```

### `DurationNoExpire`

- Description: Duration constant representing a cache entry that never expires, equivalent to `time.Duration(0)`.
- Definition:

```go
const DurationNoExpire = time.Duration(0)
```

## Constructors and Adapters

### `New`

- Description: Creates and returns a new `*Cache` object backed by the default in-memory adapter `AdapterMemory`. The optional `lruCap` parameter enables in-memory `LRU` capacity eviction (using `NewAdapterMemoryLru(lruCap[0])` when provided, or `NewAdapterMemory()` otherwise). Note that the `LRU` feature is only available for the in-memory adapter.
- Signature:

```go
func New(lruCap ...int) *Cache
```

- Example:

```go
func ExampleNew() {
    ctx := gctx.New()
    // Create an in-memory cache; pass a capacity (e.g., gcache.New(100)) to enable LRU eviction
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", "v1", gcache.DurationNoExpire)
    fmt.Println(c.MustGet(ctx, "k1"))

    // Output:
    // v1
}
```

### `NewWithAdapter`

- Description: Creates and returns a `*Cache` object directly with the specified `Adapter` implementation. Prefer this constructor when initializing a cache with a custom adapter or `Redis` adapter so you avoid creating an unused default `AdapterMemory` and its 1-second background timer via `gcache.New()` + `SetAdapter`.
- Signature:

```go
func NewWithAdapter(adapter Adapter) *Cache
```

- Example:

```go
func ExampleNewWithAdapter() {
    ctx := gctx.New()
    c := gcache.NewWithAdapter(gcache.NewAdapterMemoryLru(100))
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", "v1", gcache.DurationNoExpire)
    fmt.Println(c.MustGet(ctx, "k1"))

    // Output:
    // v1
}
```

### `NewAdapterMemory`

- Description: Creates and returns an unbounded in-memory cache adapter `*AdapterMemory`.
- Signature:

```go
func NewAdapterMemory() *AdapterMemory
```

### `NewAdapterMemoryLru`

- Description: Creates and returns an in-memory cache adapter `*AdapterMemory` with `LRU` eviction capped at `cap` items.
- Signature:

```go
func NewAdapterMemoryLru(cap int) *AdapterMemory
```

### `NewAdapterRedis`

- Description: Creates and returns a `Redis` cache adapter `*AdapterRedis` backed by the given `*gredis.Redis` client. For full usage and production caveats, see [Caching - Redis](https://goframe.org/en/docs/core/gcache-redis).
- Signature:

```go
func NewAdapterRedis(redis *gredis.Redis) *AdapterRedis
```

### `SetAdapter`

- Description: Replaces the underlying adapter of this `*Cache` object. Note that `SetAdapter` is **not concurrent-safe** and must not be called concurrently from multiple goroutines. When creating a new `Cache` with a specific adapter, prefer `NewWithAdapter`.
- Signature:

```go
func (c *Cache) SetAdapter(adapter Adapter)
```

- Example:

```go
func ExampleCache_SetAdapter() {
    ctx := gctx.New()
    c := gcache.New()
    // Replace with another adapter (typically Redis or a custom Adapter implementation)
    adapter := gcache.NewAdapterMemory()
    c.SetAdapter(adapter)
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", g.Slice{1, 2, 3}, 0)
    fmt.Println(c.Get(ctx, "k1"))

    // Output:
    // [1,2,3] <nil>
}
```

### `GetAdapter`

- Description: Returns the underlying `Adapter` currently configured on this `*Cache` object.
- Signature:

```go
func (c *Cache) GetAdapter() Adapter
```

- Example:

```go
func ExampleCache_GetAdapter() {
    ctx := gctx.New()
    c := gcache.NewWithAdapter(gcache.NewAdapterMemory())
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", "v1", 0)
    adapter := c.GetAdapter().(*gcache.AdapterMemory)
    fmt.Println(adapter.Get(ctx, "k1"))

    // Output:
    // v1 <nil>
}
```

## Write and Update Methods

### `Set`

- Description: Stores a `key`-`value` pair in the cache with expiration `duration`. Both `key` and `value` have type `any`. `duration == 0` (`gcache.DurationNoExpire`) means no expiration; per the adapter contract, `duration < 0` or `value == nil` immediately expires or deletes the key.
- Signature:

```go
func (c *Cache) Set(ctx context.Context, key any, value any, duration time.Duration) error
```

- Example: Store a slice under key `k1`.

```go
func ExampleCache_Set() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9}, 0)
    fmt.Println(c.Get(ctx, "k1"))

    // Output:
    // [1,2,3,4,5,6,7,8,9] <nil>
}
```

### `SetMap`

- Description: Batch-sets multiple `key`-`value` pairs from `map[any]any`, all expiring after `duration`.
- Signature:

```go
func (c *Cache) SetMap(ctx context.Context, data map[any]any, duration time.Duration) error
```

- Example:

```go
func ExampleCache_SetMap() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    data := g.MapAnyAny{
        "k1": "v1",
        "k2": "v2",
        "k3": "v3",
    }
    _ = c.SetMap(ctx, data, 1000*time.Millisecond)

    v1, _ := c.Get(ctx, "k1")
    v2, _ := c.Get(ctx, "k2")
    v3, _ := c.Get(ctx, "k3")
    fmt.Println(v1, v2, v3)

    // Output:
    // v1 v2 v3
}
```

### `SetIfNotExist`

- Description: Sets `value` for `key` with expiration `duration` and returns `true` if `key` does not exist in the cache; otherwise does nothing and returns `false` (it does not overwrite or delete an existing key).
- Signature:

```go
func (c *Cache) SetIfNotExist(ctx context.Context, key any, value any, duration time.Duration) (ok bool, err error)
```

- Example: Conditionally write with TTL and observe automatic expiration.

```go
func ExampleCache_SetIfNotExist() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // Write when the key does not exist, with a 1000ms expiration
    ok1, err := c.SetIfNotExist(ctx, "k1", "v1", 1000*time.Millisecond)
    fmt.Println(ok1, err)

    // Returns false without modifying anything when the key already exists
    ok2, err := c.SetIfNotExist(ctx, "k1", "v2", 1000*time.Millisecond)
    fmt.Println(ok2, err)

    // Print the current list of keys
    keys1, _ := c.Keys(ctx)
    fmt.Println(keys1)

    // Wait slightly over 1 second for k1 to expire automatically
    time.Sleep(1200 * time.Millisecond)

    // Print the list of keys again; k1 has expired, returning an empty slice
    keys2, _ := c.Keys(ctx)
    fmt.Println(keys2)

    // Output:
    // true <nil>
    // false <nil>
    // [k1]
    // []
}
```

### `SetIfNotExistFunc`

- Description: When `key` does not exist in the cache, executes loader function `f`, stores its result, and returns `true`; otherwise does nothing and returns `false`. Function `f` executes **outside** the cache write lock.
- Signature:

```go
func (c *Cache) SetIfNotExistFunc(ctx context.Context, key any, f Func, duration time.Duration) (ok bool, err error)
```

- Example:

```go
func ExampleCache_SetIfNotExistFunc() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    ok1, err := c.SetIfNotExistFunc(ctx, "k1", func(ctx context.Context) (value any, err error) {
        return "v1", nil
    }, 0)
    fmt.Println(ok1, err)

    ok2, err := c.SetIfNotExistFunc(ctx, "k1", func(ctx context.Context) (value any, err error) {
        return "v2", nil
    }, 0)
    fmt.Println(ok2, err)

    fmt.Println(c.MustGet(ctx, "k1"))

    // Output:
    // true <nil>
    // false <nil>
    // v1
}
```

### `SetIfNotExistFuncLock`

- Description: Similar to `SetIfNotExistFunc`, executes loader function `f` and caches its result when `key` does not exist. In the in-memory adapter (`AdapterMemory`), `SetIfNotExistFuncLock` differs by executing `f` **inside the write mutex lock**, ensuring `f` runs at most once under concurrency for a missing key (if `f` returns `nil` or an `error`, nothing is stored). Note that `AdapterRedis` does not provide a distributed lock.
- Signature:

```go
func (c *Cache) SetIfNotExistFuncLock(ctx context.Context, key any, f Func, duration time.Duration) (ok bool, err error)
```

- Example:

```go
func ExampleCache_SetIfNotExistFuncLock() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    ok1, err := c.SetIfNotExistFuncLock(ctx, "k1", func(ctx context.Context) (value any, err error) {
        return "v1", nil
    }, 0)
    fmt.Println(ok1, err)

    ok2, err := c.SetIfNotExistFuncLock(ctx, "k1", func(ctx context.Context) (value any, err error) {
        return "v2", nil
    }, 0)
    fmt.Println(ok2, err)

    fmt.Println(c.MustGet(ctx, "k1"))

    // Output:
    // true <nil>
    // false <nil>
    // v1
}
```

### `Update`

- Description: Updates the value of an existing `key` **without changing its expiration**, returning the previous value (`oldValue`) and whether the key existed (`exist`). If `key` does not exist, it does nothing and returns `exist == false`.
- Signature:

```go
func (c *Cache) Update(ctx context.Context, key any, value any) (oldValue *gvar.Var, exist bool, err error)
```

- Example: Add multiple entries via `SetMap` and update a specific key with `Update`.

```go
func ExampleCache_Update() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2", "k3": "v3"}, 0)

    oldVal1, exist1, _ := c.Update(ctx, "k1", "v11")
    fmt.Println(oldVal1.Val(), exist1)

    oldVal2, exist2, _ := c.Update(ctx, "k4", "v44")
    fmt.Println(oldVal2.Val(), exist2)

    fmt.Println(c.MustGet(ctx, "k1"))
    fmt.Println(c.MustGet(ctx, "k2"))
    fmt.Println(c.MustGet(ctx, "k3"))

    // Output:
    // v1 true
    // <nil> false
    // v11
    // v2
    // v3
}
```

### `UpdateExpire`

- Description: Updates the expiration of an existing `key` and returns the previous remaining expiration (`oldDuration`). If `key` does not exist, it does nothing and returns `-1`; if `duration < 0`, the key is immediately expired/deleted.
- Signature:

```go
func (c *Cache) UpdateExpire(ctx context.Context, key any, duration time.Duration) (oldDuration time.Duration, err error)
```

- Example: Update the expiration of `key` and inspect the new remaining duration.

```go
func ExampleCache_UpdateExpire() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", "v1", 1000*time.Millisecond)
    expire1, _ := c.GetExpire(ctx, "k1")
    fmt.Println(expire1)

    _, _ = c.UpdateExpire(ctx, "k1", 500*time.Millisecond)

    expire2, _ := c.GetExpire(ctx, "k1")
    fmt.Println(expire2)

    // May Output:
    // 1s
    // 500ms
}
```

## Query and Inspection Methods

### `Get`

- Description: Retrieves and returns the cached value associated with `key`. Returns `nil` (or a `*gvar.Var` with `IsNil() == true`) if `key` does not exist, its stored value is `nil`, or it has expired (note that non-`nil` zero values such as `0` or `""` do **not** return `nil`). Use `Contains` if you only need to check key existence.
- Signature:

```go
func (c *Cache) Get(ctx context.Context, key any) (*gvar.Var, error)
```

- Example:

```go
func ExampleCache_Get() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", "v1", 0)
    _ = c.Set(ctx, "kZero", 0, 0)

    v1, _ := c.Get(ctx, "k1")
    vZero, _ := c.Get(ctx, "kZero")
    vMiss, _ := c.Get(ctx, "kNotExist")
    fmt.Println(v1, vZero.Int(), vMiss.Val())

    // Output:
    // v1 0 <nil>
}
```

### `GetOrSet`

- Description: Retrieves and returns the value of `key`; if `key` does not exist, sets the `key`-`value` pair with expiration `duration` and returns `value`. If `key` already exists, returns the existing value without overwriting it.
- Signature:

```go
func (c *Cache) GetOrSet(ctx context.Context, key any, value any, duration time.Duration) (result *gvar.Var, err error)
```

- Example:

```go
func ExampleCache_GetOrSet() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    data1, _ := c.GetOrSet(ctx, "k", "v", 10*time.Second)
    fmt.Println(data1)

    // Key already exists: returns the existing value without overwriting
    data2, _ := c.GetOrSet(ctx, "k", "v2", 10*time.Second)
    fmt.Println(data2)

    // Output:
    // v
    // v
}
```

### `GetOrSetFunc`

- Description: Retrieves and returns the value of `key`; if `key` does not exist, invokes loader function `f`, caches its non-`nil` result (when `err == nil`), and returns it. If `key` already exists, returns the cached value directly without calling `f` or overwriting. `GetOrSetFunc` executes `f` **outside** the cache lock, allowing nested calls, though high concurrency on a miss may invoke `f` multiple times.
- Signature:

```go
func (c *Cache) GetOrSetFunc(ctx context.Context, key any, f Func, duration time.Duration) (result *gvar.Var, err error)
```

- Example: `k1` caches the loader result, while `k2` is not cached because `f` returns `nil`.

```go
func ExampleCache_GetOrSetFunc() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _, _ = c.GetOrSetFunc(ctx, "k1", func(ctx context.Context) (value any, err error) {
        return "v1", nil
    }, 10*time.Second)
    v1, _ := c.Get(ctx, "k1")
    fmt.Println(v1)

    // Nothing is written when the loader returns nil
    _, _ = c.GetOrSetFunc(ctx, "k2", func(ctx context.Context) (value any, err error) {
        return nil, nil
    }, 10*time.Second)
    v2, _ := c.Get(ctx, "k2")
    fmt.Println(v2.Val())

    // Output:
    // v1
    // <nil>
}
```

### `GetOrSetFuncLock`

- Description: Similar to `GetOrSetFunc`, invokes loader `f` on a cache miss to compute and store a non-`nil` value, and returns the existing value without overwriting when `key` already exists. The key difference in `AdapterMemory` is that `GetOrSetFuncLock` executes `f` **inside the write mutex lock**, guaranteeing that concurrent callers for the same missing key execute `f` only once (whereas `GetOrSetFunc` runs `f` outside the lock). Note that `AdapterRedis` does not acquire a distributed lock and behaves identically to `GetOrSetFunc`.
- Signature:

```go
func (c *Cache) GetOrSetFuncLock(ctx context.Context, key any, f Func, duration time.Duration) (result *gvar.Var, err error)
```

- Example: On a miss, `f` runs inside the write lock; once cached, subsequent calls return the existing value without running `f`.

```go
func ExampleCache_GetOrSetFuncLock() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // Cache miss: executes loader inside the write mutex lock and stores result
    v1, _ := c.GetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (value any, err error) {
        return "v1", nil
    }, 0)
    fmt.Println(v1)

    // Cache hit: returns existing value directly without running loader
    v2, _ := c.GetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (value any, err error) {
        return "update v1", nil
    }, 0)
    fmt.Println(v2)

    // Output:
    // v1
    // v1
}
```

### `Contains`

- Description: Checks whether `key` exists in the cache, returning `true` if present and not expired, or `false` otherwise.
- Signature:

```go
func (c *Cache) Contains(ctx context.Context, key any) (bool, error)
```

- Example:

```go
func ExampleCache_Contains() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k", "v", 0)

    exist1, _ := c.Contains(ctx, "k")
    fmt.Println(exist1)

    exist2, _ := c.Contains(ctx, "k1")
    fmt.Println(exist2)

    // Output:
    // true
    // false
}
```

### `GetExpire`

- Description: Retrieves and returns the remaining expiration duration of `key`. Returns `-1` if `key` does not exist; per the `Adapter` contract, returns `0` if `key` does not expire (note: `AdapterRedis` returns `0` for non-expiring keys, while `AdapterMemory` internally uses a far-future timestamp for non-expiring entries).
- Signature:

```go
func (c *Cache) GetExpire(ctx context.Context, key any) (time.Duration, error)
```

- Example:

```go
func ExampleCache_GetExpire() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // Set cache with a 10-second expiration
    _ = c.Set(ctx, "k", "v", 10*time.Second)

    expire, _ := c.GetExpire(ctx, "k")
    fmt.Println(expire)

    // May Output:
    // 10s
}
```

### `Size`

- Description: Returns the number of non-expired items in the cache. Note that in `AdapterRedis`, `Size` calls `DBSIZE` and returns the key count of the entire Redis DB.
- Signature:

```go
func (c *Cache) Size(ctx context.Context) (size int, err error)
```

- Example:

```go
func ExampleCache_Size() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // Add 10 non-expiring elements
    for i := 0; i < 10; i++ {
        _ = c.Set(ctx, i, i, 0)
    }

    n, _ := c.Size(ctx)
    fmt.Println(n)

    // Output:
    // 10
}
```

### `Data`

- Description: Returns a copy of all non-expired key-value pairs in the cache as `map[any]any`. Note that in `AdapterRedis`, this method calls `KEYS *` and `MGET` under the hood and should be avoided in production.
- Signature:

```go
func (c *Cache) Data(ctx context.Context) (data map[any]any, err error)
```

- Example:

```go
func ExampleCache_Data() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1"}, 0)

    data, _ := c.Data(ctx)
    fmt.Println(data)

    // Output:
    // map[k1:v1]
}
```

### `Keys`

- Description: Returns all non-expired keys in the cache as a `[]any` slice. Note that in `AdapterRedis`, this method calls `KEYS *` and should be avoided in production.
- Signature:

```go
func (c *Cache) Keys(ctx context.Context) (keys []any, err error)
```

- Example:

```go
func ExampleCache_Keys() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1"}, 0)

    keys, _ := c.Keys(ctx)
    fmt.Println(keys)

    // Output:
    // [k1]
}
```

### `KeyStrings`

- Description: Returns all non-expired keys in the cache as a `[]string` slice.
- Signature:

```go
func (c *Cache) KeyStrings(ctx context.Context) ([]string, error)
```

- Example:

```go
func ExampleCache_KeyStrings() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2"}, 0)

    keys, _ := c.KeyStrings(ctx)
    fmt.Println(keys)

    // May Output:
    // [k1 k2]
}
```

### `Values`

- Description: Returns all non-expired values in the cache as a `[]any` slice. Note that in `AdapterRedis`, this method calls `KEYS *` and `MGET` and should be avoided in production.
- Signature:

```go
func (c *Cache) Values(ctx context.Context) (values []any, err error)
```

- Example:

```go
func ExampleCache_Values() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", g.Map{"k1": "v1", "k2": "v2"}, 0)

    values, _ := c.Values(ctx)
    fmt.Println(values)

    // May Output:
    // [map[k1:v1 k2:v2]]
}
```

## Deletion and Lifecycle Methods

### `Remove`

- Description: Deletes one or more keys from the cache and returns the value of the last deleted item (`*gvar.Var`).
- Signature:

```go
func (c *Cache) Remove(ctx context.Context, keys ...any) (lastValue *gvar.Var, err error)
```

- Example:

```go
func ExampleCache_Remove() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2"}, 0)

    removed, _ := c.Remove(ctx, "k1")
    fmt.Println(removed)

    data, _ := c.Data(ctx)
    fmt.Println(data)

    // Output:
    // v1
    // map[k2:v2]
}
```

### `Removes`

- Description: Deletes multiple keys given as a `[]any` slice from the cache.
- Signature:

```go
func (c *Cache) Removes(ctx context.Context, keys []any) error
```

- Example:

```go
func ExampleCache_Removes() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2", "k3": "v3", "k4": "v4"}, 0)

    _ = c.Removes(ctx, g.Slice{"k1", "k2", "k3"})

    data, _ := c.Data(ctx)
    fmt.Println(data)

    // Output:
    // map[k4:v4]
}
```

### `Clear`

- Description: Clears all data from the cache. Use with caution—in `AdapterRedis`, this runs `FLUSHDB` and wipes the entire Redis DB.
- Signature:

```go
func (c *Cache) Clear(ctx context.Context) error
```

- Example:

```go
func ExampleCache_Clear() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2", "k3": "v3", "k4": "v4"}, 0)

    _ = c.Clear(ctx)

    data, _ := c.Data(ctx)
    fmt.Println(data)

    // Output:
    // map[]
}
```

### `Close`

- Description: Closes the cache to release background resources. For the default `AdapterMemory`, `Close` only marks the cache as closed and stops its background expiration-cleanup timer (`gtimer`) so an unreferenced cache object can be garbage-collected—it does **not** clear data already stored in memory. For `AdapterRedis`, `Close` is a no-op and does not close the underlying `*gredis.Redis` client.
- Signature:

```go
func (c *Cache) Close(ctx context.Context) error
```

- Example: Calling `Close` stops the background timer without wiping existing in-memory entries.

```go
func ExampleCache_Close() {
    ctx := gctx.New()
    c := gcache.New()

    _ = c.Set(ctx, "k1", "v", 0)
    data1, _ := c.Get(ctx, "k1")
    fmt.Println(data1)

    // Stop the background expiration cleanup timer (existing in-memory data is not cleared)
    _ = c.Close(ctx)

    data2, _ := c.Get(ctx, "k1")
    fmt.Println(data2)

    // Output:
    // v
    // v
}
```

## `Must*` Shortcut Methods

The following `Must*` methods behave identically to their counterparts above, except they call `panic(err)` instead of returning an `error`.

### `MustGet`

- Description: Acts like `Get`, retrieving and returning the associated value for `key` (returns `nil` if `key` does not exist, its value is `nil`, or it has expired; storing zero values like `0` does not return `nil`), and panics if any error occurs.
- Signature:

```go
func (c *Cache) MustGet(ctx context.Context, key any) *gvar.Var
```

- Example:

```go
func ExampleCache_MustGet() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", "v1", 0)
    _ = c.Set(ctx, "kZero", 0, 0)

    fmt.Println(c.MustGet(ctx, "k1"))
    fmt.Println(c.MustGet(ctx, "kZero").Int())
    fmt.Println(c.MustGet(ctx, "k2").Val())

    // Output:
    // v1
    // 0
    // <nil>
}
```

### `MustGetOrSet`

- Description: Acts like `GetOrSet`, but panics if any error occurs.
- Signature:

```go
func (c *Cache) MustGetOrSet(ctx context.Context, key any, value any, duration time.Duration) *gvar.Var
```

- Example:

```go
func ExampleCache_MustGetOrSet() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    k1 := c.MustGetOrSet(ctx, "k1", "v1", 0)
    fmt.Println(k1)

    k2 := c.MustGetOrSet(ctx, "k1", "v2", 0)
    fmt.Println(k2)

    // Output:
    // v1
    // v1
}
```

### `MustGetOrSetFunc`

- Description: Acts like `GetOrSetFunc` (executes loader `f` outside the cache lock), but panics if any error occurs.
- Signature:

```go
func (c *Cache) MustGetOrSetFunc(ctx context.Context, key any, f Func, duration time.Duration) *gvar.Var
```

- Example:

```go
func ExampleCache_MustGetOrSetFunc() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    c.MustGetOrSetFunc(ctx, 1, func(ctx context.Context) (any, error) {
        return 111, nil
    }, 10*time.Second)
    fmt.Println(c.MustGet(ctx, 1))

    c.MustGetOrSetFunc(ctx, 2, func(ctx context.Context) (any, error) {
        return nil, nil
    }, 10*time.Second)
    fmt.Println(c.MustGet(ctx, 2).Val())

    // Output:
    // 111
    // <nil>
}
```

### `MustGetOrSetFuncLock`

- Description: Acts like `GetOrSetFuncLock`, panicking if any error occurs. Unlike `MustGetOrSetFunc`, under `AdapterMemory` it executes loader `f` **inside the write mutex lock** so concurrent misses for the same key run `f` only once (neither method overwrites an already-existing key).
- Signature:

```go
func (c *Cache) MustGetOrSetFuncLock(ctx context.Context, key any, f Func, duration time.Duration) *gvar.Var
```

- Example:

```go
func ExampleCache_MustGetOrSetFuncLock() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    c.MustGetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (any, error) {
        return "v1", nil
    }, 0)
    fmt.Println(c.MustGet(ctx, "k1"))

    // Key already exists: returns existing value directly without invoking loader
    c.MustGetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (any, error) {
        return "update v1", nil
    }, 0)
    fmt.Println(c.MustGet(ctx, "k1"))

    // Output:
    // v1
    // v1
}
```

### `MustContains`

- Description: Acts like `Contains`, but panics if any error occurs.
- Signature:

```go
func (c *Cache) MustContains(ctx context.Context, key any) bool
```

- Example:

```go
func ExampleCache_MustContains() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k", "v", 0)

    fmt.Println(c.MustContains(ctx, "k"))
    fmt.Println(c.MustContains(ctx, "k1"))

    // Output:
    // true
    // false
}
```

### `MustGetExpire`

- Description: Acts like `GetExpire`, retrieving and returning the remaining expiration duration of `key`, and panics if any error occurs.
- Signature:

```go
func (c *Cache) MustGetExpire(ctx context.Context, key any) time.Duration
```

- Example:

```go
func ExampleCache_MustGetExpire() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // Set cache with a 10-second expiration
    _ = c.Set(ctx, "k", "v", 10*time.Second)

    expire := c.MustGetExpire(ctx, "k")
    fmt.Println(expire)

    // May Output:
    // 10s
}
```

### `MustSize`

- Description: Acts like `Size`, returning the number of non-expired items in the cache, and panics if any error occurs.
- Signature:

```go
func (c *Cache) MustSize(ctx context.Context) int
```

- Example:

```go
func ExampleCache_MustSize() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    for i := 0; i < 10; i++ {
        _ = c.Set(ctx, i, i, 0)
    }

    fmt.Println(c.MustSize(ctx))

    // Output:
    // 10
}
```

### `MustData`

- Description: Acts like `Data`, returning a copy of all non-expired key-value pairs as `map[any]any`, and panics if any error occurs.
- Signature:

```go
func (c *Cache) MustData(ctx context.Context) map[any]any
```

- Example:

```go
func ExampleCache_MustData() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1"}, 0)

    fmt.Println(c.MustData(ctx))

    // Output:
    // map[k1:v1]
}
```

### `MustKeys`

- Description: Acts like `Keys`, returning all non-expired keys as `[]any`, and panics if any error occurs.
- Signature:

```go
func (c *Cache) MustKeys(ctx context.Context) []any
```

- Example:

```go
func ExampleCache_MustKeys() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2"}, 0)

    fmt.Println(c.MustKeys(ctx))

    // May Output:
    // [k1 k2]
}
```

### `MustKeyStrings`

- Description: Acts like `KeyStrings`, returning all non-expired keys as `[]string`, and panics if any error occurs.
- Signature:

```go
func (c *Cache) MustKeyStrings(ctx context.Context) []string
```

- Example:

```go
func ExampleCache_MustKeyStrings() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.SetMap(ctx, g.MapAnyAny{"k1": "v1", "k2": "v2"}, 0)

    fmt.Println(c.MustKeyStrings(ctx))

    // May Output:
    // [k1 k2]
}
```

### `MustValues`

- Description: Acts like `Values`, returning all non-expired values as `[]any`, and panics if any error occurs.
- Signature:

```go
func (c *Cache) MustValues(ctx context.Context) []any
```

- Example:

```go
func ExampleCache_MustValues() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", "v1", 0)

    fmt.Println(c.MustValues(ctx))

    // Output:
    // [v1]
}
```
