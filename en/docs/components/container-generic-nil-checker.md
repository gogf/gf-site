---
title: "Generic Containers - NilChecker & typed nil"
url: "https://goframe.org/en/docs/components/container-generic-nil-checker"
markdown_url: "https://goframe.org/en/docs/components/container-generic-nil-checker.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures"
published: "2026-12-18"
updated: "2026-12-18"
description: "In-depth guide to default typed nil detection and custom NilChecker functions across GoFrame v2.10+ generic containers (gmap, gset, gtree). Covers the empty.IsNil reflection fallback, eliminating reflection overhead on hot paths, business-level empty/invalid value filtering, the complete exported symbol matrix, and a precise method-level trigger comparison table."
keywords: ["GoFrame", "GoFrame Framework", "Generic Containers", "NilChecker", "typed nil", "SetNilChecker", "empty.IsNil", "KVMap", "ListKVMap", "TreeKVMap", "TSet", "RedBlackKVTree", "AVLKVTree", "BKVTree", "Reflection Optimization", "Nil Detection"]
---

# Generic Containers - NilChecker & typed nil

## Background and Default Behavior

In `Go` generics, a type parameter `V any` cannot be compared directly to `nil` (`v == nil` fails to compile). Boxing a generic value into `any` before comparing to `nil` hits the classic **`typed nil`** pitfall: when `var p *Student = nil` is boxed into `any`, the interface holds dynamic type `*Student` and dynamic value `nil`, so `any(p) == nil` evaluates to `false`.

If caching methods like `GetOrSetFunc` fail to detect a `typed nil`, a failed lookup returning `(*Student)(nil)` would be mistakenly stored in the container and continuously served on subsequent reads.

To solve this consistently, `GoFrame`'s generic containers (`gmap.KVMap`, `gmap.ListKVMap`, `gset.TSet`, `gtree.RedBlackKVTree` / `gmap.TreeKVMap`, `gtree.AVLKVTree`, `gtree.BKVTree`) share a unified internal `isNil` check:

```go
// Unified internal isNil logic across generic containers
func (c *Container[V]) isNil(v V) bool {
    if c.nilChecker != nil {
        return c.nilChecker(v)
    }
    return empty.IsNil(v)
}
```

### Default Behavior (Without Custom `NilChecker`)

When no custom `NilChecker` is configured (or after resetting it with `SetNilChecker(nil)`), the container automatically falls back to `empty.IsNil(v)` (from `internal/empty/empty.go`):

- **Automatic `typed nil` detection**: Uses `reflect.ValueOf(v)` to inspect `Chan`, `Map`, `Slice`, `Func`, `Interface`, `UnsafePointer`, and `Pointer` kinds, accurately detecting `(*Student)(nil)`, `([]int)(nil)`, `nil` maps, etc. as `nil`.
- **Value types are never `nil` by default**: For non-nilable value types (`int`, `string`, `bool`, `struct`), `empty.IsNil` always returns `false`, so zero values like `0`, `""`, or `Student{}` are stored normally.

:::tip
Because of the `empty.IsNil` fallback, you are protected against `typed nil` cache pollution out of the box without calling `SetNilChecker`. You only need a custom `NilChecker` when you want zero-reflection hot-path performance or business-level empty/invalid object semantics.
:::

---

## Two Core Benefits of Custom `NilChecker`

Each package exports its own generic checker function type (`gmap.NilChecker[V]`, `gset.NilChecker[T]`, `gtree.NilChecker[V]`):

```go
// gmap / gtree
type NilChecker[V any] func(V) bool

// gset
type NilChecker[T any] func(T) bool
```

Providing a custom `NilChecker` delivers two major benefits:

### 1. Eliminating Reflection Overhead on Hot Paths

The default `empty.IsNil(v)` boxes `v` into `any` and invokes `reflect.ValueOf(v)` on every check. On high-frequency `GetOrSetFunc*`, `SetIfNotExist*`, `AddIfNotExist*`, or `gtree` write paths, supplying a typed direct comparison completely eliminates reflection overhead:

```go
checker := func(v *Student) bool {
    return v == nil
}
```

### 2. Defining Business-Level "Empty / Invalid Object" Semantics

When storing value types (`struct`, `string`, `int`) or validating domain invariants, `NilChecker` lets you define what constitutes an invalid/empty object so placeholder values never pollute the container:

```go
// Example 1: Value struct where ID <= 0 is treated as invalid and skipped
userChecker := func(u User) bool {
    return u.ID <= 0
}

// Example 2: Pointer check combined with a domain validity rule
ptrChecker := func(u *User) bool {
    return u == nil || u.ID <= 0
}
```

---

## Complete Exported Symbol Matrix

Below are all generic containers and exported symbols supporting `NilChecker` in `GoFrame v2.10.6`:

| Package | Container Type | Exported Type | Constructors with Checker | Runtime Setter |
| :--- | :--- | :--- | :--- | :--- |
| `gmap` | `KVMap[K, V]` | `NilChecker[V]` | `NewKVMapWithChecker[K, V](checker, safe...)`<br />`NewKVMapWithCheckerFrom[K, V](data, checker, safe...)` | `SetNilChecker(nilChecker NilChecker[V])` |
| `gmap` | `ListKVMap[K, V]` | `NilChecker[V]` | `NewListKVMapWithChecker[K, V](checker, safe...)`<br />`NewListKVMapWithCheckerFrom[K, V](data, nilChecker, safe...)` | `SetNilChecker(nilChecker NilChecker[V])` |
| `gmap` | `TreeKVMap[K, V]` | (alias of `gtree.RedBlackKVTree`) | **None** — no `NewTreeKVMapWithChecker*` (see note below) | `SetNilChecker(nilChecker gtree.NilChecker[V])` |
| `gset` | `TSet[T]` | `NilChecker[T]` | `NewTSetWithChecker[T](checker, safe...)`<br />`NewTSetWithCheckerFrom[T](items, checker, safe...)` | `SetNilChecker(nilChecker NilChecker[T])` |
| `gtree` | `RedBlackKVTree[K, V]` | `NilChecker[V]` | `NewRedBlackKVTreeWithChecker[K, V](comparator, checker, safe...)`<br />`NewRedBlackKVTreeWithCheckerFrom[K, V](comparator, data, checker, safe...)` | `SetNilChecker(nilChecker NilChecker[V])` |
| `gtree` | `AVLKVTree[K, V]` | `NilChecker[V]` | `NewAVLKVTreeWithChecker[K, V](comparator, checker, safe...)`<br />`NewAVLKVTreeWithCheckerFrom[K, V](comparator, data, checker, safe...)` | `SetNilChecker(nilChecker NilChecker[V])` |
| `gtree` | `BKVTree[K, V]` | `NilChecker[V]` | `NewBKVTreeWithChecker[K, V](m, comparator, checker, safe...)`<br />`NewBKVTreeWithCheckerFrom[K, V](m, comparator, data, checker, safe...)` | `SetNilChecker(nilChecker NilChecker[V])` |

:::warning
`gmap.TreeKVMap[K, V]` is a type alias for `gtree.RedBlackKVTree[K, V]`, and the `gmap` package does **not** export `NewTreeKVMapWithChecker` or `NewTreeKVMapWithCheckerFrom`. To configure a custom checker for `TreeKVMap`, use either approach:
1. Create via `m := gmap.NewTreeKVMap[K, V](comparator, safe...)` and then call `m.SetNilChecker(checker)`.
2. Construct directly with `gtree.NewRedBlackKVTreeWithChecker` or `gtree.NewRedBlackKVTreeWithCheckerFrom` (the returned type is identical to `*gmap.TreeKVMap[K, V]`).
:::

---

## Method-Level `NilChecker` Trigger Matrix

Containers differ significantly in which methods actually invoke `isNil` / `NilChecker`. Refer to this source-verified comparison matrix before relying on filtering behavior:

| Method Category | `gmap.KVMap` | `gmap.ListKVMap` | `gset.TSet` | `gtree.RedBlackKVTree` / `gmap.TreeKVMap` / `AVLKVTree` / `BKVTree` |
| :--- | :--- | :--- | :--- | :--- |
| `New*WithCheckerFrom` initial data | **Not triggered** (uses `data` directly) | **Not triggered** (calls `Sets`) | **Not triggered** (calls `Add`) | **Triggered** (each entry goes through `doSet`) |
| `Set` / `Sets` / `Replace` (or `TSet.Add`) | **Not triggered** | **Not triggered** | **Not triggered** (`Add` writes directly) | **Triggered** (all go through `doSet`; nil values silently ignored) |
| `GetOrSet` / `GetOrSetFunc` / `GetOrSetFuncLock` / `GetVarOrSet*` | **Triggered** (not stored if nil, still returns `value`) | **Triggered** (not stored if nil, still returns `value`) | N/A | **Triggered** (via `doSet`; not stored if nil, still returns `value`) |
| `GetOrSetFuncWithError` / `GetOrSetFuncLockWithError` | **Triggered** (if `err == nil` and value is nil, not stored; returns `(value, nil)`) | **Triggered** (if `err == nil` and value is nil, not stored; returns `(value, nil)`) | N/A | Not available |
| `SetIfNotExist` / `SetIfNotExistFunc` / `SetIfNotExistFuncLock` (or `TSet.AddIfNotExist*`) | **Not triggered** (stores even if nil and returns `true`) | **Triggered** (not stored if nil, returns `true`) | **Triggered** (returns `false` immediately if nil, without calling `f`) | **Triggered** (via `doSet`; not stored if nil, returns `true`) |
| `SetIfNotExistFuncWithError` / `SetIfNotExistFuncLockWithError` | **Triggered** (if `err == nil` and value is nil, not stored; returns `(true, nil)`) | **Triggered** (if `err == nil` and value is nil, not stored; returns `(true, nil)`) | N/A | Not available |

