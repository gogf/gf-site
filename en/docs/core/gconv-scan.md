---
title: "Type Conversion - Scan"
url: "https://goframe.org/en/docs/core/gconv-scan"
markdown_url: "https://goframe.org/en/docs/core/gconv-scan.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to gconv.Scan and gconv.ScanWithOptions in GoFrame for automatic type conversion across basic types, pointers, structs, struct slices, maps, and map slices. Details the complete gconv.ScanOption struct definition (ParamKeyToAttrMap, ContinueOnError, OmitEmpty, OmitNil) and highlights the critical default behavior difference of ContinueOnError between Scan and ScanWithOptions with runnable Go examples."
keywords: ["GoFrame", "GoFrame framework", "type conversion", "gconv", "Scan", "ScanWithOptions", "ScanOption", "OmitEmpty", "OmitNil", "ContinueOnError", "ParamKeyToAttrMap", "struct conversion", "map conversion", "slice conversion", "auto recognition", "Go language"]
---

# Type Conversion - Scan

If the previous complex type conversion functions are still not flexible enough, you can explore the `Scan` conversion method. It converts arbitrary source values into **basic types, pointers, slices, `struct`, `struct` slices, `map`, and `map` slices**, automatically inspecting the destination pointer type to perform the appropriate conversion.

## Method Definition

```go
// Scan automatically checks the type of `pointer` and converts `params` to `pointer`.
// It supports various types of parameter conversions, including:
// 1. Basic types (int, string, float, etc.)
// 2. Pointer types
// 3. Slice types
// 4. Map types
// 5. Struct types
//
// The `paramKeyToAttrMap` parameter is used for mapping between attribute names and parameter keys.
func Scan(srcValue any, dstPointer any, paramKeyToAttrMap ...map[string]string) (err error)
```

Parameter descriptions:

- `srcValue`: The source value to convert from, which can be of any type (returns `nil` immediately if `srcValue` is `nil`).
- `dstPointer`: A non-nil pointer to the destination variable. Supports pointers to basic types, multi-level pointers, `*struct` / `**struct`, `*[]struct` / `*[]*struct`, `*map`, `*[]map` / `*[]*map`, and more.
- `paramKeyToAttrMap`: Optional custom mapping from source map keys to destination struct attribute names.

## Basic Data Type Conversion

Since `v2.9`, `Scan` provides enhanced support for basic data types and basic-type slices, converting arbitrary values into `int`, `uint`, `float`, `string`, `bool`, and similar primitive types.

### Integer Conversion

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// String to integer
	var num int
	if err := gconv.Scan("123", &num); err != nil {
		panic(err)
	}
	g.Dump(num) // Output: 123

	// Float to integer
	var num2 int
	if err := gconv.Scan(123.45, &num2); err != nil {
		panic(err)
	}
	g.Dump(num2) // Output: 123

	// Boolean to integer
	var num3 int
	if err := gconv.Scan(true, &num3); err != nil {
		panic(err)
	}
	g.Dump(num3) // Output: 1
}
```

### String Conversion

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// Integer to string
	var str string
	if err := gconv.Scan(123, &str); err != nil {
		panic(err)
	}
	g.Dump(str) // Output: "123"

	// Float to string
	var str2 string
	if err := gconv.Scan(123.45, &str2); err != nil {
		panic(err)
	}
	g.Dump(str2) // Output: "123.45"

	// Boolean to string
	var str3 string
	if err := gconv.Scan(true, &str3); err != nil {
		panic(err)
	}
	g.Dump(str3) // Output: "true"
}
```

### Boolean Conversion

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// Integer to boolean
	var b1 bool
	if err := gconv.Scan(1, &b1); err != nil {
		panic(err)
	}
	g.Dump(b1) // Output: true

	// String to boolean
	var b2 bool
	if err := gconv.Scan("true", &b2); err != nil {
		panic(err)
	}
	g.Dump(b2) // Output: true

	// Zero value to boolean
	var b3 bool
	if err := gconv.Scan(0, &b3); err != nil {
		panic(err)
	}
	g.Dump(b3) // Output: false
}
```

### Pointer Conversion

`Scan` also supports pointer types, converting values into pointers or pointers into other pointers (automatically handling multi-level pointers and allocating memory as needed).

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// Value to pointer
	var numPtr *int
	if err := gconv.Scan(123, &numPtr); err != nil {
		panic(err)
	}
	g.Dump(numPtr) // Output: 123 (value pointed to by pointer)

	// Pointer to pointer
	var num = 456
	var numPtr2 *int
	if err := gconv.Scan(&num, &numPtr2); err != nil {
		panic(err)
	}
	g.Dump(numPtr2) // Output: 456 (value pointed to by pointer)
}
```

