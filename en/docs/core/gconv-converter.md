---
title: "Type Conversion - Converter"
url: "https://goframe.org/en/docs/core/gconv-converter"
markdown_url: "https://goframe.org/en/docs/core/gconv-converter.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2025-03-17"
updated: "2026-12-18"
description: "A comprehensive guide to the gconv.Converter interface and NewConverter constructor introduced in GoFrame v2.9+. Lists all 10 sub-interface method signatures and all 7 option structs (StructOption, StructsOption, MapOption, SliceOption, SliceMapOption, ScanOption, ConvertOption), and explains the key differences between Converter instance methods (ContinueOnError: false by default) and package-level gconv helpers."
keywords: ["GoFrame", "GoFrame framework", "Type Conversion", "gconv", "Converter", "NewConverter", "Conversion Object", "Strict Conversion", "Error Handling", "StructOption", "MapOption", "ScanOption", "SliceOption", "ConvertOption", "ContinueOnError", "Custom Conversion", "Type Conversion Interface"]
---

# Type Conversion - Converter

`gconv.Converter` is a type conversion interface introduced in `GoFrame v2.9`. Instead of calling package-level helpers that silently ignore errors and return zero values, `Converter` uses explicit converter objects whose methods return `error` whenever conversion fails, offering stricter and more flexible control.

**Key Features**:

1. **Rigorous Error Handling**: Returns explicit errors on conversion failures instead of silently falling back to zero values;
2. **Type Safety**: Stricter conversion validation reduces subtle runtime bugs;
3. **Extensibility**: Supports registering custom conversion functions per converter instance;
4. **Consistent API**: All conversion methods follow a uniform `(result, error)` or `error` pattern;
5. **Isolated Instances**: Create multiple independent converter instances for different modules or business domains without sharing custom converter registries.

## Interface Definitions

`Converter` is a composite interface made up of 10 sub-interfaces (source: `util/gconv/gconv.go`):

```go
// Converter is the manager for type converting.
type Converter interface {
	ConverterForConvert
	ConverterForRegister
	ConverterForInt
	ConverterForUint
	ConverterForTime
	ConverterForFloat
	ConverterForMap
	ConverterForSlice
	ConverterForStruct
	ConverterForBasic
}
```

### Complete Definitions of the 10 Sub-Interfaces

```go
// ConverterForBasic handles basic scalar conversions and general Scan.
type ConverterForBasic interface {
	Scan(srcValue, dstPointer any, option ...ScanOption) (err error)
	String(anyInput any) (string, error)
	Bool(anyInput any) (bool, error)
	Rune(anyInput any) (rune, error)
}

// ConverterForInt handles signed integer conversions.
type ConverterForInt interface {
	Int(v any) (int, error)
	Int8(v any) (int8, error)
	Int16(v any) (int16, error)
	Int32(v any) (int32, error)
	Int64(v any) (int64, error)
}

// ConverterForUint handles unsigned integer conversions.
type ConverterForUint interface {
	Uint(v any) (uint, error)
	Uint8(v any) (uint8, error)
	Uint16(v any) (uint16, error)
	Uint32(v any) (uint32, error)
	Uint64(v any) (uint64, error)
}

// ConverterForFloat handles floating-point conversions.
type ConverterForFloat interface {
	Float32(v any) (float32, error)
	Float64(v any) (float64, error)
}

// ConverterForTime handles time and duration conversions.
type ConverterForTime interface {
	Time(v any, format ...string) (time.Time, error)
	Duration(v any) (time.Duration, error)
	GTime(v any, format ...string) (*gtime.Time, error)
}

// ConverterForMap handles map conversions.
type ConverterForMap interface {
	Map(v any, option ...MapOption) (map[string]any, error)
	MapStrStr(v any, option ...MapOption) (map[string]string, error)
}

// ConverterForSlice handles slice conversions.
type ConverterForSlice interface {
	Bytes(v any) ([]byte, error)
	Runes(v any) ([]rune, error)
	SliceAny(v any, option ...SliceOption) ([]any, error)
	SliceFloat32(v any, option ...SliceOption) ([]float32, error)
	SliceFloat64(v any, option ...SliceOption) ([]float64, error)
	SliceInt(v any, option ...SliceOption) ([]int, error)
	SliceInt32(v any, option ...SliceOption) ([]int32, error)
	SliceInt64(v any, option ...SliceOption) ([]int64, error)
	SliceUint(v any, option ...SliceOption) ([]uint, error)
	SliceUint32(v any, option ...SliceOption) ([]uint32, error)
	SliceUint64(v any, option ...SliceOption) ([]uint64, error)
	SliceStr(v any, option ...SliceOption) ([]string, error)
	SliceMap(v any, option ...SliceMapOption) ([]map[string]any, error)
}

// ConverterForStruct handles struct and struct slice conversions.
type ConverterForStruct interface {
	Struct(params, pointer any, option ...StructOption) (err error)
	Structs(params, pointer any, option ...StructsOption) (err error)
}

// ConverterForConvert handles dynamic conversions by reference value or type name.
type ConverterForConvert interface {
	ConvertWithRefer(fromValue, referValue any, option ...ConvertOption) (any, error)
	ConvertWithTypeName(fromValue any, toTypeName string, option ...ConvertOption) (any, error)
}

// ConverterForRegister handles custom converter registration.
type ConverterForRegister interface {
	RegisterTypeConverterFunc(f any) error
	RegisterAnyConverterFunc(f AnyConvertFunc, types ...reflect.Type)
}
```

