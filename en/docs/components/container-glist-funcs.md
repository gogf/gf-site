---
title: "List - Methods"
url: "https://goframe.org/en/docs/components/container-glist-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-glist-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 链表类型-glist"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete API reference for GoFrame's container/glist package covering both the traditional List/Element and v2.10+ generic TList[T]/TElement[T]. Highlights the generic constructor names NewT and NewTFrom, details all 40+ exported methods grouped by capability including standard library container/list.List interoperability, and provides runnable Go examples."
keywords: ["GoFrame", "GoFrame Framework", "glist", "Linked List", "Doubly Linked List", "Method Reference", "TList", "TElement", "NewT", "NewTFrom", "List", "Element", "PushFront", "PushBack", "PopFront", "PopBack", "Iterator", "LockFunc", "ToList", "AssignList", "AppendList"]
---

# List - Methods

:::tip
The method list below is verified against `GoFrame v2.10.6` source code. For the complete and latest API reference, see [https://pkg.go.dev/github.com/gogf/gf/v2/container/glist](https://pkg.go.dev/github.com/gogf/gf/v2/container/glist). For new projects, prefer the type-safe generic doubly linked list `TList[T]` introduced in `v2.10`.
:::

## Type Definitions and Constructors

`glist` provides both the generic doubly linked list `TList[T any]` (a native sentinel-ring doubly linked list with zero `any` boxing overhead) and the traditional `List` (a concurrency-safe wrapper around Go's standard library `container/list.List`).

| Variant | List Type | Element Type | Constructors | Underlying Implementation |
| :--- | :--- | :--- | :--- | :--- |
| **Generic (`v2.10+`, Recommended)** | `TList[T any]` | `TElement[T any]` | `NewT[T any](safe ...bool) *TList[T]`<br />`NewTFrom[T any](array []T, safe ...bool) *TList[T]` | Native generic sentinel doubly linked list |
| **Traditional (`any`)** | `List` | `Element` (`= list.Element`) | `New(safe ...bool) *List`<br />`NewFrom(array []any, safe ...bool) *List` | Wraps standard library `*container/list.List` |

:::warning
**Constructor naming note**: The generic constructors are named **`NewT`** and **`NewTFrom`** — **not** `NewTList` or `NewTListFrom`. The optional `safe` parameter controls concurrency safety (defaults to `false`) and cannot be changed after initialization.
:::

### Node Type `TElement[T]` / `Element`

```go
// TElement represents a single node in a generic doubly linked list.
type TElement[T any] struct {
    Value T // Value stored in this node (exported field)
    // unexported next/prev pointers and owning list reference
}

func (e *TElement[T]) Next() *TElement[T] // Returns the next element or nil at the tail / when detached
func (e *TElement[T]) Prev() *TElement[T] // Returns the previous element or nil at the head / when detached

// Element is an alias for standard library container/list.Element (also provides Value, Next(), and Prev()).
type Element = list.Element
```

---

## Push / Insertion Methods (`Push*`)

Signatures below are shown for generic `TList[T]`; traditional `List` exposes identically named methods with `any`, `*Element`, and `*List` in place of `T`, `*TElement[T]`, and `*TList[T]`.

| Method Signature (`TList[T]`) | Description |
| :--- | :--- |
| `PushFront(v T) (e *TElement[T])` | Inserts a new element `v` at the **front** of the list and returns the created node `e`. |
| `PushBack(v T) (e *TElement[T])` | Inserts a new element `v` at the **back** of the list and returns the created node `e`. |
| `PushFronts(values []T)` | Iterates `values` in order and inserts each element at the **front** (note: calling `PushFronts([]int{1, 2, 3})` on an empty list results in `[3, 2, 1]` from front to back). |
| `PushBacks(values []T)` | Inserts all elements of `values` at the **back** in slice order. |
| `PushFrontList(other *TList[T])` | Inserts a copy of `other` at the **front** of `l` preserving `other`'s element order. `l` and `other` may be the same list, and neither may be `nil`. |
| `PushBackList(other *TList[T])` | Inserts a copy of `other` at the **back** of `l` preserving `other`'s element order. `l` and `other` may be the same list, and neither may be `nil`. |

---

## Pop Methods (`Pop*`)

| Method Signature (`TList[T]`) | Description |
| :--- | :--- |
| `PopFront() (value T)` | Removes and returns the **front** element value; returns the zero value of `T` (`nil` for `List`) if empty. |
| `PopBack() (value T)` | Removes and returns the **back** element value; returns the zero value of `T` (`nil` for `List`) if empty. |
| `PopFronts(max int) (values []T)` | Removes up to `max` elements from the **front** and returns them as a slice; pops all elements if `max <= 0` or `max >= len`. |
| `PopBacks(max int) (values []T)` | Removes up to `max` elements from the **back** and returns them in pop order (reverse of list order); pops all elements if `max <= 0` or `max >= len`. |
| `PopFrontAll() []T` | Removes and returns all elements from the **front** (equivalent to `PopFronts(-1)`). |
| `PopBackAll() []T` | Removes and returns all elements from the **back** (equivalent to `PopBacks(-1)`). |

---

## Read, Peek, and Length Methods

| Method Signature (`TList[T]`) | Description |
| :--- | :--- |
| `Front() (e *TElement[T])` | Returns the first element node, or `nil` if the list is empty. |
| `Back() (e *TElement[T])` | Returns the last element node, or `nil` if the list is empty. |
| `FrontValue() (value T)` | Returns the value of the first element without removing it (zero value of `T` / `nil` if empty). |
| `BackValue() (value T)` | Returns the value of the last element without removing it (zero value of `T` / `nil` if empty). |
| `FrontAll() (values []T)` | Returns a non-destructive slice snapshot of all values from **front to back**. |
| `BackAll() (values []T)` | Returns a non-destructive slice snapshot of all values from **back to front**. |
| `Len() (length int)` | Returns the number of elements in `O(1)` time. |
| `Size() int` | Alias for `Len()`. |

---

## Relative Insertion and Movement Methods

| Method Signature (`TList[T]`) | Description |
| :--- | :--- |
| `InsertBefore(p *TElement[T], v T) (e *TElement[T])` | Inserts `v` immediately **before** `p` and returns the new node; returns `nil` without modifying the list if `p` does not belong to `l`. `p` must not be `nil`. |
| `InsertAfter(p *TElement[T], v T) (e *TElement[T])` | Inserts `v` immediately **after** `p` and returns the new node; returns `nil` without modifying the list if `p` does not belong to `l`. `p` must not be `nil`. |
| `MoveBefore(e, p *TElement[T])` | Moves element `e` immediately **before** `p`; no-op if `e == p` or either does not belong to `l`. Neither may be `nil`. |
| `MoveAfter(e, p *TElement[T])` | Moves element `e` immediately **after** `p`; no-op if `e == p` or either does not belong to `l`. Neither may be `nil`. |
| `MoveToFront(e *TElement[T])` | Moves element `e` to the **front** of the list; no-op if `e` does not belong to `l` or is already first. `e` must not be `nil`. |
| `MoveToBack(e *TElement[T])` | Moves element `e` to the **back** of the list; no-op if `e` does not belong to `l` or is already last. `e` must not be `nil`. |

:::tip
Note that `InsertBefore(p, v)` and `InsertAfter(p, v)` take the **anchor element `p` first and value `v` second**, which is the reverse of Go's standard library `container/list` parameter order `(v, mark)`.
:::

---

## Removal and Clearing Methods

| Method Signature (`TList[T]`) | Description |
| :--- | :--- |
| `Remove(e *TElement[T]) (value T)` | Removes `e` from `l` if it belongs to `l` and returns `e.Value`. `e` must not be `nil`. |
| `Removes(es []*TElement[T])` | Batch-removes all elements in `es` that belong to `l`. |
| `RemoveAll()` | Removes all elements from the list. |
| `Clear()` | Alias for `RemoveAll()`. |

---

## Iteration and Custom Locking

| Method Signature (`TList[T]`) | Description |
| :--- | :--- |
| `Iterator(f func(e *TElement[T]) bool)` | Alias for `IteratorAsc`; iterates read-only from front to back under `RLock` until `f` returns `false`. |
| `IteratorAsc(f func(e *TElement[T]) bool)` | Iterates read-only in **ascending order (front to back)** under `RLock`; return `true` to continue or `false` to stop. |
| `IteratorDesc(f func(e *TElement[T]) bool)` | Iterates read-only in **descending order (back to front)** under `RLock`; return `true` to continue or `false` to stop. |
| `RLockFunc(f func(list *list.List))` | Executes callback `f` under `RLock`. Passes the underlying `*list.List` directly for `List`, or a temporary converted `*list.List` for `TList[T]`. |
| `LockFunc(f func(list *list.List))` | Executes callback `f` under `Lock`. Operates directly on the underlying `*list.List` for `List`; for `TList[T]`, converts to `*list.List`, calls `f`, and writes the result back via `assignList` (silently skipping elements incompatible with `T`). |

---

## Standard Library `*container/list.List` Interoperability (`TList[T]` Only)

Generic `TList[T]` provides three additional exported methods for interoperating with Go's standard library `*container/list.List` (not present on traditional `List`):

| Method Signature (`TList[T]` Only) | Description |
| :--- | :--- |
| `ToList() *list.List` | Converts all elements of `TList[T]` in order into a newly allocated `*container/list.List`. |
| `AppendList(nl *list.List)` | Appends elements from `nl` whose dynamic type is assignable to `T` to the back of `TList[T]`, silently skipping incompatible elements. |
| `AssignList(nl *list.List) int` | Clears `TList[T]`, copies all elements from `nl` assignable to `T`, and returns the count of skipped incompatible elements. |

---

## Formatting, Deep Copy, and JSON Serialization

| Method Signature (`TList[T]`) | Description |
| :--- | :--- |
| `Join(glue string) string` | Converts elements to strings and joins them with separator `glue`. |
| `String() string` | Implements `fmt.Stringer`, returning `"[a,b,c]"` (equivalent to `"[" + l.Join(",") + "]"`), or `""` if `l == nil`. |
| `DeepCopy() any` | Deep-copies the list and all of its elements while preserving the `safe` setting; returns `nil` safely when `l == nil`. |
| `MarshalJSON() ([]byte, error)` | Implements `json.Marshaler` using a **value receiver**, serializing `FrontAll()` as a JSON array. |
| `UnmarshalJSON(b []byte) error` | Implements `json.Unmarshaler`, decoding a JSON array into the list (`TList[T]` resets existing elements first). |
| `UnmarshalValue(value any) (err error)` | Implements `GoFrame`'s `gconv` conversion hook, accepting JSON `string`/`[]byte` or any slice type. |

---

## Comprehensive Usage Example

```go
package main

import (
    "container/list"
    "encoding/json"
    "fmt"

    "github.com/gogf/gf/v2/container/glist"
)

func main() {
    // 1. Create a concurrency-safe generic list using NewTFrom (constructor is NewT/NewTFrom, not NewTList)
    l := glist.NewTFrom([]int{10, 20, 30}, true)
    l.PushFront(5)
    l.PushBacks([]int{40, 50})
    fmt.Println("list:", l.String(), "len:", l.Len()) // [5,10,20,30,40,50] len: 6

    // 2. Relative insert & move (anchor p first, value v second)
    head := l.Front()
    inserted := l.InsertAfter(head, 7)
    l.MoveToBack(inserted)
    fmt.Println("after insert & move:", l.FrontAll()) // [5 10 20 30 40 50 7]

    // 3. Pop & reverse read-only iteration
    fmt.Println("pop front:", l.PopFront(), "pop back:", l.PopBack()) // 5, 7
    fmt.Println("pop fronts(2):", l.PopFronts(2))                     // [10 20]

    var descVals []int
    l.IteratorDesc(func(e *glist.TElement[int]) bool {
        descVals = append(descVals, e.Value)
        return true
    })
    fmt.Println("desc:", descVals) // [50 40 30]

    // 4. Interoperate with standard library *container/list.List (ToList / AppendList / AssignList)
    stdList := list.New()
    stdList.PushBack(100)
    stdList.PushBack("incompatible-string")
    stdList.PushBack(200)

    skipped := l.AssignList(stdList)
    fmt.Println("after AssignList:", l.Join(" -> "), "skipped:", skipped) // 100 -> 200 skipped: 1

    // 5. JSON marshaling, unmarshaling, and DeepCopy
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
