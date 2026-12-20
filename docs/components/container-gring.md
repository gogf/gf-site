---
title: "并发安全环-gring"
url: "https://goframe.org/docs/components/container-gring"
markdown_url: "https://goframe.org/docs/components/container-gring.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 并发安全环-gring"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame框架container/gring并发安全环组件的特性、使用场景与v2.10+泛型类型TRing[T]。需特别注意：整个gring包及传统类型Ring与构造函数New在源码中均已标记为Deprecated不再维护，文档同时说明未写满环时的指针与nil槽位截断行为及推荐替代方案。"
keywords: ["并发安全环", "GoFrame", "GoFrame框架", "gring", "TRing", "NewTRing", "Ring", "Deprecated", "已废弃", "环形队列", "循环链表", "循环缓冲区", "滑动窗口", "并发安全", "数据结构", "container/ring"]
---

# 并发安全环-gring

:::warning 废弃提示
在 `GoFrame` 源码（`container/gring/gring.go`）中，**整个 `container/gring` 包**以及传统类型 `gring.Ring`、构造函数 `gring.New` 均已明确标记为 **废弃（`Deprecated`）**，未来不再维护。

- **新项目**：不建议再引入 `container/gring`。建议根据业务需求改用 Go 标准库 `container/ring`（按需搭配 `sync.RWMutex`）、固定容量切片实现的循环缓冲区，或 `GoFrame` 受维护的容器组件（如 `container/glist`、`container/gqueue`）。
- **存量项目**：若已有代码依赖 `gring`，可参考下方 `v2.10.0+` 提供的泛型 `TRing[T]` 减少类型断言风险，并按计划逐步迁移。
:::

## 基本介绍

支持并发安全开关的环结构，基于标准库 `container/ring` 实现的循环双向链表。

**使用场景**：

`ring` 这种数据结构在底层开发中用得比较多一些，如：并发锁控制、缓冲区控制、循环缓冲、滑动窗口等场景。`ring` 的特点在于，其具有固定的容量大小，当不停地往 `ring` 中追加写数据时，如果数据量超过容量大小，新值将会覆盖旧值。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gring"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gring](https://pkg.go.dev/github.com/gogf/gf/v2/container/gring)

