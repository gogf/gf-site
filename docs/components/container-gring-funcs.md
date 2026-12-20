---
title: "并发安全环-方法介绍"
url: "https://goframe.org/docs/components/container-gring-funcs"
markdown_url: "https://goframe.org/docs/components/container-gring-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 并发安全环-gring"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架container/gring组件中TRing[T]与已废弃传统类型Ring的完整API方法参考，明确标注整个gring包及Ring/New的Deprecated状态，厘清Move与Unlink按总容量r.Cap()取模以及遍历和切片方法遇nil空槽位立即中止的核心行为特征。"
keywords: ["并发安全环", "GoFrame", "GoFrame框架", "gring", "方法介绍", "API文档", "泛型", "TRing", "NewTRing", "Ring", "Deprecated", "已废弃", "Move", "Unlink", "SliceNext", "RLockIteratorNext"]
---

# 并发安全环-方法介绍

:::warning 废弃提示
在 `GoFrame` 源码（`container/gring/gring.go`）中，**整个 `container/gring` 包**以及传统类型 `gring.Ring`、构造函数 `gring.New` 均已明确标记为 **废弃（`Deprecated`）**，未来不再维护。新项目请勿引入 `gring`，建议改用 Go 标准库 `container/ring`（按需加锁）或其他受维护容器组件；本文档仅供维护存量代码查阅。
:::

以下方法列表基于 `GoFrame v2.10.6` 源码整理，更多细节请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/gring](https://pkg.go.dev/github.com/gogf/gf/v2/container/gring)。

## 构造方法

### `New`（已废弃 `Deprecated`）

:::warning
`gring.New` 与返回的 `gring.Ring` 结构体均已在源码 `container/gring/gring.go` 中明确标记为 **`Deprecated`**（且 `gring` 包整体已废弃）。存量代码如需继续使用环形结构并减少类型断言风险，可先过渡至 `NewTRing[T]`。
:::

- **说明**：`New` 创建并返回包含 `cap` 个槽位的传统环形结构 `*Ring`（内部委托给 `NewTRing[any]`）。可选参数 `safe` 指定是否开启并发安全开关，默认为 `false`。
- **格式**：

```go
// Deprecated.
func New(cap int, safe ...bool) *Ring
```

- **示例**：

```go
func ExampleNew() {
    // 非并发安全（Deprecated）
    gring.New(10)

    // 并发安全（Deprecated）
    gring.New(10, true)

    // Output:
}
```

### `NewTRing`

:::tip
版本要求：`v2.10.0`（注意：`container/gring` 包整体已标记为 `Deprecated`）
:::

- **说明**：`NewTRing` 创建并返回包含 `cap` 个槽位的泛型环形结构 `*TRing[T]`。可选参数 `safe` 指定是否开启并发安全开关，默认为 `false`。
- **格式**：

```go
func NewTRing[T any](cap int, safe ...bool) *TRing[T]
```

- **示例**：

```go
func ExampleNewTRing() {
    // 创建 int 类型的非并发安全泛型环
    r1 := gring.NewTRing[int](10)

    // 创建 string 类型的并发安全泛型环
    r2 := gring.NewTRing[string](10, true)

    // 创建自定义结构体指针类型的泛型环
    type User struct {
        ID   int
        Name string
    }
    r3 := gring.NewTRing[*User](10)

    fmt.Println(r1.Cap(), r2.Cap(), r3.Cap())

    // Output:
    // 10 10 10
}
```

## 基本方法

### `Val`

- **说明**：`Val` 返回当前位置槽位的值。若当前槽位尚未赋值，传统 `Ring`（已废弃）返回 `nil`，泛型 `TRing[T]` 返回类型 `T` 的零值。
- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) Val() any

