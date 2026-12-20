---
title: "Set - Usage"
url: "https://goframe.org/en/docs/components/container-gset-example"
markdown_url: "https://goframe.org/en/docs/components/container-gset-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 集合类型-gset"
published: "2024-11-24"
updated: "2026-12-18"
description: "Usage guide for GoFrame's gset package, covering v2.10+ generic TSet[T comparable] creation, set operations, custom NilChecker and SetNilChecker (with the crucial behavioral distinction between Add and AddIfNotExist*), as well as traditional set inclusion checks, popping, subset checks, Walk transformations, and JSON serialization/deserialization."
keywords: ["GoFrame", "GoFrame Framework", "set", "gset", "intersection", "difference", "union", "complement", "concurrent safety", "serialization", "Generic Set", "TSet", "NilChecker", "SetNilChecker", "AddIfNotExist", "StrSet", "IntSet"]
---

# Set - Usage

## Generic Set (Recommended)

Starting from `v2.10`, `gset` provides the generic set `TSet[T comparable]` for compile-time type-safe set operations.

### Basic Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	// Create a generic string set
	s := gset.NewTSet[string]()

	// Add elements
	s.Add("apple")
	s.Add("banana")
	s.Add("orange")
	s.Add("apple") // Duplicate elements are ignored

	// Query set size
	fmt.Println("Size:", s.Size()) // Output: Size: 3

	// Check membership
	fmt.Println("Contains apple:", s.Contains("apple")) // Output: Contains apple: true

	// Retrieve all elements (random order)
	fmt.Println("Elements:", s.Slice())

	// Iterate over elements
	s.Iterator(func(v string) bool {
		fmt.Println("Element:", v)
		return true
	})
}
```

### Set Operations

Generic sets support intersection (`Intersect`), union (`Union`), difference (`Diff`), and complement (`Complement`).

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	s1 := gset.NewTSetFrom[int]([]int{1, 2, 3, 4, 5})
	s2 := gset.NewTSetFrom[int]([]int{4, 5, 6, 7, 8})

	// Intersection (order is randomized)
	fmt.Println("Intersect:", s1.Intersect(s2).Slice()) // May Output: [4 5]

	// Union
	fmt.Println("Union:", s1.Union(s2).Slice()) // May Output: [1 2 3 4 5 6 7 8]

	// Difference
	fmt.Println("Diff:", s1.Diff(s2).Slice()) // May Output: [1 2 3]

	// Complement
	full := gset.NewTSetFrom[int]([]int{1, 2, 3, 4, 5, 6, 7, 8, 9, 10})
	fmt.Println("Complement:", s1.Complement(full).Slice()) // May Output: [6 7 8 9 10]
}
```

### Custom `nil` Value Checker (`NilChecker`)

:::warning
Pay close attention to the behavioral difference between **`Add` and `AddIfNotExist*`** in `TSet`:
- **`Add(items ...T)` does NOT invoke `NilChecker`**: all supplied items (including `nil` or invalid domain objects) are written directly into the underlying map. Likewise, `NewTSetWithCheckerFrom(items, checker, safe...)` initializes elements via `Add(items...)`, so its initial `items` slice is not filtered by `checker`.
- **Only `AddIfNotExist`, `AddIfNotExistFunc`, and `AddIfNotExistFuncLock`** invoke `isNil(item)` (using `NilChecker` if configured, or falling back to `empty.IsNil`): if an item is judged `nil`, they immediately return `false` without storing it (and without invoking callback `f`).
- Besides passing a checker at construction via `NewTSetWithChecker` / `NewTSetWithCheckerFrom`, you can set or clear it at runtime via `SetNilChecker` (passing `nil` restores the default check). See [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker) for the complete trigger matrix.
:::

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

type User struct {
	ID   int
	Name string
}

