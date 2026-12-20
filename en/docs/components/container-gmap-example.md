---
title: "Map - Usage"
url: "https://goframe.org/en/docs/components/container-gmap-example"
markdown_url: "https://goframe.org/en/docs/components/container-gmap-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 字典类型-gmap"
published: "2024-11-24"
updated: "2026-12-18"
description: "Basic usage of GoFrame's gmap module, covering v2.10+ generic maps KVMap, ListKVMap, and TreeKVMap, custom NilChecker and SetNilChecker usage, v2.10.3+ error-returning lazy-loading methods (GetOrSetFuncWithError and SetIfNotExistFuncWithError), as well as concurrency safety switches, ordered traversal, empty-value filtering, and JSON serialization for traditional map types."
keywords: ["GoFrame", "GoFrame Framework", "gmap", "Concurrent Safety", "Data Structure", "Key-Value Operations", "Ordered Traversal", "JSON Serialization", "Dictionary Type", "Switch Parameter", "Generic Map", "KVMap", "ListKVMap", "TreeKVMap", "NilChecker", "SetNilChecker", "GetOrSetFuncWithError", "SetIfNotExistFuncWithError"]
---

# Map - Usage

## Generic Maps (Recommended)

Starting from `v2.10`, `gmap` provides generic maps `KVMap[K comparable, V any]`, `ListKVMap[K comparable, V any]`, and `TreeKVMap[K comparable, V any]` for compile-time type-safe map operations. You can instantiate typed maps with constructors like `NewKVMap[string, int]()`, avoiding type assertions and runtime type errors.

### Generic Hash Map `KVMap`

Note that `Get(key K) (value V)` returns only a single value (the zero value of `V` if the key does not exist). To check whether a key exists, use `Search(key K) (value V, found bool)`.

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	// Create a generic hash map with string keys and int values
	m := gmap.NewKVMap[string, int]()

	// Set key-value pairs
	m.Set("apple", 1)
	m.Set("banana", 2)
	m.Set("orange", 3)

	// Get returns the value directly (zero value if absent)
	fmt.Println("banana:", m.Get("banana")) // Output: banana: 2

	// Search returns both the value and a boolean indicating whether the key exists
	if value, found := m.Search("apple"); found {
		fmt.Println("apple:", value) // Output: apple: 1
	}

	// Retrieve all keys and values (randomized hash order)
	fmt.Println("Keys:", m.Keys())
	fmt.Println("Values:", m.Values())

	// Iterate over all entries
	m.Iterator(func(k string, v int) bool {
		fmt.Printf("%s: %d\n", k, v)
		return true
	})
}
```

### Generic Ordered Map `ListKVMap`

`ListKVMap` combines a hash table with a doubly linked list to preserve insertion order.

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	// Create an insertion-ordered generic map
	m := gmap.NewListKVMap[string, int]()

	// Insert entries in order
	m.Set("third", 3)
	m.Set("first", 1)
	m.Set("second", 2)

	// Iteration preserves insertion order
	m.Iterator(func(k string, v int) bool {
		fmt.Printf("%s: %d\n", k, v)
		return true
	})

	// Output:
	// third: 3
	// first: 1
	// second: 2
}
```

### Generic Tree Map `TreeKVMap`

