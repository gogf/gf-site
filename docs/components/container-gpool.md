---
title: "对象复用-gpool"
url: "https://goframe.org/docs/components/container-gpool"
markdown_url: "https://goframe.org/docs/components/container-gpool.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 对象复用-gpool"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架并发安全对象复用池container/gpool的核心特性、使用场景、v2.10+泛型对象池TPool[T]及导出函数类型与常用方法，完整说明ttl等于0、小于0与大于0三种过期语义，并对比gpool与标准库sync.Pool的设计差异。"
keywords: ["对象复用", "GoFrame", "GoFrame框架", "gpool", "对象池", "TPool", "NewTPool", "TPoolNewFunc", "TPoolExpireFunc", "TTL", "Put", "Clear", "Size", "并发安全", "sync.Pool", "GC压力", "缓存复用"]
---

# 对象复用-gpool

## 基本介绍

对象复用池（并发安全）。将对象进行缓存复用，支持 `过期时间`、`创建方法` 及 `销毁方法` 定义。

**使用场景**：

任何需要支持定时过期的对象复用场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gpool"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool](https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool)

需要注意几点：

1. `New` / `NewTPool` 的过期时间参数 `ttl` 类型为 `time.Duration`（为保证执行效率，初始化设定后不可在运行期动态修改），支持以下三种明确过期语义：
   - `ttl == 0`：**永不过期**，对象保留在池中直至被 `Get` 取出、`Clear` 清空或池 `Close` 关闭；
   - `ttl < 0`：**使用归还后立即过期销毁**，`Put` 归还的对象不会在下一次 `Get` 时被复用，会在下次 `Get` 扫描或后台每秒巡检时触发 `ExpireFunc` 销毁；
   - `ttl > 0`：**超时过期**，在 `ttl` 时长内可被反复复用，超时后在 `Get` 惰性检查或后台 `gtimer` 每秒巡检时自动清理并触发 `ExpireFunc`。
2. 对象 `创建方法`（传统 `newFunc NewFunc` / 泛型 `newFunc TPoolNewFunc[T]`）返回值包含一个 `error`，当对象创建失败时可由该返回值反馈原因；若传入 `nil`，池为空时调用 `Get()` 将返回错误。
3. 对象 `销毁方法`（传统 `expireFunc ...ExpireFunc` / 泛型 `expireFunc ...TPoolExpireFunc[T]`）为可选参数，用以在对象超时过期、调用 `Clear()` 或池 `Close()` 时，自动调用自定义方法释放资源（如关闭 `net.Conn`、`os.File` 等）。

:::tip
详细使用示例请参考 [对象复用-基本使用](https://goframe.org/docs/components/container-gpool-example)，完整 API 签名与行为说明请参考 [对象复用-方法介绍](https://goframe.org/docs/components/container-gpool-funcs)。
:::

## 泛型支持

:::tip
版本要求：`v2.10.0`
:::

从 `v2.10.0` 版本开始，`gpool` 提供了泛型对象池 `TPool[T]`，提供编译期类型安全的对象池操作。传统对象池 `Pool` 内部直接内嵌 `*TPool[any]`，两者在并发安全与过期机制上完全一致。

### 导出类型与常用方法

`gpool` 导出的泛型回调类型与核心构造/操作方法如下（详见 [对象复用-方法介绍](https://goframe.org/docs/components/container-gpool-funcs)）：

```go
// 泛型对象创建回调函数类型
type TPoolNewFunc[T any] func() (T, error)

// 泛型对象销毁回调函数类型
type TPoolExpireFunc[T any] func(T)

// 泛型对象池构造函数
func NewTPool[T any](ttl time.Duration, newFunc TPoolNewFunc[T], expireFunc ...TPoolExpireFunc[T]) *TPool[T]
```

| 方法签名（`TPool[T]`） | 说明 |
| :--- | :--- |
| `Get() (value T, err error)` | 从池头部获取一个未过期对象；若池为空且定义了 `NewFunc` 则创建并返回新对象，否则返回错误 |
| `Put(value T) error` | 将对象归还到池尾部并按 `TTL` 设置过期时间；若池已关闭则返回错误 |
| `MustPut(value T)` | 与 `Put` 相同，发生错误时直接触发 `panic` |
| `Size() int` | 返回池中当前缓存的对象数量 |
| `Clear()` | 清空池中所有缓存对象（若设置了 `ExpireFunc` 会逐一调用销毁，不会关闭池） |
| `Close()` | 标记关闭对象池，关闭后后台定时任务会销毁池中剩余对象并退出 |

### 基本使用

使用 `NewTPool[T]` 创建泛型对象池：

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

type MyObject struct {
    ID   int
    Name string
}

func main() {
    // 创建对象池，设置 3 秒过期时间
    pool := gpool.NewTPool[*MyObject](
        3*time.Second,
        func() (*MyObject, error) {
            // 对象创建方法
            return &MyObject{ID: 1, Name: "example"}, nil
        },
        func(obj *MyObject) {
            // 对象销毁方法（可选）
            fmt.Printf("Destroying object: %+v\n", obj)
        },
    )
    defer pool.Close()

    // 从池中获取对象
    obj, err := pool.Get()
    if err != nil {
        panic(err)
    }
    fmt.Printf("Got object: %+v\n", obj)

    // 使用完对象后放回池中
    if err = pool.Put(obj); err != nil {
        panic(err)
    }
    fmt.Println("Pool size:", pool.Size())

    // 清空池中对象（触发 ExpireFunc，但不关闭池）
    pool.Clear()
    fmt.Println("Pool size after clear:", pool.Size())
}
```

### 类型安全的优势

泛型版本提供编译时类型检查，避免了类型断言：

```go
// 传统方式（需要类型断言）
p1 := gpool.New(3*time.Second, func() (any, error) {
    return &MyObject{}, nil
})
obj1, _ := p1.Get()
myObj1 := obj1.(*MyObject) // 需要类型断言

// 泛型方式（类型安全）
p2 := gpool.NewTPool[*MyObject](3*time.Second, func() (*MyObject, error) {
    return &MyObject{}, nil
})
myObj2, _ := p2.Get() // myObj2 直接是 *MyObject 类型，无需断言
```

## `gpool` 与 `sync.Pool`

`gpool` 与 `sync.Pool` 都可以达到对象复用的作用，但是两者的设计初衷和使用场景不太一样。

`sync.Pool` 的对象生命周期不支持自定义过期时间，究其原因，`sync.Pool` 并不是一个 `Cache`；`sync.Pool` 设计初衷是为了缓解 `GC` 压力，`sync.Pool` 中的对象会在 `GC` 开始前全部清除；并且 `sync.Pool` 不支持对象创建失败返回 `error` 以及自定义销毁方法。

## 相关文档

## 目录导航

- [对象复用-基本使用](https://goframe.org/docs/components/container-gpool-example.md)：提供GoFrame框架container/gpool对象复用池的完整可运行示例，涵盖传统Pool与v2.10+泛型TPool[T]的对象获取、归还、动态创建与过期销毁回调（结合gtcp.Conn与自定义结构体），帮助高效管理短生命周期资源…
- [对象复用-方法介绍](https://goframe.org/docs/components/container-gpool-funcs.md)：详细介绍GoFrame框架container/gpool组件中Pool与v2.10+泛型TPool[T]的完整API参考，涵盖New与NewTPool构造函数、函数类型定义、TTL/NewFunc/ExpireFunc导出字段、Get/P…
