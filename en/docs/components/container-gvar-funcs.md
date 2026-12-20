---
title: "Generic - Methods"
url: "https://goframe.org/en/docs/components/container-gvar-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-gvar-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 泛型类型-gvar"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete API reference for GoFrame v2.10.6's container/gvar package, covering gvar.Var creation, read/write, shallow/deep copy (Copy/Clone/DeepCopy), full scalar and slice conversions (Int8-64/Uint8-64/Bools), MapOption and Map methods, deprecated *Deep method replacements, and all 16 batch conversion and Scan methods of gvar.Vars."
keywords: ["GoFrame", "GoFrame Framework", "gvar", "gvar.Var", "gvar.Vars", "MapOption", "Method Reference", "Runtime Dynamic Type", "Universal Variable", "Generic Type", "Data Type Conversion", "Scan", "DeepCopy", "Copy", "Bools", "Deprecated Methods", "Example Code"]
---

# Generic - Methods

:::tip
The method list below is verified against `GoFrame v2.10.6` source code. For more details and the latest updates, refer to the package documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar](https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar).
:::

## Creation, Read/Write, and Copy

### `New`

- **Description**: `New` creates and returns a new `*Var` initialized with `value`. The optional `safe` parameter controls whether `Var` operates in concurrent-safe mode (defaults to `false`; when `true`, it stores values inside `gtype.Interface`).
- **Signature**:

```go
func New(value any, safe ...bool) *Var
```

- **Example**:

```go
func ExampleNew() {
	v := gvar.New(400)
	g.Dump(v)

	// Output:
	// "400"
}
```

### `Clone`

- **Description**: `Clone` performs a **shallow copy** of the current `Var` and returns a new `*Var` pointer (preserving the `safe` setting; reference types such as `map`/`slice` share the same underlying reference).
- **Signature**:

```go
func (v *Var) Clone() *Var
```

- **Example**:

```go
func ExampleVar_Clone() {
	tmp := "first hello"
	v := gvar.New(tmp)
	cloned := v.Clone()
	g.DumpWithType(cloned)
	fmt.Println(v == cloned)

	// Output:
	// *gvar.Var(11) "first hello"
	// false
}
```

### `Copy`

- **Description**: `Copy` performs a **deep copy** of the underlying value (via `gutil.Copy`) and returns a new `*Var` pointer preserving the `safe` setting. Mutating reference values such as maps or slices in the copy does not affect the original `Var`.
- **Signature**:

```go
func (v *Var) Copy() *Var
```

- **Example**:

```go
func ExampleVar_Copy() {
	origin := gvar.New(g.Map{"k": "v1"})
	copied := origin.Copy()
	copied.Map()["k"] = "v2"
	fmt.Println(origin.Map()["k"], copied.Map()["k"])

	// Output:
	// v1 v2
}
```

### `DeepCopy`

- **Description**: `DeepCopy` implements `GoFrame`'s deep-copy interface and returns `any` (holding a deep-copied `*Var`). If the receiver `v == nil`, it safely returns `nil` without panicking.
- **Signature**:

```go
func (v *Var) DeepCopy() any
```

- **Example**:

```go
func ExampleVar_DeepCopy() {
	origin := gvar.New(g.Map{"k": "v1"})
	copied := origin.DeepCopy().(*gvar.Var)
	copied.Map()["k"] = "v2"
	fmt.Println(origin.Map()["k"], copied.Map()["k"])

	var nilVar *gvar.Var
	fmt.Println(nilVar.DeepCopy() == nil)

	// Output:
	// v1 v2
	// true
}
```

### `Set`

- **Description**: `Set` assigns `value` to `v` and returns the previous value.
- **Signature**:

```go
func (v *Var) Set(value any) (old any)
```

- **Example**:

```go
func ExampleVar_Set() {
	var v = gvar.New(100.00)
	g.Dump(v.Set(200.00))
	g.Dump(v)

	// Output:
	// 100
	// "200"
}
```

### `Val`

- **Description**: `Val` returns the current underlying value of `v` as `any`. If `v == nil`, it safely returns `nil`.
- **Signature**:

```go
func (v *Var) Val() any
```

- **Example**:

```go
func ExampleVar_Val() {
	var v = gvar.New(100.00)
	g.DumpWithType(v.Val())

	// Output:
	// float64(100)
}
```

### `Interface`

- **Description**: `Interface` is an alias for `Val`.
- **Signature**:

```go
func (v *Var) Interface() any
```

- **Example**:

```go
func ExampleVar_Interface() {
	var v = gvar.New(100.00)
	g.DumpWithType(v.Interface())

	// Output:
	// float64(100)
}
```

## Basic Type Conversions

### `Bytes`

