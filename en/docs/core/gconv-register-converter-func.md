---
title: "Type Conversion - Custom Type Conversion"
url: "https://goframe.org/en/docs/core/gconv-register-converter-func"
markdown_url: "https://goframe.org/en/docs/core/gconv-register-converter-func.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2025-03-17"
updated: "2026-12-18"
description: "A complete guide to custom type conversion in GoFrame gconv using RegisterTypeConverterFunc for typed pairs and RegisterAnyConverterFunc for flexible multi-source or interface-based conversions. Explains non-pointer input constraints, deprecation migration from RegisterConverter, safely handling both pointer and value reflect.Value targets in nested structs, and runnable examples for structs, non-pointer type aliases, and nested maps."
keywords: ["GoFrame", "GoFrame framework", "type conversion", "gconv", "custom converter", "RegisterTypeConverterFunc", "RegisterAnyConverterFunc", "AnyConvertFunc", "RegisterConverter", "Converter", "struct conversion", "alias type conversion", "nested struct conversion", "reflection", "interface conversion"]
---

# Type Conversion - Custom Type Conversion

The `gconv` component provides extensible custom type conversion mechanisms allowing developers to define custom logic between types. Both package-level `gconv` and `gconv.Converter` instances offer two registration APIs: `RegisterTypeConverterFunc` and `RegisterAnyConverterFunc`.

:::info
Custom type converters target complex data types (such as `struct`, `slice`, `map`, and custom defined types) and do not override built-in primitive scalar conversions (such as `int` or `string`), preserving maximum performance for primitive conversions.
:::

:::warning Deprecated API Notice
The legacy `gconv.RegisterConverter` function is marked `Deprecated: use RegisterTypeConverterFunc instead` in `util/gconv/gconv.go`. Migrate all usages to `gconv.RegisterTypeConverterFunc` or `converter.RegisterTypeConverterFunc` on an independent converter instance.
:::

## `RegisterTypeConverterFunc`

### Function Definition

`RegisterTypeConverterFunc` registers a strongly typed conversion function between two specific types (`T1` -> `*T2`):

```go
// Register on the global default converter
func RegisterTypeConverterFunc(fn any) (err error)

// Or register on an isolated Converter instance
func (c *Converter) RegisterTypeConverterFunc(f any) error
```

The converter function signature must strictly match (validated in `util/gconv/internal/converter/converter.go`):

```go
func(T1) (*T2, error)
```

Registration validation rules:

1. `fn` must be a function taking **1 argument** and returning **2 values**, where the second return value implements `error`;
2. The input type `T1` **must NOT be a pointer** (`inType.Kind() != reflect.Pointer`), otherwise registration returns an error;
3. The output type `*T2` **must be a pointer** (`outType.Kind() == reflect.Pointer`), otherwise registration returns an error;
4. Registering the same `(T1, *T2)` pair twice returns a `CodeInvalidOperation` error.

:::tip Why Must `T1` Be a Non-Pointer?
1. Requiring a value input protects the caller's source object from accidental mutation inside the converter function;
2. Even though `T1` is registered as a non-pointer value type, when `Scan`/`Struct` receives a pointer source value (e.g., `*UserInfo` or `*gtime.Time`), `gconv` automatically dereferences the pointer and matches the registered `T1` converter.
:::

### Usage Examples

#### Example 1: Struct Type Conversion (Top-Level and Nested Fields)

The most common use case for `RegisterTypeConverterFunc` is converting between domain structs and DTOs. The example below demonstrates top-level struct conversion, automatic conversion when used as a nested struct field, and error propagation:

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

// UserWrap parent struct containing a UserInfo field
type UserWrap struct {
	Profile UserInfo
}

// UserDTOWrap target parent struct containing a UserDTO field
type UserDTOWrap struct {
	Profile UserDTO
}