## Conversion Option Struct Definitions

The `gconv` package exports 7 option structs (type aliases to `internal/converter` types) for fine-grained conversion control:

```go
// ScanOption controls Scan / ScanWithOptions behavior.
type ScanOption struct {
	ParamKeyToAttrMap map[string]string // Custom mapping from parameter keys to struct field names
	ContinueOnError   bool              // Whether to continue converting remaining fields/elements on error
	OmitEmpty         bool              // Skip assignment when source value is empty ("", 0, zero time, empty slice/map), preserving destination value
	OmitNil           bool              // Skip assignment when source value is nil, preserving destination value
}

// StructOption controls Struct conversion behavior.
type StructOption struct {
	ParamKeyToAttrMap map[string]string // Custom mapping from parameter keys to struct field names
	PriorityTag       string            // Custom priority struct tag name(s), comma-separated (e.g., "orm,json")
	ContinueOnError   bool              // Whether to continue converting remaining fields on error
	OmitEmpty         bool              // Skip assignment when source value is empty, preserving destination value
	OmitNil           bool              // Skip assignment when source value is nil, preserving destination value
}

// StructsOption controls Structs conversion behavior.
type StructsOption struct {
	SliceOption  SliceOption
	StructOption StructOption
}

// MapOption controls Map / MapStrStr conversion behavior.
type MapOption struct {
	Deep            bool     // Recursively convert nested struct/*struct, map, and slice attributes
	OmitEmpty       bool     // Omit empty struct attributes that carry the `omitempty` tag option
	Tags            []string // Custom priority struct tag names
	ContinueOnError bool     // Whether to continue converting remaining elements on error
}

// SliceOption controls Slice* conversion behavior.
type SliceOption struct {
	ContinueOnError bool // Whether to continue converting remaining elements on error
}

// SliceMapOption controls SliceMap conversion behavior.
type SliceMapOption struct {
	SliceOption SliceOption
	MapOption   MapOption
}

// ConvertOption controls ConvertWithTypeName / ConvertWithRefer behavior.
type ConvertOption struct {
	ExtraParams  []any // Extra conversion parameters (e.g., time format string)
	SliceOption  SliceOption
	MapOption    MapOption
	StructOption StructOption
}
```

## Creating a `Converter` Object

Create a new independent `Converter` instance with `gconv.NewConverter()`:

```go
converter := gconv.NewConverter()
```

## Basic Usage

### Basic Type Conversion

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// Create a converter instance
	converter := gconv.NewConverter()

	// Integer conversion
	intValue, err := converter.Int("123")
	if err != nil {
		fmt.Println("Conversion failed:", err)
	} else {
		fmt.Println("Int result:", intValue) // Output: 123
	}

	// Floating-point conversion
	floatValue, err := converter.Float64("123.456")
	if err != nil {
		fmt.Println("Conversion failed:", err)
	} else {
		fmt.Println("Float64 result:", floatValue) // Output: 123.456
	}

	// Boolean conversion
	boolValue, err := converter.Bool("true")
	if err != nil {
		fmt.Println("Conversion failed:", err)
	} else {
		fmt.Println("Bool result:", boolValue) // Output: true
	}

	// String conversion
	strValue, err := converter.String(123)
	if err != nil {
		fmt.Println("Conversion failed:", err)
	} else {
		fmt.Println("String result:", strValue) // Output: 123
	}
}
```

### Struct Conversion

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

type User struct {
	Id   int
	Name string
	Age  int
}

func main() {
	converter := gconv.NewConverter()

	// Map to struct conversion
	data := map[string]any{
		"id":   1,
		"name": "John",
		"age":  30,
	}

	var user User
	err := converter.Struct(data, &user, gconv.StructOption{})
	if err != nil {
		fmt.Println("Conversion failed:", err)
	} else {
		fmt.Printf("Struct result: %+v\n", user) // Output: {Id:1 Name:John Age:30}
	}
}
```

### Custom Type Conversion

:::info
Custom type conversion is intended for complex types (such as `struct`, `slice`, and `map`), and does not support overriding primitive scalar types (such as `int` or `string`), keeping primitive conversions fast without unnecessary reflection lookups.
:::

Below is an example registering a custom converter function on an independent `Converter` instance:

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/util/gconv"
)

// UserInfo source struct
type UserInfo struct {
	ID       int
	Name     string
	Birthday time.Time
}

// UserDTO destination struct
type UserDTO struct {
	UserID   string
	UserName string
	Age      int
}

