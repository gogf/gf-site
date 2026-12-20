---
title: "ORM Senior - Custom Type Conversion"
url: "https://goframe.org/en/docs/core/gdb-senior-custom-type-converting"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-custom-type-converting.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to bidirectional custom type conversion in GoFrame ORM (gdb). Covers the read/scan path via gdb.GetConverter(), RegisterAnyConverterFunc, RegisterTypeConverterFunc, built-in JSON-to-slice deserialization, and gconv.IUnmarshalValue, as well as the write path via Core.ConvertValueForField supporting driver.Valuer, IsNil() bool, and String() string."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Custom Type Conversion", "GetConverter", "gconv.Converter", "RegisterTypeConverterFunc", "RegisterAnyConverterFunc", "UnmarshalValue", "IUnmarshalValue", "driver.Valuer", "ConvertValueForField", "IsNil", "String", "JSON Slice Conversion"]
---

# ORM Senior - Custom Type Conversion

## Introduction

Custom type conversion in `GoFrame ORM` (`gdb`) works in both directions:

1. **Read / Scan path (Database -> Go)**: applies when mapping query results into structs or custom types via `Model.Scan`, `Record.Struct`, or `Result.Structs`. You can customize it either by **registering converter functions on `gdb.GetConverter()`** or by **implementing unmarshalling interfaces such as `gconv.IUnmarshalValue`**.
2. **Write / Parameter path (Go -> Database)**: applies during `Insert`, `Save`, `Replace`, and `Update`, where `Core.ConvertValueForField` serializes Go values for the database driver, supporting **`driver.Valuer`**, **`IsNil() bool`**, **`String() string`**, and automatic JSON marshaling.

## Read / Scan Path: Isolated Converter via `gdb.GetConverter()`

### Obtaining the ORM Converter

`gdb` maintains its own dedicated `gconv.Converter` instance (defined in `database/gdb/gdb_converter.go`), exposed through `gdb.GetConverter()`:

```go
// GetConverter returns the internal type converter for gdb.
func GetConverter() gconv.Converter
```

:::warning Important: Package-Level `gconv` Registration Does Not Affect ORM `Scan`
During package initialization, `gdb` creates an **isolated** converter instance via `gconv.NewConverter()` exclusively for `Record.Struct`, `Result.Structs`, and `Model.Scan`.

Consequently, registering converters with package-level `gconv.RegisterTypeConverterFunc(...)` or `gconv.RegisterAnyConverterFunc(...)` has **no effect** on ORM `Scan` operations. Always register ORM custom converters through `gdb.GetConverter()` (ideally inside `init()` or during application bootstrap).
:::

### Built-In JSON-to-Slice Automatic Conversion

At package initialization, `gdb` automatically registers `sliceTypeConverterFunc` on its internal `converter` (`database/gdb/gdb_converter.go`), enabling automatic JSON unmarshaling from `string` or `[]byte` columns (e.g., `'["go","goframe"]'`, `'[1,2,3]'`) into the following **9 basic slice types** during `Scan`:

- `[]string`
- `[]int`, `[]int32`, `[]int64`
- `[]uint`, `[]uint32`, `[]uint64`
- `[]float32`, `[]float64`

If your struct fields use any of these slice types, JSON columns are decoded automatically without extra registration.

### Registering Custom Converter Functions

The `gconv.Converter` returned by `gdb.GetConverter()` supports two registration APIs:

```go
// 1. Register a general converter from any source to specified target types (recommended for ORM)
// type AnyConvertFunc func(from any, to reflect.Value) error
gdb.GetConverter().RegisterAnyConverterFunc(f gconv.AnyConvertFunc, types ...reflect.Type)

// 2. Register an exact type-pair converter matching func(T1) (T2, error)
// Note: T1 must be a non-pointer type, and T2 must be a pointer type
gdb.GetConverter().RegisterTypeConverterFunc(f any) error
```

