---
title: "Set - Methods"
url: "https://goframe.org/en/docs/components/container-gset-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-gset-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 集合类型-gset"
published: "2024-11-24"
updated: "2026-12-21"
description: "Comprehensive method reference for GoFrame's container/gset module, covering v2.10+ generic TSet[T comparable] constructors, NilChecker and SetNilChecker APIs, DeepCopy, conditional writes (AddIfNotExist*), set algebra (Intersect, Diff, Union, Complement), membership checks, Walk transformations, and JSON/UnmarshalValue serialization examples."
keywords: ["GoFrame", "GoFrame Framework", "Set Type", "gset", "TSet", "Set", "IntSet", "StrSet", "NilChecker", "NewTSet", "NewTSetFrom", "NewTSetWithChecker", "NewTSetWithCheckerFrom", "SetNilChecker", "DeepCopy", "AddIfNotExist", "IsSubsetOf", "UnmarshalValue", "Concurrent Safety"]
---

# Set - Methods

:::tip
This method reference is verified against `GoFrame v2.10.7`. For complete API details and latest updates, see [https://pkg.go.dev/github.com/gogf/gf/v2/container/gset](https://pkg.go.dev/github.com/gogf/gf/v2/container/gset). For new projects, prefer the `v2.10+` type-safe generic set `TSet[T comparable]`.
:::

## Generic Set Type and Constructors (`v2.10+`)

Starting from `v2.10`, `gset` provides the generic set `TSet[T comparable]` (backed by `map[T]struct{}`), and implements `Set`, `IntSet`, and `StrSet` as wrappers over `TSet`:

| Set Type | Element Type | Constructors |
| :--- | :--- | :--- |
| `TSet[T comparable]` (`v2.10+`, recommended) | Any `comparable` type `T` | `NewTSet[T](safe ...bool) *TSet[T]`<br />`NewTSetFrom[T](items []T, safe ...bool) *TSet[T]`<br />`NewTSetWithChecker[T](checker NilChecker[T], safe ...bool) *TSet[T]`<br />`NewTSetWithCheckerFrom[T](items []T, checker NilChecker[T], safe ...bool) *TSet[T]` |
| `Set` | `any` | `New(safe ...bool) *Set` / `NewSet(safe ...bool) *Set` / `NewFrom(items any, safe ...bool) *Set` |
| `IntSet` | `int` | `NewIntSet(safe ...bool) *IntSet` / `NewIntSetFrom(items []int, safe ...bool) *IntSet` |
| `StrSet` | `string` | `NewStrSet(safe ...bool) *StrSet` / `NewStrSetFrom(items []string, safe ...bool) *StrSet` |

## `NilChecker` and `SetNilChecker`

- Description: `NilChecker[T]` defines a custom predicate to determine whether a generic element of type `T` should be treated as `nil`. When unset, `TSet` falls back to reflection-based `empty.IsNil(v)` (which detects `typed nil`). Pass a checker at construction via `NewTSetWithChecker` / `NewTSetWithCheckerFrom`, or configure/clear it at runtime via `SetNilChecker` (passing `nil` restores the default check).
- Note:
  - In `TSet`, **only `AddIfNotExist`, `AddIfNotExistFunc`, and `AddIfNotExistFuncLock`** invoke `NilChecker`: if an element is judged `nil`, they immediately return `false` without adding it (and without invoking callback `f`).
  - `Add` and `NewTSetWithCheckerFrom` (which internally calls `Add`) do **not** invoke `NilChecker`. See [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker) for the complete trigger matrix.
- Signature:

```go
type NilChecker[T any] func(T) bool

func NewTSet[T comparable](safe ...bool) *TSet[T]
func NewTSetFrom[T comparable](items []T, safe ...bool) *TSet[T]
func NewTSetWithChecker[T comparable](checker NilChecker[T], safe ...bool) *TSet[T]
func NewTSetWithCheckerFrom[T comparable](items []T, checker NilChecker[T], safe ...bool) *TSet[T]

func (set *TSet[T]) SetNilChecker(nilChecker NilChecker[T])
```

- Example:

```go
func ExampleTSet_NilChecker() {
	s := gset.NewTSetWithChecker[string](func(v string) bool {
		return v == ""
	}, true)

	fmt.Println(s.AddIfNotExist("go"))
	fmt.Println(s.AddIfNotExist(""))
	fmt.Println(s.Size())

	// Replace NilChecker dynamically at runtime
	s.SetNilChecker(func(v string) bool {
		return v == "" || v == "skip"
	})
	fmt.Println(s.AddIfNotExist("skip"))

	// Output:
	// true
	// false
	// 1
	// false
}
```

---

:::tip
The remaining methods below are demonstrated using `StrSet`; generic `TSet[T]`, `Set`, and `IntSet` provide identically named methods (`ContainsI` is exclusive to `StrSet`).
:::

## `NewStrSet`

- Description: `NewStrSet` creates and returns an empty string set. The `safe` parameter specifies whether to enable concurrency safety (`false` by default).
- Signature:

```go
func NewStrSet(safe ...bool) *StrSet
```

- Example:

```go
func ExampleNewStrSet() {
	strSet := gset.NewStrSet(true)
	strSet.Add([]string{"str1", "str2", "str3"}...)
	fmt.Println(strSet.Slice())

	// May Output:
	// [str3 str1 str2]
}
```

## `NewStrSetFrom`

- Description: `NewStrSetFrom` creates a string set from a given slice. The `safe` parameter specifies whether to enable concurrency safety (`false` by default).
- Signature:

```go
func NewStrSetFrom(items []string, safe ...bool) *StrSet
```

- Example:

```go
func ExampleNewStrSetFrom() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	fmt.Println(strSet.Slice())

	// May Output:
	// [str1 str2 str3]
}
```

## `Add`

- Description: `Add` adds one or more elements to the set. Note that in `TSet`, `Add` does not invoke `NilChecker`.
- Signature:

```go
func (set *StrSet) Add(item ...string)
```

- Example:

```go
func ExampleStrSet_Add() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	strSet.Add("str")
	fmt.Println(strSet.Slice())
	fmt.Println(strSet.AddIfNotExist("str"))

	// May Output:
	// [str str1 str2 str3]
	// false
}
```

## `AddIfNotExist`

- Description: `AddIfNotExist` checks whether `item` exists in the set. If it does not exist, adds `item` to the set and returns `true`; otherwise does nothing and returns `false`.
- Note: If `item` is `nil` (or judged `nil` by `NilChecker` in generic `TSet`), this method does nothing and immediately returns `false`.
- Signature:

```go
func (set *StrSet) AddIfNotExist(item string) bool
```

- Example:

```go
func ExampleStrSet_AddIfNotExist() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	strSet.Add("str")
	fmt.Println(strSet.Slice())
	fmt.Println(strSet.AddIfNotExist("str"))

	// May Output:
	// [str str1 str2 str3]
	// false
}
```

## `AddIfNotExistFunc`

- Description: `AddIfNotExistFunc` checks whether `item` exists in the set. If it does not exist and callback `f` returns `true`, adds `item` to the set and returns `true`; otherwise does nothing and returns `false`. Callback `f` executes without holding the write lock.
- Note: If `item` is `nil` (or judged `nil` by `NilChecker` in generic `TSet`), this method immediately returns `false` without invoking `f`.
- Signature:

```go
func (set *StrSet) AddIfNotExistFunc(item string, f func() bool) bool
```

- Example:

```go
func ExampleStrSet_AddIfNotExistFunc() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	strSet.Add("str")
	fmt.Println(strSet.Slice())
	fmt.Println(strSet.AddIfNotExistFunc("str5", func() bool {
		return true
	}))

	// May Output:
	// [str1 str2 str3 str]
	// true
}
```

## `AddIfNotExistFuncLock`

- Description: `AddIfNotExistFuncLock` is similar to `AddIfNotExistFunc`, except that callback `f` executes inside the write lock when multiple goroutines invoke it concurrently. Locking is active only when the set was created with `safe = true`; otherwise it behaves identically to `AddIfNotExistFunc`.
- Note: If `item` is `nil` (or judged `nil` by `NilChecker` in generic `TSet`), this method immediately returns `false` without invoking `f`.
- Signature:

```go
func (set *StrSet) AddIfNotExistFuncLock(item string, f func() bool) bool
```

- Example:

```go
func ExampleStrSet_AddIfNotExistFuncLock() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	strSet.Add("str")
	fmt.Println(strSet.Slice())
	fmt.Println(strSet.AddIfNotExistFuncLock("str4", func() bool {
		return true
	}))

	// May Output:
	// [str1 str2 str3 str]
	// true
}
```

## `Clear`

- Description: `Clear` deletes all elements from the set.
- Signature:

```go
func (set *StrSet) Clear()
```

- Example:

```go
func ExampleStrSet_Clear() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	fmt.Println(strSet.Size())
	strSet.Clear()
	fmt.Println(strSet.Size())

	// Output:
	// 3
	// 0
}
```

## `Intersect`

- Description: `Intersect` computes the intersection of `set` and one or more `others`, returning a new set `newSet` containing elements present in `set` and in every non-nil set in `others` (`v2.10.7` fixed multi-set intersection calculation).
- Signature:

```go
func (set *StrSet) Intersect(others ...*StrSet) (newSet *StrSet)
```

- Example:

```go
func ExampleStrSet_Intersect() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c"}...)
	var s2 gset.StrSet
	s2.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s2.Intersect(s1).Slice())

	// May Output:
	// [c a b]
}
```

## `Diff`

- Description: `Diff` computes the difference from `set` to `others`, returning a new set `newSet` containing elements in `set` that are not present in any of the sets in `others`. Note that `others` accepts multiple sets (`v2.10.7` fixed sequential subtraction when multiple sets are passed).
- Signature:

```go
func (set *StrSet) Diff(others ...*StrSet) (newSet *StrSet)
```

- Example:

```go
func ExampleStrSet_Diff() {
	s1 := gset.NewStrSetFrom([]string{"a", "b", "c"}, true)
	s2 := gset.NewStrSetFrom([]string{"a", "b", "c", "d"}, true)
	fmt.Println(s2.Diff(s1).Slice())

	// Output:
	// [d]
}
```

## `Union`

- Description: `Union` computes the union of `set` and `others` and returns a new set `newSet`.
- Signature:

```go
func (set *StrSet) Union(others ...*StrSet) (newSet *StrSet)
```

- Example:

```go
func ExampleStrSet_Union() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	s2 := gset.NewStrSet(true)
	s2.Add([]string{"a", "b", "d"}...)
	fmt.Println(s1.Union(s2).Slice())

	// May Output:
	// [a b c d]
}
```

## `Complement`

- Description: `Complement` computes the complement of `set` relative to `full` and returns a new set `newSet`.
- Signature:

```go
func (set *StrSet) Complement(full *StrSet) (newSet *StrSet)
```

- Example:

```go
func ExampleStrSet_Complement() {
	strSet := gset.NewStrSetFrom([]string{"str1", "str2", "str3", "str4", "str5"}, true)
	s := gset.NewStrSetFrom([]string{"str1", "str2", "str3"}, true)
	fmt.Println(s.Complement(strSet).Slice())

	// May Output:
	// [str4 str5]
}
```

## `Contains`

- Description: `Contains` checks whether the set contains `item`.
- Signature:

```go
func (set *StrSet) Contains(item string) bool
```

- Example:

```go
func ExampleStrSet_Contains() {
	var set gset.StrSet
	set.Add("a")
	fmt.Println(set.Contains("a"))
	fmt.Println(set.Contains("A"))

	// Output:
	// true
	// false
}
```

## `ContainsI`

- Description: `ContainsI` checks whether the set contains `item` using case-insensitive matching (available on `StrSet` only).
- Signature:

```go
func (set *StrSet) ContainsI(item string) bool
```

- Example:

```go
func ExampleStrSet_ContainsI() {
	var set gset.StrSet
	set.Add("a")
	fmt.Println(set.ContainsI("a"))
	fmt.Println(set.ContainsI("A"))

	// Output:
	// true
	// true
}
```

## `Equal`

- Description: `Equal` checks whether two sets are equal (same size and exact same elements).
- Signature:

```go
func (set *StrSet) Equal(other *StrSet) bool
```

- Example:

```go
func ExampleStrSet_Equal() {
	s1 := gset.NewStrSetFrom([]string{"a", "b", "c"}, true)
	s2 := gset.NewStrSetFrom([]string{"a", "b", "c", "d"}, true)
	fmt.Println(s2.Equal(s1))

	s3 := gset.NewStrSetFrom([]string{"a", "b", "c"}, true)
	s4 := gset.NewStrSetFrom([]string{"a", "b", "c"}, true)
	fmt.Println(s3.Equal(s4))

	// Output:
	// false
	// true
}
```

## `IsSubsetOf`

- Description: `IsSubsetOf` checks whether the current set `set` is a subset of `other`.
- Signature:

```go
func (set *StrSet) IsSubsetOf(other *StrSet) bool
```

- Example:

```go
func ExampleStrSet_IsSubsetOf() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	var s2 gset.StrSet
	s2.Add([]string{"a", "b", "d"}...)
	fmt.Println(s2.IsSubsetOf(s1))

	// Output:
	// true
}
```

## `Iterator`

- Description: `Iterator` iterates over `set` in randomized order using callback `f`. Returning `true` continues iteration; returning `false` stops it.
- Signature:

```go
func (set *StrSet) Iterator(f func(v string) bool)
```

- Example:

```go
func ExampleStrSet_Iterator() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	s1.Iterator(func(v string) bool {
		fmt.Println("Iterator", v)
		return true
	})

	// May Output:
	// Iterator a
	// Iterator b
	// Iterator c
	// Iterator d
}
```

## `Join`

- Description: `Join` concatenates all elements of the set into a single string separated by `glue`.
- Signature:

```go
func (set *StrSet) Join(glue string) string
```

- Example:

```go
func ExampleStrSet_Join() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s1.Join(","))

	// May Output:
	// b,c,d,a
}
```

## `LockFunc`

- Description: `LockFunc` locks `set` for writing (when concurrency safety is enabled) and executes callback `f`.
- Signature:

```go
func (set *StrSet) LockFunc(f func(m map[string]struct{}))
```

- Example:

```go
func ExampleStrSet_LockFunc() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"1", "2"}...)
	s1.LockFunc(func(m map[string]struct{}) {
		m["3"] = struct{}{}
	})
	fmt.Println(s1.Slice())

	// May Output:
	// [2 3 1]
}
```

## `RLockFunc`

- Description: `RLockFunc` locks `set` for reading (when concurrency safety is enabled) and executes callback `f`.
- Signature:

```go
func (set *StrSet) RLockFunc(f func(m map[string]struct{}))
```

- Example:

```go
func ExampleStrSet_RLockFunc() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	s1.RLockFunc(func(m map[string]struct{}) {
		fmt.Println(m)
	})

	// Output:
	// map[a:{} b:{} c:{} d:{}]
}
```

## `Merge`

- Description: `Merge` merges all elements from `others` into `set`.
- Signature:

```go
func (set *StrSet) Merge(others ...*StrSet) *StrSet
```

- Example:

```go
func ExampleStrSet_Merge() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c"}...)

	s2 := gset.NewStrSetFrom([]string{"d", "e"}, true)
	fmt.Println(s1.Merge(s2).Slice())

	// May Output:
	// [a b c d e]
}
```

## `Pop`

- Description: `Pop` randomly retrieves and deletes one element from the set.
- Signature:

```go
func (set *StrSet) Pop() string
```

- Example:

```go
func ExampleStrSet_Pop() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)

	fmt.Println(s1.Pop())

	// May Output:
	// a
}
```

## `Pops`

- Description: `Pops` randomly pops and deletes `size` elements from the set. If `size == -1`, all elements are popped and returned.
- Signature:

```go
func (set *StrSet) Pops(size int) []string
```

- Example:

```go
func ExampleStrSet_Pops() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	for _, v := range s1.Pops(2) {
		fmt.Println(v)
	}

	// May Output:
	// a
	// b
}
```

## `Remove`

- Description: `Remove` deletes `item` from the set.
- Signature:

```go
func (set *StrSet) Remove(item string)
```

- Example:

```go
func ExampleStrSet_Remove() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	s1.Remove("a")
	fmt.Println(s1.Slice())

	// May Output:
	// [b c d]
}
```

## `Size`

- Description: `Size` returns the number of elements in the set.
- Signature:

```go
func (set *StrSet) Size() int
```

- Example:

```go
func ExampleStrSet_Size() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s1.Size())

	// Output:
	// 4
}
```

## `Slice`

- Description: `Slice` returns all elements of the set as a slice.
- Signature:

```go
func (set *StrSet) Slice() []string
```

- Example:

```go
func ExampleStrSet_Slice() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s1.Slice())

	// May Output:
	// [a b c d]
}
```

## `String`

- Description: `String` returns the set formatted as a JSON-like array string (e.g., `["a","b","c","d"]`; numeric strings or numbers are formatted without quotes, e.g., `[100,99,98]`).
- Signature:

```go
func (set *StrSet) String() string
```

- Example:

```go
func ExampleStrSet_String() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"a", "b", "c", "d"}...)
	fmt.Println(s1.String())

	// May Output:
	// ["a","b","c","d"]
}
```

## `Sum`

- Description: `Sum` sums all elements of the set as integers. Note: elements must be convertible to integers; otherwise the result will be unexpected.
- Signature:

```go
func (set *StrSet) Sum() (sum int)
```

- Example:

```go
func ExampleStrSet_Sum() {
	s1 := gset.NewStrSet(true)
	s1.Add([]string{"1", "2", "3", "4"}...)
	fmt.Println(s1.Sum())

	// Output:
	// 10
}
```

## `Walk`

- Description: `Walk` applies callback `f` to every element of the set and replaces the set with the returned values. In concurrent-safe mode, it executes under a write lock.
- Signature:

```go
func (set *StrSet) Walk(f func(item string) string) *StrSet
```

- Example:

```go
func ExampleStrSet_Walk() {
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

## `DeepCopy`

- Description: `DeepCopy` implements `GoFrame`'s deep-copy interface (available on `TSet`, `Set`, `IntSet`, and `StrSet`), returning a new set instance containing copies of all elements as `any` (type-assert to the target pointer type). Note that the copied set preserves the concurrency-safety setting, but does not inherit a custom `NilChecker`.
- Signature:

```go
func (set *TSet[T]) DeepCopy() any
func (set *StrSet) DeepCopy() any
```

- Example:

```go
func ExampleTSet_DeepCopy() {
	s1 := gset.NewTSetFrom[string]([]string{"a", "b"}, true)
	s2 := s1.DeepCopy().(*gset.TSet[string])
	s2.Add("c")

	fmt.Println("s1 size:", s1.Size())
	fmt.Println("s2 size:", s2.Size())

	// Output:
	// s1 size: 2
	// s2 size: 3
}
```

## `MarshalJSON`

- Description: `MarshalJSON` implements `json.Marshaler` for `json.Marshal`.
- Signature:

```go
func (set *StrSet) MarshalJSON() ([]byte, error)
```

- Example:

```go
func ExampleStrSet_MarshalJSON() {
	type Student struct {
		Id     int
		Name   string
		Scores *gset.StrSet
	}
	s := Student{
		Id:     1,
		Name:   "john",
		Scores: gset.NewStrSetFrom([]string{"100", "99", "98"}, true),
	}
	b, _ := json.Marshal(s)
	fmt.Println(string(b))

	// May Output:
	// {"Id":1,"Name":"john","Scores":["100","99","98"]}
}
```

## `UnmarshalJSON`

- Description: `UnmarshalJSON` implements `json.Unmarshaler` for `json.Unmarshal`.
- Signature:

```go
func (set *StrSet) UnmarshalJSON(b []byte) error
```

- Example:

```go
func ExampleStrSet_UnmarshalJSON() {
	b := []byte(`{"Id":1,"Name":"john","Scores":["100","99","98"]}`)
	type Student struct {
		Id     int
		Name   string
		Scores *gset.StrSet
	}
	s := Student{}
	json.Unmarshal(b, &s)
	fmt.Println(s)

	// May Output:
	// {1 john [100,99,98]}
}
```

## `UnmarshalValue`

- Description: `UnmarshalValue` implements `GoFrame`'s unified assignment interface, initializing the set from a `JSON` string/`[]byte`, slice, or other compatible value.
- Signature:

```go
func (set *StrSet) UnmarshalValue(value interface{}) (err error)
```

- Example:

```go
func ExampleStrSet_UnmarshalValue() {
	s1 := gset.NewStrSet()
	_ = s1.UnmarshalValue([]string{"a", "b", "c"})
	fmt.Println(s1.String())

	s2 := gset.NewStrSet()
	_ = s2.UnmarshalValue(`["x","y","z"]`)
	fmt.Println(s2.String())

	// May Output:
	// ["a","b","c"]
	// ["x","y","z"]
}
```