func userInfoToUserDTO(in UserInfo) (*UserDTO, error) {
	if in.ID <= 0 {
		return nil, fmt.Errorf("invalid user ID: %d", in.ID)
	}
	// Calculate age
	age := time.Now().Year() - in.Birthday.Year()
	return &UserDTO{
		UserID:   fmt.Sprintf("U%d", in.ID),
		UserName: in.Name,
		Age:      age,
	}, nil
}

func main() {
	converter := gconv.NewConverter()
	// Register custom type converter function (UserInfo -> *UserDTO)
	err := converter.RegisterTypeConverterFunc(userInfoToUserDTO)
	if err != nil {
		fmt.Println("Failed to register converter:", err)
		return
	}

	// Execute custom conversion
	userInfo := UserInfo{
		ID:       101,
		Name:     "Alice",
		Birthday: time.Date(1990, 5, 15, 0, 0, 0, 0, time.Local),
	}

	var userDTO UserDTO
	err = converter.Scan(userInfo, &userDTO)
	if err != nil {
		fmt.Println("Conversion failed:", err)
	} else {
		fmt.Printf("Custom conversion result: %#v\n", userDTO)
	}

	// Test error handling
	invalidUser := UserInfo{ID: -1, Name: "Invalid User"}
	err = converter.Scan(invalidUser, &userDTO)
	if err != nil {
		fmt.Println("Expected error:", err) // Output: Expected error: invalid user ID: -1
	}
}
```

For full coverage of `RegisterTypeConverterFunc` and `RegisterAnyConverterFunc`, see [Type Conversion - Custom Type Conversion](https://goframe.org/en/docs/core/gconv-register-converter-func).

## Key Differences from Package-Level `gconv` Functions

### 1. Error Handling and `ContinueOnError` Default Behavior

| Aspect | `Converter` Instance Methods (`gconv.NewConverter()`) | Package-Level Helpers (`gconv.*`) |
| --- | --- | --- |
| **Return Values** | Consistently return `(T, error)` or `error` | Most helpers (e.g., `gconv.Int`, `gconv.Map`, `gconv.Ints`, `gconv.Convert`) discard errors and return values or zero values |
| **Default `ContinueOnError`** | **Defaults to `false`** (when no option is provided, aborts immediately on the first field/element error) | **Defaults to `true`** (e.g., `gconv.Scan`, `gconv.Struct`, `gconv.StructTag`, `gconv.Structs`, `gconv.Map`, `gconv.Maps`, `gconv.Ints`, `gconv.Convert` continue on per-element errors when no custom option is passed) |
| **Custom Converter Isolation** | Scoped to the converter instance | Registered on the global default converter |

:::tip Details on `gconv.ScanWithOptions` and `gconv.Map`
1. `gconv.ScanWithOptions(src, dst, option...)` forwards options directly to the underlying converter, so `ContinueOnError` defaults to `false` unless explicitly set to `true`.
2. `gconv.Map(value, option...)` defaults to `ContinueOnError: true` when called with no option; if you pass an explicit `MapOption{...}`, your option struct is used as-is (where the zero value of `ContinueOnError` is `false`).
:::

```go
// Package-level helper: discards error and returns zero value
value := gconv.Int("not-a-number") // Returns 0 without error

// Converter instance method: returns explicit error
converter := gconv.NewConverter()
value, err := converter.Int("not-a-number") // Returns 0 and a non-nil error
```

### 2. Controlling Struct Conversion with `StructOption`

`gconv.StructOption` lets you combine key-to-field mappings, priority tags, strict error propagation, and `OmitEmpty`/`OmitNil` preservation of existing destination fields:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

type UserProfile struct {
	UserId int    `orm:"user_id"`
	Name   string `orm:"user_name"`
	Email  string
}

func main() {
	converter := gconv.NewConverter()

	// Pre-populated target: only overwrite non-empty / non-nil source values
	user := UserProfile{
		Name:  "ExistingName",
		Email: "old@example.com",
	}

	data := map[string]any{
		"uid":       "1001",
		"user_name": "",  // Empty string, skipped by OmitEmpty
		"email":     nil, // nil value, skipped by OmitNil
	}

	structOption := gconv.StructOption{
		ParamKeyToAttrMap: map[string]string{"uid": "UserId"},
		PriorityTag:       "orm",
		ContinueOnError:   false,
		OmitEmpty:         true,
		OmitNil:           true,
	}

	if err := converter.Struct(data, &user, structOption); err != nil {
		panic(err)
	}
	fmt.Printf("%+v\n", user)
}
```

After execution, the output is:

```
{UserId:1001 Name:ExistingName Email:old@example.com}
```

## Related Documentation

- [Type Conversion - Map](https://goframe.org/en/docs/core/gconv-map)
- [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct)
- [Type Conversion - Scan](https://goframe.org/en/docs/core/gconv-scan)
- [Type Conversion - ScanList](https://goframe.org/en/docs/core/gconv-scan-list)
- [Type Conversion - Dynamic & Pointer](https://goframe.org/en/docs/core/gconv-dynamic-and-ptr)
- [Type Conversion - Custom Type Conversion](https://goframe.org/en/docs/core/gconv-register-converter-func)
