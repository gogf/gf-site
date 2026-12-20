---
title: "缓存管理-接口设计"
url: "https://goframe.org/docs/core/gcache-interface"
markdown_url: "https://goframe.org/docs/core/gcache-interface.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 缓存管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架缓存管理组件gcache的接口化设计，完整列出Adapter接口的全部方法签名及Func回调类型定义。重点说明如何通过NewWithAdapter构造函数避免默认内存适配器后台定时器残留，以及如何使用SetAdapter与GetAdapter注册和获取底层缓存适配器实现。"
keywords: ["GoFrame", "GoFrame框架", "缓存管理", "接口设计", "Adapter接口", "gcache", "缓存接口", "自定义实现", "NewWithAdapter", "SetAdapter", "GetAdapter", "AdapterMemory", "AdapterRedis", "并发安全", "缓存扩展", "GoFrame缓存"]
---

# 缓存管理-接口设计

缓存组件采用了接口化设计，提供了 `Adapter` 接口，任何实现了 `Adapter` 接口的对象均可接入 `gcache.Cache` 管理对象中，使开发者能够灵活地自定义和扩展缓存实现（例如内存缓存、`Redis` 缓存或其他第三方存储）。

## 接口定义

完整代码文档请参考：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache#Adapter](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache#Adapter)

`Func` 回调类型与 `Adapter` 接口定义如下（`os/gcache/gcache.go`、`os/gcache/gcache_adapter.go`）：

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
- `Adapter` 接口的实现者需要自行保证上述所有方法的并发安全性。
- `Remove` 方法支持同时删除一个或多个键，返回值 `lastValue` 为最后一个被删除键的值，类型为 `*gvar.Var`。
:::

## 通过适配器创建缓存对象

在初始化自定义缓存适配器或 `Redis` 缓存对象时，推荐使用 `gcache.NewWithAdapter` 直接创建 `*gcache.Cache` 对象：

```go
// NewWithAdapter creates and returns a Cache object with given Adapter implements.
func NewWithAdapter(adapter Adapter) *Cache
```

:::tip
如果先调用 `gcache.New()` 再调用 `SetAdapter(adapter)` 替换适配器，`gcache.New()` 默认创建的 `AdapterMemory` 在构造时已经向全局 `gtimer` 注册了一个每秒执行的后台单例定时任务（`syncEventAndClearExpired`），被替换后该闲置定时任务仍会继续存在（除非显式对旧适配器调用 `Close`）。

因此，对于使用自定义适配器或 `AdapterRedis` 的新建缓存对象，应优先使用 `gcache.NewWithAdapter(adapter)`，避免产生多余的默认内存适配器与后台定时器开销。
:::

具体使用示例请参考 [缓存管理-Redis缓存](https://goframe.org/docs/core/gcache-redis) 章节。

## 注册接口实现

对于已经存在的 `*gcache.Cache` 对象（例如替换 `ORM` 内置缓存对象 `g.DB().GetCache()` 的底层适配器），可以通过 `SetAdapter` 方法将实现的 `adapter` 应用到对应的 `Cache` 对象上：

```go
// SetAdapter changes the adapter for this cache.
// Be very note that, this setting function is not concurrent-safe, which means you should not call
// this setting function concurrently in multiple goroutines.
func (c *Cache) SetAdapter(adapter Adapter)
```

:::warning
`SetAdapter` 方法**不是并发安全的**，仅应在程序启动初始化阶段调用，不应在多个 `goroutine` 中并发调用。
:::

具体示例请参考 [缓存管理-Redis缓存](https://goframe.org/docs/core/gcache-redis) 章节。

## 获取接口实现

通过 `GetAdapter` 方法可以获取当前 `Cache` 对象注册的底层 `Adapter` 接口实现对象：

```go
// GetAdapter returns the adapter that is set in current Cache.
func (c *Cache) GetAdapter() Adapter
```

具体示例请参考 [缓存管理-Redis缓存](https://goframe.org/docs/core/gcache-redis) 章节。
