---
title: "缓存管理-内存缓存"
url: "https://goframe.org/docs/core/gcache-memory"
markdown_url: "https://goframe.org/docs/core/gcache-memory.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 缓存管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架高速内存缓存组件gcache的默认适配器AdapterMemory，涵盖基本读写、过期控制与后台异步清理机制、GetOrSetFunc与GetOrSetFuncLock并发控制，以及基于同步立即淘汰与未命中不污染链表的LRU缓存淘汰控制原理与示例。"
keywords: ["GoFrame", "GoFrame框架", "缓存管理", "内存缓存", "AdapterMemory", "高效缓存", "gcache", "Go语言", "性能优化", "LRU淘汰", "同步淘汰", "并发控制", "GetOrSetFuncLock", "过期清理", "缓存穿透", "纳秒级缓存"]
---

# 缓存管理-内存缓存

缓存组件默认提供了一个高速的内存缓存适配器 `AdapterMemory`，操作效率非常高效，`CPU` 性能损耗在 `ns` 纳秒级别。

## 使用示例

### 基本使用

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    // 创建一个缓存对象，
    // 当然也可以便捷地直接使用 gcache 包方法
    var (
        ctx   = gctx.New()
        cache = gcache.New()
    )

    // 设置缓存，不过期（0 等价于 gcache.DurationNoExpire）
    err := cache.Set(ctx, "k1", "v1", 0)
    if err != nil {
        panic(err)
    }

    // 获取缓存值
    value, err := cache.Get(ctx, "k1")
    if err != nil {
        panic(err)
    }
    fmt.Println(value)

    // 获取缓存大小
    size, err := cache.Size(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(size)

    // 缓存中是否存在指定键名
    b, err := cache.Contains(ctx, "k1")
    if err != nil {
        panic(err)
    }
    fmt.Println(b)

    // 删除并返回被删除的键值
    removedValue, err := cache.Remove(ctx, "k1")
    if err != nil {
        panic(err)
    }
    fmt.Println(removedValue)

    // 关闭缓存对象，停止后台过期清理定时器以便 GC 回收资源
    if err = cache.Close(ctx); err != nil {
        panic(err)
    }
}
```

执行后，输出结果为：

```text
v1
1
true
v1
```

### 过期控制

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
    // 当键名不存在时写入，设置过期时间 1000 毫秒
    _, err := gcache.SetIfNotExist(ctx, "k1", "v1", time.Second)
    if err != nil {
        panic(err)
    }

    // 打印当前的键名列表
    keys, err := gcache.Keys(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(keys)

    // 打印当前的键值列表
    values, err := gcache.Values(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(values)

    // 获取指定键值，如果不存在时写入，并返回键值
    value, err := gcache.GetOrSet(ctx, "k2", "v2", 0)
    if err != nil {
        panic(err)
    }
    fmt.Println(value)

    // 打印当前的键值对
    data1, err := gcache.Data(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(data1)

    // 等待超过 1 秒，以便 k1:v1 自动过期
    time.Sleep(1200 * time.Millisecond)

    // 再次打印当前的键值对，发现 k1:v1 已经过期，只剩下 k2:v2
    data2, err := gcache.Data(ctx)
    if err != nil {
        panic(err)
    }
    fmt.Println(data2)
}
```

执行后，输出结果为：

```text
[k1]
[v1]
v2
map[k1:v1 k2:v2]
map[k2:v2]
```

:::note
在 `AdapterMemory` 中，`Get`、`Contains`、`Size`、`Data`、`Keys`、`Values` 等读取方法均会实时检查条目的过期时间戳，因此一旦超过 `TTL` 立即不可见；同时，内部每秒触发一次的后台定时任务（`syncEventAndClearExpired`）负责异步同步键的过期集合，并定期批量清理已到期键以回收内存。
:::

### `GetOrSetFunc*`

`GetOrSetFunc` 获取一个缓存值，当缓存不存在时执行指定的回源函数 `f gcache.Func`（即 `func(ctx context.Context) (value any, err error)`），缓存该 `f` 方法的非 `nil` 结果值并返回。