func main() {
	// 1. Create a set with a custom NilChecker: treat nil or ID == 0 as nil/invalid
	s := gset.NewTSetWithChecker[*User](func(u *User) bool {
		return u == nil || u.ID == 0
	}, true)

	// AddIfNotExist triggers NilChecker
	fmt.Println("add John:", s.AddIfNotExist(&User{ID: 1, Name: "John"}))
	fmt.Println("add Jane:", s.AddIfNotExist(&User{ID: 2, Name: "Jane"}))
	fmt.Println("add Invalid:", s.AddIfNotExist(&User{ID: 0, Name: "Invalid"})) // Rejected by NilChecker -> false
	fmt.Println("add nil:", s.AddIfNotExist(nil))                               // Rejected by NilChecker -> false
	fmt.Println("Size:", s.Size())

	// 2. Initialize via NewTSetWithCheckerFrom and update the checker at runtime with SetNilChecker
	s2 := gset.NewTSetWithCheckerFrom[string](
		[]string{"go", "goframe"},
		func(v string) bool { return v == "" },
		true,
	)
	fmt.Println("s2 add empty:", s2.AddIfNotExist(""))
	// Update checker dynamically to also reject "ignored"
	s2.SetNilChecker(func(v string) bool {
		return v == "" || v == "ignored"
	})
	fmt.Println("s2 add ignored:", s2.AddIfNotExist("ignored"))
	fmt.Println("s2 size:", s2.Size())

	// Output:
	// add John: true
	// add Jane: true
	// add Invalid: false
	// add nil: false
	// Size: 2
	// s2 add empty: false
	// s2 add ignored: false
	// s2 size: 2
}
```

### Characteristics of Generic Sets

1. **Type safety**: Catches type mismatches at compile time and eliminates runtime type-assertion failures.
2. **Optional custom `nil` checking**: Configure custom `nil` semantics via `NewTSetWithChecker`, `NewTSetWithCheckerFrom`, or `SetNilChecker` to avoid reflection overhead and reject invalid objects in `AddIfNotExist*`.
3. **Better performance**: Eliminates `any` boxing and type-assertion overhead.
4. **Better IDE support**: Provides accurate autocompletion and type hints.

:::tip
Using the generic set `TSet[T comparable]` is recommended for new projects for better type safety and developer experience.
:::

## Traditional Set Types

The traditional set types (`Set`, `IntSet`, `StrSet`) remain fully supported in `v2.10+` (implemented internally as wrappers over `TSet`).

### Basic Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	// Create a concurrent-safe set object
	s := gset.New(true)

	// Add an item
	s.Add(1)

	// Add items in batch
	s.Add([]interface{}{1, 2, 3}...)

	// Size of the set
	fmt.Println(s.Size())

	// Check if an item exists in the set
	fmt.Println(s.Contains(2))

	// Return items as a slice
	fmt.Println(s.Slice())

	// Remove an item
	s.Remove(3)

	// Iterate through items
	s.Iterator(func(v interface{}) bool {
		fmt.Println("Iterator:", v)
		return true
	})

	// Convert the set to a string
	fmt.Println(s.String())

	// Concurrent-safe write-lock operation
	s.LockFunc(func(m map[interface{}]struct{}) {
		m[4] = struct{}{}
	})

	// Concurrent-safe read-lock operation
	s.RLockFunc(func(m map[interface{}]struct{}) {
		fmt.Println(m)
	})

	// Clear the set
	s.Clear()
	fmt.Println(s.Size())
}
```

After execution, the output is (iteration and element order are randomized):

```
3
true
[1 2 3]
Iterator: 1
Iterator: 2
[1,2]
map[1:{} 2:{} 4:{}]
0
```

### Intersection, Difference, Union, Complement

You can compute intersection, difference, union, and complement via the following methods, each returning a new result set:

```go
func (set *Set) Intersect(others ...*Set) (newSet *Set)
func (set *Set) Diff(others ...*Set) (newSet *Set)
func (set *Set) Union(others ...*Set) (newSet *Set)
func (set *Set) Complement(full *Set) (newSet *Set)
```

1. `Intersect`: Intersection — elements belonging to both `set` and `others`.
2. `Diff`: Difference — elements belonging to `set` and not `others`.
3. `Union`: Union — elements belonging to either `set` or `others`.
4. `Complement`: Complement (precondition: `set` is a subset of `full`) — elements belonging to universal set `full` and not to `set`. If `full` is not a superset of `set`, it returns the difference between `full` and `set`.

