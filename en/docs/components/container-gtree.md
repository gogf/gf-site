---
title: "Tree"
url: "https://goframe.org/en/docs/components/container-gtree"
markdown_url: "https://goframe.org/en/docs/components/container-gtree.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 树形类型-gtree"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive overview of GoFrame's gtree tree container package, covering both traditional and v2.10+ compile-time generic tree structures: Red-Black Tree (RedBlackTree/RedBlackKVTree), AVL Tree (AVLTree/AVLKVTree), and B-Tree (BTree/BKVTree). Details the [K comparable, V any] type constraints, gutil.ComparatorT/ComparatorTStr comparators, NilChecker & SetNilChecker support, v2.10.3 atomic PopLeft/PopRight on red-black trees, and ordered traversal."
keywords: ["GoFrame", "GoFrame Framework", "tree container", "gtree", "concurrency-safe", "Red-black tree", "AVL tree", "BTree", "RedBlackKVTree", "AVLKVTree", "BKVTree", "generic tree", "NilChecker", "SetNilChecker", "PopLeft", "PopRight", "ComparatorT"]
---

# Tree

## Introduction

Tree containers with an optional concurrency-safety switch. Tree data structures support ordered traversal, low memory overhead, stable logarithmic complexity, and large-volume in-memory storage. This package provides three tree implementations, each available in both traditional non-generic and `v2.10+` generic forms:

| Traditional Type | Generic Type (`v2.10+`) | Data Structure | Avg. Complexity | Sorted | Ordered Traversal | Description |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `RedBlackTree` | `RedBlackKVTree[K, V]` | Red-Black Tree | `O(log N)` | Yes | Yes | Strong write performance; supports `Floor`/`Ceiling`/`Flip`, `PopLeft`/`PopRight` (`v2.10.3+`), and `UnmarshalJSON`/`UnmarshalValue` |
| `AVLTree` | `AVLKVTree[K, V]` | Height-Balanced Tree | `O(log N)` | Yes | Yes | Strictly balanced for strong lookup performance; supports `Floor`/`Ceiling`/`Flip` |
| `BTree` | `BKVTree[K, V]` | B-Tree | `O(log N)` | Yes | Yes | Multi-way balanced search tree suited for indexing/large nodes; supports `Height` |

> Reference: [https://en.wikipedia.org/wiki/Binary\_tree](https://en.wikipedia.org/wiki/Binary_tree)

**Application Scenarios**:

Associative arrays, sorted key-value maps, range queries, in-memory indexes, high-volume in-memory CRUD, and concurrency-safe priority queues powered by red-black tree `PopLeft`/`PopRight`.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/gtree"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gtree](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtree)

All tree containers expose very similar APIs and require a key sorting `comparator` function upon initialization. The `gutil` package provides ready-to-use comparators:

```go
// 1. Generic comparators (for RedBlackKVTree / AVLKVTree / BKVTree)
func ComparatorT[T cmp.Ordered](a, b T) int // For built-in ordered types (int, float, string, etc.)
func ComparatorTStr[T any](a, b T) int      // Converts values to strings and compares lexicographically

// 2. Traditional comparators (for RedBlackTree / AVLTree / BTree)
func ComparatorByte(a, b any) int
func ComparatorFloat32(a, b any) int
func ComparatorFloat64(a, b any) int
func ComparatorInt(a, b any) int
func ComparatorInt16(a, b any) int
func ComparatorInt32(a, b any) int
func ComparatorInt64(a, b any) int
func ComparatorInt8(a, b any) int
func ComparatorRune(a, b any) int
func ComparatorString(a, b any) int
func ComparatorTime(a, b any) int
func ComparatorUint(a, b any) int
func ComparatorUint16(a, b any) int
func ComparatorUint32(a, b any) int
func ComparatorUint64(a, b any) int
func ComparatorUint8(a, b any) int
```

:::warning Choosing the Right Comparator
Traditional trees accept `func(v1, v2 any) int`, such as `gutil.ComparatorInt` or `gutil.ComparatorString`. Generic trees accept `func(v1, v2 K) int`, so you must pass `gutil.ComparatorT` (or `gutil.ComparatorTStr`, `cmp.Compare`, or a custom typed comparator)—do **not** pass `any`-based comparators like `gutil.ComparatorInt`.
:::

## Generic Support

:::tip
Version requirement: `v2.10.0` (`RedBlackKVTree.PopLeft`/`PopRight` requires `v2.10.3+`; `Iterator*From` deadlock and early-stop fixes require `v2.10.5+`).
:::

Starting from `v2.10.0`, `gtree` provides generic tree containers: `RedBlackKVTree[K comparable, V any]`, `AVLKVTree[K comparable, V any]`, and `BKVTree[K comparable, V any]`. Their type parameter constraints are:

- `K comparable`: Keys must support `==` / `!=`.
- `V any`: Values can be any Go type.

### Basic Usage

Create and query a generic red-black tree (note: `Get(key)` returns a single value `V`; use `Search(key)` when you need `(value V, found bool)`):

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// Create a generic red-black tree with gutil.ComparatorT
	tree := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int])
	tree.Set(1, "value1")
	tree.Set(2, "value2")

	// Option 1: Get returns typed value V directly (zero value if missing)
	fmt.Println(tree.Get(1))

	// Option 2: Search returns (value V, found bool) without any type assertion
	if value, found := tree.Search(2); found {
		fmt.Println(value)
	}
}
```

### Type Safety Benefits

Generic trees enforce type safety at compile time and eliminate runtime type-assertion panics:

```go
// Traditional approach (requires type assertion)
oldTree := gtree.NewRedBlackTree(gutil.ComparatorInt)
oldTree.Set(1, "value")
oldVal := oldTree.Get(1).(string) // Requires assertion; may panic at runtime

