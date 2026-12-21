---
title: "Map - Methods"
url: "https://goframe.org/en/docs/components/container-gmap-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-gmap-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 字典类型-gmap"
published: "2024-11-24"
updated: "2026-12-21"
description: "Comprehensive method reference for GoFrame's container/gmap module, covering v2.10+ generic map constructors (KVMap, ListKVMap, TreeKVMap), NilChecker and SetNilChecker APIs, v2.10.3+ error-returning lazy-loading methods (GetOrSetFuncWithError, SetIfNotExistFuncWithError), and full traditional AnyAnyMap and ListMap operations including iteration, diffing, deep copying, and JSON serialization."
keywords: ["GoFrame", "GoFrame Framework", "gmap", "AnyAnyMap", "KVMap", "ListKVMap", "TreeKVMap", "NilChecker", "SetNilChecker", "GetOrSetFuncWithError", "SetIfNotExistFuncWithError", "Diff", "IsSubOf", "DeepCopy", "IteratorAsc", "IteratorDesc", "map methods", "concurrency safety"]
---

# Map - Methods

:::tip
This method reference is verified against `GoFrame v2.10.7`. For complete API details and latest updates, see [https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap](https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap). For new projects, prefer the `v2.10+` type-safe generic maps `KVMap[K, V]`, `ListKVMap[K, V]`, and `TreeKVMap[K, V]`.
:::

## Generic Map Types and Constructors (`v2.10+`)

Starting from `v2.10`, `gmap` provides three generic map containers with key constraint `K comparable` and value constraint `V any`:

| Generic Type | Underlying Structure | Standard Constructors | Constructors with `NilChecker` |
| :--- | :--- | :--- | :--- |
| `KVMap[K comparable, V any]` | Hash Table (corresponds to `HashMap` / `AnyAnyMap`) | `NewKVMap[K, V](safe ...bool) *KVMap[K, V]`<br />`NewKVMapFrom[K, V](data map[K]V, safe ...bool) *KVMap[K, V]` | `NewKVMapWithChecker[K, V](checker NilChecker[V], safe ...bool) *KVMap[K, V]`<br />`NewKVMapWithCheckerFrom[K, V](data map[K]V, checker NilChecker[V], safe ...bool) *KVMap[K, V]` |
| `ListKVMap[K comparable, V any]` | Hash Table + Doubly Linked List (insertion order, corresponds to `ListMap`) | `NewListKVMap[K, V](safe ...bool) *ListKVMap[K, V]`<br />`NewListKVMapFrom[K, V](data map[K]V, safe ...bool) *ListKVMap[K, V]` | `NewListKVMapWithChecker[K, V](checker NilChecker[V], safe ...bool) *ListKVMap[K, V]`<br />`NewListKVMapWithCheckerFrom[K, V](data map[K]V, nilChecker NilChecker[V], safe ...bool) *ListKVMap[K, V]` |
| `TreeKVMap[K comparable, V any]` | Red-Black Tree (`= gtree.RedBlackKVTree[K, V]`, corresponds to `TreeMap`) | `NewTreeKVMap[K, V](comparator func(v1, v2 K) int, safe ...bool) *TreeKVMap[K, V]`<br />`NewTreeKVMapFrom[K, V](comparator func(v1, v2 K) int, data map[K]V, safe ...bool) *TreeKVMap[K, V]` | **None** — no `NewTreeKVMapWithChecker*` (call `SetNilChecker` or use `gtree.NewRedBlackKVTreeWithChecker*`) |

:::note
Key method differences among the three generic containers:
- `KVMap` and `AnyAnyMap` additionally provide `MapCopy`, `FilterNil`, `LockFunc`, `RLockFunc`, `IsSubOf`, and `Diff`, and `Flip()` returns nothing.
- `ListKVMap` and `ListMap` additionally provide `IteratorAsc` and `IteratorDesc`. Note that **`ListKVMap.Flip() error` returns an `error`** (when key/value type conversion fails), whereas `KVMap.Flip()`, `AnyAnyMap.Flip()`, and `ListMap.Flip()` have no return value.
- `TreeKVMap` (alias of `gtree.RedBlackKVTree`) additionally provides ordered tree methods such as `IteratorAsc`, `IteratorDesc`, `IteratorFrom`, `Left`, `Right`, `Floor`, and `Ceiling`, and `Flip(comparator ...func(v1, v2 K) int)` accepts an optional new key comparator, but it does not provide `*WithError`, `LockFunc`/`RLockFunc`, `Diff`, `IsSubOf`, or `DeepCopy`.
- `NewKVMapFrom` uses `data` directly as the underlying map without copying, whereas `NewListKVMapFrom` copies entries from `data` into its internal list and index map.
:::

## `NilChecker` and `SetNilChecker`

- Description: `NilChecker[V]` defines a custom predicate to decide whether a generic value of type `V` should be treated as `nil`. When unset, containers fall back to reflection-based `empty.IsNil(v)` (which detects `typed nil`). Pass a checker at construction via `NewKVMapWithChecker*` / `NewListKVMapWithChecker*`, or configure/clear it at runtime via `SetNilChecker` (passing `nil` restores the default check).
- Note: Different containers invoke `NilChecker` on different method subsets (for example, `KVMap.Set` and `ListKVMap.Set` do not invoke it, whereas `KVMap.GetOrSet*`, `GetOrSetFunc*WithError`, and `SetIfNotExistFunc*WithError` do). See [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker) for the complete trigger matrix.
- Signature:

