---
title: "链表类型-基本使用"
url: "https://goframe.org/docs/components/container-glist-example"
markdown_url: "https://goframe.org/docs/components/container-glist-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 链表类型-glist"
published: "2024-10-21"
updated: "2026-12-18"
description: "提供GoFrame框架container/glist链表容器的完整可运行示例，涵盖v2.10+泛型链表TList[T]（NewT/NewTFrom）以及传统List的基本操作、读写锁遍历、Push与Pop入栈出栈、Move与Insert位置调整、Join串连、Remove移除及JSON序列化反序列化。"
keywords: ["GoFrame", "GoFrame框架", "链表", "双向链表", "glist", "TList", "TElement", "NewT", "NewTFrom", "并发安全", "数据结构", "JSON序列化", "IteratorAsc", "RLockFunc", "LockFunc", "编程示例"]
---

# 链表类型-基本使用

:::tip
完整构造函数与 40+ 导出方法的详细 API 说明，请参考 [链表类型-方法介绍](https://goframe.org/docs/components/container-glist-funcs)。
:::

## 泛型链表（推荐使用）

从 `v2.10` 版本开始，`glist` 提供了泛型链表 `TList[T]` 与节点类型 `TElement[T]`，通过 `glist.NewT[T]` 与 `glist.NewTFrom[T]` 构造，提供类型安全的双向链表操作。

### 基本使用

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // 创建一个 int 类型的泛型链表（注意构造函数名为 NewT，而非 NewTList）
    l := glist.NewT[int]()

    // 从尾部添加元素
    l.PushBack(1)
    l.PushBack(2)
    l.PushBack(3)

    // 从头部添加元素
    l.PushFront(0)

    // 获取长度
    fmt.Println("Length:", l.Len()) // 输出: Length: 4

    // 获取首尾元素
    fmt.Println("Front:", l.Front().Value) // 输出: Front: 0
    fmt.Println("Back:", l.Back().Value)   // 输出: Back: 3

    // 从头部弹出元素
    front := l.PopFront()
    fmt.Println("PopFront:", front) // 输出: PopFront: 0

    // 遍历链表
    l.IteratorAsc(func(e *glist.TElement[int]) bool {
        fmt.Println("Element:", e.Value)
        return true
    })
}
```

### 链表遍历

泛型链表支持正序和逆序遍历：

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    l := glist.NewTFrom[string]([]string{"a", "b", "c", "d", "e"})

    // 正序遍历
    fmt.Println("Ascending:")
    l.IteratorAsc(func(e *glist.TElement[string]) bool {
        fmt.Println(e.Value)
        return true
    })

    // 逆序遍历
    fmt.Println("Descending:")
    l.IteratorDesc(func(e *glist.TElement[string]) bool {
        fmt.Println(e.Value)
        return true
    })
}
```

### 泛型链表特点

1. **类型安全**：在编译期就能发现类型错误，避免运行时类型断言失败。
2. **高效操作**：支持 `O(1)` 时间复杂度的首尾插入和删除操作。
3. **更好的 IDE 支持**：IDE 能够提供更准确的代码补全和类型提示。

:::tip
推荐在新项目中使用泛型链表 `TList[T]`，它提供了更好的类型安全性和开发体验。所有方法签名与标准库 `container/list.List` 互操作详见 [链表类型-方法介绍](https://goframe.org/docs/components/container-glist-funcs)。
:::

## 传统链表类型

下面介绍传统的链表类型 `glist.List`，这些类型在旧版本中被广泛使用，仍然完全支持。

### 基础使用

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // 默认非并发安全
    l := glist.New()

    // Push
    l.PushBack(1)        // 从后面插入值
    l.PushBack(2)        // 从后面插入值
    e := l.PushFront(0)  // 从前面插入值

    // Insert
    l.InsertBefore(e, -1) // 从 0 的前面插入值
    l.InsertAfter(e, "a") // 从 0 的后面插入值
    fmt.Println(l)

    // Pop 出栈后从 list 中移除
    fmt.Println(l.PopFront()) // 从前面出栈，返回出栈的值
    fmt.Println(l.PopBack())  // 从后面出栈
    fmt.Println(l)

    // All
    fmt.Println(l.FrontAll()) // 正序返回一个副本
    fmt.Println(l.BackAll())  // 逆序返回一个副本

    // Output:
    // [-1,0,a,1,2]
    // -1
    // 2
    // [0,a,1]
    // [0 a 1]
    // [1 a 0]
}
```

### 链表遍历

该示例中我们将通过读锁和写锁遍历一个并发安全的链表，分别通过 `RLockFunc` 和 `LockFunc` 实现：

```go
package main