// Generic approach (compile-time type safe)
kvTree := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int])
kvTree.Set(1, "value")
val := kvTree.Get(1)              // val is already string
val2, found := kvTree.Search(1)   // Two-value lookup, also type-safe
fmt.Println(oldVal, val, val2, found)
```

### `NilChecker` Support

:::tip
`NilChecker` is optional. By default, containers fall back to `empty.IsNil` (reflection-based `typed nil` detection). Supplying a custom `NilChecker` eliminates reflection overhead on hot write paths and enables domain-level empty/invalid value filtering. See the dedicated guide: [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker).
:::

For pointers, interfaces, or domain structs, you can pass a checker at construction time via `New*KVTreeWithChecker` or update it dynamically at runtime with `SetNilChecker(checker)` (pass `nil` to restore the default `empty.IsNil` fallback):

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

type Student struct {
	ID   int
	Name string
}

func main() {
	// 1. Configure a custom NilChecker at construction time
	tree := gtree.NewRedBlackKVTreeWithChecker[int, *Student](
		gutil.ComparatorT[int],
		func(s *Student) bool {
			return s == nil || s.ID == 0 // Treat nil or ID==0 as empty/invalid
		},
	)

	tree.Set(1, &Student{ID: 1, Name: "Alice"})
	tree.Set(2, &Student{ID: 0, Name: ""}) // Filtered out and not stored

	_, found := tree.Search(2)
	fmt.Println("found invalid student:", found) // false

	// 2. Dynamically update or reset the checker via SetNilChecker
	tree.SetNilChecker(func(s *Student) bool {
		return s == nil
	})
	tree.Set(2, &Student{ID: 0, Name: "Guest"})
	s, found := tree.Search(2)
	fmt.Println("after updating checker:", found, s.Name) // true Guest
}
```

### Generic Tree Types

All three generic tree containers follow the same construction pattern with generic comparators such as `gutil.ComparatorT`:

```go
// Red-Black Tree (strong write performance; supports PopLeft / PopRight)
rbTree := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int])

// AVL Tree (strictly balanced; strong lookup performance)
avlTree := gtree.NewAVLKVTree[int, string](gutil.ComparatorT[int])

// B-Tree (order m must be >= 3)
bTree := gtree.NewBKVTree[int, string](3, gutil.ComparatorT[int])
```

## Documentation

- [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker)

## Directory Index

- [Tree - Usage](https://goframe.org/en/docs/components/container-gtree-example.md): Practical guide to using GoFrame's gtree containers, covering CRUD and ascending/descending in-order traversal on…
- [Tree - Methods](https://goframe.org/en/docs/components/container-gtree-funcs.md): Comprehensive method reference for GoFrame's gtree package, covering BTree, RedBlackTree, AVLTree, and v2.10+ generic…