```go
type NilChecker[V any] func(V) bool

func NewKVMapWithChecker[K comparable, V any](checker NilChecker[V], safe ...bool) *KVMap[K, V]
func NewKVMapWithCheckerFrom[K comparable, V any](data map[K]V, checker NilChecker[V], safe ...bool) *KVMap[K, V]
func NewListKVMapWithChecker[K comparable, V any](checker NilChecker[V], safe ...bool) *ListKVMap[K, V]
func NewListKVMapWithCheckerFrom[K comparable, V any](data map[K]V, nilChecker NilChecker[V], safe ...bool) *ListKVMap[K, V]

func (m *KVMap[K, V]) SetNilChecker(nilChecker NilChecker[V])
func (m *ListKVMap[K, V]) SetNilChecker(nilChecker NilChecker[V])
func (tree *TreeKVMap[K, V]) SetNilChecker(nilChecker gtree.NilChecker[V])
```

- Example:

```go
func ExampleKVMap_SetNilChecker() {
	type User struct {
		ID int
	}
	m := gmap.NewKVMapWithChecker[string, *User](func(u *User) bool {
		return u == nil || u.ID <= 0
	}, true)

	// Invalid object (ID <= 0) is not cached by GetOrSet
	u1 := m.GetOrSet("u1", &User{ID: 0})
	fmt.Println(u1.ID, m.Contains("u1"))

	// Replace with a zero-reflection pointer nil check at runtime
	m.SetNilChecker(func(u *User) bool {
		return u == nil
	})
	u2 := m.GetOrSet("u1", &User{ID: 0})
	fmt.Println(u2.ID, m.Contains("u1"))

	// Output:
	// 0 false
	// 0 true
}
```

## `GetOrSetFuncWithError`

- Description: Added in `v2.10.3` (available on `KVMap` and `ListKVMap`). If `key` exists, returns its value and `nil` without calling `f`. If `key` does not exist, executes `f()`:
  - If `f()` returns a non-nil error, nothing is stored and `(zeroV, err)` is returned.
  - If `f()` succeeds and the returned value is not judged `nil` (including via `NilChecker`), stores it and returns `(value, nil)`; if judged `nil`, does not store it and returns `(value, nil)`.
- Note: `f` executes without holding the write lock. Use `GetOrSetFuncLockWithError` if you need `f` executed under the write lock to avoid redundant concurrent computation.
- Signature:

```go
func (m *KVMap[K, V]) GetOrSetFuncWithError(key K, f func() (V, error)) (V, error)
func (m *ListKVMap[K, V]) GetOrSetFuncWithError(key K, f func() (V, error)) (V, error)
```

- Example:

```go
func ExampleKVMap_GetOrSetFuncWithError() {
	m := gmap.NewKVMap[string, string](true)

	v, err := m.GetOrSetFuncWithError("k1", func() (string, error) {
		return "", errors.New("load failed")
	})
	fmt.Println(v, err, m.Contains("k1"))

	v, err = m.GetOrSetFuncWithError("k1", func() (string, error) {
		return "val1", nil
	})
	fmt.Println(v, err, m.Contains("k1"))

	// Output:
	//  load failed false
	// val1 <nil> true
}
```

## `GetOrSetFuncLockWithError`

- Description: Added in `v2.10.3` (available on `KVMap` and `ListKVMap`). Behaves like `GetOrSetFuncWithError`, except that `f` executes while holding the write lock (`mutex.Lock`). In concurrent-safe mode (`safe=true`), this prevents duplicate concurrent loads for the same missing key.
- Signature:

```go
func (m *KVMap[K, V]) GetOrSetFuncLockWithError(key K, f func() (V, error)) (V, error)
func (m *ListKVMap[K, V]) GetOrSetFuncLockWithError(key K, f func() (V, error)) (V, error)
```

- Example:

```go
func ExampleListKVMap_GetOrSetFuncLockWithError() {
	m := gmap.NewListKVMap[string, int](true)

	v, err := m.GetOrSetFuncLockWithError("count", func() (int, error) {
		return 42, nil
	})
	fmt.Println(v, err)

	// Key already exists: returns existing value without calling f
	v, err = m.GetOrSetFuncLockWithError("count", func() (int, error) {
		return 0, errors.New("should not be called")
	})
	fmt.Println(v, err)

	// Output:
	// 42 <nil>
	// 42 <nil>
}
```

## `SetIfNotExistFuncWithError`

- Description: Added in `v2.10.3` (available on `KVMap` and `ListKVMap`). If `key` already exists, returns `(false, nil)` without calling `f`. Otherwise executes `f()`:
  - If `f()` returns a non-nil error, nothing is stored and `(false, err)` is returned.
  - If `f()` succeeds and the value is judged `nil` (including via `NilChecker`), nothing is stored and `(true, nil)` is returned.
  - If `f()` succeeds with a valid value, attempts to store it and returns `(true, nil)` if inserted.
- Note: `f` executes without holding the write lock. Use `SetIfNotExistFuncLockWithError` to execute `f` under the write lock.
- Signature:

```go
func (m *KVMap[K, V]) SetIfNotExistFuncWithError(key K, f func() (V, error)) (bool, error)
func (m *ListKVMap[K, V]) SetIfNotExistFuncWithError(key K, f func() (V, error)) (bool, error)
```

