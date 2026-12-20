---
title: "缓存管理-方法介绍"
url: "https://goframe.org/docs/core/gcache-funcs"
markdown_url: "https://goframe.org/docs/core/gcache-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 缓存管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架v2.10.6缓存管理组件gcache的所有公开类型、常量、构造函数与方法，包括Func与DurationNoExpire、New/NewWithAdapter与内存及Redis适配器构造、SetIfNotExistFunc/Lock、GetOrSetFunc/Lock写锁语义、Close行为以及全部Must*快捷方法的签名与示例。"
keywords: ["GoFrame", "GoFrame框架", "缓存管理", "gcache", "方法介绍", "Func", "DurationNoExpire", "NewWithAdapter", "NewAdapterMemory", "NewAdapterMemoryLru", "NewAdapterRedis", "SetIfNotExistFunc", "SetIfNotExistFuncLock", "GetOrSetFuncLock", "MustGet", "缓存适配器"]
---

# 缓存管理-方法介绍

:::tip
以下整理了 `gcache` 组件基于 `GoFrame v2.10.6` 的公开类型、常量与常用方法。完整接口与最新代码文档请参考：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache)。

除 `SetAdapter`、`GetAdapter`、`Clear`、`Close` 为 `*gcache.Cache` 实例专属方法外，其余数据操作方法均同时提供对应的包级函数（如 `gcache.Set`、`gcache.Get`、`gcache.MustGet` 等），直接操作懒加载的全局默认缓存实例。
:::

## 类型与常量

### `Func`

- 说明：缓存回源计算回调函数类型，用于 `SetIfNotExistFunc`、`SetIfNotExistFuncLock`、`GetOrSetFunc`、`GetOrSetFuncLock` 等方法。当返回 `value == nil` 或 `err != nil` 时，不会将结果写入缓存。
- 定义：

```go
type Func = func(ctx context.Context) (value any, err error)
```

### `DurationNoExpire`

- 说明：表示缓存键值对永不过期的时长常量，等价于 `time.Duration(0)`。
- 定义：

```go
const DurationNoExpire = time.Duration(0)
```

## 创建与适配器

### `New`

- 说明：创建并返回一个使用默认内存适配器 `AdapterMemory` 的 `*Cache` 对象。可选参数 `lruCap` 用于开启内存缓存的 `LRU` 容量淘汰控制（传入 `lruCap` 时内部使用 `NewAdapterMemoryLru(lruCap[0])`，不传时使用 `NewAdapterMemory()`）。注意 `LRU` 特性仅内存适配器支持。
- 格式：

```go
func New(lruCap ...int) *Cache
```

- 示例：

```go
func ExampleNew() {
    ctx := gctx.New()
    // 创建普通内存缓存对象；传入容量参数（如 gcache.New(100)）可开启 LRU 淘汰
    c := gcache.New()
    defer c.Close(ctx)

    _ = c.Set(ctx, "k1", "v1", gcache.DurationNoExpire)
    fmt.Println(c.MustGet(ctx, "k1"))

    // Output:
    // v1
}
```

### `NewWithAdapter`

- 说明：使用指定的 `Adapter` 实现直接创建并返回一个 `*Cache` 对象。当需要使用自定义适配器或 `Redis` 适配器时，应优先使用此方法，避免先调用 `gcache.New()` 再调用 `SetAdapter` 时多创建一个无用的默认内存适配器及其每秒后台定时器。
- 格式：

```go
func NewWithAdapter(adapter Adapter) *Cache
```

- 示例：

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

- 说明：创建并返回一个不限制容量的内存缓存适配器 `*AdapterMemory`。
- 格式：

```go
func NewAdapterMemory() *AdapterMemory
```

### `NewAdapterMemoryLru`

- 说明：创建并返回一个启用 `LRU` 淘汰控制、最大容量为 `cap` 的内存缓存适配器 `*AdapterMemory`。
- 格式：

```go
func NewAdapterMemoryLru(cap int) *AdapterMemory
```

### `NewAdapterRedis`

