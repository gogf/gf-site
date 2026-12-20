---
title: "Caching - Interface"
url: "https://goframe.org/en/docs/core/gcache-interface"
markdown_url: "https://goframe.org/en/docs/core/gcache-interface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Caching"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to the interface-oriented design of GoFrame gcache component, listing the complete Adapter interface method signatures and Func type definition. Explains why NewWithAdapter is preferred over New plus SetAdapter to avoid unused memory adapter timers, along with SetAdapter and GetAdapter usage."
keywords: ["GoFrame", "GoFrame framework", "cache management", "interface design", "Adapter interface", "gcache", "cache interface", "custom implementation", "NewWithAdapter", "SetAdapter", "GetAdapter", "AdapterMemory", "AdapterRedis", "concurrency safety", "cache extension", "GoFrame cache"]
---

# Caching - Interface

The cache component adopts an interface-oriented design through the `Adapter` interface. Any object implementing `Adapter` can be plugged into a `gcache.Cache` object, allowing developers to flexibly customize and extend caching backends (such as in-memory cache, `Redis`, or other third-party stores).

## Interface Definition

For complete API documentation, see: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache#Adapter](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache#Adapter)

The `Func` callback type and `Adapter` interface are defined as follows (`os/gcache/gcache.go`, `os/gcache/gcache_adapter.go`):

```go
// Func is the cache function that calculates and returns the value.
type Func = func(ctx context.Context) (value any, err error)

// Adapter is the core adapter for cache features implements.
//
// Note that the implementer itself should guarantee the concurrent safety of these functions.
type Adapter interface {
    // Set sets cache with `key`-`value` pair, which is expired after `duration`.
    //
    // It does not expire if `duration` == 0.
    // It deletes the keys of `data` if `duration` < 0 or given `value` is nil.
    Set(ctx context.Context, key any, value any, duration time.Duration) error

    // SetMap batch sets cache with key-value pairs by `data` map, which is expired after `duration`.
    //
    // It does not expire if `duration` == 0.
    // It deletes the keys of `data` if `duration` < 0 or given `value` is nil.
    SetMap(ctx context.Context, data map[any]any, duration time.Duration) error

    // SetIfNotExist sets cache with `key`-`value` pair which is expired after `duration`
    // if `key` does not exist in the cache. It returns true the `key` does not exist in the
    // cache, and it sets `value` successfully to the cache, or else it returns false.
    //
    // It does not expire if `duration` == 0.
    // It deletes the `key` if `duration` < 0 or given `value` is nil.
    SetIfNotExist(ctx context.Context, key any, value any, duration time.Duration) (ok bool, err error)

    // SetIfNotExistFunc sets `key` with result of function `f` and returns true
    // if `key` does not exist in the cache, or else it does nothing and returns false if `key` already exists.
    //
    // The parameter `value` can be type of `func() any`, but it does nothing if its
    // result is nil.
    //
    // It does not expire if `duration` == 0.
    // It deletes the `key` if `duration` < 0 or given `value` is nil.
    SetIfNotExistFunc(ctx context.Context, key any, f Func, duration time.Duration) (ok bool, err error)

    // SetIfNotExistFuncLock sets `key` with result of function `f` and returns true
    // if `key` does not exist in the cache, or else it does nothing and returns false if `key` already exists.
    //
    // It does not expire if `duration` == 0.
    // It deletes the `key` if `duration` < 0 or given `value` is nil.
    //
    // Note that it differs from function `SetIfNotExistFunc` is that the function `f` is executed within
    // writing mutex lock for concurrent safety purpose.
    SetIfNotExistFuncLock(ctx context.Context, key any, f Func, duration time.Duration) (ok bool, err error)

    // Get retrieves and returns the associated value of given `key`.
    // It returns nil if it does not exist, or its value is nil, or it's expired.
    // If you would like to check if the `key` exists in the cache, it's better using function Contains.
    Get(ctx context.Context, key any) (*gvar.Var, error)

    // GetOrSet retrieves and returns the value of `key`, or sets `key`-`value` pair and
    // returns `value` if `key` does not exist in the cache. The key-value pair expires
    // after `duration`.
    //
    // It does not expire if `duration` == 0.
    // It deletes the `key` if `duration` < 0 or given `value` is nil, but it does nothing
    // if `value` is a function and the function result is nil.
    GetOrSet(ctx context.Context, key any, value any, duration time.Duration) (result *gvar.Var, err error)

    // GetOrSetFunc retrieves and returns the value of `key`, or sets `key` with result of
    // function `f` and returns its result if `key` does not exist in the cache. The key-value
    // pair expires after `duration`.
    //
    // It does not expire if `duration` == 0.
    // It deletes the `key` if `duration` < 0 or given `value` is nil, but it does nothing
    // if `value` is a function and the function result is nil.
    GetOrSetFunc(ctx context.Context, key any, f Func, duration time.Duration) (result *gvar.Var, err error)

    // GetOrSetFuncLock retrieves and returns the value of `key`, or sets `key` with result of
    // function `f` and returns its result if `key` does not exist in the cache. The key-value
    // pair expires after `duration`.
    //
    // It does not expire if `duration` == 0.
    // It deletes the `key` if `duration` < 0 or given `value` is nil, but it does nothing
    // if `value` is a function and the function result is nil.
    //
    // Note that it differs from function `GetOrSetFunc` is that the function `f` is executed within
    // writing mutex lock for concurrent safety purpose.
    GetOrSetFuncLock(ctx context.Context, key any, f Func, duration time.Duration) (result *gvar.Var, err error)

    // Contains checks and returns true if `key` exists in the cache, or else returns false.
    Contains(ctx context.Context, key any) (bool, error)

    // Size returns the number of items in the cache.
    Size(ctx context.Context) (size int, err error)

    // Data returns a copy of all key-value pairs in the cache as map type.
    // Note that this function may lead lots of memory usage, you can implement this function
    // if necessary.
    Data(ctx context.Context) (data map[any]any, err error)

    // Keys returns all keys in the cache as slice.
    Keys(ctx context.Context) (keys []any, err error)

    // Values returns all values in the cache as slice.
    Values(ctx context.Context) (values []any, err error)

    // Update updates the value of `key` without changing its expiration and returns the old value.
    // The returned value `exist` is false if the `key` does not exist in the cache.
    //
    // It deletes the `key` if given `value` is nil.
    // It does nothing if `key` does not exist in the cache.
    Update(ctx context.Context, key any, value any) (oldValue *gvar.Var, exist bool, err error)

    // UpdateExpire updates the expiration of `key` and returns the old expiration duration value.
    //
    // It returns -1 and does nothing if the `key` does not exist in the cache.
    // It deletes the `key` if `duration` < 0.
    UpdateExpire(ctx context.Context, key any, duration time.Duration) (oldDuration time.Duration, err error)

    // GetExpire retrieves and returns the expiration of `key` in the cache.
    //
    // Note that,
    // It returns 0 if the `key` does not expire.
    // It returns -1 if the `key` does not exist in the cache.
    GetExpire(ctx context.Context, key any) (time.Duration, error)

    // Remove deletes one or more keys from cache, and returns its value.
    // If multiple keys are given, it returns the value of the last deleted item.
    Remove(ctx context.Context, keys ...any) (lastValue *gvar.Var, err error)

    // Clear clears all data of the cache.
    // Note that this function is sensitive and should be carefully used.
    Clear(ctx context.Context) error

    // Close closes the cache if necessary.
    Close(ctx context.Context) error
}
```

