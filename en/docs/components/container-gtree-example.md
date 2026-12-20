---
title: "Tree - Usage"
url: "https://goframe.org/en/docs/components/container-gtree-example"
markdown_url: "https://goframe.org/en/docs/components/container-gtree-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 树形类型-gtree"
published: "2024-11-24"
updated: "2026-12-18"
description: "Practical guide to using GoFrame's gtree containers, covering CRUD and ascending/descending in-order traversal on traditional RedBlackTree and AVLTree, as well as v2.10+ generic RedBlackKVTree and AVLKVTree examples, custom types with NilChecker filtering, and v2.10.3 atomic PopLeft/PopRight on red-black trees."
keywords: ["GoFrame", "GoFrame Framework", "Tree Structure", "RedBlackTree", "AVLTree", "RedBlackKVTree", "AVLKVTree", "gtree", "Data Structure", "Ordered Traversal", "PopLeft", "PopRight", "NilChecker", "ComparatorT", "Basic Usage", "Example"]
---

# Tree - Usage

## Basic Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	m := gtree.NewRedBlackTree(gutil.ComparatorInt)

	// Set key-value pairs
	for i := 0; i < 10; i++ {
		m.Set(i, i*10)
	}
	// Query size
	fmt.Println(m.Size())
	// Batch set key-value pairs
	m.Sets(map[any]any{
		10: 10,
		11: 11,
	})
	fmt.Println(m.Size())

	// Check existence
	fmt.Println(m.Contains(1))

	// Query value by key
	fmt.Println(m.Get(1))

	// Remove item
	m.Remove(9)
	fmt.Println(m.Size())

	// Batch remove
	m.Removes([]any{10, 11})
	fmt.Println(m.Size())

	// Current list of keys (sorted ascending by comparator)
	fmt.Println(m.Keys())
	// Current list of values (ordered by ascending key)
	fmt.Println(m.Values())

	// Query key; if absent, store and return the given default value
	fmt.Println(m.GetOrSet(100, 100))

	// Remove key-value pair and return the removed value
	fmt.Println(m.Remove(100))

	// Iterate over tree in ascending order
	m.IteratorAsc(func(k any, v any) bool {
		fmt.Printf("%v:%v ", k, v)
		return true
	})
	fmt.Println()

	// Clear tree
	m.Clear()

	// Check if tree is empty
	fmt.Println(m.IsEmpty())
}
```

After execution, the output is:

```text
10
12
true
10
11
9
[0 1 2 3 4 5 6 7 8]
[0 10 20 30 40 50 60 70 80]
100
100
0:0 1:10 2:20 3:30 4:40 5:50 6:60 7:70 8:80 
true
```

## Ascending/Descending Traversal

Ordered traversal of a binary search tree corresponds to **in-order traversal (ascending)** and **reverse in-order traversal (descending)**, provided by `IteratorAsc` and `IteratorDesc` respectively:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	tree := gtree.NewAVLTree(gutil.ComparatorInt)
	for i := 0; i < 10; i++ {
		tree.Set(i, i*10)
	}
	// Print tree structure
	tree.Print()
	// Ascending traversal (in-order)
	fmt.Println("ASC:")
	tree.IteratorAsc(func(key, value any) bool {
		fmt.Println(key, value)
		return true
	})
	// Descending traversal (reverse in-order)
	fmt.Println("DESC:")
	tree.IteratorDesc(func(key, value any) bool {
		fmt.Println(key, value)
		return true
	})
}
```

After execution, the output is:

```text
│           ┌── 9
│       ┌── 8
│   ┌── 7
│   │   │   ┌── 6
│   │   └── 5
│   │       └── 4
└── 3
    │   ┌── 2
    └── 1
        └── 0

ASC:
0 0
1 10
2 20
3 30
4 40
5 50
6 60
7 70
8 80
9 90
DESC:
9 90
8 80
7 70
6 60
5 50
4 40
3 30
2 20
1 10
0 0
```

## Generic Usage Examples

:::tip
Version requirement: `v2.10.0` (`PopLeft` / `PopRight` requires `v2.10.3+`; `Iterator*From` concurrency deadlock and early-stop fixes require `v2.10.5+`).
:::

Starting from `v2.10.0`, `gtree` provides generic tree types (`RedBlackKVTree[K, V]`, `AVLKVTree[K, V]`, `BKVTree[K, V]`) that eliminate type assertions and guarantee compile-time type safety. Be sure to pass a generic comparator (such as `gutil.ComparatorT`), and use `Search(key)` when you need `(value V, found bool)` (`Get(key)` returns only `V`).