func userInfoToUserDTO(in UserInfo) (*UserDTO, error) {
	if in.ID <= 0 {
		return nil, fmt.Errorf("invalid user ID: %d", in.ID)
	}
	age := time.Now().Year() - in.Birthday.Year()
	return &UserDTO{
		UserID:   fmt.Sprintf("U%d", in.ID),
		UserName: in.Name,
		Age:      age,
	}, nil
}

func main() {
	converter := gconv.NewConverter()
	// Register custom converter: UserInfo -> *UserDTO
	if err := converter.RegisterTypeConverterFunc(userInfoToUserDTO); err != nil {
		panic(err)
	}

	userInfo := UserInfo{
		ID:       101,
		Name:     "Alice",
		Birthday: time.Date(1990, 5, 15, 0, 0, 0, 0, time.Local),
	}

	// 1. Top-level struct conversion
	var userDTO UserDTO
	if err := converter.Scan(userInfo, &userDTO); err != nil {
		panic(err)
	}
	fmt.Printf("Top-level result: %#v\n", userDTO)

	// 2. Automatic conversion for nested struct fields
	var wrapDTO UserDTOWrap
	if err := converter.Scan(UserWrap{Profile: userInfo}, &wrapDTO); err != nil {
		panic(err)
	}
	fmt.Printf("Nested field result: %#v\n", wrapDTO)

	// 3. Error handling
	invalidUser := UserInfo{ID: -1, Name: "Invalid User"}
	if err := converter.Scan(invalidUser, &userDTO); err != nil {
		fmt.Println("Expected error:", err)
	}
}
```

#### Example 2: Alias Type Conversion

When registering a converter for a **type alias** with `RegisterTypeConverterFunc`, the alias MUST refer to a **non-pointer type** (e.g., `type MyTime = gtime.Time`), NOT a pointer alias (`type MyTime = *gtime.Time`). When the source input is `*MyTime` (i.e., `*gtime.Time`), `gconv` automatically dereferences it before calling the converter:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/util/gconv"
)

// Note: MUST be a non-pointer type alias; do NOT use `type MyTime = *gtime.Time`
type MyTime = gtime.Time

type DstTime struct {
	Formatted string
}

type SrcWrap struct {
	Time *MyTime
}

type DstWrap struct {
	Time DstTime
}

// myTimeToDst converts MyTime to *DstTime
func myTimeToDst(src MyTime) (*DstTime, error) {
	return &DstTime{
		Formatted: src.Format("Y-m-d H:i:s"),
	}, nil
}

func main() {
	converter := gconv.NewConverter()
	// Register custom converter
	if err := converter.RegisterTypeConverterFunc(myTimeToDst); err != nil {
		panic(err)
	}

	t := gtime.NewFromStr("2026-01-15 10:30:00")

	// 1. Direct conversion from *gtime.Time (*MyTime) to *DstTime; gconv dereferences input automatically
	var dst *DstTime
	if err := converter.Scan(t, &dst); err != nil {
		panic(err)
	}
	fmt.Println("Direct conversion:", dst.Formatted)

	// 2. Conversion as a nested struct field
	var wrap DstWrap
	if err := converter.Scan(SrcWrap{Time: t}, &wrap); err != nil {
		panic(err)
	}
	fmt.Println("Nested field conversion:", wrap.Time.Formatted)
}
```

After execution, the output is:

```
Direct conversion: 2026-01-15 10:30:00
Nested field conversion: 2026-01-15 10:30:00
```

:::warning Do Not Use Pointer Type Aliases as Input Parameters
If you define `type MyTime = *gtime.Time` and pass `func(src MyTime) (*DstTime, error)` to `RegisterTypeConverterFunc`, registration will fail immediately with `invalid input parameter type "*gtime.Time", should not be type of pointer`. Always register the underlying value type as `T1`.
:::

## `RegisterAnyConverterFunc`