:::note
- The implementer of `Adapter` is responsible for guaranteeing concurrent safety across all methods.
- `Remove` supports deleting one or more keys and returns the value of the last deleted item as `*gvar.Var` together with `error`.
:::

## Creating a Cache Object with an Adapter

When initializing a new `*gcache.Cache` backed by a custom adapter or `Redis`, prefer `gcache.NewWithAdapter`:

```go
// NewWithAdapter creates and returns a Cache object with given Adapter implements.
func NewWithAdapter(adapter Adapter) *Cache
```

:::tip
If you call `gcache.New()` first and then replace its adapter via `SetAdapter(adapter)`, the default `AdapterMemory` constructed by `gcache.New()` has already registered a background 1-second singleton `gtimer` task (`syncEventAndClearExpired`), which remains registered unless `Close` is explicitly called on the replaced adapter.

Therefore, when creating a new `Cache` instance with a custom adapter or `AdapterRedis`, prefer `gcache.NewWithAdapter(adapter)` to avoid unnecessary memory adapter and background timer overhead.
:::

For a complete example, please refer to the [Caching - Redis](https://goframe.org/en/docs/core/gcache-redis) section.

## Registering Interface Implementation

For an existing `*gcache.Cache` instance (for example, replacing the adapter of the built-in ORM cache `g.DB().GetCache()`), use `SetAdapter` to bind the new `adapter`:

```go
// SetAdapter changes the adapter for this cache.
// Be very note that, this setting function is not concurrent-safe, which means you should not call
// this setting function concurrently in multiple goroutines.
func (c *Cache) SetAdapter(adapter Adapter)
```

:::warning
`SetAdapter` is **not concurrent-safe**. Call it only during initialization and never concurrently from multiple goroutines.
:::

For specific examples, please refer to the [Caching - Redis](https://goframe.org/en/docs/core/gcache-redis) section.

## Obtaining Interface Implementation

Use `GetAdapter` to retrieve the currently registered `Adapter` implementation from a `Cache` instance:

```go
// GetAdapter returns the adapter that is set in current Cache.
func (c *Cache) GetAdapter() Adapter
```

For specific examples, please refer to the [Caching - Redis](https://goframe.org/en/docs/core/gcache-redis) section.