import (
    "container/list"
    "fmt"
    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // 并发安全链表
    l := glist.NewFrom(garray.NewArrayRange(1, 9, 1).Slice(), true)
    fmt.Println(l)
    // 从头部正序只读遍历
    l.RLockFunc(func(list *list.List) {
        length := list.Len()
        if length > 0 {
            for i, e := 0, list.Front(); i < length; i, e = i+1, e.Next() {
                fmt.Print(e.Value)
            }
        }
    })
    fmt.Println()
    // 从尾部逆序只读遍历
    l.RLockFunc(func(list *list.List) {
        length := list.Len()
        if length > 0 {
            for i, e := 0, list.Back(); i < length; i, e = i+1, e.Prev() {
                fmt.Print(e.Value)
            }
        }
    })

    fmt.Println()

    // 使用 IteratorAsc 从头部正序遍历
    l.IteratorAsc(func(e *glist.Element) bool {
        fmt.Print(e.Value)
        return true
    })
    fmt.Println()
    // 使用 IteratorDesc 从尾部逆序遍历
    l.IteratorDesc(func(e *glist.Element) bool {
        fmt.Print(e.Value)
        return true
    })

    fmt.Println()

    // 写锁遍历并修改节点值
    l.LockFunc(func(list *list.List) {
        length := list.Len()
        if length > 0 {
            for i, e := 0, list.Front(); i < length; i, e = i+1, e.Next() {
                if e.Value == 6 {
                    e.Value = "M"
                    break
                }
            }
        }
    })
    fmt.Println(l)

    // Output:
    // [1,2,3,4,5,6,7,8,9]
    // 123456789
    // 987654321
    // 123456789
    // 987654321
    // [1,2,3,4,5,M,7,8,9]
}
```

### `Push*` 元素项入栈

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    l := glist.NewFrom(g.Slice{1, 2, 3, 4, 5})

    l.PushBack(6)
    fmt.Println(l)

    l.PushFront(0)
    fmt.Println(l)

    // 正数从右边入栈
    l.PushBacks(g.Slice{7, 8})
    fmt.Println(l)

    // 负数从左边入栈
    l.PushFronts(g.Slice{-1, -2})
    fmt.Println(l)

    l.PushFrontList(glist.NewFrom(g.Slice{"a", "b", "c"}))
    l.PushBackList(glist.NewFrom(g.Slice{"d", "e", "f"}))
    fmt.Println(l)

    // Output:
    // [1,2,3,4,5,6]
    // [0,1,2,3,4,5,6]
    // [0,1,2,3,4,5,6,7,8]
    // [-2,-1,0,1,2,3,4,5,6,7,8]
    // [a,b,c,-2,-1,0,1,2,3,4,5,6,7,8,d,e,f]
}
```

### `Pop*` 元素项出栈

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    l := glist.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    fmt.Println(l.PopBack())
    fmt.Println(l.PopBacks(2))
    fmt.Println(l.PopFront())
    fmt.Println(l.PopFronts(2))
    fmt.Println(l)

    fmt.Println(glist.NewFrom(g.Slice{"a", "b", "c", "d"}).PopFrontAll())
    fmt.Println(glist.NewFrom(g.Slice{"a", "b", "c", "d"}).PopBackAll())

    // Output:
    // 9
    // [8 7]
    // 1
    // [2 3]
    // [4,5,6]
    // [a b c d]
    // [d c b a]
}
```

### `Move*/Insert*` 元素项移动、插入

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    l := glist.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7, 8, 9})

    l.MoveToBack(l.Front())        // 将第一个元素(1)移动到最右边: [2,3,4,5,6,7,8,9,1]
    l.MoveToFront(l.Back().Prev()) // 将最后一项的前一个元素(9)移动到最左边: [9,2,3,4,5,6,7,8,1]
    fmt.Println(l)

    // 将 2 移动到栈首元素的前面
    l.MoveBefore(l.Front().Next(), l.Front())
    // 将 8 移动到栈尾元素的后面
    l.MoveAfter(l.Back().Prev(), l.Back())
    fmt.Println(l)

    // 在栈尾元素前插入新元素
    l.InsertBefore(l.Back(), "a")
    // 在栈首元素后插入新元素
    l.InsertAfter(l.Front(), "b")
    fmt.Println(l)

    // Output:
    // [9,2,3,4,5,6,7,8,1]
    // [2,9,3,4,5,6,7,1,8]
    // [2,b,9,3,4,5,6,7,1,a,8]
}
```

### `Join` 元素项串连

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    var l glist.List
    l.PushBacks(g.Slice{"a", "b", "c", "d"})

    fmt.Println(l.Join(","))

    // Output:
    // a,b,c,d
}
```

### `Remove*` 元素项移除

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    l := glist.NewFrom(g.Slice{0, 1, 2, 3, 4, 5, 6, 7, 8, 9})
    fmt.Println(l)

    fmt.Println(l.Remove(l.Front()))
    fmt.Println(l)

    l.Removes([]*glist.Element{l.Front(), l.Front().Next()})
    fmt.Println(l)

    l.RemoveAll()
    fmt.Println(l)

    // Output:
    // [0,1,2,3,4,5,6,7,8,9]
    // 0
    // [1,2,3,4,5,6,7,8,9]
    // [3,4,5,6,7,8,9]
    // []
}
```

### `JSON` 序列化/反序列化

`glist` 容器实现了标准库 `json` 数据格式的序列化/反序列化接口。

- `Marshal`

```go
package main

import (
    "encoding/json"
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    type Student struct {
        Id     int
        Name   string
        Scores *glist.List
    }
    s := Student{
        Id:     1,
        Name:   "john",
        Scores: glist.NewFrom(g.Slice{100, 99, 98}),
    }
    b, _ := json.Marshal(s)
    fmt.Println(string(b))

    // Output:
    // {"Id":1,"Name":"john","Scores":[100,99,98]}
}
```

- `Unmarshal`

```go
package main

import (
    "encoding/json"
    "fmt"
    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
    type Student struct {
        Id     int
        Name   string
        Scores *glist.List
    }
    s := Student{}
    json.Unmarshal(b, &s)
    fmt.Println(s)

    // Output:
    // {1 john [100,99,98]}
}
```

## 相关文档

- [链表类型-glist](https://goframe.org/docs/components/container-glist)
- [链表类型-方法介绍](https://goframe.org/docs/components/container-glist-funcs)
- [链表类型-性能测试](https://goframe.org/docs/components/container-glist-benchmark)
