---
title: "数组类型-基本使用"
url: "https://goframe.org/docs/components/container-garray-example"
markdown_url: "https://goframe.org/docs/components/container-garray-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 数组类型-garray"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架garray数组类型的基本使用，涵盖v2.10+推荐的泛型数组TArray[T comparable]与SortedTArray[T comparable]以及传统数组类型。全面演示泛型构造器NewTArrayFrom*、NewTArraySize、NewSortedTArrayFrom*、NewSortedTArraySize、comparable类型约束与gutil.ComparatorT/ComparatorTStr比较器，以及排序检索、遍历、出栈、随机获取、过滤、反转、合并与JSON序列化等常用操作。"
keywords: ["GoFrame", "数组", "Go语言", "并发安全", "排序数组", "数组遍历", "出栈", "随机获取", "包含判断", "空值过滤", "泛型数组", "TArray", "SortedTArray", "comparable", "ComparatorT", "ComparatorTStr"]
---

# 数组类型-基本使用

## 泛型数组（推荐使用）

从 `v2.10` 版本开始，`garray` 提供了泛型数组 `TArray[T comparable]` 和 `SortedTArray[T comparable]`，在提供丰富数组操作的同时支持编译期类型检查，避免类型断言和运行时错误。

:::note 类型约束说明（`comparable`）
`TArray[T comparable]` 与 `SortedTArray[T comparable]` 的类型参数 `T` 均受 `comparable` 约束（支持 `==` / `!=` 比较，用于 `Search`、`Contains`、`RemoveValue`、`Unique`、`CountValues` 等方法）：
- **允许作为 `T`**：基础类型（`int`、`string`、`bool`、`float64` 等）、指针类型（`*User`）、固定长度数组，以及全部字段均可比较的结构体。
- **不能直接作为 `T`**：切片（`[]int`）、字典（`map[string]any`）、函数类型或包含上述不可比较字段的结构体；如确需存放，请使用其指针类型（例如 `*MyStruct`）。
:::

### 泛型普通数组 `TArray`

`TArray[T comparable]` 提供了 `NewTArray`、`NewTArraySize`、`NewTArrayFrom`、`NewTArrayFromCopy` 等构造器：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    // 1. 创建空数组并追加元素（可传 true 开启并发安全）
    intArr := garray.NewTArray[int](true)
    intArr.Append(10, 20, 15, 30)
    fmt.Println("NewTArray:", intArr.Slice())

    // 2. 指定初始长度与容量创建数组
    sizedArr := garray.NewTArraySize[string](2, 4)
    _ = sizedArr.Set(0, "Go")
    _ = sizedArr.Set(1, "Frame")
    fmt.Println("NewTArraySize:", sizedArr.Slice(), sizedArr.Len())

    // 3. 基于已有切片创建数组（共享底层切片）
    src := []string{"We", "are", "GF", "fans"}
    refArr := garray.NewTArrayFrom(src)
    fmt.Println("NewTArrayFrom:", refArr.Slice())

    // 4. 基于已有切片的拷贝创建数组（与原切片隔离，避免外部修改相互影响）
    copyArr := garray.NewTArrayFromCopy(src)
    src[0] = "They"
    fmt.Println("NewTArrayFromCopy:", copyArr.Slice())
}
```

执行后，输出结果为：

```text
NewTArray: [10 20 15 30]
NewTArraySize: [Go Frame] 2
NewTArrayFrom: [We are GF fans]
NewTArrayFromCopy: [We are GF fans]
```

### 泛型排序数组 `SortedTArray`

`SortedTArray[T comparable]` 在插入元素时会自动按比较函数保持有序，提供 `NewSortedTArray`、`NewSortedTArraySize`、`NewSortedTArrayFrom`、`NewSortedTArrayFromCopy` 等构造器。`gutil` 包提供了两个常用的泛型比较函数：

- `gutil.ComparatorT[T cmp.Ordered](a, b T) int`：适用于所有内置有序类型（整数、浮点数、`string`），按自然升序比较。
- `gutil.ComparatorTStr[T any](a, b T) int`：将元素转换为字符串后按字典序比较；当构造器传入的比较函数为 `nil` 时，默认回退为 `gutil.ComparatorTStr`。

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/util/gutil"
)

func main() {
    // 1. 使用 gutil.ComparatorT 创建字符串升序排序数组
    s := garray.NewSortedTArray[string](gutil.ComparatorT)
    s.Append("b", "d", "c", "a")
    fmt.Println("ComparatorT:", s.Slice())

    // 2. 指定初始容量创建排序数组
    sized := garray.NewSortedTArraySize[int](4, gutil.ComparatorT)
    sized.Add(30, 10, 20)
    fmt.Println("NewSortedTArraySize:", sized.Slice())

    // 3. 从切片创建排序数组（NewSortedTArrayFrom 会原地排序原切片；NewSortedTArrayFromCopy 先拷贝再排序）
    raw := []int{3, 1, 2}
    fromCopy := garray.NewSortedTArrayFromCopy(raw, gutil.ComparatorT)
    fmt.Println("NewSortedTArrayFromCopy:", fromCopy.Slice(), "raw:", raw)

    fromRef := garray.NewSortedTArrayFrom(raw, gutil.ComparatorT)
    fmt.Println("NewSortedTArrayFrom:", fromRef.Slice(), "raw:", raw)

    // 4. 使用 gutil.ComparatorTStr 按字符串字典序排序
    strOrder := garray.NewSortedTArrayFrom([]int{10, 2, 1}, gutil.ComparatorTStr)
    fmt.Println("ComparatorTStr:", strOrder.Slice())

    // 5. 自定义比较函数实现降序排序，并检索元素索引
    descArr := garray.NewSortedTArray[int](func(a, b int) int {
        if a > b {
            return -1
        }
        if a < b {
            return 1
        }
        return 0
    })
    descArr.Add(2, 3, 1)
    fmt.Println("Custom desc:", descArr.Slice(), "index of 1:", descArr.Search(1))
}
```

