---
title: "链表类型-方法介绍"
url: "https://goframe.org/docs/components/container-glist-funcs"
markdown_url: "https://goframe.org/docs/components/container-glist-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 链表类型-glist"
published: "2026-12-18"
updated: "2026-12-18"
description: "全面梳理GoFrame框架container/glist组件中传统List/Element与v2.10+泛型TList[T]/TElement[T]的完整方法参考，重点说明泛型构造函数NewT与NewTFrom的命名规范，按功能分组详解40+导出方法的签名、行为差异（含标准库list.List互操作方法）及完整可运行代码示例。"
keywords: ["GoFrame", "GoFrame框架", "glist", "链表类型", "双向链表", "方法介绍", "TList", "TElement", "NewT", "NewTFrom", "List", "Element", "PushFront", "PushBack", "PopFront", "PopBack", "Iterator", "LockFunc", "ToList", "AssignList", "AppendList"]
---

# 链表类型-方法介绍

:::tip
以下方法列表基于 `GoFrame v2.10.6` 源码整理，更多细节及最新更新请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/glist](https://pkg.go.dev/github.com/gogf/gf/v2/container/glist)。新项目推荐优先使用 `v2.10+` 提供的类型安全泛型双向链表 `TList[T]`。
:::

## 类型定义与构造函数

`glist` 同时提供泛型双向链表 `TList[T any]`（自研哨兵环形双向链表，无 `any` 装箱开销）与传统双向链表 `List`（封装 Go 标准库 `container/list.List`）。

| 类别 | 链表类型 | 节点类型 | 构造函数 | 底层实现 |
| :--- | :--- | :--- | :--- | :--- |
| **泛型（`v2.10+`，推荐）** | `TList[T any]` | `TElement[T any]` | `NewT[T any](safe ...bool) *TList[T]`<br />`NewTFrom[T any](array []T, safe ...bool) *TList[T]` | 原生泛型哨兵双向链表 |
| **传统（`any`）** | `List` | `Element`（`= list.Element`） | `New(safe ...bool) *List`<br />`NewFrom(array []any, safe ...bool) *List` | 封装标准库 `*container/list.List` |

:::warning
**构造函数命名注意**：泛型链表的构造函数为 **`NewT`** 与 **`NewTFrom`**，**并非** `NewTList` 或 `NewTListFrom`！参数 `safe` 用于指定是否开启并发安全开关，默认为 `false`，初始化后不可更改。
:::

### 节点类型 `TElement[T]` / `Element`

```go
// TElement 表示泛型双向链表中的单个节点
type TElement[T any] struct {
    Value T // 节点存储的值（导出字段）
    // 包含未导出的前后指针与所属链表引用
}

func (e *TElement[T]) Next() *TElement[T] // 返回后继节点，若已是尾节点或已脱离链表则返回 nil
func (e *TElement[T]) Prev() *TElement[T] // 返回前驱节点，若已是头节点或已脱离链表则返回 nil

// Element 是标准库 container/list.Element 的类型别名（同样提供 Value 字段与 Next()/Prev() 方法）
type Element = list.Element
```

---

## 写入与入队方法（`Push*`）

以下签名以泛型 `TList[T]` 为主列出；传统 `List` 具有完全同名方法（仅将 `T` 换为 `any`、`*TElement[T]` 换为 `*Element`、`*TList[T]` 换为 `*List`）。

| 方法签名（`TList[T]`） | 说明 |
| :--- | :--- |
| `PushFront(v T) (e *TElement[T])` | 在链表**头部**插入单个元素 `v`，返回新节点指针 `e`。 |
| `PushBack(v T) (e *TElement[T])` | 在链表**尾部**插入单个元素 `v`，返回新节点指针 `e`。 |
| `PushFronts(values []T)` | 按切片顺序依次从链表**头部**插入多个元素（注意：对空链表调用 `PushFronts([]int{1, 2, 3})` 后，从头到尾顺序为 `[3, 2, 1]`）。 |
| `PushBacks(values []T)` | 按切片顺序依次从链表**尾部**插入多个元素（顺序保持与 `values` 一致）。 |
| `PushFrontList(other *TList[T])` | 将链表 `other` 的副本整体插入到当前链表**头部**（保持 `other` 原有顺序）；`l` 与 `other` 可以是同一链表，但均不可为 `nil`。 |
| `PushBackList(other *TList[T])` | 将链表 `other` 的副本整体插入到当前链表**尾部**（保持 `other` 原有顺序）；`l` 与 `other` 可以是同一链表，但均不可为 `nil`。 |

---

## 弹出与出队方法（`Pop*`）

| 方法签名（`TList[T]`） | 说明 |
| :--- | :--- |
| `PopFront() (value T)` | 移除并返回链表**头部**元素值；若链表为空，返回 `T` 的零值（传统 `List` 返回 `nil`）。 |
| `PopBack() (value T)` | 移除并返回链表**尾部**元素值；若链表为空，返回 `T` 的零值（传统 `List` 返回 `nil`）。 |
| `PopFronts(max int) (values []T)` | 从链表**头部**依次弹出最多 `max` 个元素并返回切片；当 `max <= 0` 或 `max >= 链表长度` 时弹出全部元素。 |
| `PopBacks(max int) (values []T)` | 从链表**尾部**依次弹出最多 `max` 个元素并返回切片（按弹出顺序排列，即原链表逆序）；当 `max <= 0` 或 `max >= 链表长度` 时弹出全部元素。 |
| `PopFrontAll() []T` | 从**头部**弹出全部元素并返回切片（等价于 `PopFronts(-1)`）。 |
| `PopBackAll() []T` | 从**尾部**弹出全部元素并返回切片（等价于 `PopBacks(-1)`）。 |

---

## 读取与长度查询方法

| 方法签名（`TList[T]`） | 说明 |
| :--- | :--- |
| `Front() (e *TElement[T])` | 返回链表头部节点指针；链表为空时返回 `nil`。 |
| `Back() (e *TElement[T])` | 返回链表尾部节点指针；链表为空时返回 `nil`。 |
| `FrontValue() (value T)` | 返回头部元素的值（不移除节点）；链表为空时返回 `T` 的零值（`List` 返回 `nil`）。 |
| `BackValue() (value T)` | 返回尾部元素的值（不移除节点）；链表为空时返回 `T` 的零值（`List` 返回 `nil`）。 |
| `FrontAll() (values []T)` | 复制并返回从**头到尾**全部元素值的切片（不修改链表）。 |
| `BackAll() (values []T)` | 复制并返回从**尾到头**全部元素值的切片（不修改链表）。 |
| `Len() (length int)` | 返回当前链表元素数量，时间复杂度为 `O(1)`。 |
| `Size() int` | `Len()` 的别名方法。 |

---

## 相对位置插入与移动方法

| 方法签名（`TList[T]`） | 说明 |
| :--- | :--- |
| `InsertBefore(p *TElement[T], v T) (e *TElement[T])` | 在节点 `p` **之前**插入新元素 `v` 并返回新节点；若 `p` 不属于当前链表则不修改并返回 `nil`。`p` 不可为 `nil`。 |
| `InsertAfter(p *TElement[T], v T) (e *TElement[T])` | 在节点 `p` **之后**插入新元素 `v` 并返回新节点；若 `p` 不属于当前链表则不修改并返回 `nil`。`p` 不可为 `nil`。 |
| `MoveBefore(e, p *TElement[T])` | 将节点 `e` 移动至节点 `p` **之前**；若 `e`/`p` 不属于当前链表或 `e == p`，不作修改。两者均不可为 `nil`。 |
| `MoveAfter(e, p *TElement[T])` | 将节点 `e` 移动至节点 `p` **之后**；若 `e`/`p` 不属于当前链表或 `e == p`，不作修改。两者均不可为 `nil`。 |
| `MoveToFront(e *TElement[T])` | 将节点 `e` 移动至链表**头部**；若 `e` 不属于当前链表或已在头部，不作修改。`e` 不可为 `nil`。 |
| `MoveToBack(e *TElement[T])` | 将节点 `e` 移动至链表**尾部**；若 `e` 不属于当前链表或已在尾部，不作修改。`e` 不可为 `nil`。 |

:::tip
请注意 `InsertBefore(p, v)` 与 `InsertAfter(p, v)` 的参数顺序是**锚点节点 `p` 在前，新值 `v` 在后**，与 Go 标准库 `container/list` 的 `(v, mark)` 顺序相反。
:::

---

## 删除与清空方法

| 方法签名（`TList[T]`） | 说明 |
| :--- | :--- |
| `Remove(e *TElement[T]) (value T)` | 若节点 `e` 属于当前链表，则将其移除并返回 `e.Value`；`e` 不可为 `nil`。 |
| `Removes(es []*TElement[T])` | 批量移除节点切片 `es` 中属于当前链表的全部节点。 |
| `RemoveAll()` | 移除链表中的所有元素。 |
| `Clear()` | `RemoveAll()` 的别名方法。 |

---

## 遍历与自定义锁操作

| 方法签名（`TList[T]`） | 说明 |
| :--- | :--- |
| `Iterator(f func(e *TElement[T]) bool)` | `IteratorAsc` 的别名，持有读锁从头到尾遍历节点；回调 `f` 返回 `false` 时立即中止遍历。 |
| `IteratorAsc(f func(e *TElement[T]) bool)` | 持有读锁按**正序（从头到尾）**遍历所有节点；回调返回 `true` 继续，`false` 停止。 |
| `IteratorDesc(f func(e *TElement[T]) bool)` | 持有读锁按**逆序（从尾到头）**遍历所有节点；回调返回 `true` 继续，`false` 停止。 |
| `RLockFunc(f func(list *list.List))` | 在读锁保护下执行回调 `f`。对传统 `List` 直接传入底层 `*list.List`；对泛型 `TList[T]` 会先转换为临时 `*list.List` 传入。 |
| `LockFunc(f func(list *list.List))` | 在写锁保护下执行回调 `f`。对传统 `List` 直接操作底层 `*list.List`；对泛型 `TList[T]` 会先转换为 `*list.List` 交给 `f` 修改，执行完毕后再写回 `TList[T]`（注意：回调中插入的与 `T` 类型不兼容的元素会被跳过）。 |

---

## 标准库 `*container/list.List` 互操作（仅 `TList[T]`）

泛型链表 `TList[T]` 额外提供了 3 个与 Go 标准库 `*container/list.List` 双向转换的导出方法（传统 `List` 无此 3 个方法）：

| 方法签名（仅 `TList[T]`） | 说明 |
| :--- | :--- |
| `ToList() *list.List` | 将当前 `TList[T]` 中的全部元素按顺序拷贝到一个新的 `*container/list.List` 并返回。 |
| `AppendList(nl *list.List)` | 将标准库链表 `nl` 中可类型断言为 `T` 的元素依次追加到当前链表尾部，不兼容类型的元素会被静默跳过。 |
| `AssignList(nl *list.List) int` | 先清空当前 `TList[T]`，再将 `nl` 中可类型断言为 `T` 的元素依次写入，并返回被跳过的不兼容元素数量。 |

---

## 格式化、深拷贝与序列化方法

| 方法签名（`TList[T]`） | 说明 |
| :--- | :--- |
| `Join(glue string) string` | 将链表元素转换为字符串后使用分隔符 `glue` 拼接返回。 |
| `String() string` | 实现 `fmt.Stringer` 接口，返回形如 `"[a,b,c]"` 的字符串（等价于 `"[" + l.Join(",") + "]"`；当 `l == nil` 时返回 `""`）。 |
| `DeepCopy() any` | 深拷贝链表及其全部元素，并保留原链表的并发安全开关设置；当 `l == nil` 时安全返回 `nil`。 |
| `MarshalJSON() ([]byte, error)` | 采用**值接收者**实现 `json.Marshaler`，将 `FrontAll()` 序列化为 JSON 数组。 |
| `UnmarshalJSON(b []byte) error` | 实现 `json.Unmarshaler`，将 JSON 数组反序列化到链表中（`TList[T]` 会先重置原链表数据）。 |
| `UnmarshalValue(value any) (err error)` | 实现 `GoFrame` 的 `gconv` 通用转换接口，支持从 JSON 字符串/`[]byte` 或任意切片类型转换写入。 |

---

## 综合使用示例

```go
package main

import (
    "container/list"
    "encoding/json"
    "fmt"

    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // 1. 使用 NewT / NewTFrom 创建并发安全的泛型链表（注意构造器名为 NewT 而非 NewTList）
    l := glist.NewTFrom([]int{10, 20, 30}, true)
    l.PushFront(5)
    l.PushBacks([]int{40, 50})
    fmt.Println("list:", l.String(), "len:", l.Len()) // [5,10,20,30,40,50] len: 6

    // 2. 相对位置插入与节点移动（参数顺序为锚点 p 在前、新值 v 在后）
    head := l.Front()
    inserted := l.InsertAfter(head, 7)
    l.MoveToBack(inserted)
    fmt.Println("after insert & move:", l.FrontAll()) // [5 10 20 30 40 50 7]

    // 3. 弹出与只读遍历
    fmt.Println("pop front:", l.PopFront(), "pop back:", l.PopBack()) // 5, 7
    fmt.Println("pop fronts(2):", l.PopFronts(2))                     // [10 20]

    var descVals []int
    l.IteratorDesc(func(e *glist.TElement[int]) bool {
        descVals = append(descVals, e.Value)
        return true
    })
    fmt.Println("desc:", descVals) // [50 40 30]

    // 4. 与标准库 *container/list.List 互操作（ToList / AppendList / AssignList）
    stdList := list.New()
    stdList.PushBack(100)
    stdList.PushBack("incompatible-string")
    stdList.PushBack(200)

    skipped := l.AssignList(stdList)
    fmt.Println("after AssignList:", l.Join(" -> "), "skipped:", skipped) // 100 -> 200 skipped: 1

    // 5. JSON 序列化、反序列化与深拷贝
    b, err := json.Marshal(l)
    if err != nil {
        panic(err)
    }
    fmt.Println("json:", string(b)) // [100,200]

    cloned := l.DeepCopy().(*glist.TList[int])
    cloned.PushBack(300)
    fmt.Println("origin:", l.String(), "cloned:", cloned.String()) // [100,200] [100,200,300]
}
```
