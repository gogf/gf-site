---
title: "Utility Functions"
url: "https://goframe.org/en/docs/components/util-gutil"
markdown_url: "https://goframe.org/en/docs/components/util-gutil.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Utilities"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame's util/gutil package covering pretty data dumping (Dump/DumpWithType/DumpWithOption/DumpTo/DumpJson), safe goroutines and panic recovery (Go/Try/TryCatch/Throw), deep copy, empty/type checks, and default helpers, generic and basic comparators (ComparatorT/ComparatorTStr and typed comparators), Keys/Values and Map/Slice/List utilities, struct default filling, and reflection unwrapping helpers with compilable examples."
keywords: ["GoFrame", "GoFrame Framework", "gutil", "util/gutil", "utility functions", "Dump", "DumpWithType", "DumpWithOption", "DumpTo", "DumpJson", "gutil.Go", "TryCatch", "Throw", "Copy", "IsEmpty", "IsTypeOf", "Comparator", "ComparatorT", "MapMerge", "SliceToMap", "ListItemValues", "FillStructWithDefault", "OriginValueAndKind"]
---

# Utility Functions

## Basic Introduction

The `gutil` package (`github.com/gogf/gf/v2/util/gutil`) provides a wide collection of commonly used Go utility functions and types, organized into six core areas:

1. **Pretty Data Dumping & Debugging**: `Dump`, `DumpWithType`, `DumpWithOption`, `DumpTo`, `DumpJson`
2. **Safe Goroutines & Exception Handling**: `Go`, `Try`, `TryCatch`, `Throw`
3. **Deep Copy, Empty/Type Checks & Default Values**: `Copy`, `IsEmpty`, `IsTypeOf`, `GetOrDefaultStr`, `GetOrDefaultAny`
4. **Generic & Basic Comparators**: `ComparatorT`, `ComparatorTStr`, `Comparator`, and built-in typed comparators (used by ordered containers like `gtree` and `garray`)
5. **Collection Utilities**: `Keys`, `Values`, `Map*`, `Slice*`, `List*`, and `ItemValue`
6. **Struct & Reflection Helpers**: `StructToSlice`, `FillStructWithDefault`, `OriginValueAndKind`, `OriginTypeAndKind`

**Usage:**

```go
import "github.com/gogf/gf/v2/util/gutil"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gutil](https://pkg.go.dev/github.com/gogf/gf/v2/util/gutil)

## Data Dumping & Debugging

`gutil` provides human-readable variable dumping helpers ideal for development debugging and inspecting nested data structures.

```go
type DumpOption struct {
	WithType     bool // Include variable type and length metadata in output
	ExportedOnly bool // Only dump exported struct fields (default false dumps unexported fields too)
}

func Dump(values ...any)
func DumpWithType(values ...any)
func DumpWithOption(value any, option DumpOption)
func DumpTo(writer io.Writer, value any, option DumpOption)
func DumpJson(value any)
```

| Function | Description |
| --- | --- |
| `Dump` | Pretty-prints values to stdout with indentation (`WithType: false, ExportedOnly: false`) |
| `DumpWithType` | Like `Dump`, but includes Go type and length information (`WithType: true`) |
| `DumpWithOption` | Pretty-prints a value with custom `DumpOption` flags |
| `DumpTo` | Writes formatted dump output into the specified `io.Writer` |
| `DumpJson` | Pretty-prints indented `JSON` to stdout; accepts `string`, `[]byte`, or any Go value marshalable via `json.Marshal` |

### `Dump` & `DumpWithType` Example

```go
package main

import (
	"github.com/gogf/gf/v2/util/gutil"
)

type User struct {
	Name string
	Age  int
}

type Location struct {
	Province string
	City     string
}

type UserInfo struct {
	U User
	L Location
}

func main() {
	userList := []UserInfo{
		{
			U: User{Name: "Alice", Age: 18},
			L: Location{Province: "Sichuan", City: "Chengdu"},
		},
		{
			U: User{Name: "Bob", Age: 20},
			L: Location{Province: "Jiangsu", City: "Nanjing"},
		},
	}

	gutil.Dump(userList)
	gutil.DumpWithType(userList)
}
```

`Dump` output:

```text
[
    {
        U: {
            Name: "Alice",
            Age:  18,
        },
        L: {
            Province: "Sichuan",
            City:     "Chengdu",
        },
    },
    {
        U: {
            Name: "Bob",
            Age:  20,
        },
        L: {
            Province: "Jiangsu",
            City:     "Nanjing",
        },
    },
]
```

`DumpWithType` output:

```text
[]main.UserInfo(2) [
    main.UserInfo(2) {
        U: main.User(2) {
            Name: string(5) "Alice",
            Age:  int(18),
        },
        L: main.Location(2) {
            Province: string(7) "Sichuan",
            City:     string(7) "Chengdu",
        },
    },
    main.UserInfo(2) {
        U: main.User(2) {
            Name: string(3) "Bob",
            Age:  int(20),
        },
        L: main.Location(2) {
            Province: string(7) "Jiangsu",
            City:     string(7) "Nanjing",
        },
    },
]
```

### `DumpWithOption`, `DumpTo` & `DumpJson` Example

```go
package main