## Auto-Recognition Conversion to `Struct`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int
		Name string
	}
	params := g.Map{
		"uid":  1,
		"name": "john",
	}
	var user *User
	if err := gconv.Scan(params, &user); err != nil {
		panic(err)
	}
	g.Dump(user)
}
```

After execution, the output is:

```text
{
    Uid:  1,
    Name: "john",
}
```

## Auto-Recognition Conversion to `Struct` Slice

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int
		Name string
	}
	params := g.Slice{
		g.Map{
			"uid":  1,
			"name": "john",
		},
		g.Map{
			"uid":  2,
			"name": "smith",
		},
	}
	var users []*User
	if err := gconv.Scan(params, &users); err != nil {
		panic(err)
	}
	g.Dump(users)
}
```

After execution, the terminal output is:

```text
[
    {
        Uid:  1,
        Name: "john",
    },
    {
        Uid:  2,
        Name: "smith",
    },
]
```

## Auto-Recognition Conversion to `Map`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	var (
		user   map[string]string
		params = g.Map{
			"uid":  1,
			"name": "john",
		}
	)
	if err := gconv.Scan(params, &user); err != nil {
		panic(err)
	}
	g.Dump(user)
}
```

After execution, the output is:

```text
{
    "uid":  "1",
    "name": "john",
}
```

## Auto-Recognition Conversion to `Map` Slice

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	var (
		users  []map[string]string
		params = g.Slice{
			g.Map{
				"uid":  1,
				"name": "john",
			},
			g.Map{
				"uid":  2,
				"name": "smith",
			},
		}
	)
	if err := gconv.Scan(params, &users); err != nil {
		panic(err)
	}
	g.Dump(users)
}
```

After execution, the output is:

```text
[
    {
        "uid":  "1",
        "name": "john",
    },
    {
        "uid":  "2",
        "name": "smith",
    },
]
```

## Advanced `Scan` Options (`v2.10+`)

Starting from `v2.10.0`, the `gconv` package adds the `ScanWithOptions` function and `ScanOption` struct for fine-grained conversion control, including custom key-to-attribute mapping, error-continuation control, omitting empty values, and omitting `nil` values.

### Function and Option Definition

```go
// ScanWithOptions automatically checks the type of `dstPointer` and converts `srcValue` to `dstPointer`.
// It is the same as Scan function, but accepts one or more ScanOption values for additional conversion control.
func ScanWithOptions(srcValue any, dstPointer any, option ...ScanOption) (err error)
```

The complete `gconv.ScanOption` struct definition is as follows:

```go
// ScanOption is the option for the Scan function.
type ScanOption struct {
	// ParamKeyToAttrMap specifies the mapping between parameter keys and struct attribute names.
	ParamKeyToAttrMap map[string]string

	// ContinueOnError specifies whether to continue converting the next element
	// if one element converting fails.
	ContinueOnError bool

	// OmitEmpty specifies whether to skip assignment when the source value is empty
	// (empty string, zero value, etc.), preserving the existing value in the
	// destination field.
	OmitEmpty bool

	// OmitNil specifies whether to skip assignment when the source value is nil,
	// preserving the existing value in the destination field.
	OmitNil bool
}
```

Option field reference:

| Field | Type | Default (`ScanOption{}`) | Description |
| --- | --- | --- | --- |
| `ParamKeyToAttrMap` | `map[string]string` | `nil` | Custom mapping between source parameter keys and destination `struct` attribute names (or `map` keys) |
| `ContinueOnError` | `bool` | `false` | Whether to ignore a conversion error on a single element or field and continue converting remaining elements/fields |
| `OmitEmpty` | `bool` | `false` | When `true`, skips assigning empty source values (such as `""`, numeric `0`, zero `time.Time`, empty slices/maps), preserving existing destination values |
| `OmitNil` | `bool` | `false` | When `true`, skips assigning `nil` source values, preserving existing destination values |

:::warning Important Difference in Default `ContinueOnError` Between `Scan` and `ScanWithOptions`
- `gconv.Scan` internally sets `ScanOption{ContinueOnError: true}`: if converting a basic value, slice element, or struct field fails, it ignores the error and continues converting the remaining items (leaving the failed field/element at its zero value).
- `gconv.ScanWithOptions` passes your `ScanOption` directly (defaulting to the zero-value struct `ScanOption{}` where `ContinueOnError` is **`false`**): as soon as a type conversion fails, it immediately aborts and returns the error.

When migrating from `Scan` to `ScanWithOptions` (for example, to enable `OmitEmpty` or `OmitNil`), explicitly set `ContinueOnError: true` if you want to preserve `Scan`'s error-tolerant behavior.
:::

