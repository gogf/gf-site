---
slug: '/docs/components/container-glist'
title: '链表类型-glist'
sidebar_position: 3
hide_title: true
keywords: [GoFrame,GoFrame框架,链表,双向链表,并发安全,glist,TList,TElement,NewT,NewTFrom,List,Element,数据结构,泛型链表,方法介绍,Go语言]
description: '介绍GoFrame框架container/glist并发安全双向链表组件，包含传统List/Element与v2.10+新增的原生泛型链表TList[T]及节点类型TElement[T]，明确说明泛型构造函数glist.NewT与glist.NewTFrom的命名规范并提供快速上手与方法文档导航。'
---

## 基本介绍

带并发安全开关的双向链表。

**使用场景**：

需要在并发安全或非并发安全场景下高效进行首尾插入、删除及相对位置移动的双向链表场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/glist"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/glist](https://pkg.go.dev/github.com/gogf/gf/v2/container/glist)

:::tip
更多可运行示例请参考 [链表类型-基本使用](./链表类型-基本使用.md)，40+ 导出方法的完整签名与行为说明请参考 [链表类型-方法介绍](./链表类型-方法介绍.md)。
:::

## 泛型支持与构造函数

:::tip
版本要求：`v2.10.0`
:::

从 `v2.10` 版本开始，`glist` 新增了原生泛型双向链表类型 `TList[T]` 与泛型节点类型 `TElement[T]`，无 `any` 装箱开销，并在编译期提供完整的类型安全检查：

| 类别 | 链表类型 | 节点类型 | 构造函数 |
| :--- | :--- | :--- | :--- |
| **泛型（`v2.10+`，推荐）** | `glist.TList[T any]` | `glist.TElement[T any]` | `glist.NewT[T any](safe ...bool) *TList[T]`<br />`glist.NewTFrom[T any](array []T, safe ...bool) *TList[T]` |
| **传统（`any`）** | `glist.List` | `glist.Element`（`= list.Element`） | `glist.New(safe ...bool) *List`<br />`glist.NewFrom(array []any, safe ...bool) *List` |

:::warning 构造函数命名注意
与其他泛型容器（如 `NewTArray`、`NewTSet`、`NewTPool`、`NewTRing`）不同，`glist` 的泛型构造函数命名为 **`glist.NewT`** 与 **`glist.NewTFrom`**，**并非** `NewTList` 或 `NewTListFrom`！可选参数 `safe` 用于指定是否开启并发安全开关，默认为 `false`，初始化后不可更改。
:::

### 快速示例

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // 使用 NewT 创建空泛型链表（可选传入 true 开启并发安全）
    l1 := glist.NewT[int](true)
    l1.PushBack(10)
    l1.PushFront(5)

    // 使用 NewTFrom 从切片初始化泛型链表
    l2 := glist.NewTFrom([]string{"GoFrame", "TList"}, true)
    l2.IteratorAsc(func(e *glist.TElement[string]) bool {
        fmt.Println(e.Value)
        return true
    })

    fmt.Println(l1.String(), l2.String())
}
```

- `TList[T]` 支持 `O(1)` 时间复杂度的首尾插入与删除操作，并额外提供与标准库 `*container/list.List` 互操作的 `ToList`、`AppendList`、`AssignList` 方法（详见 [链表类型-方法介绍](./链表类型-方法介绍.md)）。
- 推荐在新项目中使用泛型链表 `TList[T]`，享受编译时类型检查带来的安全性与零断言体验。

## 相关文档
import DocCardList from '@theme/DocCardList';

<DocCardList />