import (
	"bytes"
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

type Account struct {
	Name     string `json:"name"`
	Age      int    `json:"age"`
	password string // unexported field
}

func main() {
	acc := Account{
		Name:     "john",
		Age:      18,
		password: "secret",
	}

	// 1. Dump exported fields only with type metadata
	gutil.DumpWithOption(acc, gutil.DumpOption{
		WithType:     true,
		ExportedOnly: true,
	})

	// 2. Write formatted dump to a custom io.Writer
	buf := bytes.NewBuffer(nil)
	gutil.DumpTo(buf, acc, gutil.DumpOption{ExportedOnly: true})
	fmt.Println("Buffer output:\n" + buf.String())

	// 3. Pretty-print JSON (supports structs, JSON strings, or []byte)
	gutil.DumpJson(acc)
}
```

## Safe Goroutines & Exception Handling

In Go, an unrecovered `panic` inside a spawned goroutine crashes the entire process. `gutil` provides `try...catch`-style panic handling primitives and a safe async goroutine launcher.

```go
func Go(
	ctx context.Context,
	goroutineFunc func(ctx context.Context),
	recoverFunc func(ctx context.Context, exception error),
)
func Try(ctx context.Context, try func(ctx context.Context)) (err error)
func TryCatch(ctx context.Context, try func(ctx context.Context), catch func(ctx context.Context, exception error))
func Throw(exception any)
```

- **`Go`**: Launches an asynchronous goroutine wrapped in `TryCatch`. If `goroutineFunc` panics, `recoverFunc` is invoked when non-`nil`; if `recoverFunc` is `nil`, the panic is silently ignored. Note that if `recoverFunc` itself panics, that panic will propagate.
- **`Try`**: Runs `try(ctx)` and converts any recovered panic into a returned `error` (preserving the original error if it already has a `gerror` stack trace, or wrapping it with `gcode.CodeInternalPanic`).
- **`TryCatch`**: Runs `try(ctx)` and passes any caught panic as an `error` to `catch(ctx, exception)` when `catch != nil`.
- **`Throw`**: Triggers `panic(exception)`, catchable by `Try`, `TryCatch`, or Go's built-in `recover()`.

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	ctx := gctx.New()

	// 1. Catch panic and return error via Try
	err := gutil.Try(ctx, func(ctx context.Context) {
		gutil.Throw("something went wrong")
	})
	fmt.Println("Try error:", err)

	// 2. Synchronous TryCatch
	gutil.TryCatch(ctx, func(ctx context.Context) {
		gutil.Throw("business panic")
	}, func(ctx context.Context, exception error) {
		fmt.Println("TryCatch caught:", exception)
	})

	// 3. Safe asynchronous goroutine via Go
	done := make(chan struct{})
	gutil.Go(ctx, func(ctx context.Context) {
		panic("async worker panic")
	}, func(ctx context.Context, exception error) {
		defer close(done)
		fmt.Println("Go recovered:", exception)
	})
	<-done
}
```

## Deep Copy, Empty/Type Checks & Default Values

```go
func Copy(src any) (dst any)
func IsEmpty(value any) bool
func IsTypeOf(value, valueInExpectType any) bool
func GetOrDefaultStr(def string, param ...string) string
func GetOrDefaultAny(def any, param ...any) any
```

| Function | Description |
| --- | --- |
| `Copy` | Deep-copies `src` and returns the clone. **Note**: Due to Go reflection constraints, **unexported struct fields** (lowercase names) cannot be copied |
| `IsEmpty` | Returns `true` if `value` is `nil`, `0`, `false`, `""`, an empty slice/map/chan (`len == 0`), or zero `time.Time`; otherwise returns `false` |
| `IsTypeOf` | Returns `true` if `reflect.TypeOf(value) == reflect.TypeOf(valueInExpectType)` |
| `GetOrDefaultStr` | Returns `param[0]` if provided and `param[0] != ""`, otherwise returns `def` |
| `GetOrDefaultAny` | Returns `param[0]` if provided and `param[0] != nil`, otherwise returns `def` |

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// Deep copy
	orig := map[string]any{"name": "goframe", "tags": []string{"go", "web"}}
	cloned := gutil.Copy(orig).(map[string]any)
	cloned["name"] = "changed"
	fmt.Println("orig:", orig["name"], "cloned:", cloned["name"])

	// Empty and type checks
	fmt.Println("IsEmpty(0):", gutil.IsEmpty(0))
	fmt.Println("IsEmpty([]int{}):", gutil.IsEmpty([]int{}))
	fmt.Println("IsTypeOf:", gutil.IsTypeOf(123, 0))

	// Default value helpers
	fmt.Println("GetOrDefaultStr:", gutil.GetOrDefaultStr("default", ""))
	fmt.Println("GetOrDefaultAny:", gutil.GetOrDefaultAny(100, nil))
}
```

## Generic & Basic Comparators

`gutil` provides standardized comparison functions following the convention:

- Negative if `a < b`
- `0` if `a == b`
- Positive if `a > b`

These comparators are widely used with ordered containers such as `gtree` and `garray.SortedArray`.

```go
// Generic comparators
func ComparatorT[T cmp.Ordered](a, b T) int
func ComparatorTStr[T any](a, b T) int