:::tip `RegisterAnyConverterFunc` vs. `RegisterTypeConverterFunc`
- **`RegisterAnyConverterFunc` (recommended for ORM)**: during `Model.Scan`, column values come from `gdb.Record` (`map[string]*gvar.Var`), so `from` is typically `*gvar.Var` (implementing `Val() any`) or a raw value. `RegisterAnyConverterFunc` matches solely on the target `reflect.Type` (e.g., `reflect.TypeOf(MyType{})` and `reflect.TypeOf((*MyType)(nil))`), handling any database source value uniformly.
- **`RegisterTypeConverterFunc`**: matches exact `(T1, *T2)` type pairs (`func(T1) (*T2, error)`). When scanning columns from `gdb.Record`, the unwrapped non-pointer source type `T1` is `gvar.Var`; for struct-to-struct conversions, `T1` is the source struct type.
:::

#### Example 1: Custom Type via `RegisterAnyConverterFunc`

The example below scans a comma-separated string column (e.g., `"go,orm,cache"`) into a custom `CommaTags` type (handling both value and pointer target fields):

```go
package main

import (
	"fmt"
	"reflect"
	"strings"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gconv"
)

type CommaTags []string

type Article struct {
	Id    uint64    `orm:"id"`
	Title string    `orm:"title"`
	Tags  CommaTags `orm:"tags"`
}

func init() {
	gdb.GetConverter().RegisterAnyConverterFunc(
		func(from any, to reflect.Value) error {
			raw := strings.TrimSpace(gconv.String(from))
			var tags CommaTags
			if raw != "" {
				for _, part := range strings.Split(raw, ",") {
					if item := strings.TrimSpace(part); item != "" {
						tags = append(tags, item)
					}
				}
			}
			if to.Kind() == reflect.Pointer {
				to.Set(reflect.ValueOf(&tags))
			} else {
				to.Set(reflect.ValueOf(tags))
			}
			return nil
		},
		reflect.TypeOf(CommaTags{}),
		reflect.TypeOf((*CommaTags)(nil)),
	)
}

func main() {
	var (
		ctx     = gctx.New()
		article *Article
	)
	err := g.Model("article").Ctx(ctx).WherePri(1).Scan(&article)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	fmt.Printf("article: %+v\n", article)
}
```

#### Example 2: Exact Type Pair via `RegisterTypeConverterFunc`

```go
package main

import (
	"strings"

	"github.com/gogf/gf/v2/container/gvar"
	"github.com/gogf/gf/v2/database/gdb"
)

type UpperText struct {
	Value string
}

func init() {
	// Note: input type must be non-pointer (gvar.Var for Record columns); output must be a pointer
	err := gdb.GetConverter().RegisterTypeConverterFunc(func(in gvar.Var) (*UpperText, error) {
		return &UpperText{
			Value: strings.ToUpper(in.String()),
		}, nil
	})
	if err != nil {
		panic(err)
	}
}
```