:::note
Additional edge-case details verified against `v2.10.6` source code:
1. **`Clone` and `DeepCopy` do not copy `nilChecker`**: Newly cloned/copied containers have `nilChecker == nil` (reverting to `empty.IsNil`). Call `SetNilChecker` again on the new instance if needed.
2. **`KVMap.FilterNil()` does not invoke custom `NilChecker`**: `KVMap.FilterNil()` calls `empty.IsNil(v)` directly and ignores any custom checker registered via `SetNilChecker`.
3. **Other write paths in `gtree`**: `Flip`, `UnmarshalJSON`, and `UnmarshalValue` on `RedBlackKVTree`, as well as `Flip` on `AVLKVTree`, also delegate to `doSet` and therefore trigger `isNil`.
4. **Restoring default behavior**: Call `SetNilChecker(nil)` at any time to clear the custom checker and fall back to `empty.IsNil`.
:::

---

## Usage Examples

### Example 1: `gmap.KVMap` & `gmap.ListKVMap` (Default `typed nil` Detection vs Zero-Reflection `NilChecker`)

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/container/gmap"
)

type Student struct {
    ID   int
    Name string
}

func main() {
    // 1. Default behavior: empty.IsNil automatically catches typed nil (*Student(nil))
    m1 := gmap.NewKVMap[int, *Student](true)
    for i := 0; i < 4; i++ {
        m1.GetOrSetFuncLock(i, func() *Student {
            if i%2 == 0 {
                return &Student{ID: i, Name: fmt.Sprintf("S%d", i)}
            }
            return nil // typed nil, not stored in m1
        })
    }
    fmt.Println("m1 size:", m1.Size()) // 2

    // 2. Custom zero-reflection NilChecker: avoids reflection on hot paths
    m2 := gmap.NewKVMapWithChecker[int, *Student](func(s *Student) bool {
        return s == nil
    }, true)
    m2.GetOrSet(1, nil) // filtered out by checker
    m2.GetOrSet(2, &Student{ID: 2, Name: "Bob"})
    fmt.Println("m2 size:", m2.Size()) // 1

    // 3. ListKVMap also triggers NilChecker in SetIfNotExist (unlike KVMap)
    lm := gmap.NewListKVMapWithChecker[string, *Student](func(s *Student) bool {
        return s == nil || s.ID <= 0
    }, true)
    ok := lm.SetIfNotExist("invalid", &Student{ID: 0})
    fmt.Println("ListKVMap SetIfNotExist returned:", ok, "contains invalid:", lm.Contains("invalid"))
    // Output: ListKVMap SetIfNotExist returned: true contains invalid: false
}
```

### Example 2: `gset.TSet` & `gtree.RedBlackKVTree` / `gmap.TreeKVMap` (Business-Level Empty Filtering)

```go
package main

import (
    "cmp"
    "fmt"

    "github.com/gogf/gf/v2/container/gmap"
    "github.com/gogf/gf/v2/container/gset"
    "github.com/gogf/gf/v2/container/gtree"
)

type Tag struct {
    Code string
}

func main() {
    // 1. gset.TSet: AddIfNotExist* triggers NilChecker and returns false, whereas Add does not
    set := gset.NewTSetWithChecker[Tag](func(t Tag) bool {
        return t.Code == ""
    }, true)
    added := set.AddIfNotExist(Tag{Code: ""})
    fmt.Println("TSet AddIfNotExist empty tag:", added, "size:", set.Size()) // false, 0

    // 2. gtree.RedBlackKVTree: New*WithCheckerFrom, Set, Sets, GetOrSet*, SetIfNotExist* all trigger NilChecker
    tree := gtree.NewRedBlackKVTreeWithCheckerFrom[int, Tag](
        cmp.Compare[int],
        map[int]Tag{
            1: {Code: "go"},
            2: {Code: ""}, // filtered out during initialization
        },
        func(t Tag) bool { return t.Code == "" },
        true,
    )
    tree.Set(3, Tag{Code: ""}) // also filtered out
    fmt.Println("RedBlackKVTree size:", tree.Size(), "keys:", tree.Keys()) // 1, [1]

    // 3. gmap.TreeKVMap (alias of gtree.RedBlackKVTree) can configure a checker via SetNilChecker
    tm := gmap.NewTreeKVMap[int, *Tag](cmp.Compare[int], true)
    tm.SetNilChecker(func(t *Tag) bool { return t == nil })
    tm.Set(1, nil)
    tm.Set(2, &Tag{Code: "gf"})
    fmt.Println("TreeKVMap size:", tm.Size(), "keys:", tm.Keys()) // 1, [2]
}
```

## Related Documentation

- [Map](https://goframe.org/en/docs/components/container-gmap)
- [Set](https://goframe.org/en/docs/components/container-gset)
- [Tree](https://goframe.org/en/docs/components/container-gtree)