// Non-generic comparator type and built-in implementations
type Comparator func(a, b any) int

func ComparatorString(a, b any) int
func ComparatorInt(a, b any) int
func ComparatorInt8(a, b any) int
func ComparatorInt16(a, b any) int
func ComparatorInt32(a, b any) int
func ComparatorInt64(a, b any) int
func ComparatorUint(a, b any) int
func ComparatorUint8(a, b any) int
func ComparatorUint16(a, b any) int
func ComparatorUint32(a, b any) int
func ComparatorUint64(a, b any) int
func ComparatorFloat32(a, b any) int
func ComparatorFloat64(a, b any) int
func ComparatorByte(a, b any) int
func ComparatorRune(a, b any) int
func ComparatorTime(a, b any) int
```

- `ComparatorT[T cmp.Ordered]`: Built directly on `cmp.Compare` with full type safety and zero reflection/boxing overhead—preferred for generic containers.
- `ComparatorTStr[T any]`: Converts both generic arguments via `gconv.String` before comparing.
- `Comparator*` typed functions: Accept `any`, convert via `gconv`, and compare (`ComparatorTime` delegates to `time.Time.Compare`).

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	fmt.Println(gutil.ComparatorT(10, 20))        // -1
	fmt.Println(gutil.ComparatorT("b", "a"))      // 1
	fmt.Println(gutil.ComparatorTStr(100, 100))   // 0
	fmt.Println(gutil.ComparatorString("a", "b")) // -1
	fmt.Println(gutil.ComparatorInt("10", 5))     // 1
}
```

## Collection Utilities: `Keys`, `Values` & `Map*`

### `Keys` & `Values`

```go
func Keys(mapOrStruct any) (keysOrAttrs []string)
func Values(mapOrStruct any) (values []any)
```

Extracts keys/field names or values from any `map`, `struct`, or pointer to them. Embedded anonymous structs are expanded recursively.

### `Map*` Functions

```go
func MapCopy(data map[string]any) (copy map[string]any)
func MapContains(data map[string]any, key string) (ok bool)
func MapDelete(data map[string]any, keys ...string)
func MapMerge(dstMap map[string]any, srcMaps ...map[string]any)
func MapMergeCopy(srcMaps ...map[string]any) (copy map[string]any)
func MapPossibleItemByKey(data map[string]any, key string) (foundKey string, foundValue any)
func MapContainsPossibleKey(data map[string]any, key string) bool
func MapOmitEmpty(data map[string]any)
func MapToSlice(data any) []any
```