执行后，输出结果为：

```text
ComparatorT: [a b c d]
NewSortedTArraySize: [10 20 30]
NewSortedTArrayFromCopy: [1 2 3] raw: [3 1 2]
NewSortedTArrayFrom: [1 2 3] raw: [1 2 3]
ComparatorTStr: [1 10 2]
Custom desc: [3 2 1] index of 1: 2
```

### 泛型数组特点

泛型数组具有以下特点：

1. **类型安全**：在编译期即可发现类型错误，避免运行时类型断言失败。
2. **更好的 IDE 支持**：IDE 能够提供准确的代码补全与类型推导。
3. **性能优势**：减少 `any` 装箱与类型断言开销。
4. **与传统类型完全兼容**：泛型数组与传统的 `Array`、`IntArray`、`StrArray` 等类型可共存，底层实现统一。

:::tip
推荐在新项目中使用泛型数组 `TArray[T comparable]` 和 `SortedTArray[T comparable]`，以获得更好的类型安全性与开发体验。
:::

## 传统数组类型

下面介绍传统的数组类型，这些类型在旧版本中被广泛使用，仍然完全支持。

### 普通数组

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    // 创建并发安全的 int 类型数组
    a := garray.NewIntArray(true)

    // 添加数据项
    for i := 0; i < 10; i++ {
        a.Append(i)
    }

    // 获取当前数组长度
    fmt.Println(a.Len())

    // 获取当前数据项列表
    fmt.Println(a.Slice())

    // 获取指定索引项
    fmt.Println(a.Get(6))

    // 在指定索引后插入数据项
    _ = a.InsertAfter(9, 11)
    // 在指定索引前插入数据项
    _ = a.InsertBefore(10, 10)
    fmt.Println(a.Slice())

    // 修改指定索引的数据项
    _ = a.Set(0, 100)
    fmt.Println(a.Slice())

    // 搜索数据项，返回搜索到的索引位置
    fmt.Println(a.Search(5))

    // 删除指定索引的数据项
    a.Remove(0)
    fmt.Println(a.Slice())

    // 并发安全，写锁操作
    a.LockFunc(func(array []int) {
        // 将末尾项改为 100
        array[len(array)-1] = 100
    })

    // 并发安全，读锁操作
    a.RLockFunc(func(array []int) {
        fmt.Println(array[len(array)-1])
    })

    // 清空数组
    fmt.Println(a.Slice())
    a.Clear()
    fmt.Println(a.Slice())
}
```

执行后，输出结果为：

```text
10
[0 1 2 3 4 5 6 7 8 9]
6 true
[0 1 2 3 4 5 6 7 8 9 10 11]
[100 1 2 3 4 5 6 7 8 9 10 11]
5
[1 2 3 4 5 6 7 8 9 10 11]
100
[1 2 3 4 5 6 7 8 9 10 100]
[]
```

### 排序数组

排序数组的方法与普通数组类似，但带有自动排序功能及唯一性过滤功能。

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    // 自定义排序数组，降序排序（SortedIntArray 默认按升序管理数据）
    a := garray.NewSortedArray(func(v1, v2 any) int {
        if v1.(int) < v2.(int) {
            return 1
        }
        if v1.(int) > v2.(int) {
            return -1
        }
        return 0
    })

    // 添加数据
    a.Add(2)
    a.Add(3)
    a.Add(1)
    fmt.Println(a.Slice())

    // 添加重复数据
    a.Add(3)
    fmt.Println(a.Slice())

    // 检索数据，返回匹配元素的索引位置（未找到返回 -1）
    fmt.Println(a.Search(1))

    // 设置不可重复（会自动对已有数据去重）
    a.SetUnique(true)
    fmt.Println(a.Slice())
    a.Add(1)
    fmt.Println(a.Slice())
}
```

执行后，输出结果为：

```text
[3 2 1]
[3 3 2 1]
3
[3 2 1]
[3 2 1]
```

