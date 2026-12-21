---
title: "Type Conversion - Types"
url: "https://goframe.org/en/docs/core/gconv-basic"
markdown_url: "https://goframe.org/en/docs/core/gconv-basic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2024-11-24"
updated: "2026-12-21"
description: "A comprehensive guide to basic scalar and primitive slice type conversion in the GoFrame gconv package. Covers signed/unsigned integers, floats, booleans, strings, Byte/Bytes, Rune/Runes, and the complete slice conversion family (SliceAny, SliceBool, SliceInt*, SliceUint*, SliceFloat*, SliceStr and their plural aliases), along with exact numeric string parsing (hexadecimal 0x/0X and decimal) and boolean conversion rules."
keywords: ["GoFrame", "GoFrame framework", "type conversion", "basic types", "gconv", "Int conversion", "Uint conversion", "Float conversion", "Bool conversion", "Byte", "Rune", "Runes", "string conversion", "slice conversion", "SliceInt", "hexadecimal"]
---

# Type Conversion - Types

The `gconv` package provides a comprehensive set of conversion functions for primitive scalar types and basic slices. Each package-level function accepts `any` and returns the target type directly (returning the target type's zero value if conversion fails).

:::tip
For the full list of conversion functions, refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/util/gconv](https://pkg.go.dev/github.com/gogf/gf/v2/util/gconv). If you need explicit error reporting instead of falling back to zero values, use a `gconv.NewConverter()` instance—see [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter).
:::

## Method Overview

### 1. Primitive Scalar, Byte, and Rune Types

| Category | Functions | Return Type | Notes |
| --- | --- | --- | --- |
| Signed Integer | `Int` / `Int8` / `Int16` / `Int32` / `Int64` | `int` / `int8` / `int16` / `int32` / `int64` | Supports numbers, booleans, byte slices, and decimal/hexadecimal/float strings |
| Unsigned Integer | `Uint` / `Uint8` / `Uint16` / `Uint32` / `Uint64` | `uint` / `uint8` / `uint16` / `uint32` / `uint64` | Supports non-negative numbers, booleans, byte slices, and decimal/hexadecimal/float strings |
| Floating-Point | `Float32` / `Float64` | `float32` / `float64` | Supports numbers, booleans, byte slices, and numeric strings |
| Boolean | `Bool` | `bool` | Supports booleans, numbers, strings, and empty collection checks |
| String | `String` | `string` | Most commonly used converter; supports primitives, slices, maps, and structs (auto-JSON-marshalled) |
| Byte | `Byte` / `Bytes` | `byte` / `[]byte` | `Byte` converts via `Uint8`; `Bytes` handles strings, `[]byte`, integer slices, maps, and binary encoding |
| Rune | `Rune` / `Runes` | `rune` / `[]rune` | `Rune` converts via `Int32`; `Runes` converts to string first and returns `[]rune` |

### 2. Primitive Slice Conversion Family

For every primitive slice type, `gconv` offers both a **plural function** and an equivalent **`Slice*` alias** (both default to `ContinueOnError: true`). They convert not only between Go slices and arrays, but also decode JSON array strings (e.g., `"[1, 2, 3]"`) or wrap a single scalar value into a one-element slice:

| Target Slice Type | Plural Function | `Slice*` Alias |
| --- | --- | --- |
| `[]any` | `Interfaces(anyInput any) []any` | `SliceAny(anyInput any) []any` |
| `[]bool` | `Bools(anyInput any) []bool` | `SliceBool(anyInput any) []bool` |
| `[]int` | `Ints(anyInput any) []int` | `SliceInt(anyInput any) []int` |
| `[]int32` | `Int32s(anyInput any) []int32` | `SliceInt32(anyInput any) []int32` |
| `[]int64` | `Int64s(anyInput any) []int64` | `SliceInt64(anyInput any) []int64` |
| `[]uint` | `Uints(anyInput any) []uint` | `SliceUint(anyInput any) []uint` |
| `[]uint32` | `Uint32s(anyInput any) []uint32` | `SliceUint32(anyInput any) []uint32` |
| `[]uint64` | `Uint64s(anyInput any) []uint64` | `SliceUint64(anyInput any) []uint64` |
| `[]float32` | `Float32s(anyInput any) []float32` | `SliceFloat32(anyInput any) []float32` |
| `[]float64` | `Floats(anyInput any) []float64` / `Float64s(anyInput any) []float64` | `SliceFloat(anyInput any) []float64` / `SliceFloat64(anyInput any) []float64` |
| `[]string` | `Strings(anyInput any) []string` | `SliceStr(anyInput any) []string` |

## Basic Examples

### 1. Primitive Scalar Conversion

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	i := 123.456
	fmt.Printf("%10s %v\n", "Int:", gconv.Int(i))
	fmt.Printf("%10s %v\n", "Int8:", gconv.Int8(i))
	fmt.Printf("%10s %v\n", "Int16:", gconv.Int16(i))
	fmt.Printf("%10s %v\n", "Int32:", gconv.Int32(i))
	fmt.Printf("%10s %v\n", "Int64:", gconv.Int64(i))
	fmt.Printf("%10s %v\n", "Uint:", gconv.Uint(i))
	fmt.Printf("%10s %v\n", "Uint8:", gconv.Uint8(i))
	fmt.Printf("%10s %v\n", "Uint16:", gconv.Uint16(i))
	fmt.Printf("%10s %v\n", "Uint32:", gconv.Uint32(i))
	fmt.Printf("%10s %v\n", "Uint64:", gconv.Uint64(i))
	fmt.Printf("%10s %v\n", "Float32:", gconv.Float32(i))
	fmt.Printf("%10s %v\n", "Float64:", gconv.Float64(i))
	fmt.Printf("%10s %v\n", "Bool:", gconv.Bool(i))
	fmt.Printf("%10s %v\n", "String:", gconv.String(i))
	fmt.Printf("%10s %v\n", "Byte:", gconv.Byte(65))
	fmt.Printf("%10s %v\n", "Bytes:", gconv.Bytes(i))
	fmt.Printf("%10s %v\n", "Rune:", gconv.Rune(65))
	fmt.Printf("%10s %v\n", "Runes:", gconv.Runes("GoFrame"))
}
```

After execution, the output is:

```text
      Int: 123
     Int8: 123
    Int16: 123
    Int32: 123
    Int64: 123
     Uint: 123
    Uint8: 123
   Uint16: 123
   Uint32: 123
   Uint64: 123
  Float32: 123.456
  Float64: 123.456
     Bool: true
   String: 123.456
     Byte: 65
    Bytes: [119 190 159 26 47 221 94 64]
     Rune: 65
    Runes: [71 111 70 114 97 109 101]