- Example:

```go
func ExampleKVMap_SetIfNotExistFuncWithError() {
	m := gmap.NewKVMap[string, string](true)

	ok, err := m.SetIfNotExistFuncWithError("k1", func() (string, error) {
		return "", errors.New("init failed")
	})
	fmt.Println(ok, err)

	ok, err = m.SetIfNotExistFuncWithError("k1", func() (string, error) {
		return "v1", nil
	})
	fmt.Println(ok, err, m.Get("k1"))

	// Output:
	// false init failed
	// true <nil> v1
}
```

## `SetIfNotExistFuncLockWithError`

- Description: Added in `v2.10.3` (available on `KVMap` and `ListKVMap`). Similar to `SetIfNotExistFuncWithError`, except the key existence check and callback `f` run inside the write lock (`mutex.Lock`). Returns `(false, err)` on error without storing; returns `(true, nil)` without storing if the value is judged `nil` (including via `NilChecker`); otherwise stores the value and returns `(true, nil)`.
- Signature:

```go
func (m *KVMap[K, V]) SetIfNotExistFuncLockWithError(key K, f func() (V, error)) (bool, error)
func (m *ListKVMap[K, V]) SetIfNotExistFuncLockWithError(key K, f func() (V, error)) (bool, error)
```

- Example:

```go
func ExampleListKVMap_SetIfNotExistFuncLockWithError() {
	m := gmap.NewListKVMap[string, string](true)

	ok, err := m.SetIfNotExistFuncLockWithError("k1", func() (string, error) {
		return "v1", nil
	})
	fmt.Println(ok, err)

	ok, err = m.SetIfNotExistFuncLockWithError("k1", func() (string, error) {
		return "v2", nil
	})
	fmt.Println(ok, err, m.Get("k1"))

	// Output:
	// true <nil>
	// false <nil> v1
}
```

---

:::tip
The remaining methods below are demonstrated using `AnyAnyMap` (aliased as `Map` / `HashMap`). Unless noted otherwise, `KVMap[K, V]`, `ListKVMap[K, V]`, and all typed hash maps provide identically named methods with their respective `K`/`V` types.
:::

## `New`

- Description: `New` creates and returns an empty `AnyAnyMap`. The `safe` parameter specifies whether to enable concurrency safety (defaults to `false`).
- Signature:

```go
New(safe ...bool) *Map
```

- Example:

```go
func ExampleNew() {
	m := gmap.New()

	// Add data.
	m.Set("key1", "val1")

	// Print size.
	fmt.Println(m.Size())

	addMap := make(map[interface{}]interface{})
	addMap["key2"] = "val2"
	addMap["key3"] = "val3"
	addMap[1] = 1

	fmt.Println(m.Values())

	// Batch add data.
	m.Sets(addMap)

	// Gets the value of the corresponding key.
	fmt.Println(m.Get("key3"))

	// Get the value by key, or set it with given key-value if not exist.
	fmt.Println(m.GetOrSet("key4", "val4"))

	// Set key-value if the key does not exist, then return true; or else return false.
	fmt.Println(m.SetIfNotExist("key3", "val3"))

	// Remove key
	m.Remove("key2")
	fmt.Println(m.Keys())

	// Batch remove keys.
	m.Removes([]interface{}{"key1", 1})
	fmt.Println(m.Keys())

	// Contains checks whether a key exists.
	fmt.Println(m.Contains("key3"))

	// Flip exchanges key-value of the map, it will change key-value to value-key.
	m.Flip()
	fmt.Println(m.Map())

	// Clear deletes all data of the map.
	m.Clear()

	fmt.Println(m.Size())

	// May Output:
	// 1
	// [val1]
	// val3
	// val4
	// false
	// [key4 key1 key3 1]
	// [key4 key3]
	// true
	// map[val3:key3 val4:key4]
	// 0
}
```

## `NewFrom`

- Description: `NewFrom` creates and returns an `AnyAnyMap` initialized with `data`.
- Note: `data` is used directly as the underlying map (no deep copy), so modifying `data` externally may cause race conditions. The optional `safe` parameter enables concurrency safety (`false` by default).
- Signature:

```go
NewFrom(data map[interface{}]interface{}, safe ...bool) *Map
```

- Example:

```go
func ExampleNewFrom() {
	m := gmap.New()

	m.Set("key1", "val1")
	fmt.Println(m)

	n := gmap.NewFrom(m.MapCopy(), true)
	fmt.Println(n)

	// Output:
	// {"key1":"val1"}
	// {"key1":"val1"}
}
```

## `Iterator`

- Description: `Iterator` iterates over the map read-only with custom callback `f`. Returning `true` continues iteration; returning `false` stops it.
- Signature:

```go
Iterator(f func(k interface{}, v interface{}) bool)
```

- Example:

```go
func ExampleAnyAnyMap_Iterator() {
	m := gmap.New()
	for i := 0; i < 10; i++ {
		m.Set(i, i*2)
	}

	var totalKey, totalValue int
	m.Iterator(func(k interface{}, v interface{}) bool {
		totalKey += k.(int)
		totalValue += v.(int)

		return totalKey < 10
	})

	fmt.Println("totalKey:", totalKey)
	fmt.Println("totalValue:", totalValue)

	// May Output:
	// totalKey: 11
	// totalValue: 22
}
```

## `IteratorAsc` / `IteratorDesc`

