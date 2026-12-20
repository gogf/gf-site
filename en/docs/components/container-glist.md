---
title: "List"
url: "https://goframe.org/en/docs/components/container-glist"
markdown_url: "https://goframe.org/en/docs/components/container-glist.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 链表类型-glist"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of GoFrame's container/glist concurrency-safe doubly linked list package, covering both traditional List/Element and the v2.10+ native generic TList[T]/TElement[T]. Highlights the generic constructor names glist.NewT and glist.NewTFrom and links to usage examples and the complete method reference."
keywords: ["GoFrame", "GoFrame Framework", "Linked List", "Doubly Linked List", "Concurrent Safe", "glist", "TList", "TElement", "NewT", "NewTFrom", "List", "Element", "Data Structure", "Generic List", "Method Reference", "Go Language"]
---

# List

## Introduction

A doubly linked list with an optional concurrency-safety switch.

**Usage Scenarios**:

Doubly linked list scenarios requiring fast `O(1)` front/back insertions, removals, and relative element movement in either concurrent-safe or non-concurrent-safe mode.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/glist"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/glist](https://pkg.go.dev/github.com/gogf/gf/v2/container/glist)

:::tip
For runnable examples see [List - Usage](https://goframe.org/en/docs/components/container-glist-example); for complete signatures and behaviors of all 40+ exported methods see [List - Methods](https://goframe.org/en/docs/components/container-glist-funcs).
:::

## Generic Support and Constructors

:::tip
Version requirement: `v2.10.0`
:::

Starting from `v2.10`, `glist` provides the native generic doubly linked list `TList[T]` and generic node type `TElement[T]`, eliminating `any` boxing overhead and delivering compile-time type safety:

| Variant | List Type | Element Type | Constructors |
| :--- | :--- | :--- | :--- |
| **Generic (`v2.10+`, Recommended)** | `glist.TList[T any]` | `glist.TElement[T any]` | `glist.NewT[T any](safe ...bool) *TList[T]`<br />`glist.NewTFrom[T any](array []T, safe ...bool) *TList[T]` |
| **Traditional (`any`)** | `glist.List` | `glist.Element` (`= list.Element`) | `glist.New(safe ...bool) *List`<br />`glist.NewFrom(array []any, safe ...bool) *List` |

:::warning Constructor Naming Note
Unlike other generic containers (`NewTArray`, `NewTSet`, `NewTPool`, `NewTRing`), `glist`'s generic constructors are named **`glist.NewT`** and **`glist.NewTFrom`** — **not** `NewTList` or `NewTListFrom`. The optional `safe` parameter enables concurrency safety (defaults to `false`) and cannot be changed after initialization.
:::

### Quick Example

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // Create an empty generic list with NewT (pass true for concurrency safety)
    l1 := glist.NewT[int](true)
    l1.PushBack(10)
    l1.PushFront(5)

    // Initialize a generic list from a slice with NewTFrom
    l2 := glist.NewTFrom([]string{"GoFrame", "TList"}, true)
    l2.IteratorAsc(func(e *glist.TElement[string]) bool {
        fmt.Println(e.Value)
        return true
    })

    fmt.Println(l1.String(), l2.String())
}
```

- `TList[T]` supports `O(1)` front/back insertions and deletions, and also provides `ToList`, `AppendList`, and `AssignList` for interoperating with Go's standard library `*container/list.List` (see [List - Methods](https://goframe.org/en/docs/components/container-glist-funcs)).
- Prefer generic `TList[T]` in new projects for compile-time type checking and assertion-free code.

## Documentation

## Directory Index

- [List - Usage](https://goframe.org/en/docs/components/container-glist-example.md): Complete runnable examples for GoFrame's container/glist doubly linked list package, covering both v2.10+ generic TList…
- [List - Performance](https://goframe.org/en/docs/components/container-glist-benchmark.md): Under the GoFrame framework, the performance test results of the linked list (container/glist). A series of benchmark…
- [List - Methods](https://goframe.org/en/docs/components/container-glist-funcs.md): Complete API reference for GoFrame's container/glist package covering both the traditional List/Element and v2.10+…