```

### 2. Primitive Slice Conversion

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	src := []any{"1", 2, 3.5}
	fmt.Printf("%14s %#v\n", "SliceAny:", gconv.SliceAny(src))
	fmt.Printf("%14s %#v\n", "SliceStr:", gconv.SliceStr(src))
	fmt.Printf("%14s %#v\n", "SliceInt:", gconv.SliceInt(src))
	fmt.Printf("%14s %#v\n", "Int32s:", gconv.Int32s(src))
	fmt.Printf("%14s %#v\n", "Int64s:", gconv.Int64s(src))
	fmt.Printf("%14s %#v\n", "SliceUint:", gconv.SliceUint(src))
	fmt.Printf("%14s %#v\n", "Uint32s:", gconv.Uint32s(src))
	fmt.Printf("%14s %#v\n", "Uint64s:", gconv.Uint64s(src))
	fmt.Printf("%14s %#v\n", "Float32s:", gconv.Float32s(src))
	fmt.Printf("%14s %#v\n", "Float64s:", gconv.Float64s(src))
	fmt.Printf("%14s %#v\n", "SliceBool:", gconv.SliceBool([]any{1, 0, "true", "off"}))
	// Directly decodes JSON array strings
	fmt.Printf("%14s %#v\n", "JSON->Ints:", gconv.Ints(`[10, 20, 30]`))
}
```