### Generic Red-Black Tree

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// Create a generic red-black tree using generic comparator gutil.ComparatorT
	tree := gtree.NewRedBlackKVTree[int, int](gutil.ComparatorT[int])

	// Set key-value pairs
	for i := 0; i < 10; i++ {
		tree.Set(i, i*10)
	}

	// Query size
	fmt.Println(tree.Size())

	// Batch set key-value pairs
	tree.Sets(map[int]int{
		10: 100,
		11: 110,
	})
	fmt.Println(tree.Size())

	// Check existence
	fmt.Println(tree.Contains(1))

	// Look up value: Search returns (value V, found bool) without type assertion
	if value, found := tree.Search(1); found {
		fmt.Println(value) // value is already int
	}

	// Remove item
	tree.Remove(9)
	fmt.Println(tree.Size())

	// Current keys (sorted ascending by comparator)
	fmt.Println(tree.Keys())
	// Current values (ordered by ascending key)
	fmt.Println(tree.Values())

	// Get value or insert default if key does not exist
	fmt.Println(tree.GetOrSet(100, 1000))

	// Iterate in ascending order
	tree.IteratorAsc(func(key int, value int) bool {
		fmt.Printf("%v:%v ", key, value)
		return true
	})
	fmt.Println()

	// Clear tree
	tree.Clear()

	// Check if tree is empty
	fmt.Println(tree.IsEmpty())
}
```

After execution, the output is:

```text
10
12
true
10
11
[0 1 2 3 4 5 6 7 8 10 11]
[0 10 20 30 40 50 60 70 80 100 110]
1000
0:0 1:10 2:20 3:30 4:40 5:50 6:60 7:70 8:80 10:100 11:110 100:1000 
true
```

### Atomic Min/Max Pop on Red-Black Tree (`PopLeft` / `PopRight`)

Since `v2.10.3`, `RedBlackTree` and `RedBlackKVTree[K, V]` provide `PopLeft()` and `PopRight()` to atomically retrieve and remove the minimum or maximum node under a write lock (`O(log N)`). This eliminates the concurrency race window between `Left()` and `Remove()`, making red-black trees ideal for building type-safe concurrent priority queues:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// Create a concurrent-safe generic red-black tree ordered by integer priority
	pq := gtree.NewRedBlackKVTree[int, string](gutil.ComparatorT[int], true)
	pq.Set(3, "low-task")
	pq.Set(1, "urgent-task")
	pq.Set(2, "normal-task")

	// Atomically pop the minimum-key node
	if minNode := pq.PopLeft(); minNode != nil {
		fmt.Printf("PopLeft:  key=%d value=%s\n", minNode.Key, minNode.Value)
	}
	// Atomically pop the maximum-key node
	if maxNode := pq.PopRight(); maxNode != nil {
		fmt.Printf("PopRight: key=%d value=%s\n", maxNode.Key, maxNode.Value)
	}
	// Remaining keys
	fmt.Println("Remaining keys:", pq.Keys())
}
```

After execution, the output is:

```text
PopLeft:  key=1 value=urgent-task
PopRight: key=3 value=low-task
Remaining keys: [2]
```

### Generic AVL Tree

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// Create a concurrent-safe generic AVL tree
	tree := gtree.NewAVLKVTree[string, int](gutil.ComparatorT[string], true)

	// Add entries
	tree.Set("apple", 1)
	tree.Set("banana", 2)
	tree.Set("cherry", 3)
	tree.Set("date", 4)

	// Look up value (use Search to check existence; Get returns only V)
	if value, found := tree.Search("banana"); found {
		fmt.Printf("banana value: %d\n", value)
	}

	// Traverse in ascending order
	tree.IteratorAsc(func(key string, value int) bool {
		fmt.Printf("%s: %d\n", key, value)
		return true
	})

	// Traverse ascending from a specific key and stop early when callback returns false
	// (deadlock and early-stop fixes landed in v2.10.5+)
	fmt.Println("From banana (stop at cherry):")
	tree.IteratorAscFrom("banana", true, func(key string, value int) bool {
		fmt.Printf("%s: %d\n", key, value)
		return key != "cherry"
	})

	// Inspect min and max nodes
	if left := tree.Left(); left != nil {
		fmt.Printf("min key: %s, value: %d\n", left.Key, left.Value)
	}
	if right := tree.Right(); right != nil {
		fmt.Printf("max key: %s, value: %d\n", right.Key, right.Value)
	}
}
```

After execution, the output is:

```text
banana value: 2
apple: 1
banana: 2
cherry: 3
date: 4
From banana (stop at cherry):
banana: 2
cherry: 3
min key: apple, value: 1
max key: date, value: 4
```

### Custom Types with `NilChecker`

For full details on `typed nil` handling and which methods trigger `NilChecker` across containers, see [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker).

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtree"
)

type User struct {
	ID   int
	Name string
	Age  int
}

func main() {
	// Create a generic red-black tree with int keys and *User values.
	// NilChecker is optional: by default it falls back to empty.IsNil (handles typed nil);
	// supplying a custom checker avoids reflection overhead and enables domain-level filtering.
	tree := gtree.NewRedBlackKVTreeWithChecker[int, *User](
		func(a, b int) int {
			if a < b {
				return -1
			} else if a > b {
				return 1
			}
			return 0
		},
		func(user *User) bool {
			// Treat nil pointers or users with ID <= 0 as invalid and skip storing them
			return user == nil || user.ID <= 0
		},
	)

	// Add users
	tree.Set(1, &User{ID: 1, Name: "Alice", Age: 20})
	tree.Set(2, &User{ID: 2, Name: "Bob", Age: 25})
	tree.Set(3, &User{ID: 3, Name: "Charlie", Age: 30})

	// Query user (no type assertion needed)
	if user, found := tree.Search(2); found {
		fmt.Printf("ID: %d, Name: %s, Age: %d\n", user.ID, user.Name, user.Age)
	}

	// Iterate over all users in ascending key order
	tree.IteratorAsc(func(id int, user *User) bool {
		fmt.Printf("ID: %d, Name: %s, Age: %d\n", id, user.Name, user.Age)
		return true
	})

	// Verify NilChecker filtering
	tree.Set(4, &User{ID: 0, Name: "Invalid", Age: 0})
	_, found := tree.Search(4)
	fmt.Printf("User with ID=0 exists: %v\n", found) // false, filtered out by NilChecker
}
```

After execution, the output is:

```text
ID: 2, Name: Bob, Age: 25
ID: 1, Name: Alice, Age: 20
ID: 2, Name: Bob, Age: 25
ID: 3, Name: Charlie, Age: 30
User with ID=0 exists: false
```