- **Description**: `Bytes` converts `v` to `[]byte`.
- **Signature**:

```go
func (v *Var) Bytes() []byte
```

- **Example**:

```go
func ExampleVar_Bytes() {
	var v = gvar.New("GoFrame")
	g.DumpWithType(v.Bytes())

	// Output:
	// []byte(7) "GoFrame"
}
```

### `String`

- **Description**: `String` converts `v` to `string`.
- **Signature**:

```go
func (v *Var) String() string
```

- **Example**:

```go
func ExampleVar_String() {
	var v = gvar.New("GoFrame")
	g.DumpWithType(v.String())

	// Output:
	// string(7) "GoFrame"
}
```

### `Bool`

- **Description**: `Bool` converts `v` to `bool`.
- **Signature**:

```go
func (v *Var) Bool() bool
```

- **Example**:

```go
func ExampleVar_Bool() {
	var v = gvar.New(true)
	g.DumpWithType(v.Bool())

	// Output:
	// bool(true)
}
```

### `Int` / `Int8` / `Int16` / `Int32` / `Int64`

- **Description**: Converts `v` to the corresponding signed integer type (`int`, `int8`, `int16`, `int32`, `int64`).
- **Signature**:

```go
func (v *Var) Int() int
func (v *Var) Int8() int8
func (v *Var) Int16() int16
func (v *Var) Int32() int32
func (v *Var) Int64() int64
```

- **Example**:

```go
func ExampleVar_Int() {
	var v = gvar.New("-100")
	g.DumpWithType(v.Int())
	g.DumpWithType(v.Int8())
	g.DumpWithType(v.Int16())
	g.DumpWithType(v.Int32())
	g.DumpWithType(v.Int64())

	// Output:
	// int(-100)
	// int8(-100)
	// int16(-100)
	// int32(-100)
	// int64(-100)
}
```

### `Uint` / `Uint8` / `Uint16` / `Uint32` / `Uint64`

- **Description**: Converts `v` to the corresponding unsigned integer type (`uint`, `uint8`, `uint16`, `uint32`, `uint64`).
- **Signature**:

```go
func (v *Var) Uint() uint
func (v *Var) Uint8() uint8
func (v *Var) Uint16() uint16
func (v *Var) Uint32() uint32
func (v *Var) Uint64() uint64
```

- **Example**:

```go
func ExampleVar_Uint() {
	var v = gvar.New("100")
	g.DumpWithType(v.Uint())
	g.DumpWithType(v.Uint8())
	g.DumpWithType(v.Uint16())
	g.DumpWithType(v.Uint32())
	g.DumpWithType(v.Uint64())

	// Output:
	// uint(100)
	// uint8(100)
	// uint16(100)
	// uint32(100)
	// uint64(100)
}
```

### `Float32`

- **Description**: `Float32` converts `v` to `float32`.
- **Signature**:

```go
func (v *Var) Float32() float32
```

- **Example**:

```go
func ExampleVar_Float32() {
	var price = gvar.New(100.00)
	g.DumpWithType(price.Float32())

	// Output:
	// float32(100)
}
```

### `Float64`

- **Description**: `Float64` converts `v` to `float64`.
- **Signature**:

```go
func (v *Var) Float64() float64
```

- **Example**:

```go
func ExampleVar_Float64() {
	var price = gvar.New(100.00)
	g.DumpWithType(price.Float64())

	// Output:
	// float64(100)
}
```

## Time Conversions

### `Time`

- **Description**: `Time` converts `v` to `time.Time`. The optional `format` parameter specifies the time string format using `gtime` layout syntax (e.g., `Y-m-d H:i:s`).
- **Signature**:

```go
func (v *Var) Time(format ...string) time.Time
```

- **Example**:

```go
func ExampleVar_Time() {
	var v = gvar.New("2021-11-11 00:00:00")
	g.DumpWithType(v.Time())

	// May Output:
	// time.Time(29) "2021-11-11 00:00:00 +0800 CST"
}
```

### `GTime`

- **Description**: `GTime` converts `v` to `*gtime.Time`. The optional `format` parameter specifies the time string format using `gtime` layout syntax (e.g., `Y-m-d H:i:s`).
- **Signature**:

```go
func (v *Var) GTime(format ...string) *gtime.Time
```

- **Example**:

```go
func ExampleVar_GTime() {
	var v = gvar.New("2021-11-11 00:00:00")
	g.DumpWithType(v.GTime())

	// Output:
	// *gtime.Time(19) "2021-11-11 00:00:00"
}
```

### `Duration`

- **Description**: `Duration` converts `v` to `time.Duration`. If `v` holds a string, it parses it using `time.ParseDuration`.
- **Signature**:

```go
func (v *Var) Duration() time.Duration
```

- **Example**:

```go
func ExampleVar_Duration() {
	var v = gvar.New("300s")
	g.DumpWithType(v.Duration())

	// Output:
	// time.Duration(4) "5m0s"
}
```

## Serialization and Deserialization

### `MarshalJSON`

- **Description**: `MarshalJSON` implements `encoding/json.Marshaler`.
- **Signature**:

```go
func (v *Var) MarshalJSON() ([]byte, error)
```

- **Example**:

```go
func ExampleVar_MarshalJSON() {
	testMap := g.Map{
		"code":  "0001",
		"name":  "Golang",
		"count": 10,
	}

	var v = gvar.New(testMap)
	res, err := json.Marshal(v)
	if err != nil {
		panic(err)
	}
	g.DumpWithType(res)

	// Output:
	// []byte(42) "{"code":"0001","count":10,"name":"Golang"}"
}
```

### `UnmarshalJSON`

- **Description**: `UnmarshalJSON` implements `encoding/json.Unmarshaler`, decoding with `UseNumber` to preserve numeric precision.
- **Signature**:

```go
func (v *Var) UnmarshalJSON(b []byte) error
```

- **Example**:

```go
func ExampleVar_UnmarshalJSON() {
	tmp := []byte(`{
		"Code":     "0003",
		"Name":     "Golang Book3",
		"Quantity": 3000,
		"Price":    300,
		"OnSale":   true
	}`)
	var v = gvar.New(map[string]any{})
	if err := json.Unmarshal(tmp, &v); err != nil {
		panic(err)
	}

	g.Dump(v)

	// Output:
	// "{\"Code\":\"0003\",\"Name\":\"Golang Book3\",\"OnSale\":true,\"Price\":300,\"Quantity\":3000}"
}
```

### `UnmarshalValue`

- **Description**: `UnmarshalValue` implements `GoFrame`'s generic value assignment interface, setting any type of value onto `Var`.
- **Signature**:

```go
func (v *Var) UnmarshalValue(value any) error
```

- **Example**:

```go
func ExampleVar_UnmarshalValue() {
	tmp := g.Map{
		"code":  "00002",
		"name":  "GoFrame",
		"price": 100,
		"sale":  true,
	}

	var v = gvar.New(map[string]any{})
	if err := v.UnmarshalValue(tmp); err != nil {
		panic(err)
	}
	g.Dump(v)

	// Output:
	// "{\"code\":\"00002\",\"name\":\"GoFrame\",\"price\":100,\"sale\":true}"
}
```

## Type Checks

### `IsNil`

- **Description**: `IsNil` checks whether the value of `v` is `nil`, returning `true` if so and `false` otherwise.
- **Signature**:

```go
func (v *Var) IsNil() bool
```

- **Example**:

```go
func ExampleVar_IsNil() {
	g.Dump(gvar.New(0).IsNil())
	g.Dump(gvar.New(0.1).IsNil())
	g.Dump(gvar.New(nil).IsNil())
	g.Dump(gvar.New("").IsNil())

	// Output:
	// false
	// false
	// true
	// false
}
```

### `IsEmpty`

- **Description**: `IsEmpty` checks whether the value of `v` is empty (such as `0`, `nil`, `""`, empty slice, or empty `map`), returning `true` if empty and `false` otherwise.
- **Signature**:

```go
func (v *Var) IsEmpty() bool
```

- **Example**:

```go
func ExampleVar_IsEmpty() {
	g.Dump(gvar.New(0).IsEmpty())
	g.Dump(gvar.New(nil).IsEmpty())
	g.Dump(gvar.New("").IsEmpty())
	g.Dump(gvar.New(g.Map{"k": "v"}).IsEmpty())

	// Output:
	// true
	// true
	// true
	// false
}
```

### `IsInt`

- **Description**: `IsInt` checks whether `v` holds a signed integer type.
- **Signature**:

```go
func (v *Var) IsInt() bool
```

- **Example**:

```go
func ExampleVar_IsInt() {
	g.Dump(gvar.New(0).IsInt())
	g.Dump(gvar.New(0.1).IsInt())
	g.Dump(gvar.New(nil).IsInt())
	g.Dump(gvar.New("").IsInt())

	// Output:
	// true
	// false
	// false
	// false
}
```

### `IsUint`

- **Description**: `IsUint` checks whether `v` holds an unsigned integer type.
- **Signature**:

```go
func (v *Var) IsUint() bool
```

- **Example**:

```go
func ExampleVar_IsUint() {
	g.Dump(gvar.New(0).IsUint())
	g.Dump(gvar.New(uint8(8)).IsUint())
	g.Dump(gvar.New(nil).IsUint())

	// Output:
	// false
	// true
	// false
}
```