`RegisterAnyConverterFunc` offers a more flexible conversion mechanism where a single converter function handles **any source type** targeting one or more destination types (or even an **interface type**).

### Function Definition

```go
// Register on the global default converter
func RegisterAnyConverterFunc(f AnyConvertFunc, types ...reflect.Type)

// Or register on an isolated Converter instance
func (c *Converter) RegisterAnyConverterFunc(f AnyConvertFunc, types ...reflect.Type)
```

Where `AnyConvertFunc` is defined as:

```go
// AnyConvertFunc is the function type for converting any to specified type.
type AnyConvertFunc func(from any, to reflect.Value) error
```

:::tip Concrete Types and Interface Types
1. Passing either a value type (`reflect.TypeOf(UserDTO{})`) or a pointer type (`reflect.TypeOf(&UserDTO{})`) in `types` is equivalent; `gconv` normalizes pointer types to their element type internally.
2. You can also register an interface type (for example, `reflect.TypeOf((*sql.Scanner)(nil))`), matching any target field whose pointer type implements that interface.
:::

:::warning Important: Handle Both Pointer and Value `out` Targets
When implementing `AnyConvertFunc(in any, out reflect.Value) error`, **never assume `out` is always a pointer** (e.g., checking `out.Type() == reflect.TypeOf(&UserDTO{})` and calling `out.Elem().Set(...)`):
- When `UserDTO` is passed as a top-level pointer (`Scan(src, &dto)`), `out` has pointer type `*UserDTO`;
- When `UserDTO` is a **non-pointer field** inside a parent struct, `converter_struct.go` passes `fieldValue` directly—so `out` has **value type `UserDTO`**. Calling `out.Elem()` on a value type panics, and checking only `*UserDTO` fails to match;
- When `UserDTO` is a **pointer field** (`User *UserDTO`) that starts as `nil`, `out` is a `nil` pointer and must be allocated via `out.Set(reflect.New(out.Type().Elem()))` before dereferencing.

Always normalize `out` at the beginning of your `AnyConvertFunc`, as demonstrated below.
:::

### Usage Examples

#### Example 1: Basic Struct Conversion (Pointer and Value Safe)

```go
package main

import (
	"fmt"
	"reflect"

	"github.com/gogf/gf/v2/util/gconv"
)

// UserInput source struct
type UserInput struct {
	Name     string
	Age      int
	IsActive bool
}

// UserModel target struct
type UserModel struct {
	ID       int
	FullName string
	Age      int
	Status   int
}

func userInput2Model(in any, out reflect.Value) error {
	// Support both pointer targets (*UserModel, including nil pointer fields) and value targets (UserModel)
	target := out
	if target.Kind() == reflect.Pointer {
		if target.IsNil() {
			if !target.CanSet() {
				return fmt.Errorf("cannot assign to nil pointer of type %s", out.Type())
			}
			target.Set(reflect.New(target.Type().Elem()))
		}
		target = target.Elem()
	}
	if target.Type() != reflect.TypeOf(UserModel{}) {
		return fmt.Errorf("unsupported target type: %s", out.Type())
	}

	input, ok := in.(UserInput)
	if !ok {
		return fmt.Errorf("unsupported source type %T to UserModel", in)
	}
	model := UserModel{
		ID:       1,
		FullName: input.Name,
		Age:      input.Age,
		Status:   0,
	}
	if input.IsActive {
		model.Status = 1
	}
	target.Set(reflect.ValueOf(model))
	return nil
}

func main() {
	converter := gconv.NewConverter()
	converter.RegisterAnyConverterFunc(userInput2Model, reflect.TypeOf(UserModel{}))

	var (
		model UserModel
		input = UserInput{Name: "Alice", Age: 30, IsActive: true}
	)
	if err := converter.Scan(input, &model); err != nil {
		panic(err)
	}
	fmt.Printf(
		"Result: ID=%d, Name=%s, Age=%d, Status=%d\n",
		model.ID, model.FullName, model.Age, model.Status,
	)
}
```