### `Iterator*` 数组遍历

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewStrArrayFrom(g.SliceStr{"a", "b", "c"})
    // Iterator 是 IteratorAsc 的别名，按升序只读遍历数组
    // 回调函数返回 true 继续遍历，返回 false 终止遍历
    array.Iterator(func(k int, v string) bool {
        fmt.Println(k, v)
        return true
    })
    // IteratorDesc 按降序只读遍历数组
    // 回调函数返回 true 继续遍历，返回 false 终止遍历
    array.IteratorDesc(func(k int, v string) bool {
        fmt.Println(k, v)
        return true
    })

    // Output:
    // 0 a
    // 1 b
    // 2 c
    // 2 c
    // 1 b
    // 0 a
}
```

### `Pop*` 数组项出栈

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    array := garray.NewFrom([]any{1, 2, 3, 4, 5, 6, 7, 8, 9})

    // 所有 Pop* 方法都会取出、删除并返回数组中的元素
    fmt.Println(array.PopLeft())
    fmt.Println(array.PopLefts(2))
    fmt.Println(array.PopRight())
    fmt.Println(array.PopRights(2))

    // Output:
    // 1 true
    // [2 3]
    // 9 true
    // [7 8]
}
```

### `Rand/PopRand` 数组项随机获取/出栈

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    // 随机获取 2 个元素（不删除原数组中的元素）
    fmt.Println(array.Rands(2))

    // 随机弹出 1 个元素（会从原数组中删除该元素）
    fmt.Println(array.PopRand())
}
```

### `Contains/ContainsI` 包含判断

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    var array garray.StrArray
    array.Append("a")
    fmt.Println(array.Contains("a"))
    fmt.Println(array.Contains("A"))
    fmt.Println(array.ContainsI("A"))

    // Output:
    // true
    // false
    // true
}
```

### `FilterEmpty/FilterNil` 空值过滤

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array1 := garray.NewFrom(g.Slice{0, 1, 2, nil, "", g.Slice{}, "john"})
    array2 := garray.NewFrom(g.Slice{0, 1, 2, nil, "", g.Slice{}, "john"})
    fmt.Printf("%#v\n", array1.FilterNil().Slice())
    fmt.Printf("%#v\n", array2.FilterEmpty().Slice())

    // Output:
    // []interface {}{0, 1, 2, "", []interface {}{}, "john"}
    // []interface {}{1, 2, "john"}
}
```

### `Reverse` 数组反转

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{1, 5, 3})

    // Reverse 原地反转数组元素顺序
    fmt.Println(array.Reverse().Slice())

    // Output:
    // [3 5 1]
}
```

### `Shuffle` 随机排序

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    // Shuffle 随机打乱数组元素顺序
    fmt.Println(array.Shuffle().Slice())
}
```

### `Walk` 遍历修改

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    var array garray.StrArray
    tables := g.SliceStr{"user", "user_detail"}
    prefix := "gf_"
    array.Append(tables...)
    // 为每个表名添加前缀
    array.Walk(func(value string) string {
        return prefix + value
    })
    fmt.Println(array.Slice())

    // Output:
    // [gf_user gf_user_detail]
}
```

### `Join` 数组项串联

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{"a", "b", "c", "d"})
    fmt.Println(array.Join(","))

    // Output:
    // a,b,c,d
}
```

### `Chunk` 数组拆分

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array := garray.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    // 按指定大小将数组拆分为多个子切片，最后一个子切片长度可能小于 size
    fmt.Println(array.Chunk(2))

    // Output:
    // [[1 2] [3 4] [5 6] [7 8] [9]]
}
```

### `Merge` 数组合并

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    array1 := garray.NewFrom(g.Slice{1, 2})
    array2 := garray.NewFrom(g.Slice{3, 4})
    slice1 := g.Slice{5, 6}
    slice2 := []int{7, 8}
    slice3 := []string{"9", "0"}
    fmt.Println(array1.Slice())
    array1.Merge(array1)
    array1.Merge(array2)
    array1.Merge(slice1)
    array1.Merge(slice2)
    array1.Merge(slice3)
    fmt.Println(array1.Slice())

    // Output:
    // [1 2]
    // [1 2 1 2 3 4 5 6 7 8 9 0]
}
```

### `JSON` 序列化/反序列化

`garray` 模块下的所有容器类型（包括泛型数组 `TArray[T]` 与 `SortedTArray[T]`）均实现了标准库 `encoding/json` 的序列化/反序列化接口。

1. `Marshal`

```go
package main

import (
    "encoding/json"
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    type Student struct {
        Id     int
        Name   string
        Scores *garray.IntArray
    }
    s := Student{
        Id:     1,
        Name:   "john",
        Scores: garray.NewIntArrayFrom([]int{100, 99, 98}),
    }
    b, _ := json.Marshal(s)
    fmt.Println(string(b))
}
```

执行后，输出结果为：

```text
{"Id":1,"Name":"john","Scores":[100,99,98]}
```

2. `Unmarshal`

```go
package main

import (
    "encoding/json"
    "fmt"

    "github.com/gogf/gf/v2/container/garray"
)

func main() {
    b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
    type Student struct {
        Id     int
        Name   string
        Scores *garray.IntArray
    }
    s := Student{}
    _ = json.Unmarshal(b, &s)
    fmt.Println(s)
}
```

执行后，输出结果为：

```text
{1 john [100,99,98]}
```