### `IsFloat`

- **Description**: `IsFloat` checks whether `v` holds a floating-point type.
- **Signature**:

```go
func (v *Var) IsFloat() bool
```

- **Example**:

```go
func ExampleVar_IsFloat() {
	g.Dump(g.NewVar(uint8(8)).IsFloat())
	g.Dump(g.NewVar(float64(8)).IsFloat())
	g.Dump(g.NewVar(0.1).IsFloat())

	// Output:
	// false
	// true
	// true
}
```

### `IsSlice`

- **Description**: `IsSlice` checks whether `v` holds a slice type.
- **Signature**:

```go
func (v *Var) IsSlice() bool
```

- **Example**:

```go
func ExampleVar_IsSlice() {
	g.Dump(g.NewVar(0).IsSlice())
	g.Dump(g.NewVar(g.Slice{0}).IsSlice())

	// Output:
	// false
	// true
}
```

### `IsMap`

- **Description**: `IsMap` checks whether `v` holds a `map` type.
- **Signature**:

```go
func (v *Var) IsMap() bool
```

- **Example**:

```go
func ExampleVar_IsMap() {
	g.Dump(g.NewVar(0).IsMap())
	g.Dump(g.NewVar(g.Map{"k": "v"}).IsMap())
	g.Dump(g.NewVar(g.Slice{}).IsMap())

	// Output:
	// false
	// true
	// false
}
```

### `IsStruct`

- **Description**: `IsStruct` checks whether `v` holds a `struct` (or pointer to `struct`) type.
- **Signature**:

```go
func (v *Var) IsStruct() bool
```

- **Example**:

```go
func ExampleVar_IsStruct() {
	g.Dump(g.NewVar(0).IsStruct())
	g.Dump(g.NewVar(g.Map{"k": "v"}).IsStruct())

	a := struct{}{}
	g.Dump(g.NewVar(a).IsStruct())
	g.Dump(g.NewVar(&a).IsStruct())

	// Output:
	// false
	// false
	// true
	// true
}
```

## List and Struct Conversions

### `ListItemValues`

- **Description**: `ListItemValues` retrieves and returns the values of `key` across all `struct`/`map` elements in `v`. `v` must be a slice of maps or structs; otherwise an empty slice is returned.
- **Signature**:

```go
func (v *Var) ListItemValues(key any) (values []any)
```

- **Example**:

```go
func ExampleVar_ListItemValues() {
	var goods = g.List{
		g.Map{"id": 1, "price": 100.00},
		g.Map{"id": 2, "price": 0},
		g.Map{"id": 3, "price": nil},
	}
	var v = gvar.New(goods)
	fmt.Println(v.ListItemValues("id"))
	fmt.Println(v.ListItemValues("price"))

	// Output:
	// [1 2 3]
	// [100 0 <nil>]
}
```

### `ListItemValuesUnique`

- **Description**: `ListItemValuesUnique` retrieves and returns the deduplicated values of `key` across all `struct`/`map` elements in `v`. `v` must be a slice of maps or structs; otherwise an empty slice is returned.
- **Signature**:

```go
func (v *Var) ListItemValuesUnique(key string) []any
```

- **Example**:

```go
func ExampleVar_ListItemValuesUnique() {
	var (
		goods = g.List{
			g.Map{"id": 1, "price": 100.00},
			g.Map{"id": 2, "price": 100.00},
			g.Map{"id": 3, "price": nil},
		}
		v = gvar.New(goods)
	)

	fmt.Println(v.ListItemValuesUnique("id"))
	fmt.Println(v.ListItemValuesUnique("price"))

	// Output:
	// [1 2 3]
	// [100 <nil>]
}
```

### `Struct`

- **Description**: `Struct` maps the value of `v` into the struct pointer `pointer`. The optional `mapping` parameter specifies custom key-to-field mapping rules.
- **Signature**:

```go
func (v *Var) Struct(pointer any, mapping ...map[string]string) error
```

- **Example**:

```go
func ExampleVar_Struct() {
	params := g.Map{
		"uid":  1,
		"Name": "john",
	}
	v := gvar.New(params)
	type Target struct {
		Uid  int
		Name string
	}
	t := new(Target)
	if err := v.Struct(&t); err != nil {
		panic(err)
	}
	g.Dump(t)

	// Output:
	// {
	//     Uid:  1,
	//     Name: "john",
	// }
}
```

### `Structs`

- **Description**: `Structs` converts `v` into a slice of structs pointed to by `pointer`. The optional `mapping` parameter specifies custom key-to-field mapping rules.
- **Signature**:

```go
func (v *Var) Structs(pointer any, mapping ...map[string]string) error
```