| Function | Description |
| --- | --- |
| `MapCopy` | Shallow-copies a `map[string]any` |
| `MapContains` | Reports whether `data` contains `key` |
| `MapDelete` | Deletes all specified `keys` from `data` |
| `MapMerge` | Merges `srcMaps` into `dstMap` in place (later maps overwrite earlier keys) |
| `MapMergeCopy` | Merges `srcMaps` into a newly allocated `map[string]any` |
| `MapPossibleItemByKey` | Finds a matching key-value pair ignoring case and separator symbols such as `_` or `-` (note: lower performance) |
| `MapContainsPossibleKey` | Checks whether a fuzzy key match exists ignoring case and symbols (note: lower performance) |
| `MapOmitEmpty` | Deletes all entries in `data` where `IsEmpty(v)` is `true` |
| `MapToSlice` | Converts any map to an alternating `[k1, v1, k2, v2, ...]` slice |

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	m1 := map[string]any{"user_name": "john", "empty": "", "age": 18}
	m2 := map[string]any{"role": "admin"}

	merged := gutil.MapMergeCopy(m1, m2)
	gutil.MapOmitEmpty(merged)
	fmt.Println("Keys:", gutil.Keys(merged))

	k, v := gutil.MapPossibleItemByKey(merged, "UserName")
	fmt.Println("Fuzzy match:", k, "=", v)
}
```

## Collection Utilities: `Slice*` & `List*`

### `Slice*` Functions

```go
func SliceCopy(slice []any) []any
func SliceInsertBefore(slice []any, index int, values ...any) (newSlice []any)
func SliceInsertAfter(slice []any, index int, values ...any) (newSlice []any)
func SliceDelete(slice []any, index int) (newSlice []any)
func SliceToMap(slice any) map[string]any
func SliceToMapWithColumnAsKey(slice any, key any) map[any]any
```

| Function | Description |
| --- | --- |
| `SliceCopy` | Shallow-copies a `[]any` slice |
| `SliceInsertBefore` | Inserts `values` before `index` and returns a new slice (returns original slice if `index` is out of bounds) |
| `SliceInsertAfter` | Inserts `values` after `index` and returns a new slice (returns original slice if `index` is out of bounds) |
| `SliceDelete` | Removes the element at `index` and returns the new slice (returns original slice if `index` is out of bounds) |
| `SliceToMap` | Converts an even-length slice `["K1", "v1", "K2", "v2"]` into `map[string]any`; returns `nil` if length is odd |
| `SliceToMapWithColumnAsKey` | Indexes a slice of maps/structs into `map[any]any` keyed by the value of column/field `key` |

### `List*` & `ItemValue` Functions

```go
func ItemValue(item any, key any) (value any, found bool)
func ListItemValues(list any, key any, subKey ...any) (values []any)
func ListItemValuesUnique(list any, key string, subKey ...any) []any
func ListToMapByKey(list []map[string]any, key string) map[string]any
```

| Function | Description |
| --- | --- |
| `ItemValue` | Retrieves the value of `key` from a `map`, `*map`, `struct`, `*struct`, or slice/array |
| `ListItemValues` | Extracts values for `key` (and optional nested `subKey`) across all map/struct items in `list` |
| `ListItemValuesUnique` | Like `ListItemValues`, deduplicating the resulting slice |
| `ListToMapByKey` | Converts `[]map[string]any` into `map[string]any` keyed by `key`; if duplicate keys exist, map values become `[]any` slices |

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	// Slice helpers
	s := gutil.SliceInsertBefore([]any{1, 2, 3}, 1, 8, 9)
	fmt.Println("InsertBefore:", s) // [1 8 9 2 3]
	fmt.Println("SliceToMap:", gutil.SliceToMap([]any{"k1", "v1", "k2", "v2"}))

	// List extraction and deduplication
	users := []map[string]any{
		{"id": 1, "dept": "eng"},
		{"id": 2, "dept": "ops"},
		{"id": 3, "dept": "eng"},
	}
	fmt.Println("IDs:", gutil.ListItemValues(users, "id"))                  // [1 2 3]
	fmt.Println("Unique Depts:", gutil.ListItemValuesUnique(users, "dept")) // [eng ops]
	fmt.Println("By ID:", gutil.ListToMapByKey(users, "id"))
}
```

## Struct & Reflection Helpers

```go
func StructToSlice(data any) []any
func FillStructWithDefault(structPtr any) error

type (
	OriginValueAndKindOutput = reflection.OriginValueAndKindOutput
	OriginTypeAndKindOutput  = reflection.OriginTypeAndKindOutput
)
func OriginValueAndKind(value any) (out OriginValueAndKindOutput)
func OriginTypeAndKind(value any) (out OriginTypeAndKindOutput)
```

- **`StructToSlice(data any) []any`**: Converts a struct (or pointer to struct) into an alternating key-value slice `["Field1", val1, "Field2", val2, ...]`. Internally uses `gconv.Map`, so struct tags are respected when defined.
- **`FillStructWithDefault(structPtr any) error`**: Populates empty fields of a non-nil struct pointer (`*struct`) using values from `default` or short `d` struct tags, recursively traversing embedded and value-nested structs.
- **`OriginValueAndKind` / `OriginTypeAndKind`**: Unwraps arbitrarily nested pointer layers and returns both the original input (`InputValue`/`InputType`, `InputKind`) and the dereferenced underlying value/type and kind (`OriginValue`/`OriginType`, `OriginKind`).

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gutil"
)

type Config struct {
	Host    string `d:"127.0.0.1"`
	Port    int    `default:"8080"`
	Enabled bool   `d:"true"`
}

func main() {
	cfg := Config{}
	if err := gutil.FillStructWithDefault(&cfg); err != nil {
		panic(err)
	}
	fmt.Printf("Filled config: %+v\n", cfg)

	fmt.Println("StructToSlice:", gutil.StructToSlice(&cfg))

	ptr := &cfg
	origin := gutil.OriginTypeAndKind(&ptr)
	fmt.Println("InputKind:", origin.InputKind, "OriginKind:", origin.OriginKind)
}
```