`TreeKVMap[K comparable, V any]` is a type alias for `gtree.RedBlackKVTree[K, V]`, storing entries sorted according to a generic comparator `func(v1, v2 K) int`. For built-in ordered types (`cmp.Ordered`, such as `string` and `int`), pass the generic comparator `gutil.ComparatorT` (or standard library `cmp.Compare[string]`); do not pass the non-generic `gutil.ComparatorString` (which has signature `func(a, b any) int`).

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// Create a generic tree map using the generic comparator gutil.ComparatorT
	m := gmap.NewTreeKVMap[string, int](gutil.ComparatorT)

	// Insert entries
	m.Set("banana", 2)
	m.Set("apple", 1)
	m.Set("orange", 3)

	// Iteration yields entries sorted by key in ascending order
	m.Iterator(func(k string, v int) bool {
		fmt.Printf("%s: %d\n", k, v)
		return true
	})

	// Output:
	// apple: 1
	// banana: 2
	// orange: 3
}
```

### Custom `nil` Value Checker (`NilChecker`)

:::tip
`NilChecker` is optional and not required for basic usage. By default, generic containers fall back to reflection-based `empty.IsNil`, which already detects `typed nil` values. Supply a custom `NilChecker` when you want to **eliminate reflection overhead on hot paths** or **define business-level "empty/invalid object" filtering rules**. See [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker) for the complete method-level trigger matrix across containers.
:::

:::warning
Pay attention to which methods actually invoke `NilChecker` in `KVMap`:
- **`Set`, `Sets`, and `Replace` do NOT invoke `NilChecker`**: values passed to these methods are written directly into the underlying map.
- **`GetOrSet`, `GetOrSetFunc`, `GetOrSetFuncLock`, `GetVarOrSet*`, `GetOrSetFunc*WithError`, and `SetIfNotExistFunc*WithError`** invoke `NilChecker`: if the value is judged as `nil`, it will **not** be stored in the map.
- In addition to passing a checker at construction time via `NewKVMapWithChecker` / `NewKVMapWithCheckerFrom` (or `NewListKVMapWithChecker*`), you can call `SetNilChecker` at runtime (passing `nil` restores the default `empty.IsNil` check). `TreeKVMap` has no `NewTreeKVMapWithChecker` constructor; configure it via `SetNilChecker`.
:::

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

type User struct {
	ID   int
	Name string
}

func main() {
	// 1. Provide a custom NilChecker at construction: treat nil or ID == 0 as nil/invalid
	m := gmap.NewKVMapWithChecker[string, *User](func(u *User) bool {
		return u == nil || u.ID == 0
	}, true)

	m.Set("user1", &User{ID: 1, Name: "John"})

	// Key "user2" does not exist; GetOrSet tries to store an invalid object:
	// NilChecker returns true, so it is NOT cached in the map, though the value is still returned
	invalid := m.GetOrSet("user2", &User{ID: 0, Name: "Invalid"})
	fmt.Printf("first GetOrSet: %+v, contains user2: %v\n", invalid, m.Contains("user2"))

	// Calling GetOrSetFunc again for "user2" stores and returns the valid object
	valid := m.GetOrSetFunc("user2", func() *User {
		return &User{ID: 2, Name: "Jane"}
	})
	fmt.Printf("second GetOrSetFunc: %+v, contains user2: %v\n", valid, m.Contains("user2"))

	// 2. You can also configure or clear a NilChecker at runtime via SetNilChecker
	m2 := gmap.NewKVMap[string, *User](true)
	m2.SetNilChecker(func(u *User) bool {
		return u == nil || u.Name == ""
	})
	m2.GetOrSet("empty", &User{ID: 3, Name: ""})
	fmt.Println("m2 contains empty:", m2.Contains("empty"))

	// Output:
	// first GetOrSet: &{ID:0 Name:Invalid}, contains user2: false
	// second GetOrSetFunc: &{ID:2 Name:Jane}, contains user2: true
	// m2 contains empty: false
}
```

### Lazy Loading with Error Return (`*WithError`, `v2.10.3+`)

Starting from `v2.10.3`, `KVMap` and `ListKVMap` provide 4 lazy-loading methods that propagate errors from callback functions:

- `GetOrSetFuncWithError(key K, f func() (V, error)) (V, error)`
- `GetOrSetFuncLockWithError(key K, f func() (V, error)) (V, error)`
- `SetIfNotExistFuncWithError(key K, f func() (V, error)) (bool, error)`
- `SetIfNotExistFuncLockWithError(key K, f func() (V, error)) (bool, error)`

When `f` returns a non-nil `error`, nothing is stored in the map and the error is returned (`(zeroV, err)` for `GetOrSet*`, `(false, err)` for `SetIfNotExist*`). When `err == nil` and the returned value is judged `nil` (including by a custom `NilChecker`), it is also not stored. The `*Lock*` variants execute `f` while holding the write lock, preventing redundant concurrent computation in concurrent-safe mode.

