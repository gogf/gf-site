---
title: "Type Conversion - Dynamic & Pointer"
url: "https://goframe.org/en/docs/core/gconv-dynamic-and-ptr"
markdown_url: "https://goframe.org/en/docs/core/gconv-dynamic-and-ptr.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2026-12-18"
updated: "2026-12-18"
description: "A systematic guide to four high-frequency conversion capabilities in GoFrame gconv: dynamic conversion by type name or reference value (Convert, ConvertWithRefer), the pointer constructor family (PtrAny/PtrString/PtrBool/PtrInt*/PtrUint*/PtrFloat*), time and duration conversion (Time/Duration/GTime including v2.10 timezone preservation), and zero-copy unsafe string/byte conversion safety guidelines."
keywords: ["GoFrame", "GoFrame framework", "type conversion", "gconv", "Convert", "ConvertWithRefer", "pointer conversion", "PtrString", "PtrInt", "PtrBool", "time conversion", "gconv.Time", "gconv.Duration", "gconv.GTime", "timezone preservation", "UnsafeStrToBytes", "UnsafeBytesToStr", "zero-copy"]
---

# Type Conversion - Dynamic & Pointer

Beyond standard primitive, `Map`, `Struct`, and `Scan` conversions, the `gconv` package provides four high-frequency conversion groups widely used in application code and shared libraries:

1. **Dynamic Conversion**: convert values dynamically by target type name string or reference value (`Convert` / `ConvertWithRefer`);
2. **Pointer Conversion Family**: convert and return pointers to primitive types directly (`PtrAny`, `PtrString`, `PtrBool`, `PtrInt*`, `PtrUint*`, `PtrFloat*`);
3. **Time and Duration Conversion**: `Time`, `Duration`, and `GTime` (including `v2.10` timezone preservation for typed time values);
4. **Zero-Copy High-Performance Conversion**: `UnsafeStrToBytes` and `UnsafeBytesToStr`.

## Dynamic Conversion: `Convert` and `ConvertWithRefer`

Source files: `util/gconv/gconv_convert.go` and `util/gconv/internal/converter/converter_convert.go`.

```go
// Convert converts `fromValue` to the type specified by `toTypeName`.
// Optional `extraParams` pass additional conversion parameters (such as a time format string).
func Convert(fromValue any, toTypeName string, extraParams ...any) any

// ConvertWithRefer converts `fromValue` to the Go type referenced by `referValue` (since v2.6).
// `referValue` may be either a concrete Go value or a `reflect.Value`.
func ConvertWithRefer(fromValue any, referValue any, extraParams ...any) any
```

:::tip Handling Conversion Errors Explicitly
The package-level `gconv.Convert` and `gconv.ConvertWithRefer` discard internal errors and return the converted result (or zero value). If you need explicit `(any, error)` results, call `ConvertWithTypeName` / `ConvertWithRefer` on `gconv.NewConverter()` or `gconv.DefaultConverter()` (see [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter)).
:::

### Supported `toTypeName` Strings

| Category | Supported `toTypeName` Strings | Notes |
| --- | --- | --- |
| Signed Integers & Pointers | `int`, `*int`, `int8`, `*int8`, `int16`, `*int16`, `int32`, `*int32`, `int64`, `*int64` | Returns input directly if already a matching pointer |
| Unsigned Integers & Pointers | `uint`, `*uint`, `uint8`, `*uint8`, `uint16`, `*uint16`, `uint32`, `*uint32`, `uint64`, `*uint64` | Same as above |
| Float, Bool, String & Pointers | `float32`, `*float32`, `float64`, `*float64`, `bool`, `*bool`, `string`, `*string` | Same as above |
| Slice Types | `[]byte`, `[]uint8`, `[]int`, `[]int32`, `[]int64`, `[]uint`, `[]uint32`, `[]uint64`, `[]float32`, `[]float64`, `[]string` | Uses `SliceOption{ContinueOnError: true}` |
| Time & Duration | `Time`, `time.Time`, `*time.Time`, `GTime`, `gtime.Time`, `*gtime.Time`, `Duration`, `time.Duration`, `*time.Duration` | Time types accept a `gtime` format string via `extraParams[0]` (e.g., `"Y-m-d"`) |
| Map Types | `map[string]string`, `map[string]interface {}`, `[]map[string]interface {}` | Converts to the corresponding map or map slice |
| Raw JSON Bytes | `RawMessage`, `json.RawMessage`, `jsontext.Value` | Marshals `fromValue` to JSON `[]byte` (compatible with Go `jsonv2` where `json.RawMessage` aliases `jsontext.Value`) |

### Additional Capabilities of `ConvertWithRefer`

Because `ConvertWithRefer` retains full reflection type information from `referValue`, its fallback path also handles:

- **Custom defined scalar types and pointers**: e.g., `type PayMode int`—passing `PayMode(0)` or `(*PayMode)(nil)` as `referValue` converts `"2"` or `2` into `PayMode(2)` or `*PayMode`;
- **Custom map types**: converts keys and values via `MapToMap`;
- **Registered custom converters**: invokes converters registered via `RegisterTypeConverterFunc` or `RegisterAnyConverterFunc` first (see [Type Conversion - Custom Type Conversion](https://goframe.org/en/docs/core/gconv-register-converter-func)).
- When `toTypeName` matches no built-in case and no `referValue` is provided, `Convert` returns `fromValue` unchanged.

### Usage Example

```go
package main

import (
	"encoding/json"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/util/gconv"
)

type Status int

func main() {
	// 1. Convert by type name string
	fmt.Printf("int64: %T = %v\n", gconv.Convert("123", "int64"), gconv.Convert("123", "int64"))
	fmt.Printf("[]int: %T = %v\n", gconv.Convert([]string{"1", "2"}, "[]int"), gconv.Convert([]string{"1", "2"}, "[]int"))

	// Pass a gtime format via extraParams to parse a date string
	t := gconv.Convert("2026-10-01", "time.Time", "Y-m-d").(time.Time)
	fmt.Println("time:", t.Format(time.DateOnly))

	// Convert to json.RawMessage / jsontext.Value (returns JSON []byte)
	raw := gconv.Convert(map[string]any{"id": 1}, "json.RawMessage")
	fmt.Printf("raw: %s\n", raw.([]byte))

	// 2. ConvertWithRefer using a reference value (supports custom types and pointers)
	var statusRefer Status
	statusVal := gconv.ConvertWithRefer("3", statusRefer)
	fmt.Printf("Status: %T = %v\n", statusVal, statusVal)

	var statusPtrRefer *Status
	statusPtrVal := gconv.ConvertWithRefer(5, statusPtrRefer).(*Status)
	fmt.Printf("*Status: %T = %v\n", statusPtrVal, *statusPtrVal)

	// Reference json.RawMessage
	rawByRefer := gconv.ConvertWithRefer(map[string]any{"ok": true}, json.RawMessage{})
	fmt.Printf("rawByRefer: %s\n", rawByRefer.([]byte))
}
```

## Pointer Conversion Family: `Ptr*`

Source file: `util/gconv/gconv_ptr.go`.

In Go, you cannot take the address of literals or function return values directly (e.g., `&"abc"` or `&gconv.Int(v)` does not compile). When constructing DTOs with optional pointer fields, ORM partial update structs (`do`), Protobuf messages, or unit test fixtures, the `Ptr*` functions convert any input and return a pointer directly:

| Function Signature | Underlying Conversion | Return Type |
| --- | --- | --- |
| `PtrAny(anyInput any) *any` | Address of input | `*any` |
| `PtrString(anyInput any) *string` | `String` | `*string` |
| `PtrBool(anyInput any) *bool` | `Bool` | `*bool` |
| `PtrInt(anyInput any) *int` | `Int` | `*int` |
| `PtrInt8(anyInput any) *int8` | `Int8` | `*int8` |
| `PtrInt16(anyInput any) *int16` | `Int16` | `*int16` |
| `PtrInt32(anyInput any) *int32` | `Int32` | `*int32` |
| `PtrInt64(anyInput any) *int64` | `Int64` | `*int64` |
| `PtrUint(anyInput any) *uint` | `Uint` | `*uint` |
| `PtrUint8(anyInput any) *uint8` | `Uint8` | `*uint8` |
| `PtrUint16(anyInput any) *uint16` | `Uint16` | `*uint16` |
| `PtrUint32(anyInput any) *uint32` | `Uint32` | `*uint32` |
| `PtrUint64(anyInput any) *uint64` | `Uint64` | `*uint64` |
| `PtrFloat32(anyInput any) *float32` | `Float32` | `*float32` |
| `PtrFloat64(anyInput any) *float64` | `Float64` | `*float64` |

### Usage Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

type UpdateUserReq struct {
	Nickname *string
	Age      *int
	Enabled  *bool
	Balance  *float64
}

func main() {
	req := UpdateUserReq{
		Nickname: gconv.PtrString("alice"),
		Age:      gconv.PtrInt("28"),
		Enabled:  gconv.PtrBool(1),
		Balance:  gconv.PtrFloat64("199.50"),
	}
	fmt.Printf("Nickname=%s Age=%d Enabled=%v Balance=%.2f\n",
		*req.Nickname, *req.Age, *req.Enabled, *req.Balance)
}
```

## Time and Duration Conversion: `Time`, `Duration`, `GTime`

Source files: `util/gconv/gconv_time.go` and `util/gconv/internal/converter/converter_time.go`.

```go
// Time converts `anyInput` to standard time.Time, with optional gtime format strings (e.g., "Y-m-d H:i:s").
func Time(anyInput any, format ...string) time.Time

// Duration converts `anyInput` to time.Duration:
// - If already time.Duration, returns it directly;
// - If a non-numeric string, parses via gtime.ParseDuration (supports d/h/m/s/ms/us/ns);
// - If numeric, treats the value as nanoseconds.
func Duration(anyInput any) time.Duration

// GTime converts `anyInput` to *gtime.Time:
// - Returns nil for nil input;
// - Returns gtime.New() for empty string "";
// - When format is given, tries each format with gtime.StrToTimeFormat and returns the first match;
// - Otherwise uses gtime.NewFromTimeStamp for numeric values or gtime.StrToTime for strings.
func GTime(anyInput any, format ...string) *gtime.Time
```

### `v2.10` Timezone Preservation (`#4845`)

:::tip Version Enhancement (`#4845`)
Starting in `v2.10`, `gconv.Time`, `gconv.GTime`, and struct/slice conversions (`gconv.Struct`, `gconv.Structs`, `gconv.Scan`) into `time.Time` / `gtime.Time` take a fast path for typed time values that **preserves the original `time.Location` and Unix instant**:

- When no `format` parameter is specified, `gconv` first unwraps `IVal` wrappers (such as `*gvar.Var`) and single-entry maps (such as ORM `SELECT NOW()` results shaped as `map[string]any{"now": *gtime.Time}`);
- If the unwrapped source is `time.Time`, `*time.Time`, `gtime.Time`, or `*gtime.Time`, its original `Location` and nanosecond timestamp are preserved directly instead of being serialized through timezone-less `gtime.String()` and re-parsed in `time.Local`;
- Note: `gtime.String()` and `gconv.String(*gtime.Time)` formatting remains unchanged, and timezone-less datetime strings (e.g., `"2026-01-02 15:04:05"`) continue to be parsed in `time.Local`.
:::

### Usage Example

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/gvar"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 1. String and timestamp conversion
	fmt.Println("Time:", gconv.Time("2026-10-01 12:30:00"))
	fmt.Println("Time with format:", gconv.Time("2026/10/01", "Y/m/d"))
	fmt.Println("GTime:", gconv.GTime(1700000000))

	// 2. Duration conversion (strings support d/h/m/s; numbers are treated as nanoseconds)
	fmt.Println("Duration 1m30s:", gconv.Duration("1m30s"))
	fmt.Println("Duration 1d:", gconv.Duration("1d"))
	fmt.Println("Duration ns:", gconv.Duration(int64(time.Second)))

	// 3. v2.10 timezone preservation: UTC *gtime.Time inside gvar.Var / single-entry map keeps UTC
	utcTime := time.Date(2026, 4, 22, 12, 0, 0, 0, time.UTC)
	wrapped := gvar.New(map[string]any{"now": gtime.NewFromTime(utcTime)})
	got := gconv.Time(wrapped)
	fmt.Println("Preserved UTC:", got.Location(), got.Unix() == utcTime.Unix())
}
```

## Zero-Copy High-Performance Conversion: `UnsafeStrToBytes` and `UnsafeBytesToStr`

Source file: `util/gconv/gconv_unsafe.go`. Built on `unsafe.Slice`, `unsafe.StringData`, `unsafe.String`, and `unsafe.SliceData`, these functions share backing memory between `string` and `[]byte` with **zero copies and zero heap allocations**:

```go
// UnsafeStrToBytes converts string to []byte without memory copy.
func UnsafeStrToBytes(s string) []byte {
	return unsafe.Slice(unsafe.StringData(s), len(s))
}

// UnsafeBytesToStr converts []byte to string without memory copy.
func UnsafeBytesToStr(b []byte) string {
	return unsafe.String(unsafe.SliceData(b), len(b))
}
```

:::warning Safety Preconditions (Must Follow Strictly)
These functions bypass Go's copy isolation. Use them only on proven hot, read-only paths and strictly observe the following rules:

1. **NEVER mutate the `[]byte` returned by `UnsafeStrToBytes(s)`**: Go strings are immutable and literals may reside in read-only memory. Writing to the returned slice breaks immutability and can immediately trigger a fatal `SIGSEGV` crash. Pass the returned slice strictly to **read-only consumers** (e.g., `io.Writer.Write`, `hash.Hash.Write`, `json.Unmarshal`).
2. **NEVER mutate `b` while the string returned by `UnsafeBytesToStr(b)` is still in use**: Mutating or recycling `b` (e.g., returning it to a `sync.Pool`) silently mutates the string content, causing data races and corrupted map keys.
3. **Prefer standard conversions in regular code**: Outside proven hot paths, use standard `[]byte(s)` / `string(b)` (or `gconv.Bytes` / `gconv.String`), as the Go compiler already eliminates allocations in many read-only patterns.
:::

### Usage Example

```go
package main

import (
	"crypto/sha256"
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// Safe case 1: zero-copy read-only []byte for hashing (no mutation)
	text := "hello goframe"
	sum := sha256.Sum256(gconv.UnsafeStrToBytes(text))
	fmt.Printf("sha256: %x\n", sum)

	// Safe case 2: zero-copy string when buf will never be modified afterward
	buf := []byte("readonly-payload")
	str := gconv.UnsafeBytesToStr(buf)
	fmt.Println("str:", str)
}
```

## Related Documentation

- [Type Conversion - Basic](https://goframe.org/en/docs/core/gconv-basic)
- [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter)
- [Type Conversion - Custom Type Conversion](https://goframe.org/en/docs/core/gconv-register-converter-func)
- [Type Conversion - ScanList](https://goframe.org/en/docs/core/gconv-scan-list)