- 说明：基于给定的 `*gredis.Redis` 客户端对象，创建并返回一个 `Redis` 缓存适配器 `*AdapterRedis`。详细用法与注意事项请参考 [缓存管理-Redis缓存](https://goframe.org/docs/core/gcache-redis)。
- 格式：

```go
func NewAdapterRedis(redis *gredis.Redis) *AdapterRedis
```

### `SetAdapter`

- 说明：`SetAdapter` 用于更改当前 `*Cache` 对象的底层适配器。请注意，该方法**不是并发安全的**，不应在多个 `goroutine` 中并发调用。若是新建缓存对象并指定适配器，推荐直接使用 `NewWithAdapter`。
- 格式：

```go
func (c *Cache) SetAdapter(adapter Adapter)
```

- 示例：

```go
func ExampleCache_SetAdapter() {
    ctx := gctx.New()
    c := gcache.New()
    // 替换为新的内存适配器（实际场景常用于替换为 Redis 或自定义适配器）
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

- 说明：`GetAdapter` 返回当前 `*Cache` 对象正在使用的底层 `Adapter` 接口实现。
- 格式：

```go
func (c *Cache) GetAdapter() Adapter
```

- 示例：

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

## 写入与更新方法

### `Set`

- 说明：使用 `key`-`value` 键值对设置缓存，键名与键值均可为任意类型（`any`），并在 `duration` 后过期。`duration == 0`（即 `gcache.DurationNoExpire`）表示永不过期；`duration < 0` 或 `value == nil` 时在适配器规范下表示立即过期/删除对应键。
- 格式：

```go
func (c *Cache) Set(ctx context.Context, key any, value any, duration time.Duration) error
```

- 示例：将切片设置到键名 `k1` 的缓存中。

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

- 说明：批量设置键值对缓存，输入参数类型为 `map[any]any`，统一在 `duration` 后过期。
- 格式：

```go
func (c *Cache) SetMap(ctx context.Context, data map[any]any, duration time.Duration) error
```

- 示例：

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

- 说明：当指定 `key` 在缓存中不存在时写入 `value` 并返回 `true`；如果 `key` 已存在则什么都不做并返回 `false`（不会覆盖或删除已存在的键）。
- 格式：

```go
func (c *Cache) SetIfNotExist(ctx context.Context, key any, value any, duration time.Duration) (ok bool, err error)
```

- 示例：通过 `SetIfNotExist` 判断不存在时写入，并演示过期后键自动失效。

```go
func ExampleCache_SetIfNotExist() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // 当键名不存在时写入，设置过期时间为 1000 毫秒
    ok1, err := c.SetIfNotExist(ctx, "k1", "v1", 1000*time.Millisecond)
    fmt.Println(ok1, err)

    // 当键名已存在时不做任何修改并返回 false
    ok2, err := c.SetIfNotExist(ctx, "k1", "v2", 1000*time.Millisecond)
    fmt.Println(ok2, err)

    // 打印当前的键名列表
    keys1, _ := c.Keys(ctx)
    fmt.Println(keys1)

    // 等待超过 1 秒，让 k1 自动过期
    time.Sleep(1200 * time.Millisecond)

    // 再次打印键名列表，k1 已过期，返回空切片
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

- 说明：当指定 `key` 在缓存中不存在时，执行回源函数 `f`，将其结果写入缓存并返回 `true`；如果 `key` 已存在则什么都不做并返回 `false`。注意函数 `f` 在写锁**外**执行。
- 格式：

```go
func (c *Cache) SetIfNotExistFunc(ctx context.Context, key any, f Func, duration time.Duration) (ok bool, err error)
```

- 示例：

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

- 说明：功能与 `SetIfNotExistFunc` 类似，当 `key` 不存在时执行回源函数 `f` 并写入缓存。两者在内存适配器 `AdapterMemory` 中的区别在于：`SetIfNotExistFuncLock` 在**写互斥锁内**执行函数 `f`，可保证高并发场景下对同一个不存在的 `key` 只执行一次 `f`（若 `f` 返回 `nil` 或 `error`，则不会写入缓存）。注意在 `AdapterRedis` 中不提供分布式锁。
- 格式：

```go
func (c *Cache) SetIfNotExistFuncLock(ctx context.Context, key any, f Func, duration time.Duration) (ok bool, err error)
```

- 示例：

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

- 说明：`Update` 更新已存在 `key` 对应的键值，但**不更改其原有过期时间**，并返回更新前的旧值 `oldValue` 与是否存在标志 `exist`。如果缓存中不存在 `key`，则什么都不做，`exist` 返回 `false`。
- 格式：

```go
func (c *Cache) Update(ctx context.Context, key any, value any) (oldValue *gvar.Var, exist bool, err error)
```

- 示例：通过 `SetMap` 添加多个缓存，通过 `Update` 修改指定 `key` 的值。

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

- 说明：`UpdateExpire` 更新已存在 `key` 的过期时间，并返回旧的剩余过期时间 `oldDuration`。如果缓存中不存在 `key`，则什么都不做并返回 `-1`；如果 `duration < 0`，则使该键立即过期/删除。
- 格式：

```go
func (c *Cache) UpdateExpire(ctx context.Context, key any, duration time.Duration) (oldDuration time.Duration, err error)
```

- 示例：通过 `UpdateExpire` 更新 `key` 的过期时间并打印查看。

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

## 查询与遍历方法

### `Get`

- 说明：`Get` 检索并返回给定 `key` 关联的缓存值。如果 `key` 不存在、其值为 `nil` 或已过期，则返回 `nil`（或其 `IsNil()` 为 `true`；注意存入 `0`、空字符串 `""` 等非 `nil` 零值不会返回 `nil`）。如果仅需判断 `key` 是否存在，建议使用 `Contains`。
- 格式：

```go
func (c *Cache) Get(ctx context.Context, key any) (*gvar.Var, error)
```

- 示例：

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

- 说明：检索并返回 `key` 对应的缓存值；如果 `key` 不存在，则先将 `key`-`value` 写入缓存（过期时间为 `duration`）再返回该值。若 `key` 已存在则直接返回已有值，不会覆盖。
- 格式：

```go
func (c *Cache) GetOrSet(ctx context.Context, key any, value any, duration time.Duration) (result *gvar.Var, err error)
```

- 示例：

```go
func ExampleCache_GetOrSet() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    data1, _ := c.GetOrSet(ctx, "k", "v", 10*time.Second)
    fmt.Println(data1)

    // 键已存在时直接返回旧值，不会覆盖
    data2, _ := c.GetOrSet(ctx, "k", "v2", 10*time.Second)
    fmt.Println(data2)

    // Output:
    // v
    // v
}
```

### `GetOrSetFunc`

- 说明：检索并返回 `key` 对应的缓存值；如果 `key` 不存在，则执行回源函数 `f`，当 `f` 返回非 `nil` 值且无错误时将其写入缓存并返回；如果 `key` 已存在，则直接返回已有缓存值（不执行 `f`，也不会覆盖）。注意 `GetOrSetFunc` 在缓存**锁外**执行 `f`，支持在 `f` 内部嵌套调用，但在高并发未命中时 `f` 可能会被执行多次。
- 格式：

```go
func (c *Cache) GetOrSetFunc(ctx context.Context, key any, f Func, duration time.Duration) (result *gvar.Var, err error)
```

- 示例：`k1` 写入回源函数返回值，`k2` 的回源函数返回 `nil` 时不会写入缓存。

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

    // 回源函数返回 nil 时不会写入缓存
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

- 说明：与 `GetOrSetFunc` 类似，在 `key` 不存在时执行回源函数 `f` 并缓存其非 `nil` 结果，若 `key` 已存在则直接返回现有值而不覆盖。两者的核心区别在于：在内存适配器 `AdapterMemory` 中，`GetOrSetFuncLock` 在**写互斥锁内**执行回源函数 `f`，从而保证高并发下对同一个不存在的 `key` 只执行一次 `f`（而 `GetOrSetFunc` 在锁外执行 `f`）。注意在 `AdapterRedis` 中未加分布式锁，其行为与 `GetOrSetFunc` 一致。
- 格式：

```go
func (c *Cache) GetOrSetFuncLock(ctx context.Context, key any, f Func, duration time.Duration) (result *gvar.Var, err error)
```

- 示例：并发调用 `GetOrSetFuncLock` 时，写互斥锁保证回源函数只执行一次，后续调用直接返回已缓存的值。

```go
func ExampleCache_GetOrSetFuncLock() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // 首次未命中：在写互斥锁内执行回源函数并写入缓存
    v1, _ := c.GetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (value any, err error) {
        return "v1", nil
    }, 0)
    fmt.Println(v1)

    // 键已存在：直接返回已有值，不会执行回源函数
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

- 说明：检查缓存中是否存在指定的 `key`，存在返回 `true`，否则返回 `false`。
- 格式：

```go
func (c *Cache) Contains(ctx context.Context, key any) (bool, error)
```

- 示例：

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

- 说明：`GetExpire` 检索并返回缓存中 `key` 的剩余过期时间。若 `key` 不存在，返回 `-1`；按 `Adapter` 接口约定，若 `key` 永不过期则返回 `0`（注：`AdapterRedis` 对无过期键返回 `0`，`AdapterMemory` 内部以极大过期时间戳表示永不过期）。
- 格式：

```go
func (c *Cache) GetExpire(ctx context.Context, key any) (time.Duration, error)
```

- 示例：

```go
func ExampleCache_GetExpire() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // 设置缓存，过期时间为 10 秒
    _ = c.Set(ctx, "k", "v", 10*time.Second)

    expire, _ := c.GetExpire(ctx, "k")
    fmt.Println(expire)

    // May Output:
    // 10s
}
```

### `Size`

- 说明：`Size` 返回缓存中的未过期条目数量。注意在 `AdapterRedis` 中底层调用 `DBSIZE`，返回的是整个 `Redis DB` 的键总数。
- 格式：

```go
func (c *Cache) Size(ctx context.Context) (size int, err error)
```

- 示例：

```go
func ExampleCache_Size() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // 写入 10 个不过期元素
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