#### Example 2: Complex Nested Struct and Nested `map` Conversion

This example shows a single `AnyConvertFunc` cleanly handling:
1. Top-level `UserDetail` -> `UserDTO`;
2. Nested non-pointer struct field (`OrderDTO.User UserDTO`) and nested pointer field (`OrderPtrDTO.User *UserDTO`);
3. Nested `map[string]any` -> `UserDTO`.

```go
package main

import (
	"fmt"
	"reflect"

	"github.com/gogf/gf/v2/util/gconv"
)

type Address struct {
	City    string
	Country string
}

// UserDetail source struct
type UserDetail struct {
	UserID  int
	Name    string
	Address Address
}

// UserDTO target struct
type UserDTO struct {
	ID          string
	DisplayName string
	Location    string
}

type OrderDetail struct {
	OrderNo string
	User    UserDetail
}

type OrderDTO struct {
	OrderNo string
	User    UserDTO // Non-pointer nested field: `out` has value type UserDTO
}

type OrderPtrDTO struct {
	OrderNo string
	User    *UserDTO // Pointer nested field: `out` is *UserDTO (may be nil)
}

func userDetail2DTO(in any, out reflect.Value) error {
	// 1. Normalize target reflect.Value to handle *UserDTO (including nil) and UserDTO
	target := out
	if target.Kind() == reflect.Pointer {
		if target.IsNil() {
			if !target.CanSet() {
				return fmt.Errorf("cannot assign to nil pointer of type %s", out.Type())
			}
			target.Set(reflect.New(target.Type().Elem()))
		}
		target = target.Elem()
	}
	if target.Type() != reflect.TypeOf(UserDTO{}) {
		return fmt.Errorf("unsupported target type: %s", out.Type())
	}

	// 2. Dispatch conversion based on runtime source type
	var dto UserDTO
	switch v := in.(type) {
	case UserDetail:
		dto = UserDTO{
			ID:          fmt.Sprintf("USER-%d", v.UserID),
			DisplayName: v.Name,
			Location:    fmt.Sprintf("%s, %s", v.Address.City, v.Address.Country),
		}
	case *UserDetail:
		if v == nil {
			return nil
		}
		dto = UserDTO{
			ID:          fmt.Sprintf("USER-%d", v.UserID),
			DisplayName: v.Name,
			Location:    fmt.Sprintf("%s, %s", v.Address.City, v.Address.Country),
		}
	case map[string]any:
		addrMap := gconv.Map(v["address"])
		dto = UserDTO{
			ID:          fmt.Sprintf("USER-%d", gconv.Int(v["user_id"])),
			DisplayName: gconv.String(v["name"]),
			Location:    fmt.Sprintf("%s, %s", gconv.String(addrMap["city"]), gconv.String(addrMap["country"])),
		}
	default:
		return fmt.Errorf("unsupported source type %T to UserDTO", in)
	}

	target.Set(reflect.ValueOf(dto))
	return nil
}

func main() {
	converter := gconv.NewConverter()
	converter.RegisterAnyConverterFunc(userDetail2DTO, reflect.TypeOf(UserDTO{}))

	detail := UserDetail{
		UserID:  12345,
		Name:    "Alice",
		Address: Address{City: "Beijing", Country: "China"},
	}

	// 1. Top-level UserDetail -> UserDTO
	var dto UserDTO
	if err := converter.Scan(detail, &dto); err != nil {
		panic(err)
	}
	fmt.Printf("Top-level: %+v\n", dto)

	// 2. Nested non-pointer field OrderDetail -> OrderDTO
	var orderDTO OrderDTO
	if err := converter.Scan(OrderDetail{OrderNo: "ORD-001", User: detail}, &orderDTO); err != nil {
		panic(err)
	}
	fmt.Printf("Nested value field: %+v\n", orderDTO)

	// 3. Nested pointer field OrderDetail -> OrderPtrDTO
	var orderPtrDTO OrderPtrDTO
	if err := converter.Scan(OrderDetail{OrderNo: "ORD-002", User: detail}, &orderPtrDTO); err != nil {
		panic(err)
	}
	fmt.Printf("Nested pointer field: OrderNo=%s User=%+v\n", orderPtrDTO.OrderNo, *orderPtrDTO.User)

	// 4. Nested map[string]any -> UserDTO
	nestedMap := map[string]any{
		"user_id": 67890,
		"name":    "Bob",
		"address": map[string]any{
			"city":    "Shanghai",
			"country": "China",
		},
	}
	var dtoFromMap UserDTO
	if err := converter.Scan(nestedMap, &dtoFromMap); err != nil {
		panic(err)
	}
	fmt.Printf("Nested map: %+v\n", dtoFromMap)
}
```