After execution, the output is:

```text
     SliceAny: []interface {}{"1", 2, 3.5}
     SliceStr: []string{"1", "2", "3.5"}
     SliceInt: []int{1, 2, 3}
       Int32s: []int32{1, 2, 3}
       Int64s: []int64{1, 2, 3}
    SliceUint: []uint{0x1, 0x2, 0x3}
      Uint32s: []uint32{0x1, 0x2, 0x3}
      Uint64s: []uint64{0x1, 0x2, 0x3}
     Float32s: []float32{1, 2, 3.5}
     Float64s: []float64{1, 2, 3.5}
    SliceBool: []bool{true, false, true, false}
   JSON->Ints: []int{10, 20, 30}
```

## Notes

### Numeric String Parsing Rules

When `gconv.Int*` or `gconv.Uint*` receives a `string`, it parses the value in the following order (implemented in `util/gconv/internal/converter/converter_int.go` and `converter_uint.go`):

1. **Sign handling (`Int*` only)**: Recognizes a leading `+` or `-` sign.
2. **Hexadecimal parsing**: Strings prefixed with `0x` or `0X` are parsed in base 16 (e.g., `gconv.Int("0xff")` returns `255`, `gconv.Int("-0xA")` returns `-10`, and `gconv.Uint("0X10")` returns `16`).
3. **Decimal parsing & boundary protection**: Strings without a `0x`/`0X` prefix are parsed in **base 10 (decimal)**. Starting from `v2.10.7`, `gconv.Int64` accurately parses the minimum `int64` strings `"-9223372036854775808"` and `"-0x8000000000000000"` as `math.MinInt64` across all architectures (including `arm64`), rather than falling back to float conversion.
4. **Float string fallback**: If integer parsing fails, `gconv` attempts `Float64` parsing and truncates toward zero (e.g., `gconv.Int("123.456")` returns `123`; `"NaN"` returns `0`). If parsing still fails, package-level functions return `0`.

:::note No Automatic Octal or Binary Parsing
`gconv.Int*` and `gconv.Uint*` do **NOT** automatically parse leading `0`, `0o`, or `0b` strings as octal or binary:
- Leading-zero strings such as `"010"` are parsed as **decimal** `10` (not octal `8`), preventing bugs with zero-padded IDs or dates/months like `"08"` and `"09"`;
- Prefixed strings such as `"0o10"` and `"0b1010"` do not match hexadecimal, decimal, or float syntax and return `0`. For explicit octal or binary parsing, use the standard library `strconv.ParseInt(s, 0, 64)` or `strconv.ParseUint(s, 0, 64)`.
:::

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	fmt.Println(gconv.Int("0xff"))    // 255 (hexadecimal)
	fmt.Println(gconv.Int("-0xA"))    // -10 (signed hexadecimal)
	fmt.Println(gconv.Uint("0X10"))   // 16 (hexadecimal)
	fmt.Println(gconv.Int("010"))     // 10 (decimal, not octal 8)
	fmt.Println(gconv.Int("123.456")) // 123 (float string truncated to int)
	fmt.Println(gconv.Int("0o10"))    // 0 (0o prefix is not parsed)
	fmt.Println(gconv.Int("0b1010"))  // 0 (0b prefix is not parsed)
}
```

### Boolean Conversion Rules

`gconv.Bool` returns `false` for the following values, and generally `true` for other non-empty values:

- `nil`, boolean `false`, and numeric `0` / `0.0`;
- Empty `slice`, `array`, or `map` (length `0`);
- Strings (case-insensitive): `""`, `"0"`, `"false"`, `"off"`, `"no"`, as well as literals parsed as `false` by `strconv.ParseBool` (such as `"f"`, `"F"`).