- Description: Available on ordered maps `ListMap` / `ListKVMap` (as well as tree maps `TreeMap` / `TreeKVMap`). `IteratorAsc` traverses entries read-only in insertion order (or ascending key order for tree maps), while `IteratorDesc` traverses in reverse order. Returning `false` from `f` stops iteration immediately.
- Signature:

```go
func (m *ListKVMap[K, V]) IteratorAsc(f func(key K, value V) bool)
func (m *ListKVMap[K, V]) IteratorDesc(f func(key K, value V) bool)

func (m *ListMap) IteratorAsc(f func(key any, value any) bool)
func (m *ListMap) IteratorDesc(f func(key any, value any) bool)
```

- Example:

```go
func ExampleListKVMap_IteratorAscDesc() {
	m := gmap.NewListKVMap[string, int]()
	m.Set("first", 1)
	m.Set("second", 2)
	m.Set("third", 3)

	m.IteratorAsc(func(k string, v int) bool {
		fmt.Printf("asc %s:%d\n", k, v)
		return true
	})
	m.IteratorDesc(func(k string, v int) bool {
		fmt.Printf("desc %s:%d\n", k, v)
		return true
	})

	// Output:
	// asc first:1
	// asc second:2
	// asc third:3
	// desc third:3
	// desc second:2
	// desc first:1
}
```

## `Clone`

- Description: `Clone` returns a new `AnyAnyMap` (or corresponding `KVMap` / `ListKVMap`) containing a shallow copy of the current map data. For ordered maps (`ListMap` / `ListKVMap`), starting from `v2.10.7`, `Clone` strictly preserves the original insertion order. Note that the cloned instance does not inherit a custom `NilChecker`.
- Signature:

```go
Clone(safe ...bool) *AnyAnyMap
```

- Example:

```go
func ExampleAnyAnyMap_Clone() {
	m := gmap.New()

	m.Set("key1", "val1")
	fmt.Println(m)

	n := m.Clone()
	fmt.Println(n)

	// Output:
	// {"key1":"val1"}
	// {"key1":"val1"}
}
```

## `DeepCopy`

- Description: `DeepCopy` implements `GoFrame`'s deep-copy interface (available on `AnyAnyMap`, `KVMap`, `ListMap`, `ListKVMap`, and all typed hash maps). It recursively deep-copies all values and returns a new container instance as `any` (type-assert to the target pointer type). For ordered maps (`ListMap` / `ListKVMap`), starting from `v2.10.7`, `DeepCopy` also strictly preserves the original insertion order. Note that the copied instance does not inherit a custom `NilChecker`.
- Signature:

```go
func (m *KVMap[K, V]) DeepCopy() any
func (m *ListKVMap[K, V]) DeepCopy() any
func (m *AnyAnyMap) DeepCopy() any
func (m *ListMap) DeepCopy() any
```

- Example:

```go
func ExampleKVMap_DeepCopy() {
	m := gmap.NewKVMap[string, []int](true)
	m.Set("nums", []int{1, 2, 3})

	copied := m.DeepCopy().(*gmap.KVMap[string, []int])
	copied.Get("nums")[0] = 99

	fmt.Println("original:", m.Get("nums"))
	fmt.Println("copied:", copied.Get("nums"))

	// Output:
	// original: [1 2 3]
	// copied: [99 2 3]
}
```

## `Map`

- Description: `Map` returns the underlying data `map`.
- Note: In concurrent-safe mode, it returns a copy of the underlying data; otherwise it returns a direct reference to the underlying map (for `ListMap` / `ListKVMap`, `Map()` always returns a copy).
- Signature:

```go
Map() map[interface{}]interface{}
```

- Example:

```go
func ExampleAnyAnyMap_Map() {
	// non concurrent-safety, direct reference to underlying data
	m1 := gmap.New()
	m1.Set("key1", "val1")
	fmt.Println("m1:", m1)

	n1 := m1.Map()
	fmt.Println("before n1:", n1)
	m1.Set("key1", "val2")
	fmt.Println("after n1:", n1)

	// concurrent-safety, copy of underlying data
	m2 := gmap.New(true)
	m2.Set("key1", "val1")
	fmt.Println("m2:", m2)

	n2 := m2.Map()
	fmt.Println("before n2:", n2)
	m2.Set("key1", "val2")
	fmt.Println("after n2:", n2)

	// Output:
	// m1: {"key1":"val1"}
	// before n1: map[key1:val1]
	// after n1: map[key1:val2]
	// m2: {"key1":"val1"}
	// before n2: map[key1:val1]
	// after n2: map[key1:val1]
}
```

## `MapCopy`

- Description: `MapCopy` returns a shallow copy of the map's underlying data (available on hash maps such as `KVMap` and `AnyAnyMap`).
- Signature:

```go
MapCopy() map[interface{}]interface{}
```

- Example:

```go
func ExampleAnyAnyMap_MapCopy() {
	m := gmap.New()

	m.Set("key1", "val1")
	m.Set("key2", "val2")
	fmt.Println(m)

	n := m.MapCopy()
	fmt.Println(n)

	// Output:
	// {"key1":"val1","key2":"val2"}
	// map[key1:val1 key2:val2]
}
```

## `MapStrAny`

- Description: `MapStrAny` returns a copy of the map's underlying data as `map[string]interface{}`.
- Signature:

```go
MapStrAny() map[string]interface{}
```