- **Example**:

```go
func ExampleVar_Structs() {
	paramsArray := []g.Map{
		{"uid": 1, "Name": "golang"},
		{"uid": 2, "Name": "java"},
	}
	v := gvar.New(paramsArray)
	type Target struct {
		Uid  int
		Name string
	}
	var t []Target
	if err := v.Structs(&t); err != nil {
		panic(err)
	}
	g.DumpWithType(t)

	// Output:
	// []main.Target(2) [
	//     main.Target(2) {
	//         Uid:  int(1),
	//         Name: string(6) "golang",
	//     },
	//     main.Target(2) {
	//         Uid:  int(2),
	//         Name: string(4) "java",
	//     },
	// ]
}
```

### `Scan`

- **Description**: `Scan` automatically inspects the target type of `pointer` and converts `v` into `pointer`. Supported `pointer` types include `*map`, `*[]map`, `*[]*map`, `*struct`, `**struct`, `*[]struct`, and `*[]*struct` (backed by `gconv.Scan`).
- **Signature**:

```go
func (v *Var) Scan(pointer any, mapping ...map[string]string) error
```

- **Example**:

```go
func ExampleVar_Scan() {
	type Student struct {
		Id     *g.Var
		Name   *g.Var
		Scores *g.Var
	}
	var (
		s Student
		m = g.Map{
			"Id":     1,
			"Name":   "john",
			"Scores": []int{100, 99, 98},
		}
	)
	v := gvar.New(m)
	if err := v.Scan(&s); err != nil {
		panic(err)
	}

	g.DumpWithType(s)

	// Output:
	// main.Student(3) {
	//     Id:     *gvar.Var(1) "1",
	//     Name:   *gvar.Var(4) "john",
	//     Scores: *gvar.Var(11) "[100,99,98]",
	// }
}
```

## Slice Type Conversions

### `Bools`

- **Description**: `Bools` converts `v` to `[]bool`.
- **Signature**:

```go
func (v *Var) Bools() []bool
```

- **Example**:

```go
func ExampleVar_Bools() {
	var (
		arr = []any{true, 0, "1", "false"}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Bools())

	// Output:
	// [true false true false]
}
```

### `Ints`

- **Description**: `Ints` converts `v` to `[]int`.
- **Signature**:

```go
func (v *Var) Ints() []int
```

- **Example**:

```go
func ExampleVar_Ints() {
	var (
		arr = []int{1, 2, 3, 4, 5}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Ints())

	// Output:
	// [1 2 3 4 5]
}
```

### `Int64s`

- **Description**: `Int64s` converts `v` to `[]int64`.
- **Signature**:

```go
func (v *Var) Int64s() []int64
```

- **Example**:

```go
func ExampleVar_Int64s() {
	var (
		arr = []int64{1, 2, 3, 4, 5}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Int64s())

	// Output:
	// [1 2 3 4 5]
}
```

### `Uints`

- **Description**: `Uints` converts `v` to `[]uint`.
- **Signature**:

```go
func (v *Var) Uints() []uint
```

- **Example**:

```go
func ExampleVar_Uints() {
	var (
		arr = []uint{1, 2, 3, 4, 5}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Uints())

	// Output:
	// [1 2 3 4 5]
}
```

### `Uint64s`

- **Description**: `Uint64s` converts `v` to `[]uint64`.
- **Signature**:

```go
func (v *Var) Uint64s() []uint64
```

- **Example**:

```go
func ExampleVar_Uint64s() {
	var (
		arr = []uint64{1, 2, 3, 4, 5}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Uint64s())

	// Output:
	// [1 2 3 4 5]
}
```

### `Floats`

- **Description**: `Floats` is an alias for `Float64s`, converting `v` to `[]float64`.
- **Signature**:

```go
func (v *Var) Floats() []float64
```

- **Example**:

```go
func ExampleVar_Floats() {
	var (
		arr = []float64{1, 2, 3, 4, 5}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Floats())

	// Output:
	// [1 2 3 4 5]
}
```

### `Float32s`

- **Description**: `Float32s` converts `v` to `[]float32`.
- **Signature**:

```go
func (v *Var) Float32s() []float32
```

- **Example**:

```go
func ExampleVar_Float32s() {
	var (
		arr = []float32{1, 2, 3, 4, 5}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Float32s())

	// Output:
	// [1 2 3 4 5]
}
```

### `Float64s`

- **Description**: `Float64s` converts `v` to `[]float64`.
- **Signature**:

```go
func (v *Var) Float64s() []float64
```

- **Example**:

```go
func ExampleVar_Float64s() {
	var (
		arr = []float64{1, 2, 3, 4, 5}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Float64s())

	// Output:
	// [1 2 3 4 5]
}
```