```go
package main

import (
	"errors"
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	// 1. KVMap with GetOrSetFuncWithError / GetOrSetFuncLockWithError
	cache := gmap.NewKVMap[string, string](true)

	// Callback returns an error: key is NOT stored
	v, err := cache.GetOrSetFuncWithError("k1", func() (string, error) {
		return "", errors.New("db query failed")
	})
	fmt.Printf("k1 err=%v, val=%q, exists=%v\n", err, v, cache.Contains("k1"))

	// Callback succeeds (executed under write lock to avoid duplicate concurrent loading)
	v, err = cache.GetOrSetFuncLockWithError("k1", func() (string, error) {
		return "loaded-value", nil
	})
	fmt.Printf("k1 err=%v, val=%q, exists=%v\n", err, v, cache.Contains("k1"))

	// 2. ListKVMap with SetIfNotExistFuncWithError / SetIfNotExistFuncLockWithError
	ordered := gmap.NewListKVMap[string, int](true)

	ok, err := ordered.SetIfNotExistFuncWithError("item1", func() (int, error) {
		return 0, errors.New("init error")
	})
	fmt.Printf("item1 ok=%v, err=%v, size=%d\n", ok, err, ordered.Size())

	ok, err = ordered.SetIfNotExistFuncLockWithError("item1", func() (int, error) {
		return 100, nil
	})
	fmt.Printf("item1 ok=%v, err=%v, val=%d\n", ok, err, ordered.Get("item1"))

	// Key already exists: returns (false, nil) without invoking the callback
	ok, err = ordered.SetIfNotExistFuncWithError("item1", func() (int, error) {
		return 200, nil
	})
	fmt.Printf("item1 again ok=%v, err=%v, val=%d\n", ok, err, ordered.Get("item1"))

	// Output:
	// k1 err=db query failed, val="", exists=false
	// k1 err=<nil>, val="loaded-value", exists=true
	// item1 ok=false, err=init error, size=0
	// item1 ok=true, err=<nil>, val=100
	// item1 again ok=false, err=<nil>, val=100
}
```

### Characteristics of Generic Maps

1. **Type safety**: Catches type mismatches at compile time and eliminates runtime type-assertion failures.
2. **Optional custom `nil` checking**: Configure custom `nil` semantics via `NewKVMapWithChecker*`, `NewListKVMapWithChecker*`, or `SetNilChecker` to avoid reflection overhead and filter domain-invalid objects.
3. **First-class error propagation**: `*WithError` methods on `KVMap` and `ListKVMap` cleanly handle fallible data loaders without caching errors.
4. **Better performance and IDE support**: Reduces `any` boxing overhead and enables accurate autocompletion and type hints.

:::tip
Using generic maps `KVMap[K, V]`, `ListKVMap[K, V]`, and `TreeKVMap[K, V]` is recommended for new projects for better type safety and developer experience.
:::

## Traditional Map Types

The traditional non-generic map types widely used in earlier versions remain fully supported in `v2.10+` (and are implemented internally over the generic map types).

### Concurrent Safety

`gmap` supports a concurrency-safety switch that is `not concurrent-safe` by default. You can enable concurrency safety by passing `true` for the `safe` parameter at initialization time (it cannot be changed dynamically at runtime). For example:

```go
m := gmap.New(true)
```

Other concurrent-safe container types in `GoFrame` follow the same initialization switch convention.

### Basic Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	// Create a default gmap object.
	// By default it is not concurrent-safe;
	// pass true during initialization to enable concurrency safety.
	m := gmap.New()

	// Set key-value pairs
	for i := 0; i < 10; i++ {
		m.Set(i, i)
	}
	// Query size
	fmt.Println(m.Size())
	// Batch set key-value pairs (parameter type depends on the map type)
	m.Sets(map[interface{}]interface{}{
		10: 10,
		11: 11,
	})
	fmt.Println(m.Size())

	// Check if key exists
	fmt.Println(m.Contains(1))

	// Query value by key
	fmt.Println(m.Get(1))

	// Delete item
	m.Remove(9)
	fmt.Println(m.Size())

	// Batch delete
	m.Removes([]interface{}{10, 11})
	fmt.Println(m.Size())

	// Current key list (random order)
	fmt.Println(m.Keys())
	// Current value list (random order)
	fmt.Println(m.Values())

	// Query key; write and return the given default value if it does not exist
	fmt.Println(m.GetOrSet(100, 100))

	// Delete key-value pair and return its value
	fmt.Println(m.Remove(100))

	// Traverse map
	m.Iterator(func(k interface{}, v interface{}) bool {
		fmt.Printf("%v:%v ", k, v)
		return true
	})

	// Custom write-lock operation
	m.LockFunc(func(m map[interface{}]interface{}) {
		m[99] = 99
	})

	// Custom read-lock operation
	m.RLockFunc(func(m map[interface{}]interface{}) {
		fmt.Println(m[99])
	})

	// Clear map
	m.Clear()

	// Check if map is empty
	fmt.Println(m.IsEmpty())
}
```

After execution, the output is:

```
10
12
true
1
11
9
[0 1 2 4 6 7 3 5 8]
[3 5 8 0 1 2 4 6 7]
100
100
3:3 5:5 8:8 7:7 0:0 1:1 2:2 4:4 6:6 99
true
```

### Ordered Traversal

Below is a comparison of traversal ordering across the three `map` types:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	array := g.Slice{2, 3, 1, 5, 4, 6, 8, 7, 9}
	hashMap := gmap.New(true)
	listMap := gmap.NewListMap(true)
	treeMap := gmap.NewTreeMap(gutil.ComparatorInt, true)
	for _, v := range array {
		hashMap.Set(v, v)
	}
	for _, v := range array {
		listMap.Set(v, v)
	}
	for _, v := range array {
		treeMap.Set(v, v)
	}
	fmt.Println("HashMap   Keys:", hashMap.Keys())
	fmt.Println("HashMap Values:", hashMap.Values())
	fmt.Println("ListMap   Keys:", listMap.Keys())
	fmt.Println("ListMap Values:", listMap.Values())
	fmt.Println("TreeMap   Keys:", treeMap.Keys())
	fmt.Println("TreeMap Values:", treeMap.Values())
}
```