After execution, the output is:

```
Top-level: {ID:USER-12345 DisplayName:Alice Location:Beijing, China}
Nested value field: {OrderNo:ORD-001 User:{ID:USER-12345 DisplayName:Alice Location:Beijing, China}}
Nested pointer field: OrderNo=ORD-002 User={ID:USER-12345 DisplayName:Alice Location:Beijing, China}
Nested map: {ID:USER-67890 DisplayName:Bob Location:Shanghai, China}
```

## Comparison of the Two Registration APIs

### `RegisterTypeConverterFunc`

**Advantages:**

1. **Compile-time type safety**: Function signatures fix both input and output types;
2. **Simple to write**: Intuitive Go function with no manual `reflect.Value` handling;
3. **Clear semantics**: Ideal when converting between one specific source type and one target type.

**Disadvantages:**

1. **Limited flexibility**: Each function handles only a single `(T1, *T2)` pair;
2. **Multiple registrations needed**: Supporting multiple source types requires registering separate functions.

### `RegisterAnyConverterFunc`

**Advantages:**

1. **Highly flexible**: One function can convert multiple source types (`struct`, `map`, `string`, etc.) into a target type, or match an interface type;
2. **Code reuse**: Centralizes related conversion logic in one place;
3. **Dynamic dispatch**: Can inspect runtime source types and values to choose conversion behavior.

**Disadvantages:**

1. **Lower compile-time safety**: Relies on `any` and reflection rather than static signatures;
2. **More complex to implement**: Must carefully handle pointer vs. value `reflect.Value` unwrapping, nil pointer initialization, and type assertions;
3. **More error paths**: Must explicitly validate unsupported input types and edge cases.

### Recommendations

1. Use `RegisterTypeConverterFunc` when converting between two specific types;
2. Use `RegisterAnyConverterFunc` when handling multiple input types for one destination type, or when matching an interface type such as `sql.Scanner`;
3. In larger applications, combine both approaches and prefer isolated `gconv.NewConverter()` instances per module to avoid polluting the global registry.

## Best Practices

1. **Register during startup**: Register custom converters during initialization (`init` or application bootstrap) rather than concurrently during request handling;
2. **Return descriptive errors**: Always return clear error messages for invalid inputs to simplify debugging;
3. **Support both value and pointer targets**: Always handle both value and pointer (including nil pointer) `reflect.Value` targets in `RegisterAnyConverterFunc`;
4. **Understand precedence**: In `Struct`, `Scan`, and `ConvertWithRefer`, registered custom converters take precedence over default reflection mapping (and over built-in time fast paths);
5. **Write thorough tests**: Cover top-level conversions, nested value and pointer struct fields, and invalid input error cases.

## Related Documentation

- [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter)
- [Type Conversion - Interface](https://goframe.org/en/docs/core/gconv-unmarshal-value)
- [Type Conversion - Dynamic & Pointer](https://goframe.org/en/docs/core/gconv-dynamic-and-ptr)
- [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct)