- 说明：`Data` 以 `map[any]any` 类型返回缓存中所有未过期键值对的拷贝。注意在 `AdapterRedis` 中该方法底层调用 `KEYS *` 与 `MGET`，生产环境应避免调用。
- 格式：

```go
func (c *Cache) Data(ctx context.Context) (data map[any]any, err error)
```

- 示例：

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

- 说明：`Keys` 以 `[]any` 切片形式返回缓存中所有未过期的键名。注意在 `AdapterRedis` 中该方法底层调用 `KEYS *`，生产环境应避免调用。
- 格式：

```go
func (c *Cache) Keys(ctx context.Context) (keys []any, err error)
```

- 示例：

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

- 说明：`KeyStrings` 以 `[]string` 字符串切片形式返回缓存中所有未过期的键名。
- 格式：

```go
func (c *Cache) KeyStrings(ctx context.Context) ([]string, error)
```

- 示例：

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

- 说明：`Values` 以 `[]any` 切片形式返回缓存中所有未过期的键值。注意在 `AdapterRedis` 中该方法底层调用 `KEYS *` 与 `MGET`，生产环境应避免调用。
- 格式：

```go
func (c *Cache) Values(ctx context.Context) (values []any, err error)
```

- 示例：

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

## 删除与生命周期方法