For more details on `gconv.Converter` options and custom converter registration, see [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter) and [Type Conversion - Custom Type Conversion](https://goframe.org/en/docs/core/gconv-register-converter-func).

## Read / Scan Path: Implementing `UnmarshalValue`

When you own the custom type definition, you can directly implement `gconv.IUnmarshalValue` (or standard library `encoding.TextUnmarshaler` / `json.Unmarshaler`) without registering anything on `gdb.GetConverter()`. It applies automatically whether the type is scanned directly or embedded as a struct field:

```go
// UnmarshalValue must use a pointer receiver
type CommaTags []string

func (t *CommaTags) UnmarshalValue(value any) error {
	raw := strings.TrimSpace(gconv.String(value))
	if raw == "" {
		*t = nil
		return nil
	}
	*t = strings.Split(raw, ",")
	return nil
}
```

For complete rules and interface precedence (`UnmarshalValue`, `UnmarshalText`, `UnmarshalJSON`, and `Set`), refer to [Type Conversion - Interface](https://goframe.org/en/docs/core/gconv-unmarshal-value).

## Write / Parameter Path: `ConvertValueForField` Interfaces

When committing values via `Insert`, `Save`, `Replace`, or `Update`, `gdb` invokes `Core.ConvertValueForField(ctx, fieldType, fieldValue)` (`database/gdb/gdb_core_structure.go`) for each field in the following priority order:

| Priority | Type / Interface | Conversion Behavior |
| --- | --- | --- |
| 1 | `time.Time` / `*time.Time` / `gtime.Time` / `*gtime.Time` | Zero values convert to `nil` (stored as `NULL`); non-zero values format according to target column type (`year` -> `"2006"`, `date` -> `"2006-01-02"`, `time` -> `"15:04:05"`, others keep the time value). |
| 2 | `driver.Valuer` (`database/sql/driver`) | Calls `Value() (driver.Value, error)` and passes the returned value directly to the database driver (ideal for `sql.NullString`, `decimal.Decimal`, or custom domain values). |
| 3 | Slices / Arrays / Maps (excluding `[]byte`) | Automatically serialized with `json.Marshal` into JSON bytes; `[]byte` is passed through unchanged. |
| 4 | Custom struct implementing `IsNil() bool` | If `IsNil()` returns `true`, converts to `nil` and writes `NULL` to the database (via `gdb`'s internal `iNil` interface, useful for nullable wrappers). |
| 5 | Custom struct implementing `String() string` | If not nil and implementing `fmt.Stringer` (`String() string`), converts via `String()` before writing. |
| 6 | Other custom structs | Falls back to `json.Marshal`, writing the struct as JSON bytes. |

### Example 1: Round-Trip Custom Type with `driver.Valuer` + `UnmarshalValue`

```go
package main

import (
	"database/sql/driver"
	"strings"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gconv"
)

type CommaTags []string

// Value implements database/sql/driver.Valuer to control database write format
func (t CommaTags) Value() (driver.Value, error) {
	if len(t) == 0 {
		return "", nil
	}
	return strings.Join(t, ","), nil
}

// UnmarshalValue implements gconv.IUnmarshalValue to control Scan parsing
func (t *CommaTags) UnmarshalValue(v any) error {
	s := strings.TrimSpace(gconv.String(v))
	if s == "" {
		*t = nil
		return nil
	}
	*t = strings.Split(s, ",")
	return nil
}

type Article struct {
	Id    uint64    `orm:"id"`
	Title string    `orm:"title"`
	Tags  CommaTags `orm:"tags"`
}

func main() {
	var ctx = gctx.New()

	// Insert automatically calls CommaTags.Value() -> "go,goframe,orm"
	_, err := g.Model("article").Ctx(ctx).Data(Article{
		Title: "GoFrame ORM",
		Tags:  CommaTags{"go", "goframe", "orm"},
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// Scan automatically calls (*CommaTags).UnmarshalValue() to restore the slice
	var article *Article
	err = g.Model("article").Ctx(ctx).Where("title", "GoFrame ORM").Scan(&article)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	g.Log().Debug(ctx, article)
}
```

### Example 2: Nullable Custom Struct with `IsNil() bool` and `String() string`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

// NullableRemark wraps an optional text column
type NullableRemark struct {
	Text  string
	Valid bool
}

// IsNil instructs gdb to store NULL when Valid is false
func (n NullableRemark) IsNil() bool {
	return !n.Valid
}

// String provides the database string representation when Valid is true
func (n NullableRemark) String() string {
	return n.Text
}

func main() {
	var ctx = gctx.New()

	// Valid=false -> IsNil() returns true -> writes NULL into the remark column
	_, err := g.Model("user").Ctx(ctx).Data(g.Map{
		"name":   "john",
		"remark": NullableRemark{Valid: false},
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// Valid=true -> IsNil() returns false -> calls String() to write "vip customer"
	_, err = g.Model("user").Ctx(ctx).Data(g.Map{
		"name":   "alice",
		"remark": NullableRemark{Text: "vip customer", Valid: true},
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
}
```