### `ContinueOnError` and `ParamKeyToAttrMap` Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 1. Default ContinueOnError difference demonstration
	var num int
	// gconv.Scan defaults to ContinueOnError: true; conversion failure returns nil and leaves num as 0
	fmt.Println("Scan err:", gconv.Scan("abc", &num), "num:", num)

	// gconv.ScanWithOptions defaults to ContinueOnError: false; conversion failure returns an error
	fmt.Println("ScanWithOptions default err:", gconv.ScanWithOptions("abc", &num))

	// Explicitly enabling ContinueOnError: true matches gconv.Scan behavior
	err := gconv.ScanWithOptions("abc", &num, gconv.ScanOption{
		ContinueOnError: true,
	})
	fmt.Println("ScanWithOptions ContinueOnError err:", err, "num:", num)

	// 2. Using ParamKeyToAttrMap to map parameter keys to struct attribute names
	type User struct {
		Uid  int
		Name string
	}
	var user User
	err = gconv.ScanWithOptions(
		g.Map{"user_id": 1001, "user_name": "john"},
		&user,
		gconv.ScanOption{
			ParamKeyToAttrMap: map[string]string{
				"user_id":   "Uid",
				"user_name": "Name",
			},
			ContinueOnError: true,
		},
	)
	if err != nil {
		panic(err)
	}
	g.Dump(user)
}
```

After execution, the output is:

```text
Scan err: <nil> num: 0
ScanWithOptions default err: converting string to float64 failed for: abc: strconv.ParseFloat: parsing "abc": invalid syntax
ScanWithOptions ContinueOnError err: <nil> num: 0
{
    Uid:  1001,
    Name: "john",
}
```

### `OmitEmpty` Option

The `OmitEmpty` option skips assigning empty source fields during conversion so that existing non-empty values in the destination struct are preserved.

**What counts as an empty value?**

- Empty string (`""`)
- Zero numeric values (`0`, `0.0`)
- Zero time values
- Empty slices or maps (`nil` or length `0`)

**Use case:** Merging partial source data into an existing target struct without overwriting populated fields with empty values.

**Example:**

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Name  string
		Age   int
		Email string
	}

	// Destination struct with initial values
	person := User{
		Name:  "Alice",
		Age:   30,
		Email: "alice@example.com",
	}

	// Source data containing empty values
	sourceData := g.Map{
		"Name":  "", // empty string
		"Age":   25, // non-empty value
		"Email": "", // empty string
	}

	// Convert using the OmitEmpty option
	err := gconv.ScanWithOptions(sourceData, &person, gconv.ScanOption{
		OmitEmpty: true,
	})
	if err != nil {
		panic(err)
	}

	g.Dump(person)
}
```

After execution, the output is:

```text
{
    Name:  "Alice",             // preserved because source is empty string
    Age:   25,                  // updated from source
    Email: "alice@example.com", // preserved because source is empty string
}
```

### `OmitNil` Option

The `OmitNil` option skips assigning `nil` source fields during conversion so that existing values in the destination struct are preserved.

**Use case:** Converting a `map[string]any` that may contain `nil` entries into an existing struct without overwriting existing fields with zero values.

**Example:**

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Person struct {
		Name  string
		Age   int
		Email string
	}

	// Destination struct with initial values
	person := Person{
		Name:  "Bob",
		Age:   0,
		Email: "bob@example.com",
	}

	// Source data containing nil values
	sourceData := map[string]any{
		"Name":  nil, // nil value
		"Age":   30,  // non-nil value
		"Email": nil, // nil value
	}

	// Convert using the OmitNil option
	err := gconv.ScanWithOptions(sourceData, &person, gconv.ScanOption{
		OmitNil: true,
	})
	if err != nil {
		panic(err)
	}

	g.Dump(person)
}
```

After execution, the output is:

```text
{
    Name:  "Bob",             // preserved because source is nil
    Age:   30,                // updated from source
    Email: "bob@example.com", // preserved because source is nil
}
```

### Combining `OmitEmpty` and `OmitNil`

You can combine both options for flexible partial-update behavior:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Name  string
		Age   int
		Email string
	}

	// Destination struct with initial values
	user := User{
		Name:  "Charlie",
		Age:   0,
		Email: "charlie@example.com",
	}

	// Source data containing both empty and nil values
	sourceData := map[string]any{
		"Name":  "",  // empty string
		"Age":   25,  // non-empty value
		"Email": nil, // nil value
	}

	// Combine OmitEmpty and OmitNil options
	err := gconv.ScanWithOptions(sourceData, &user, gconv.ScanOption{
		OmitEmpty: true,
		OmitNil:   true,
	})
	if err != nil {
		panic(err)
	}

	g.Dump(user)
}
```

After execution, the output is:

```text
{
    Name:  "Charlie",             // preserved because source is empty string
    Age:   25,                    // updated from source
    Email: "charlie@example.com", // preserved because source is nil
}
```