### `Remove`

- 说明：`Remove` 从缓存中删除一个或多个键，并返回最后一个被删除键对应的值（`*gvar.Var`）。
- 格式：

```go
func (c *Cache) Remove(ctx context.Context, keys ...any) (lastValue *gvar.Var, err error)
```

- 示例：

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

- 说明：`Removes` 接收键名切片 `[]any`，批量从缓存中删除多个键。
- 格式：

```go
func (c *Cache) Removes(ctx context.Context, keys []any) error
```

- 示例：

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

- 说明：`Clear` 清除缓存中的所有数据。该方法为敏感操作，请谨慎使用（尤其是 `AdapterRedis` 底层执行 `FLUSHDB` 会清空整个 `Redis DB`）。
- 格式：

```go
func (c *Cache) Clear(ctx context.Context) error
```

- 示例：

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

- 说明：关闭缓存对象以便释放后台资源。对于默认的内存适配器 `AdapterMemory`，`Close` 仅标记缓存已关闭并停止其后台的过期清理定时任务（`gtimer`），从而让不再被引用的缓存对象能够被 `GC` 回收，**不会清空内存中已存储的数据**；对于 `AdapterRedis`，`Close` 为空操作，不会关闭底层的 `*gredis.Redis` 客户端。
- 格式：