// 泛型方式（v2.10.0+）
func (r *TRing[T]) Val() T
```

- **示例**：

```go
func ExampleRing_Val() {
    r := gring.New(10)
    r.Set(1)
    fmt.Println("Val:", r.Val())

    r.Next().Set("GoFrame")
    fmt.Println("Val:", r.Val())

    // Output:
    // Val: 1
    // Val: GoFrame
}

// 泛型方式
func ExampleTRing_Val() {
    r := gring.NewTRing[int](10)
    r.Set(100)
    fmt.Println("Val:", r.Val()) // 无需类型断言

    // Output:
    // Val: 100
}
```

### `Len`

- **说明**：`Len` 返回环中**已使用的非空元素数量**（`<= r.Cap()`）。注意该值不同于标准库 `container/ring.Ring.Len()`（标准库返回的是环总节点数，对应 `gring` 的 `Cap()`）。
- **格式**：

```go
func (r *Ring) Len() int
func (r *TRing[T]) Len() int
```

- **示例**：

```go
func ExampleRing_Len() {
    r1 := gring.New(10)
    for i := 0; i < 5; i++ {
        r1.Set(i).Next()
    }
    fmt.Println("Len:", r1.Len())

    r2 := gring.New(10, true)
    for i := 0; i < 10; i++ {
        r2.Set(i).Next()
    }
    fmt.Println("Len:", r2.Len())

    // Output:
    // Len: 5
    // Len: 10
}
```

### `Cap`

- **说明**：`Cap` 返回环的**总容量**（底层环的总槽位数，包含已赋值槽位与未赋值空槽位）。
- **格式**：

```go
func (r *Ring) Cap() int
func (r *TRing[T]) Cap() int
```

- **示例**：

```go
func ExampleRing_Cap() {
    r1 := gring.New(10)
    for i := 0; i < 5; i++ {
        r1.Set(i).Next()
    }
    fmt.Println("Cap:", r1.Cap())

    r2 := gring.New(10, true)
    for i := 0; i < 10; i++ {
        r2.Set(i).Next()
    }
    fmt.Println("Cap:", r2.Cap())

    // Output:
    // Cap: 10
    // Cap: 10
}
```

## 设置方法

### `Set`

- **说明**：`Set` 将 `value` 写入当前位置的槽位（不移动指针），并返回当前环指针以支持链式调用。若该槽位此前为空，则已用长度 `Len()` 加 `1`。
- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) Set(value any) *Ring

// 泛型方式（v2.10.0+）
func (r *TRing[T]) Set(value T) *TRing[T]
```

- **示例**：

```go
func ExampleRing_Set() {
    r := gring.New(10)
    r.Set(1)
    fmt.Println("Val:", r.Val())

    r.Next().Set("GoFrame")
    fmt.Println("Val:", r.Val())

    // Output:
    // Val: 1
    // Val: GoFrame
}

// 泛型方式
func ExampleTRing_Set() {
    r := gring.NewTRing[string](10)
    r.Set("Hello")
    fmt.Println("Val:", r.Val())

    r.Next().Set("World")
    fmt.Println("Val:", r.Val())

    // Output:
    // Val: Hello
    // Val: World
}
```

### `Put`

- **说明**：`Put` 将 `value` 写入当前位置的槽位，随后自动将指针推进到下一个槽位（等价于 `Set(value)` 后调用 `Next()`），并返回当前环指针。
- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) Put(value any) *Ring

// 泛型方式（v2.10.0+）
func (r *TRing[T]) Put(value T) *TRing[T]
```

- **示例**：

```go
func ExampleRing_Put() {
    r := gring.New(10)
    r.Put(1)
    fmt.Println("Val:", r.Val())
    fmt.Println("Val:", r.Prev().Val())

    // Output:
    // Val: <nil>
    // Val: 1
}