Intersection, difference, and union accept variadic set arguments. The simplified example below passes a single set argument:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	s1 := gset.NewFrom(g.Slice{1, 2, 3})
	s2 := gset.NewFrom(g.Slice{4, 5, 6})
	s3 := gset.NewFrom(g.Slice{1, 2, 3, 4, 5, 6, 7})

	// Intersection
	fmt.Println(s3.Intersect(s1).Slice())
	// Difference
	fmt.Println(s3.Diff(s1).Slice())
	// Union
	fmt.Println(s1.Union(s2).Slice())
	// Complement
	fmt.Println(s1.Complement(s3).Slice())
}
```

After execution, the output is (order is randomized):

```
[1 2 3]
[4 5 6 7]
[1 2 3 4 5 6]
[7 4 5 6]
```

### `Contains/ContainsI` Inclusion Judgment

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	var set gset.StrSet
	set.Add("a")
	fmt.Println(set.Contains("a"))
	fmt.Println(set.Contains("A"))
	fmt.Println(set.ContainsI("A"))

	// Output:
	// true
	// false
	// true
}
```

### `Pop/Pops` Set Item Popping

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	var set gset.Set
	set.Add(1, 2, 3, 4)
	fmt.Println(set.Pop())
	fmt.Println(set.Pops(2))
	fmt.Println(set.Size())

	// May Output:
	// 1
	// [2 3]
	// 1
}
```

### `Join` Set Item Concatenation

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	var set gset.Set
	set.Add("a", "b", "c", "d")
	fmt.Println(set.Join(","))

	// May Output:
	// a,b,c,d
}
```

### `IsSubsetOf` Subset Judgment

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var s1, s2 gset.Set
	s1.Add(g.Slice{1, 2, 3}...)
	s2.Add(g.Slice{2, 3}...)
	fmt.Println(s1.IsSubsetOf(&s2))
	fmt.Println(s2.IsSubsetOf(&s1))

	// Output:
	// false
	// true
}
```

### `AddIfNotExist*` Conditional Writing

Conditional writing inserts the item and returns `true` only if it does not already exist (and is not `nil` / not judged `nil` by `NilChecker`); otherwise, it skips writing and returns `false`. Related methods include:

- `AddIfNotExist`
- `AddIfNotExistFunc`
- `AddIfNotExistFuncLock`

For detailed method descriptions, see [Set - Methods](https://goframe.org/en/docs/components/container-gset-funcs) or the API documentation.

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	var set gset.Set
	fmt.Println(set.AddIfNotExist(1))
	fmt.Println(set.AddIfNotExist(1))
	fmt.Println(set.Slice())

	// Output:
	// true
	// false
	// [1]
}
```

### `Walk` Traverse and Modify

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		set    gset.StrSet
		names  = g.SliceStr{"user", "user_detail"}
		prefix = "gf_"
	)
	set.Add(names...)
	// Add prefix for given table names.
	set.Walk(func(item string) string {
		return prefix + item
	})
	fmt.Println(set.Slice())

	// May Output:
	// [gf_user gf_user_detail]
}
```

### `JSON` Serialization/Deserialization

All container types under the `gset` module implement standard library `json` marshaling and unmarshaling interfaces.

1. `Marshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	type Student struct {
		Id     int
		Name   string
		Scores *gset.IntSet
	}
	s := Student{
		Id:     1,
		Name:   "john",
		Scores: gset.NewIntSetFrom([]int{100, 99, 98}),
	}
	b, _ := json.Marshal(s)
	fmt.Println(string(b))
}
```

After execution, the terminal output is (element order is randomized):

```
{"Id":1,"Name":"john","Scores":[100,99,98]}
```

2. `Unmarshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gset"
)

func main() {
	b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
	type Student struct {
		Id     int
		Name   string
		Scores *gset.IntSet
	}
	s := Student{}
	json.Unmarshal(b, &s)
	fmt.Println(s)
}
```

After execution, the output is (element order is randomized):

```
{1 john [100,99,98]}
```