```go
func (c *Cache) Close(ctx context.Context) error
```

- 示例：调用 `Close` 停止后台过期清理定时器，已有内存数据仍可读直到对象不再被引用后由 `GC` 回收。

```go
func ExampleCache_Close() {
    ctx := gctx.New()
    c := gcache.New()

    _ = c.Set(ctx, "k1", "v", 0)
    data1, _ := c.Get(ctx, "k1")
    fmt.Println(data1)

    // 停止后台过期清理定时任务（不清空已有内存数据）
    _ = c.Close(ctx)

    data2, _ := c.Get(ctx, "k1")
    fmt.Println(data2)

    // Output:
    // v
    // v
}
```

## `Must*` 快捷方法

以下 `Must*` 方法与对应的常规方法行为一致，但在发生错误时直接调用 `panic(err)` 而不是返回 `error`。

### `MustGet`

- 说明：与 `Get` 行为一致，检索并返回给定 `key` 关联的缓存值。如果 `key` 不存在、其值为 `nil` 或已过期，则返回 `nil`（存入 `0` 等零值不会返回 `nil`）；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustGet(ctx context.Context, key any) *gvar.Var
```

- 示例：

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

- 说明：与 `GetOrSet` 行为一致；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustGetOrSet(ctx context.Context, key any, value any, duration time.Duration) *gvar.Var
```

- 示例：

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

- 说明：与 `GetOrSetFunc` 行为一致（在锁外执行回源函数 `f`）；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustGetOrSetFunc(ctx context.Context, key any, f Func, duration time.Duration) *gvar.Var
```

- 示例：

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

- 说明：与 `GetOrSetFuncLock` 行为一致。与 `MustGetOrSetFunc` 的区别在于，在内存适配器 `AdapterMemory` 下，`MustGetOrSetFuncLock` 在**写互斥锁内**执行回源函数 `f`，保证高并发下对同一未命中键仅执行一次 `f`（若 `key` 已存在则两者均直接返回已有缓存值、不会覆盖）。如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustGetOrSetFuncLock(ctx context.Context, key any, f Func, duration time.Duration) *gvar.Var
```

- 示例：

```go
func ExampleCache_MustGetOrSetFuncLock() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    c.MustGetOrSetFuncLock(ctx, "k1", func(ctx context.Context) (any, error) {
        return "v1", nil
    }, 0)
    fmt.Println(c.MustGet(ctx, "k1"))

    // 键已存在，直接返回已有值，不执行回源函数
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

- 说明：与 `Contains` 行为一致；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustContains(ctx context.Context, key any) bool
```

- 示例：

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

- 说明：与 `GetExpire` 行为一致，检索并返回缓存中 `key` 的剩余过期时间；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustGetExpire(ctx context.Context, key any) time.Duration
```

- 示例：

```go
func ExampleCache_MustGetExpire() {
    ctx := gctx.New()
    c := gcache.New()
    defer c.Close(ctx)

    // 设置缓存，过期时间为 10 秒
    _ = c.Set(ctx, "k", "v", 10*time.Second)

    expire := c.MustGetExpire(ctx, "k")
    fmt.Println(expire)

    // May Output:
    // 10s
}
```

### `MustSize`

- 说明：与 `Size` 行为一致，返回缓存中的未过期项数；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustSize(ctx context.Context) int
```

- 示例：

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

- 说明：与 `Data` 行为一致，以 `map[any]any` 返回所有未过期键值对的拷贝；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustData(ctx context.Context) map[any]any
```

- 示例：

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

- 说明：与 `Keys` 行为一致，以 `[]any` 切片返回所有未过期的键名；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustKeys(ctx context.Context) []any
```

- 示例：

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

- 说明：与 `KeyStrings` 行为一致，以 `[]string` 字符串切片返回所有未过期的键名；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustKeyStrings(ctx context.Context) []string
```

- 示例：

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

- 说明：与 `Values` 行为一致，以 `[]any` 切片返回所有未过期的键值；如果发生错误则 `panic(err)`。
- 格式：

```go
func (c *Cache) MustValues(ctx context.Context) []any
```

- 示例：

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