// 泛型方式
func ExampleTRing_Put() {
    r := gring.NewTRing[int](10)
    r.Put(100)
    fmt.Println("Val:", r.Val())
    fmt.Println("Val:", r.Prev().Val())

    // Output:
    // Val: 0
    // Val: 100
}
```

## 移动方法

### `Move`

- **说明**：`Move` 在底层环中向后（`n < 0`）或向前（`n >= 0`）移动 **`n % r.Cap()`** 个槽位，并返回当前环指针。`r` 不能为空。

:::note 模数说明
`gring` 源码注释沿用了标准库 `container/ring` 的 `n % r.Len()` 表述，但标准库 `ring.Ring.Len()` 表示的是**环总节点数**，在 `gring` 中实际对应 **`r.Cap()`**（总容量），而非 `gring` 表示“已使用非空元素数”的 `r.Len()`。因此当环尚未写满（`r.Len() < r.Cap()`）时，`Move(n)` 按总容量 `r.Cap()` 步进并可能停留在未赋值的空槽位上。
:::

- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) Move(n int) *Ring

// 泛型方式（v2.10.0+）
func (r *TRing[T]) Move(n int) *TRing[T]
```

- **示例**：

```go
func ExampleRing_Move() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }
    // 当前位于位置 0
    fmt.Println("CurVal:", r.Val())

    r.Move(5)

    // 当前位于位置 5
    fmt.Println("CurVal:", r.Val())

    // Output:
    // CurVal: 0
    // CurVal: 5
}
```

### `Prev`

- **说明**：`Prev` 将环指针移动到上一个槽位并返回当前环指针。`r` 不能为空。
- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) Prev() *Ring

// 泛型方式（v2.10.0+）
func (r *TRing[T]) Prev() *TRing[T]
```

- **示例**：

```go
func ExampleRing_Prev() {
    r := gring.New(10)
    for i := 0; i < 5; i++ {
        r.Set(i).Next()
    }

    fmt.Println("Prev:", r.Prev().Val())
    fmt.Println("Prev:", r.Prev().Val())

    // Output:
    // Prev: 4
    // Prev: 3
}
```

### `Next`

- **说明**：`Next` 将环指针移动到下一个槽位并返回当前环指针。`r` 不能为空。
- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) Next() *Ring

// 泛型方式（v2.10.0+）
func (r *TRing[T]) Next() *TRing[T]
```

- **示例**：

```go
func ExampleRing_Next() {
    r := gring.New(10)
    for i := 5; i > 0; i-- {
        r.Set(i).Prev()
    }

    fmt.Println("Next:", r.Next().Val())
    fmt.Println("Next:", r.Next().Val())

    // Output:
    // Next: 1
    // Next: 2
}
```

## 链接方法

### `Link`

- **说明**：`Link` 底层调用标准库 `r.ring.Link(s.ring)` 将环 `r` 与环 `s` 连接起来，并标记两者的长度与容量在下次查询时重新计算（`dirty = true`），最后返回 **`r` 本身**（用于链式调用）。`r` 与 `s` 均不可为空。
  - 若 `r` 和 `s` 指向不同的环，则将 `s` 的全部节点插入到 `r` 之后，合并为一个单环（合并后总容量为两者容量之和）。
  - 若 `r` 和 `s` 指向同一个环的不同节点，则会从环中移除 `r` 和 `s` 之间的元素（注意：`gring.Link` 丢弃了标准库返回的被移除子环指针并直接返回 `r`）。
- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) Link(s *Ring) *Ring