- Example:

```go
func ExampleAnyAnyMap_MapStrAny() {
	m := gmap.New()
	m.Set(1001, "val1")
	m.Set(1002, "val2")

	n := m.MapStrAny()
	fmt.Println(n)

	// Output:
	// map[1001:val1 1002:val2]
}
```

## `FilterEmpty`

- Description: `FilterEmpty` deletes all key-value pairs whose value is empty (`0`, `nil`, `false`, `""`, `len(slice/map/chan) == 0`).
- Signature:

```go
FilterEmpty()
```

- Example:

```go
func ExampleAnyAnyMap_FilterEmpty() {
	m := gmap.NewFrom(g.MapAnyAny{
		"k1": "",
		"k2": nil,
		"k3": 0,
		"k4": 1,
	})
	m.FilterEmpty()
	fmt.Println(m.Map())

	// Output:
	// map[k4:1]
}
```

## `FilterNil`

- Description: `FilterNil` deletes all key-value pairs whose value is `nil` (available on hash maps such as `KVMap` and `AnyAnyMap`; internally uses `empty.IsNil` directly and does not invoke a custom `NilChecker`).
- Signature:

```go
FilterNil()
```

- Example:

```go
func ExampleAnyAnyMap_FilterNil() {
	m := gmap.NewFrom(g.MapAnyAny{
		"k1": "",
		"k2": nil,
		"k3": 0,
		"k4": 1,
	})
	m.FilterNil()
	fmt.Println(m.Map())

	// Output:
	// map[k1: k3:0 k4:1]
}
```

## `Set`

- Description: `Set` inserts or updates a `key/value` pair in the map.
- Signature:

```go
Set(key interface{}, value interface{})
```

- Example:

```go
func ExampleAnyAnyMap_Set() {
	m := gmap.New()

	m.Set("key1", "val1")
	fmt.Println(m)

	// Output:
	// {"key1":"val1"}
}
```

## `Sets`

- Description: `Sets` batch-inserts `key/value` pairs into the map.
- Signature:

```go
Sets(data map[interface{}]interface{})
```

- Example:

```go
func ExampleAnyAnyMap_Sets() {
	m := gmap.New()

	addMap := make(map[interface{}]interface{})
	addMap["key1"] = "val1"
	addMap["key2"] = "val2"
	addMap["key3"] = "val3"

	m.Sets(addMap)
	fmt.Println(m)

	// Output:
	// {"key1":"val1","key2":"val2","key3":"val3"}
}
```

## `Search`

- Description: `Search` looks up `key` in the map. If found, returns its value and `found = true`; otherwise returns the zero value and `false`.
- Signature:

```go
Search(key interface{}) (value interface{}, found bool)
```

- Example:

```go
func ExampleAnyAnyMap_Search() {
	m := gmap.New()

	m.Set("key1", "val1")

	value, found := m.Search("key1")
	if found {
		fmt.Println("find key1 value:", value)
	}

	value, found = m.Search("key2")
	if !found {
		fmt.Println("key2 not find")
	}

	// Output:
	// find key1 value: val1
	// key2 not find
}
```

## `Get`

- Description: `Get` returns the value associated with `key`. If `key` does not exist, `AnyAnyMap` returns `nil` (generic `KVMap[K, V]` returns the zero value of `V`).
- Signature:

```go
Get(key interface{}) (value interface{})
```

- Example:

```go
func ExampleAnyAnyMap_Get() {
	m := gmap.New()

	m.Set("key1", "val1")

	fmt.Println("key1 value:", m.Get("key1"))
	fmt.Println("key2 value:", m.Get("key2"))

	// Output:
	// key1 value: val1
	// key2 value: <nil>
}
```

## `Pop`

- Description: `Pop` retrieves and deletes a random key-value pair from the map.
- Signature:

```go
Pop() (key, value interface{})
```

- Example:

```go
func ExampleAnyAnyMap_Pop() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	fmt.Println(m.Pop())

	// May Output:
	// k1 v1
}
```

## `Pops`

- Description: `Pops` retrieves and deletes `size` random key-value pairs from the map. If `size == -1`, all entries are removed and returned.
- Signature:

```go
Pops(size int) map[interface{}]interface{}
```

- Example:

```go
func ExampleAnyAnyMap_Pops() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Pops(-1))
	fmt.Println("size:", m.Size())

	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Pops(2))
	fmt.Println("size:", m.Size())

	// May Output:
	// map[k1:v1 k2:v2 k3:v3 k4:v4]
	// size: 0
	// map[k1:v1 k2:v2]
	// size: 2
}
```

## `GetOrSet`

- Description: `GetOrSet` returns the existing value if `key` exists; otherwise sets `key` to `value` and returns it (if `value` is `nil` or judged `nil` by `NilChecker`, it is not stored but still returned).
- Signature:

```go
GetOrSet(key interface{}, value interface{}) interface{}
```

- Example:

```go
func ExampleAnyAnyMap_GetOrSet() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetOrSet("key1", "NotExistValue"))
	fmt.Println(m.GetOrSet("key2", "val2"))

	// Output:
	// val1
	// val2
}
```

## `GetOrSetFunc`

- Description: `GetOrSetFunc` returns the existing value if `key` exists; otherwise sets `key` to the return value of `f` and returns it (not stored if the return value is judged `nil`).
- Signature:

```go
GetOrSetFunc(key interface{}, f func() interface{}) interface{}
```