需要注意的是，`GetOrSetFunc` 的参数 `f` 是在缓存的 **锁机制外执行**，因此在 `f` 内部也可以嵌套调用 `GetOrSetFunc`；但如果 `f` 的执行比较耗时，高并发时容易出现 `f` 被多次执行的情况（最终只有最先写入的结果生效，其余并发计算结果被丢弃）。而 `GetOrSetFuncLock` 的参数 `f` 是在缓存的 **写互斥锁内执行**，可以保证当缓存项不存在时并发请求下只会执行一次 `f`，但缓存写锁的持有时间也会随 `f` 方法的执行耗时而延长。

我们来看一个示例：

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

执行后，终端输出（序号具有随机性，但只会输出一条信息）：

```text
9 entered
```

可以看到，多个 `goroutine` 同时调用 `GetOrSetFuncLock` 方法时，由于该方法在写锁内执行双检与回源计算，最终只有一个 `goroutine` 的值生成函数被执行，其他 `goroutine` 随后直接拿到已写入的缓存数据返回，不再重复执行回源函数。

### `LRU` 缓存淘汰控制

使用 `gcache.New(lruCap)`（底层调用 `gcache.NewAdapterMemoryLru(lruCap)`）可为内存缓存开启 `LRU`（`Least Recently Used`，最近最少使用）淘汰控制，限制缓存的最大条目数量为 `lruCap`。

`AdapterMemory` 当前的 `LRU` 实现具有以下核心机制：

1. **写入与命中时同步立即淘汰**：调用 `Set`、`SetMap` 写入缓存，或通过 `Get`、`GetExpire`、`Update`、`UpdateExpire` 命中已有缓存（以及 `GetOrSet*` / `SetIfNotExist*` 命中或实际写入缓存）时，会通过内部的 `handleLruKey` -> `lru.SaveAndEvict` **同步更新** `LRU` 链表顺序；一旦缓存条目数超过容量上限 `lruCap`，会**立即淘汰**最久未使用的旧键，无需等待后台定时器。
2. **未命中查询不污染 `LRU`**：对于不存在或已过期的键，调用 `Get`，或调用 `GetOrSetFunc`、`GetOrSetFuncLock`、`SetIfNotExistFunc`、`SetIfNotExistFuncLock` 且回源函数返回 `nil` 或 `error`（未实际写入缓存）时，该键**不会**进入 `LRU` 链表，不会占用 `LRU` 名额或误淘汰已缓存的热点条目。
3. **后台 1 秒定时器的职责**：`AdapterMemory` 内部的后台 1 秒定时任务（`syncEventAndClearExpired`）仅负责异步同步键的过期集合，以及自动清理 `TTL` 到期的键（同时从 `LRU` 链表中移除已到期键），不负责 `LRU` 容量淘汰。

来看一个完整示例：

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
        cache = gcache.New(2) // 设置 LRU 容量上限为 2
    )
    defer cache.Close(ctx)

    // 依次写入 0..9，写入时同步触发 LRU 淘汰，循环结束后立即仅保留最新的 8 和 9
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

    // 键 1 已被同步淘汰，未命中返回 nil，且不会进入 LRU 链表
    v1, err := cache.Get(ctx, 1)
    if err != nil {
        panic(err)
    }
    fmt.Println("get evicted key 1:", v1.Val())

    // GetOrSetFunc 回源返回 nil 时不会写入缓存，也不会误淘汰已有的键 8 和 9
    vMiss, err := cache.GetOrSetFunc(ctx, "miss", func(ctx context.Context) (any, error) {
        return nil, nil
    }, 0)
    if err != nil {
        panic(err)
    }
    fmt.Println("getOrSetFunc nil:", vMiss.Val())

    // 命中读取键 8，将键 8 提升为最近使用（此时 LRU 顺序：8 最新，9 次之）
    v8, err := cache.Get(ctx, 8)
    if err != nil {
        panic(err)
    }
    fmt.Println("get key 8:", v8)

    // 写入新键 10，立即淘汰最久未使用的键 9，保留 8 和 10
    if err = cache.Set(ctx, 10, 10, 0); err != nil {
        panic(err)
    }
    fmt.Println("contains 8:", cache.MustContains(ctx, 8))
    fmt.Println("contains 9:", cache.MustContains(ctx, 9))
    fmt.Println("contains 10:", cache.MustContains(ctx, 10))
    fmt.Println("final size:", cache.MustSize(ctx))
}
```

执行后，输出结果为：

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

## 性能测试

### 测试环境

```text
CPU: Intel(R) Core(TM) i5-4460  CPU @ 3.20GHz
MEM: 8GB
SYS: Ubuntu 16.04 amd64
```

### 测试结果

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