// 泛型方式（v2.10.0+）
func (r *TRing[T]) Link(s *TRing[T]) *TRing[T]
```

- **示例**：

```go
func ExampleRing_Link() {
    r := gring.New(10)
    for i := 0; i < 5; i++ {
        r.Set(i).Next()
    }

    s := gring.New(10)
    for i := 0; i < 10; i++ {
        val := i + 5
        s.Set(val).Next()
    }

    r.Link(s) // 将环 s 连接到环 r

    fmt.Println("Len:", r.Len())
    fmt.Println("Cap:", r.Cap())

    // Output:
    // Len: 15
    // Cap: 20
}
```

### `Unlink`

- **说明**：`Unlink` 从 `r.Next()` 开始，从环 `r` 中移除 **`n % r.Cap()`** 个槽位，并将被移除的节点封装为新的子环返回；若 `n % r.Cap() == 0`，则 `r` 保持不变。`r` 不能为空，且 `n` 应大于 `0`。

:::note 模数说明
与 `Move` 相同，`Unlink(n)` 底层调用标准库 `r.ring.Unlink(n)`，实际移除槽位数的模数为**环总容量 `r.Cap()`**，而非已使用非空元素数 `r.Len()`。当环尚未写满（`r.Len() < r.Cap()`）时，被解链移除的节点中可能包含未赋值的空槽位。
:::

- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) Unlink(n int) *Ring

// 泛型方式（v2.10.0+）
func (r *TRing[T]) Unlink(n int) *TRing[T]
```

- **示例**：

```go
func ExampleRing_Unlink() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    fmt.Println("Before Unlink, Len:", r.Len())
    fmt.Println("Before Unlink, Cap:", r.Cap())

    r.Unlink(7)

    fmt.Println("After Unlink, Len:", r.Len())
    fmt.Println("After Unlink, Cap:", r.Cap())

    // Output:
    // Before Unlink, Len: 10
    // Before Unlink, Cap: 10
    // After Unlink, Len: 3
    // After Unlink, Cap: 3
}
```

## 遍历方法

### `RLockIteratorNext`

- **说明**：`RLockIteratorNext` 在 `RWMutex.RLock` 读锁保护下，从当前位置开始向后（`Next` 方向）遍历并调用回调函数 `f`。如果 `f` 返回 `true` 则继续遍历，返回 `false` 则停止遍历。

:::warning 空槽位提前停止行为
根据源码 `container/gring/gring_t.go` 实现，该方法先判断当前节点是否已赋值（若已赋值则调用 `f`，若为空槽位则跳过），随后沿 `Next()` 方向遍历时**一旦遇到未赋值的空槽位（`nil`）会立即 `break` 提前终止遍历**。当环尚未写满且当前指针位于空槽位（如连续 `Put` 后指针停留在下一个空槽位）时，直接调用不会遍历任何元素，需先调用 `r.Move(-r.Len())` 等方法将指针移至有效起始节点。
:::

- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) RLockIteratorNext(f func(value any) bool)

// 泛型方式（v2.10.0+）
func (r *TRing[T]) RLockIteratorNext(f func(value T) bool)
```

- **示例**：

```go
func ExampleRing_RLockIteratorNext() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    r.RLockIteratorNext(func(value any) bool {
        if value.(int) < 5 {
            fmt.Println("IteratorNext Success, Value:", value)
            return true
        }
        return false
    })

    // Output:
    // IteratorNext Success, Value: 0
    // IteratorNext Success, Value: 1
    // IteratorNext Success, Value: 2
    // IteratorNext Success, Value: 3
    // IteratorNext Success, Value: 4
}