After execution, the output is:

```
HashMap   Keys: [4 6 8 7 9 2 3 1 5]
HashMap Values: [6 8 4 3 1 5 7 9 2]
ListMap   Keys: [2 3 1 5 4 6 8 7 9]
ListMap Values: [2 3 1 5 4 6 8 7 9]
TreeMap   Keys: [1 2 3 4 5 6 7 8 9]
TreeMap Values: [1 2 3 4 5 6 7 8 9]
```

### `FilterEmpty/FilterNil` Empty Value Filtering

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	m1 := gmap.NewFrom(g.MapAnyAny{
		"k1": "",
		"k2": nil,
		"k3": 0,
		"k4": 1,
	})
	m2 := gmap.NewFrom(g.MapAnyAny{
		"k1": "",
		"k2": nil,
		"k3": 0,
		"k4": 1,
	})
	m1.FilterEmpty()
	m2.FilterNil()
	fmt.Println(m1.Map())
	fmt.Println(m2.Map())

	// Output:
	// map[k4:1]
	// map[k1: k3:0 k4:1]
}
```

### `Flip` Key-Value Reversal

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
	})
	m.Flip()
	fmt.Println(m.Map())

	// May Output:
	// map[v1:k1 v2:k2]
}
```

### `Keys/Values` Key/Value Lists

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Keys())
	fmt.Println(m.Values())

	// May Output:
	// [k1 k2 k3 k4]
	// [v2 v3 v4 v1]
}
```

### `Pop/Pops` Random Pop

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Pop())
	fmt.Println(m.Pops(2))
	fmt.Println(m.Size())

	// May Output:
	// k1 v1
	// map[k2:v2 k4:v4]
	// 1
}
```

### `SetIfNotExist*` Conditional Setting

Conditional setting writes the entry and returns `true` only when the specified key does not exist; otherwise, it ignores the write and returns `false`. Related methods include:

- `SetIfNotExist`
- `SetIfNotExistFunc`
- `SetIfNotExistFuncLock`
- `SetIfNotExistFuncWithError` (`KVMap` / `ListKVMap` only, `v2.10.3+`)
- `SetIfNotExistFuncLockWithError` (`KVMap` / `ListKVMap` only, `v2.10.3+`)

For detailed method descriptions, see [Map - Methods](https://goframe.org/en/docs/components/container-gmap-funcs) or the API documentation.

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	var m gmap.Map
	fmt.Println(m.SetIfNotExist("k1", "v1"))
	fmt.Println(m.SetIfNotExist("k1", "v1"))
	fmt.Println(m.Map())

	// Output:
	// true
	// false
	// map[k1:v1]
}
```

### `Merge` Map Merge

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	var m1, m2 gmap.Map
	m1.Set("key1", "val1")
	m2.Set("key2", "val2")
	m1.Merge(&m2)
	fmt.Println(m1.Map())

	// May Output:
	// map[key1:val1 key2:val2]
}
```

### `JSON` Serialization/Deserialization

All container types under the `gmap` module implement the standard library `json` marshaling and unmarshaling interfaces.

1. `Marshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	m := gmap.New()
	m.Sets(g.MapAnyAny{
		"name":  "john",
		"score": 100,
	})
	b, _ := json.Marshal(m)
	fmt.Println(string(b))
}
```

After execution, the output is:

```
{"name":"john","score":100}
```

2. `Unmarshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gmap"
)

func main() {
	m := gmap.Map{}
	s := []byte(`{"name":"john","score":100}`)
	json.Unmarshal(s, &m)
	fmt.Println(m.Map())
}
```

After execution, the output is:

```
map[name:john score:100]
```