- Example:

```go
func ExampleAnyAnyMap_GetOrSetFunc() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetOrSetFunc("key1", func() interface{} {
		return "NotExistValue"
	}))
	fmt.Println(m.GetOrSetFunc("key2", func() interface{} {
		return "NotExistValue"
	}))

	// Output:
	// val1
	// NotExistValue
}
```

## `GetOrSetFuncLock`

- Description: `GetOrSetFuncLock` returns the existing value if `key` exists; otherwise sets `key` to the return value of `f` and returns it.
- Note: Unlike `GetOrSetFunc`, `GetOrSetFuncLock` executes `f` inside the write lock.
- Signature:

```go
GetOrSetFuncLock(key interface{}, f func() interface{}) interface{}
```

- Example:

```go
func ExampleAnyAnyMap_GetOrSetFuncLock() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetOrSetFuncLock("key1", func() interface{} {
		return "NotExistValue"
	}))
	fmt.Println(m.GetOrSetFuncLock("key2", func() interface{} {
		return "NotExistValue"
	}))

	// Output:
	// val1
	// NotExistValue
}
```

## `GetVar`

- Description: `GetVar` retrieves the value for `key` wrapped in a `*gvar.Var`.
- Signature:

```go
GetVar(key interface{}) *gvar.Var
```

- Example:

```go
func ExampleAnyAnyMap_GetVar() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetVar("key1"))
	fmt.Println(m.GetVar("key2").IsNil())

	// Output:
	// val1
	// true
}
```

## `GetVarOrSet`

- Description: `GetVarOrSet` returns the value for `key` wrapped in a `*gvar.Var`. If `key` does not exist, sets it to `value` first and returns the result as `*gvar.Var`.
- Signature:

```go
GetVarOrSet(key interface{}, value interface{}) *gvar.Var
```

- Example:

```go
func ExampleAnyAnyMap_GetVarOrSet() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetVarOrSet("key1", "NotExistValue"))
	fmt.Println(m.GetVarOrSet("key2", "val2"))

	// Output:
	// val1
	// val2
}
```

## `GetVarOrSetFunc`

- Description: `GetVarOrSetFunc` returns the value for `key` wrapped in a `*gvar.Var`. If `key` does not exist, sets it to the return value of `f` and returns the result as `*gvar.Var`.
- Signature:

```go
GetVarOrSetFunc(key interface{}, f func() interface{}) *gvar.Var
```

- Example:

```go
func ExampleAnyAnyMap_GetVarOrSetFunc() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetVarOrSetFunc("key1", func() interface{} {
		return "NotExistValue"
	}))
	fmt.Println(m.GetVarOrSetFunc("key2", func() interface{} {
		return "NotExistValue"
	}))

	// Output:
	// val1
	// NotExistValue
}
```

## `GetVarOrSetFuncLock`

- Description: `GetVarOrSetFuncLock` returns the value for `key` wrapped in a `*gvar.Var`. If `key` does not exist, sets it to the return value of `f` and returns the result as `*gvar.Var`.
- Note: Unlike `GetVarOrSetFunc`, `GetVarOrSetFuncLock` executes `f` inside the write lock, serializing concurrent callers.
- Signature:

```go
GetVarOrSetFuncLock(key interface{}, f func() interface{}) *gvar.Var
```

- Example:

```go
func ExampleAnyAnyMap_GetVarOrSetFuncLock() {
	m := gmap.New()
	m.Set("key1", "val1")

	fmt.Println(m.GetVarOrSetFuncLock("key1", func() interface{} {
		return "NotExistValue"
	}))
	fmt.Println(m.GetVarOrSetFuncLock("key2", func() interface{} {
		return "NotExistValue"
	}))

	// Output:
	// val1
	// NotExistValue
}
```

## `SetIfNotExist`

- Description: If `key` does not exist, `SetIfNotExist` writes `key/value` to the map and returns `true`. If `key` already exists, it ignores `value` and returns `false`.
- Signature:

```go
SetIfNotExist(key interface{}, value interface{}) bool
```

- Example:

```go
func ExampleAnyAnyMap_SetIfNotExist() {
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

## `SetIfNotExistFunc`

- Description: If `key` does not exist, `SetIfNotExistFunc` sets `key` to the return value of `f` and returns `true`. If `key` already exists, it returns `false` without invoking `f`.
- Signature:

```go
SetIfNotExistFunc(key interface{}, f func() interface{}) bool
```

- Example:

```go
func ExampleAnyAnyMap_SetIfNotExistFunc() {
	var m gmap.Map
	fmt.Println(m.SetIfNotExistFunc("k1", func() interface{} {
		return "v1"
	}))
	fmt.Println(m.SetIfNotExistFunc("k1", func() interface{} {
		return "v1"
	}))
	fmt.Println(m.Map())

	// Output:
	// true
	// false
	// map[k1:v1]
}
```

## `SetIfNotExistFuncLock`

- Description: If `key` does not exist, `SetIfNotExistFuncLock` sets `key` to the return value of `f` and returns `true`. If `key` already exists, it returns `false` without invoking `f`.
- Note: Unlike `SetIfNotExistFunc`, `SetIfNotExistFuncLock` executes `f` inside the write lock (`mutex.Lock`).
- Signature:

```go
SetIfNotExistFuncLock(key interface{}, f func() interface{}) bool
```

- Example:

```go
func ExampleAnyAnyMap_SetIfNotExistFuncLock() {
	var m gmap.Map
	fmt.Println(m.SetIfNotExistFuncLock("k1", func() interface{} {
		return "v1"
	}))
	fmt.Println(m.SetIfNotExistFuncLock("k1", func() interface{} {
		return "v1"
	}))
	fmt.Println(m.Map())

	// Output:
	// true
	// false
	// map[k1:v1]
}
```

## `Remove`

- Description: Deletes the entry for `key` from the map and returns its deleted value.
- Signature:

```go
Remove(key interface{}) (value interface{})
```

- Example:

```go
func ExampleAnyAnyMap_Remove() {
	var m gmap.Map
	m.Set("k1", "v1")

	fmt.Println(m.Remove("k1"))
	fmt.Println(m.Remove("k2"))

	// Output:
	// v1
	// <nil>
}
```

## `Removes`

- Description: `Removes` batch-deletes entries from the map by `keys`.
- Signature:

```go
Removes(keys []interface{})
```

- Example:

```go
func ExampleAnyAnyMap_Removes() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	removeList := []interface{}{"k1", "k2"}
	m.Removes(removeList)

	fmt.Println(m.Map())

	// Output:
	// map[k3:v3 k4:v4]
}
```

## `Keys`

- Description: `Keys` returns all keys of the map as a slice.
- Signature:

```go
Keys() []interface{}
```

- Example:

```go
func ExampleAnyAnyMap_Keys() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Keys())

	// May Output:
	// [k1 k2 k3 k4]
}
```

## `Values`

- Description: `Values` returns all values of the map as a slice.
- Signature:

```go
Values() []interface{}
```

- Example:

```go
func ExampleAnyAnyMap_Values() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Values())

	// May Output:
	// [v1 v2 v3 v4]
}
```

## `Contains`

- Description: `Contains` checks whether `key` exists in the map, returning `true` if present and `false` otherwise.
- Note: For `AnyAnyMap`, keys have type `interface{}`, so both type and value must match.
- Signature:

```go
Contains(key interface{}) bool
```

- Example:

```go
func ExampleAnyAnyMap_Contains() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})
	fmt.Println(m.Contains("k1"))
	fmt.Println(m.Contains("k5"))

	// Output:
	// true
	// false
}
```

## `Size`

- Description: `Size` returns the number of entries in the map.
- Signature:

```go
Size() int
```

- Example:

```go
func ExampleAnyAnyMap_Size() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	fmt.Println(m.Size())

	// Output:
	// 4
}
```

## `IsEmpty`

- Description: `IsEmpty` checks whether the map is empty, returning `true` if empty and `false` otherwise.
- Signature:

```go
IsEmpty() bool
```

- Example:

```go
func ExampleAnyAnyMap_IsEmpty() {
	var m gmap.Map
	fmt.Println(m.IsEmpty())

	m.Set("k1", "v1")
	fmt.Println(m.IsEmpty())

	// Output:
	// true
	// false
}
```

## `IsSubOf`

- Description: `IsSubOf` checks whether the current map is a sub-map of `other` (every key in the current map exists in `other` with a value matching `reflect.DeepEqual`). Available on `KVMap`, `AnyAnyMap`, and other hash map types.
- Signature:

```go
func (m *KVMap[K, V]) IsSubOf(other *KVMap[K, V]) bool
func (m *AnyAnyMap) IsSubOf(other *AnyAnyMap) bool
```

- Example:

```go
func ExampleKVMap_IsSubOf() {
	m1 := gmap.NewKVMapFrom(map[string]int{"k1": 1, "k2": 2})
	m2 := gmap.NewKVMapFrom(map[string]int{"k1": 1, "k2": 2, "k3": 3})

	fmt.Println(m1.IsSubOf(m2))
	fmt.Println(m2.IsSubOf(m1))

	// Output:
	// true
	// false
}
```

## `Diff`

- Description: `Diff` compares the current map `m` against `other` and returns three key slices (available on `KVMap`, `AnyAnyMap`, and other hash map types):
  - `addedKeys`: keys present in `other` but not in `m` (keys added when transitioning from `m` to `other`).
  - `removedKeys`: keys present in `m` but not in `other` (keys removed when transitioning from `m` to `other`).
  - `updatedKeys`: keys present in both `m` and `other` whose values differ (`!reflect.DeepEqual`).
- Signature:

```go
func (m *KVMap[K, V]) Diff(other *KVMap[K, V]) (addedKeys, removedKeys, updatedKeys []K)
func (m *AnyAnyMap) Diff(other *AnyAnyMap) (addedKeys, removedKeys, updatedKeys []any)
```

- Example:

```go
func ExampleKVMap_Diff() {
	m1 := gmap.NewKVMapFrom(map[string]string{"a": "1", "b": "2", "c": "3"})
	m2 := gmap.NewKVMapFrom(map[string]string{"a": "10", "b": "2", "d": "4"})

	added, removed, updated := m1.Diff(m2)
	fmt.Println("added:", added)
	fmt.Println("removed:", removed)
	fmt.Println("updated:", updated)

	// Output:
	// added: [d]
	// removed: [c]
	// updated: [a]
}
```

## `Clear`

- Description: `Clear` deletes all entries from the map.
- Signature:

```go
Clear()
```

- Example:

```go
func ExampleAnyAnyMap_Clear() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	m.Clear()

	fmt.Println(m.Map())

	// Output:
	// map[]
}
```

## `Replace`

- Description: `Replace` replaces the underlying data of the map with `data`.
- Signature:

```go
Replace(data map[interface{}]interface{})
```

- Example:

```go
func ExampleAnyAnyMap_Replace() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
	})

	var n gmap.Map
	n.Sets(g.MapAnyAny{
		"k2": "v2",
	})

	fmt.Println(m.Map())

	m.Replace(n.Map())
	fmt.Println(m.Map())

	n.Set("k2", "v1")
	fmt.Println(m.Map())

	// Output:
	// map[k1:v1]
	// map[k2:v2]
	// map[k2:v1]
}
```

## `LockFunc`

- Description: `LockFunc` executes callback `f` inside the write lock (available on hash maps such as `KVMap` and `AnyAnyMap`).
- Signature:

```go
LockFunc(f func(m map[interface{}]interface{}))
```

- Example:

```go
func ExampleAnyAnyMap_LockFunc() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": 1,
		"k2": 2,
		"k3": 3,
		"k4": 4,
	})

	m.LockFunc(func(m map[interface{}]interface{}) {
		totalValue := 0
		for _, v := range m {
			totalValue += v.(int)
		}
		fmt.Println("totalValue:", totalValue)
	})

	// Output:
	// totalValue: 10
}
```

## `RLockFunc`

- Description: `RLockFunc` executes callback `f` inside the read lock (available on hash maps such as `KVMap` and `AnyAnyMap`).
- Signature:

```go
RLockFunc(f func(m map[interface{}]interface{}))
```

- Example:

```go
func ExampleAnyAnyMap_RLockFunc() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": 1,
		"k2": 2,
		"k3": 3,
		"k4": 4,
	})

	m.RLockFunc(func(m map[interface{}]interface{}) {
		totalValue := 0
		for _, v := range m {
			totalValue += v.(int)
		}
		fmt.Println("totalValue:", totalValue)
	})

	// Output:
	// totalValue: 10
}
```

## `Flip`

- Description: `Flip` swaps keys and values in the map.
- Note: `AnyAnyMap.Flip()`, `KVMap.Flip()`, and `ListMap.Flip()` have no return value (`KVMap.Flip()` skips entries whose conversion fails), whereas **`ListKVMap.Flip() error` returns an `error`** immediately if a value cannot convert to `K` or a key cannot convert to `V`. `TreeKVMap.Flip(comparator ...func(v1, v2 K) int)` accepts an optional new key comparator.
- Signature:

```go
func (m *AnyAnyMap) Flip()
func (m *KVMap[K, V]) Flip()
func (m *ListKVMap[K, V]) Flip() error
```

- Example:

```go
func ExampleAnyAnyMap_Flip() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
	})
	m.Flip()
	fmt.Println(m.Map())

	// Output:
	// map[v1:k1]
}
```

## `Merge`

- Description: `Merge` merges another map of the same type (`other`) into the current map.
- Signature:

```go
Merge(other *AnyAnyMap)
```

- Example:

```go
func ExampleAnyAnyMap_Merge() {
	var m1, m2 gmap.Map
	m1.Set("key1", "val1")
	m2.Set("key2", "val2")
	m1.Merge(&m2)
	fmt.Println(m1.Map())

	// Output:
	// map[key1:val1 key2:val2]
}
```

## `String`

- Description: `String` returns the map formatted as a `JSON` string.
- Signature:

```go
String() string
```

- Example:

```go
func ExampleAnyAnyMap_String() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
	})

	fmt.Println(m.String())

	// Output:
	// {"k1":"v1"}
}
```

## `MarshalJSON`

- Description: `MarshalJSON` implements `json.Marshaler` for `json.Marshal`.
- Signature:

```go
MarshalJSON() ([]byte, error)
```

- Example:

```go
func ExampleAnyAnyMap_MarshalJSON() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	bytes, err := m.MarshalJSON()
	if err == nil {
		fmt.Println(gconv.String(bytes))
	}

	// Output:
	// {"k1":"v1","k2":"v2","k3":"v3","k4":"v4"}
}
```

## `UnmarshalJSON`

- Description: `UnmarshalJSON` implements `json.Unmarshaler` for `json.Unmarshal`.
- Signature:

```go
UnmarshalJSON(b []byte) error
```

- Example:

```go
func ExampleAnyAnyMap_UnmarshalJSON() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	var n gmap.Map

	err := n.UnmarshalJSON(gconv.Bytes(m.String()))
	if err == nil {
		fmt.Println(n.Map())
	}

	// Output:
	// map[k1:v1 k2:v2 k3:v3 k4:v4]
}
```

## `UnmarshalValue`

- Description: `UnmarshalValue` implements `GoFrame`'s unified unmarshaling interface, initializing the map from any compatible value.
- Signature:

```go
UnmarshalValue(value interface{}) (err error)
```

- Example:

```go
func ExampleAnyAnyMap_UnmarshalValue() {
	var m gmap.Map
	m.Sets(g.MapAnyAny{
		"k1": "v1",
		"k2": "v2",
		"k3": "v3",
		"k4": "v4",
	})

	var n gmap.Map
	err := n.UnmarshalValue(m.String())
	if err == nil {
		fmt.Println(n.Map())
	}

	// Output:
	// map[k1:v1 k2:v2 k3:v3 k4:v4]
}
```