// 泛型方式
func ExampleTRing_RLockIteratorNext() {
    r := gring.NewTRing[int](10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    // 无需类型断言
    r.RLockIteratorNext(func(value int) bool {
        if value < 5 {
            fmt.Println("IteratorNext Success, Value:", value)
            return true
        }
        return false
    })

    // Output:
    // IteratorNext Success, Value: 0
    // IteratorNext Success, Value: 1
    // IteratorNext Success, Value: 2
    // IteratorNext Success, Value: 3
    // IteratorNext Success, Value: 4
}
```

### `RLockIteratorPrev`

- **说明**：`RLockIteratorPrev` 在 `RWMutex.RLock` 读锁保护下，从当前位置开始向前（`Prev` 方向）遍历并调用回调函数 `f`。如果 `f` 返回 `true` 则继续遍历，返回 `false` 则停止遍历。

:::warning 空槽位提前停止行为
与 `RLockIteratorNext` 相同，该方法沿 `Prev()` 方向遍历时，**一旦遇到未赋值的空槽位（`nil`）会立即 `break` 提前终止遍历**。若环尚未写满，遍历前请确保指针位于有效的起始（或末尾）节点，例如连续 `Put` 后可从当前空槽位沿 `Prev()` 方向遍历（跳过当前空槽位后依次访问最近写入的连续非空节点，直至遇到另一端空槽位停止），或先调用 `r.Prev()` 定位到最新写入节点。
:::

- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) RLockIteratorPrev(f func(value any) bool)

// 泛型方式（v2.10.0+）
func (r *TRing[T]) RLockIteratorPrev(f func(value T) bool)
```

- **示例**：

```go
func ExampleRing_RLockIteratorPrev() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    // 移动到位置 9
    r.Prev()

    r.RLockIteratorPrev(func(value any) bool {
        if value.(int) >= 5 {
            fmt.Println("IteratorPrev Success, Value:", value)
            return true
        }
        return false
    })

    // Output:
    // IteratorPrev Success, Value: 9
    // IteratorPrev Success, Value: 8
    // IteratorPrev Success, Value: 7
    // IteratorPrev Success, Value: 6
    // IteratorPrev Success, Value: 5
}
```

## 切片方法

### `SliceNext`

- **说明**：`SliceNext` 从当前位置开始向后（`Next` 方向）复制连续已赋值的元素并返回切片。

:::warning 空槽位提前停止行为
与 `RLockIteratorNext` 相同，`SliceNext` 在当前节点为空时跳过当前节点，随后沿 `Next()` 方向复制元素时**一旦遇到未赋值的空槽位（`nil`）立即 `break` 返回已收集部分**。如果环未写满（例如容量为 `10` 且仅 `Put` 了 `5` 个元素，此时指针位于第 `6` 个空槽位，第 `7` 个槽位也为空），直接调用 `r.SliceNext()` 将返回空切片 `[]`，必须先调用 `r.Move(-r.Len())` 回到起始有效节点后再截取。
:::

- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) SliceNext() []any

// 泛型方式（v2.10.0+）
func (r *TRing[T]) SliceNext() []T
```

- **示例**：

```go
func ExampleRing_SliceNext() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    fmt.Println(r.SliceNext())

    // Output:
    // [0 1 2 3 4 5 6 7 8 9]
}

// 泛型方式（含未写满场景示例）
func ExampleTRing_SliceNext() {
    r := gring.NewTRing[string](5)
    words := []string{"Go", "Frame", "is"}

    for _, word := range words {
        r.Put(word)
    }

    // 环未写满时先回移已写入元素数，避免在空槽位处直接截断返回空切片
    r.Move(-r.Len())
    fmt.Println(r.SliceNext())

    // Output:
    // [Go Frame is]
}
```

### `SlicePrev`

- **说明**：`SlicePrev` 从当前位置开始向前（`Prev` 方向）复制连续已赋值的元素并返回切片。

:::warning 空槽位提前停止行为
与 `RLockIteratorPrev` 相同，`SlicePrev` 在当前节点为空时跳过当前节点，随后沿 `Prev()` 方向复制元素时**一旦遇到未赋值的空槽位（`nil`）立即 `break` 返回已收集部分**。
:::

- **格式**：

```go
// 传统方式（Ring 已废弃）
func (r *Ring) SlicePrev() []any

// 泛型方式（v2.10.0+）
func (r *TRing[T]) SlicePrev() []T
```

- **示例**：

```go
func ExampleRing_SlicePrev() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    fmt.Println(r.SlicePrev())

    // Output:
    // [0 9 8 7 6 5 4 3 2 1]
}

// 泛型方式
func ExampleTRing_SlicePrev() {
    r := gring.NewTRing[int](10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    fmt.Println(r.SlicePrev())

    // Output:
    // [0 9 8 7 6 5 4 3 2 1]
}
```