:::tip
`gring` 支持链式操作。更多示例与详细 API 说明请参考 [并发安全环-基本使用](https://goframe.org/docs/components/container-gring-example) 和 [并发安全环-方法介绍](https://goframe.org/docs/components/container-gring-funcs)。
:::

## 泛型支持

:::tip
版本要求：`v2.10.0`（注意：`container/gring` 包整体已标记为 `Deprecated`，`TRing[T]` 主要便于存量项目平滑过渡）
:::

从 `v2.10.0` 版本开始，`gring` 提供了泛型类型 `TRing[T]`，提供类型安全的环形结构操作。传统类型 `Ring`（已废弃）在内部直接内嵌 `*TRing[any]`。

### 基本使用

使用 `NewTRing[T]` 创建泛型环：

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

func main() {
    // 创建一个容量为 10 的整型环
    r := gring.NewTRing[int](10)

    // 向环中添加元素
    for i := 0; i < 5; i++ {
        r.Put(i)
    }

    fmt.Println("Len:", r.Len()) // 输出: Len: 5
    fmt.Println("Cap:", r.Cap()) // 输出: Cap: 10

    // 移动到起始位置并获取值
    r.Move(-5)
    fmt.Println("Val:", r.Val()) // 输出: Val: 0
}
```

### 类型安全的优势

泛型版本提供编译时类型检查，避免了类型断言：

```go
// 传统方式（已废弃，需要类型断言）
r1 := gring.New(10)
r1.Set(1)
val1 := r1.Val().(int) // 需要类型断言

// 泛型方式（类型安全）
r2 := gring.NewTRing[int](10)
r2.Set(1)
val2 := r2.Val() // val2 直接是 int 类型，无需断言
```

:::note
注意 `Set` 与 `Put` 的区别：`Set` 仅写入当前位置而不移动指针；`Put` 在写入当前位置后会自动将指针推进到下一个槽位。若在未写满的环中调用 `Put` 后直接读取 `Val()`，读取到的将是下一个未赋值槽位的空值（传统 `Ring` 返回 `nil`，泛型 `TRing[T]` 返回 `T` 的零值）。
:::

### 自定义类型示例

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type Player struct {
    Position int    // 位置
    Name     string // 名称
    Alive    bool   // 是否存活
}

func main() {
    // 创建玩家环
    r := gring.NewTRing[*Player](10)

    // 添加玩家
    for i := 1; i <= 10; i++ {
        r.Put(&Player{
            Position: i,
            Name:     fmt.Sprintf("Player%d", i),
            Alive:    true,
        })
    }

    // 遍历环中的所有玩家
    r.Move(-10) // 移动到起始位置
    r.RLockIteratorNext(func(player *Player) bool {
        fmt.Printf("Position: %d, Name: %s, Alive: %v\n",
            player.Position, player.Name, player.Alive)
        return true
    })
}
```

### 并发安全的泛型环

```go
package main

import (
    "fmt"
    "sync"
    "github.com/gogf/gf/v2/container/gring"
)

func main() {
    // 创建并发安全的泛型环
    r := gring.NewTRing[int](10, true)

    var wg sync.WaitGroup

    // 并发写入 5 个元素
    for i := 0; i < 5; i++ {
        wg.Add(1)
        go func(n int) {
            defer wg.Done()
            r.Put(n * 10)
        }(i)
    }

    wg.Wait()

    // 写入 5 个元素后，当前指针停留在第 6 个未赋值的空槽位上；
    // SliceNext() 遇到未赋值的 nil 槽位会立即停止，因此需先回移到起始有效位置再读取
    r.Move(-5)
    fmt.Println("Len:", r.Len())
    fmt.Println("Values:", r.SliceNext())
}
```

:::note
`SliceNext`、`SlicePrev`、`RLockIteratorNext` 与 `RLockIteratorPrev` 在遍历过程中**遇到未赋值的空槽位（`nil`）会立即提前终止**。当环尚未写满时（如上例容量为 `10` 但仅 `Put` 了 `5` 个元素），指针正位于第 `6` 个空槽位且下一槽位也为空，直接调用 `r.SliceNext()` 将返回空切片 `[]`，必须先调用 `r.Move(-5)`（或 `r.Move(-r.Len())`）回到有效元素起始位置后再读取。
:::

### 泛型环的常用方法

泛型环 `TRing[T]` 提供了以下常用方法（详细行为说明见 [并发安全环-方法介绍](https://goframe.org/docs/components/container-gring-funcs)）：

| 方法 | 说明 |
| --- | --- |
| `Val() T` | 获取当前位置的元素值（未赋值槽位返回 `T` 的零值），无需类型断言 |
| `Set(value T) *TRing[T]` | 设置当前位置的值（不移动指针） |
| `Put(value T) *TRing[T]` | 设置当前位置的值并将指针移动到下一位置 |
| `Len() int` | 获取环中已使用的非空元素数量 |
| `Cap() int` | 获取环的总容量（总槽位数） |
| `Move(n int) *TRing[T]` | 按总容量 `r.Cap()` 取模移动 `n % r.Cap()` 个位置 |
| `Next() *TRing[T]` | 移动到下一个位置 |
| `Prev() *TRing[T]` | 移动到上一个位置 |
| `Link(s *TRing[T]) *TRing[T]` | 连接两个环并返回 `r` |
| `Unlink(n int) *TRing[T]` | 从 `r.Next()` 起按总容量 `r.Cap()` 取模移除 `n % r.Cap()` 个槽位并返回子环 |
| `SliceNext() []T` | 从当前位置向后复制元素切片（遇到未赋值的 `nil` 槽位立即停止） |
| `SlicePrev() []T` | 从当前位置向前复制元素切片（遇到未赋值的 `nil` 槽位立即停止） |
| `RLockIteratorNext(f func(value T) bool)` | 向后遍历（只读锁，遇到未赋值的 `nil` 槽位立即停止） |
| `RLockIteratorPrev(f func(value T) bool)` | 向前遍历（只读锁，遇到未赋值的 `nil` 槽位立即停止） |

### 类型安全的遍历

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

func main() {
    r := gring.NewTRing[string](5)
    words := []string{"GoFrame", "is", "awesome", "and", "powerful"}

    for _, word := range words {
        r.Put(word)
    }

    // 向后遍历 - 类型安全，无需断言
    r.Move(-5)
    r.RLockIteratorNext(func(word string) bool {
        fmt.Printf("Word: %s\n", word)
        return true
    })
}
```

## 性能与使用建议

- `gring` 基于 Go 标准库 `container/ring` 实现，在其基础上封装了可选的读写锁并发控制与便捷方法。
- 环形结构在固定大小的缓冲场景下能够复用已分配节点，减少频繁的内存分配；泛型版本 `TRing[T]` 在保持相同性能的同时提供编译期类型检查。
- **废弃与替代建议**：由于 `container/gring` 包整体已在源码中标记为 **`Deprecated`** 且不再维护，**不建议在新项目中使用**。新项目请优先采用 Go 标准库 `container/ring`（需要并发安全时自行加锁）、基于固定切片的循环缓冲区，或 `GoFrame` 持续维护的 `container/glist` / `container/gqueue` 等组件；仅在维护存量 `gring` 代码时建议将已废弃的 `gring.Ring` 过渡到 `TRing[T]`。