### `Strings`

- **Description**: `Strings` converts `v` to `[]string`.
- **Signature**:

```go
func (v *Var) Strings() []string
```

- **Example**:

```go
func ExampleVar_Strings() {
	var (
		arr = []string{"GoFrame", "Golang"}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Strings())

	// Output:
	// [GoFrame Golang]
}
```

### `Interfaces`

- **Description**: `Interfaces` converts `v` to `[]any`.
- **Signature**:

```go
func (v *Var) Interfaces() []any
```

- **Example**:

```go
func ExampleVar_Interfaces() {
	var (
		arr = []string{"GoFrame", "Golang"}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Interfaces())

	// Output:
	// [GoFrame Golang]
}
```

### `Slice`

- **Description**: `Slice` is an alias for `Interfaces`, converting `v` to `[]any`.
- **Signature**:

```go
func (v *Var) Slice() []any
```

- **Example**:

```go
func ExampleVar_Slice() {
	var (
		arr = []string{"GoFrame", "Golang"}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Slice())

	// Output:
	// [GoFrame Golang]
}
```

### `Array`

- **Description**: `Array` is an alias for `Interfaces`, converting `v` to `[]any`.
- **Signature**:

```go
func (v *Var) Array() []any
```

- **Example**:

```go
func ExampleVar_Array() {
	var (
		arr = []string{"GoFrame", "Golang"}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Array())

	// Output:
	// [GoFrame Golang]
}
```

### `Vars`

- **Description**: `Vars` converts `v` to `[]*Var`. Returns `nil` when the converted slice is empty.
- **Signature**:

```go
func (v *Var) Vars() []*Var
```

- **Example**:

```go
func ExampleVar_Vars() {
	var (
		arr = []string{"GoFrame", "Golang"}
		obj = gvar.New(arr)
	)
	fmt.Println(obj.Vars())

	// Output:
	// [GoFrame Golang]
}
```

## Map Type Conversions

### `MapOption` Configuration

`Map`, `MapStrAny`, `MapStrStr`, `MapStrVar`, and `Maps` all accept an optional `option ...MapOption` (`type MapOption = gconv.MapOption`) to control recursive conversion, empty-field omission, and struct tag lookup priority:

```go
type MapOption = gconv.MapOption
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `Deep` | `bool` | Enables recursive conversion (automatically converts nested `struct`/`*struct` fields into `map[string]any`) |
| `OmitEmpty` | `bool` | Omits fields marked with the `json` `omitempty` tag when their values are empty |
| `Tags` | `[]string` | Specifies prioritized struct tag names for map keys |
| `ContinueOnError` | `bool` | Continues converting remaining elements even if one element fails |

### `Map`

- **Description**: `Map` converts `v` to `map[string]any`. Use the optional `option` parameter to enable recursive conversion or custom tag resolution.
- **Signature**:

```go
func (v *Var) Map(option ...MapOption) map[string]any
```

- **Example**:

```go
func ExampleVar_Map() {
	type Product struct {
		Id    int     `json:"id"`
		Price float64 `json:"price"`
	}
	type Order struct {
		Product Product `json:"product"`
	}
	v := gvar.New(Order{Product: Product{Id: 1, Price: 100.0}})
	res := v.Map(gvar.MapOption{Deep: true})
	fmt.Println(res["product"])

	// Output:
	// map[id:1 price:100]
}
```

### `MapStrAny`

- **Description**: `MapStrAny` behaves like `Map`, implementing the `MapStrAny` interface and converting `v` to `map[string]any`.
- **Signature**:

```go
func (v *Var) MapStrAny(option ...MapOption) map[string]any
```

- **Example**:

```go
func ExampleVar_MapStrAny() {
	var (
		m1 = g.Map{"id": 1, "price": 100}
		v  = gvar.New(m1)
		v2 = v.MapStrAny()
	)
	fmt.Println(v2["price"], v2["id"])

	// Output:
	// 100 1
}
```

### `MapStrStr`

- **Description**: `MapStrStr` converts `v` to `map[string]string`.
- **Signature**:

```go
func (v *Var) MapStrStr(option ...MapOption) map[string]string
```

- **Example**:

```go
func ExampleVar_MapStrStr() {
	var (
		m1 = g.Map{"id": 1, "price": 100}
		v  = gvar.New(m1)
		v2 = v.MapStrStr()
	)
	fmt.Println(v2["price"] + "$")

	// Output:
	// 100$
}
```

### `MapStrVar`

- **Description**: `MapStrVar` converts `v` to `map[string]*Var`.
- **Signature**:

```go
func (v *Var) MapStrVar(option ...MapOption) map[string]*Var
```

- **Example**:

```go
func ExampleVar_MapStrVar() {
	var (
		m1 = g.Map{"id": 1, "price": 100}
		v  = gvar.New(m1)
		v2 = v.MapStrVar()
	)
	fmt.Println(v2["price"].Float64() * 100)

	// Output:
	// 10000
}
```

### `Maps`

- **Description**: `Maps` converts `v` to `[]map[string]any`.
- **Signature**:

```go
func (v *Var) Maps(option ...MapOption) []map[string]any
```

- **Example**:

```go
func ExampleVar_Maps() {
	var m = gvar.New(g.ListIntInt{
		g.MapIntInt{0: 100, 1: 200},
		g.MapIntInt{0: 300, 1: 400},
	})
	fmt.Printf("%#v\n", m.Maps())

	// Output:
	// []map[string]interface {}{map[string]interface {}{"0":100, "1":200}, map[string]interface {}{"0":300, "1":400}}
}
```

### `MapToMap`

- **Description**: `MapToMap` converts `v` into the target map pointed to by `pointer`, with optional key `mapping` rules.
- **Signature**:

```go
func (v *Var) MapToMap(pointer any, mapping ...map[string]string) (err error)
```

- **Example**:

```go
func ExampleVar_MapToMap() {
	var (
		m1 = gvar.New(g.MapIntInt{0: 100, 1: 200})
		m2 = g.MapStrStr{}
	)

	if err := m1.MapToMap(&m2); err != nil {
		panic(err)
	}
	fmt.Printf("%#v\n", m2)

	// Output:
	// map[string]string{"0":"100", "1":"200"}
}
```

### `MapToMaps`

- **Description**: `MapToMaps` converts `v` into the target slice of maps pointed to by `pointer`, with optional key `mapping` rules.
- **Signature**:

```go
func (v *Var) MapToMaps(pointer any, mapping ...map[string]string) (err error)
```

- **Example**:

```go
func ExampleVar_MapToMaps() {
	var (
		p1 = g.MapStrAny{"product": g.Map{"id": 1, "price": 100}}
		p2 = g.MapStrAny{"product": g.Map{"id": 2, "price": 200}}
		v  = gvar.New(g.ListStrAny{p1, p2})
		v2 []g.MapStrStr
	)

	if err := v.MapToMaps(&v2); err != nil {
		panic(err)
	}
	fmt.Printf("%#v\n", v2)

	// Output:
	// []map[string]string{map[string]string{"product":"{\"id\":1,\"price\":100}"}, map[string]string{"product":"{\"id\":2,\"price\":200}"}}
}
```

### `MapToMapsDeep`

- **Description**: `MapToMapsDeep` converts `v` into the target slice of maps pointed to by `pointer`, with optional key `mapping` rules. In `GoFrame v2.10.6`, it delegates directly to `gconv.MapToMaps` and behaves identically to `MapToMaps`.
- **Signature**:

```go
func (v *Var) MapToMapsDeep(pointer any, mapping ...map[string]string) (err error)
```

- **Example**:

```go
func ExampleVar_MapToMapsDeep() {
	var (
		p1 = g.MapStrAny{"product": g.Map{"id": 1, "price": 100}}
		p2 = g.MapStrAny{"product": g.Map{"id": 2, "price": 200}}
		v  = gvar.New(g.ListStrAny{p1, p2})
		v2 []g.MapStrStr
	)

	if err := v.MapToMapsDeep(&v2); err != nil {
		panic(err)
	}
	fmt.Printf("%#v\n", v2)

	// Output:
	// []map[string]string{map[string]string{"product":"{\"id\":1,\"price\":100}"}, map[string]string{"product":"{\"id\":2,\"price\":200}"}}
}
```

### Deprecated `*Deep` Methods

:::warning Deprecated
The following four `*Deep` methods are marked `Deprecated` in `container/gvar/gvar_map.go`. Avoid them in new code and migrate to `Map`, `MapStrStr`, `MapStrVar`, and `Maps` with `gvar.MapOption{Deep: true}` instead.
:::

| Deprecated Method | Source Deprecation Notice | Recommended Replacement |
| :--- | :--- | :--- |
| `func (v *Var) MapDeep(tags ...string) map[string]any` | `Deprecated: used Map instead.` | `v.Map(gvar.MapOption{Deep: true, Tags: tags})` |
| `func (v *Var) MapStrStrDeep(tags ...string) map[string]string` | `Deprecated: used MapStrStr instead.` | `v.MapStrStr(gvar.MapOption{Deep: true, Tags: tags})` |
| `func (v *Var) MapStrVarDeep(tags ...string) map[string]*Var` | `Deprecated: used MapStrVar instead.` | `v.MapStrVar(gvar.MapOption{Deep: true, Tags: tags})` |
| `func (v *Var) MapsDeep(tags ...string) []map[string]any` | `Deprecated: used Maps instead.` | `v.Maps(gvar.MapOption{Deep: true, Tags: tags})` |

- **Migration Example**:

```go
func ExampleVar_Map_deep() {
	var (
		p1 = g.MapStrAny{"product": g.Map{"id": 1, "price": 100}}
		p2 = g.MapStrAny{"product": g.Map{"id": 2, "price": 200}}
	)

	// Recommended: pass MapOption{Deep: true} to Map / MapStrStr / MapStrVar / Maps
	vMap := gvar.New(p1)
	fmt.Println(vMap.Map(gvar.MapOption{Deep: true})["product"])
	fmt.Println(vMap.MapStrStr(gvar.MapOption{Deep: true})["product"])
	fmt.Println(vMap.MapStrVar(gvar.MapOption{Deep: true})["product"])

	vList := gvar.New(g.ListStrAny{p1, p2})
	fmt.Println(len(vList.Maps(gvar.MapOption{Deep: true})))

	// Output:
	// map[id:1 price:100]
	// {"id":1,"price":100}
	// {"id":1,"price":100}
	// 2
}
```

## `Vars` Slice Type Methods

`gvar.Vars` is a slice wrapper over `*Var` (defined in `container/gvar/gvar_vars.go`), commonly used to hold and batch-convert multi-value dynamic results (such as `gredis` multi-element return values and `gdb.Array`).

```go
type Vars []*Var
```

### Exported Methods Overview

| Method Signature | Return Type | Description |
| :--- | :--- | :--- |
| `func (vs Vars) Strings() []string` | `[]string` | Converts each `*Var` in `vs` to `string` |
| `func (vs Vars) Bools() []bool` | `[]bool` | Converts each `*Var` in `vs` to `bool` |
| `func (vs Vars) Interfaces() []any` | `[]any` | Extracts the underlying `Val()` of each `*Var` in `vs` |
| `func (vs Vars) Float32s() []float32` | `[]float32` | Converts each `*Var` in `vs` to `float32` |
| `func (vs Vars) Float64s() []float64` | `[]float64` | Converts each `*Var` in `vs` to `float64` |
| `func (vs Vars) Ints() []int` | `[]int` | Converts each `*Var` in `vs` to `int` |
| `func (vs Vars) Int8s() []int8` | `[]int8` | Converts each `*Var` in `vs` to `int8` |
| `func (vs Vars) Int16s() []int16` | `[]int16` | Converts each `*Var` in `vs` to `int16` |
| `func (vs Vars) Int32s() []int32` | `[]int32` | Converts each `*Var` in `vs` to `int32` |
| `func (vs Vars) Int64s() []int64` | `[]int64` | Converts each `*Var` in `vs` to `int64` |
| `func (vs Vars) Uints() []uint` | `[]uint` | Converts each `*Var` in `vs` to `uint` |
| `func (vs Vars) Uint8s() []uint8` | `[]uint8` | Converts each `*Var` in `vs` to `uint8` |
| `func (vs Vars) Uint16s() []uint16` | `[]uint16` | Converts each `*Var` in `vs` to `uint16` |
| `func (vs Vars) Uint32s() []uint32` | `[]uint32` | Converts each `*Var` in `vs` to `uint32` |
| `func (vs Vars) Uint64s() []uint64` | `[]uint64` | Converts each `*Var` in `vs` to `uint64` |
| `func (vs Vars) Scan(pointer any, mapping ...map[string]string) error` | `error` | Batch-converts `vs` into `[]struct` or `[]*struct` (backed by `gconv.Structs`) |

### `Vars` Batch Conversion and `Scan` Example

```go
func ExampleVars() {
	// 1. Batch scalar conversions
	vs := gvar.Vars{
		gvar.New("1"),
		gvar.New(2),
		gvar.New(3.0),
	}
	fmt.Println(vs.Strings())
	fmt.Println(vs.Ints())
	fmt.Println(vs.Int64s())
	fmt.Println(vs.Bools())
	fmt.Println(vs.Float64s())

	// 2. Batch Scan into a struct slice
	type User struct {
		Id   int
		Name string
	}
	rows := gvar.Vars{
		gvar.New(g.Map{"id": 1, "name": "john"}),
		gvar.New(g.Map{"id": 2, "name": "smith"}),
	}
	var users []User
	if err := rows.Scan(&users); err != nil {
		panic(err)
	}
	fmt.Println(users)

	// Output:
	// [1 2 3]
	// [1 2 3]
	// [1 2 3]
	// [true true true]
	// [1 2 3]
	// [{1 john} {2 smith}]
}
```
