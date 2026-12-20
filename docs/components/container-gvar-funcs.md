---
title: "泛型类型-方法介绍"
url: "https://goframe.org/docs/components/container-gvar-funcs"
markdown_url: "https://goframe.org/docs/components/container-gvar-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 泛型类型-gvar"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面梳理GoFrame v2.10.6中container/gvar组件的全部导出类型与方法，涵盖gvar.Var的创建读写与深浅拷贝（Copy/Clone/DeepCopy）、完整数值与切片转换（Int8-64/Uint8-64/Bools）、MapOption及Map系列方法、已废弃的*Deep方法替代方案，以及gvar.Vars切片类型的全部16个批量转换与Scan方法。"
keywords: ["GoFrame", "GoFrame框架", "gvar", "gvar.Var", "gvar.Vars", "MapOption", "方法介绍", "运行时动态类型", "万能变量", "泛型类型", "数据类型转换", "Scan", "DeepCopy", "Copy", "Bools", "废弃方法", "示例代码"]
---

# 泛型类型-方法介绍

:::tip
以下方法列表基于 `GoFrame v2.10.6` 源码整理，更多细节及最新更新请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar](https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar)。
:::

## 创建、读写与拷贝

### `New`

- **说明**：`New` 创建并返回一个带有给定 `value` 的新 `*Var`。可选参数 `safe` 指定是否在并发安全模式下使用 `Var`，默认值为 `false`（开启并发安全时底层使用 `gtype.Interface` 存储）。
- **格式**：

```go
func New(value any, safe ...bool) *Var
```

- **示例**：

```go
func ExampleNew() {
	v := gvar.New(400)
	g.Dump(v)

	// Output:
	// "400"
}
```

### `Clone`

- **说明**：`Clone` 对当前 `Var` 执行**浅拷贝**，返回一个新的 `*Var` 指针（保留并发安全属性，但若内部值为 `map`/`slice` 等引用类型，拷贝对象与原对象共享底层引用）。
- **格式**：

```go
func (v *Var) Clone() *Var
```

- **示例**：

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

- **说明**：`Copy` 对当前 `Var` 内部的值执行**深拷贝**（通过 `gutil.Copy` 实现），并返回一个保留并发安全属性的新 `*Var` 指针。修改拷贝后的 `map`/`slice` 等引用数据不会影响原 `Var`。
- **格式**：

```go
func (v *Var) Copy() *Var
```

- **示例**：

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

- **说明**：`DeepCopy` 实现 `GoFrame` 内部的深拷贝接口，返回类型为 `any`（实际值为深拷贝后的 `*Var`）。若接收者 `v == nil`，该方法会安全地返回 `nil` 而不会触发 `panic`。
- **格式**：

```go
func (v *Var) DeepCopy() any
```

- **示例**：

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

- **说明**：`Set` 将 `v` 的值设置为 `value` 并返回 `v` 的旧值。
- **格式**：

```go
func (v *Var) Set(value any) (old any)
```

- **示例**：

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

- **说明**：`Val` 返回 `v` 的当前值，类型为 `any`。当接收者 `v == nil` 时安全返回 `nil`。
- **格式**：

```go
func (v *Var) Val() any
```

- **示例**：

```go
func ExampleVar_Val() {
	var v = gvar.New(100.00)
	g.DumpWithType(v.Val())

	// Output:
	// float64(100)
}
```

### `Interface`

- **说明**：`Interface` 是 `Val` 的别名。
- **格式**：

```go
func (v *Var) Interface() any
```

- **示例**：

```go
func ExampleVar_Interface() {
	var v = gvar.New(100.00)
	g.DumpWithType(v.Interface())

	// Output:
	// float64(100)
}
```

## 基本类型转换

### `Bytes`

- **说明**：`Bytes` 将 `v` 转换为 `[]byte`。
- **格式**：

```go
func (v *Var) Bytes() []byte
```

- **示例**：

```go
func ExampleVar_Bytes() {
	var v = gvar.New("GoFrame")
	g.DumpWithType(v.Bytes())

	// Output:
	// []byte(7) "GoFrame"
}
```

### `String`

- **说明**：`String` 将 `v` 转换为 `string`。
- **格式**：

```go
func (v *Var) String() string
```

- **示例**：

```go
func ExampleVar_String() {
	var v = gvar.New("GoFrame")
	g.DumpWithType(v.String())

	// Output:
	// string(7) "GoFrame"
}
```

### `Bool`

- **说明**：`Bool` 将 `v` 转换为 `bool`。
- **格式**：

```go
func (v *Var) Bool() bool
```

- **示例**：

```go
func ExampleVar_Bool() {
	var v = gvar.New(true)
	g.DumpWithType(v.Bool())

	// Output:
	// bool(true)
}
```

### `Int` / `Int8` / `Int16` / `Int32` / `Int64`

- **说明**：将 `v` 转换为对应位宽的有符号整型（`int`、`int8`、`int16`、`int32`、`int64`）。
- **格式**：

```go
func (v *Var) Int() int
func (v *Var) Int8() int8
func (v *Var) Int16() int16
func (v *Var) Int32() int32
func (v *Var) Int64() int64
```

- **示例**：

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

- **说明**：将 `v` 转换为对应位宽的无符号整型（`uint`、`uint8`、`uint16`、`uint32`、`uint64`）。
- **格式**：

```go
func (v *Var) Uint() uint
func (v *Var) Uint8() uint8
func (v *Var) Uint16() uint16
func (v *Var) Uint32() uint32
func (v *Var) Uint64() uint64
```

- **示例**：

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

- **说明**：`Float32` 将 `v` 转换为 `float32`。
- **格式**：

```go
func (v *Var) Float32() float32
```

- **示例**：

```go
func ExampleVar_Float32() {
	var price = gvar.New(100.00)
	g.DumpWithType(price.Float32())

	// Output:
	// float32(100)
}
```

### `Float64`

- **说明**：`Float64` 将 `v` 转换为 `float64`。
- **格式**：

```go
func (v *Var) Float64() float64
```

- **示例**：

```go
func ExampleVar_Float64() {
	var price = gvar.New(100.00)
	g.DumpWithType(price.Float64())

	// Output:
	// float64(100)
}
```

## 时间类型转换

### `Time`

- **说明**：`Time` 将 `v` 转换为 `time.Time`。可选参数 `format` 使用 `gtime` 格式指定时间字符串样式，例如：`Y-m-d H:i:s`。
- **格式**：

```go
func (v *Var) Time(format ...string) time.Time
```

- **示例**：

```go
func ExampleVar_Time() {
	var v = gvar.New("2021-11-11 00:00:00")
	g.DumpWithType(v.Time())

	// May Output:
	// time.Time(29) "2021-11-11 00:00:00 +0800 CST"
}
```

### `GTime`

- **说明**：`GTime` 将 `v` 转换为 `*gtime.Time`。可选参数 `format` 使用 `gtime` 格式指定时间字符串样式，例如：`Y-m-d H:i:s`。
- **格式**：

```go
func (v *Var) GTime(format ...string) *gtime.Time
```

- **示例**：

```go
func ExampleVar_GTime() {
	var v = gvar.New("2021-11-11 00:00:00")
	g.DumpWithType(v.GTime())

	// Output:
	// *gtime.Time(19) "2021-11-11 00:00:00"
}
```

### `Duration`

- **说明**：`Duration` 将 `v` 转换为 `time.Duration`。如果 `v` 的值是字符串，则内部使用 `time.ParseDuration` 进行解析。
- **格式**：

```go
func (v *Var) Duration() time.Duration
```

- **示例**：

```go
func ExampleVar_Duration() {
	var v = gvar.New("300s")
	g.DumpWithType(v.Duration())

	// Output:
	// time.Duration(4) "5m0s"
}
```

## 序列化与反序列化

### `MarshalJSON`

- **说明**：`MarshalJSON` 实现了标准库 `encoding/json.Marshaler` 接口。
- **格式**：

```go
func (v *Var) MarshalJSON() ([]byte, error)
```

- **示例**：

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

- **说明**：`UnmarshalJSON` 实现了标准库 `encoding/json.Unmarshaler` 接口，内部使用 `UseNumber` 解码以保留大数字精度。
- **格式**：

```go
func (v *Var) UnmarshalJSON(b []byte) error
```

- **示例**：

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

- **说明**：`UnmarshalValue` 实现了 `GoFrame` 内部的通用赋值接口，支持将任意类型的值直接设置到 `Var` 中。
- **格式**：

```go
func (v *Var) UnmarshalValue(value any) error
```

- **示例**：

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

## 类型判断

### `IsNil`

- **说明**：`IsNil` 判断 `v` 的值是否为 `nil`，为 `nil` 返回 `true`，反之返回 `false`。
- **格式**：

```go
func (v *Var) IsNil() bool
```

- **示例**：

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

- **说明**：`IsEmpty` 判断 `v` 的值是否为空（如 `0`、`nil`、`""`、空切片、空 `map` 等），为空返回 `true`，反之返回 `false`。
- **格式**：

```go
func (v *Var) IsEmpty() bool
```

- **示例**：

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

- **说明**：`IsInt` 判断 `v` 是否为有符号整型，是则返回 `true`，反之返回 `false`。
- **格式**：

```go
func (v *Var) IsInt() bool
```

- **示例**：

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

- **说明**：`IsUint` 判断 `v` 是否为无符号整型，是则返回 `true`，反之返回 `false`。
- **格式**：

```go
func (v *Var) IsUint() bool
```

- **示例**：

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

- **说明**：`IsFloat` 判断 `v` 是否为浮点型，是则返回 `true`，反之返回 `false`。
- **格式**：

```go
func (v *Var) IsFloat() bool
```

- **示例**：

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

- **说明**：`IsSlice` 判断 `v` 是否为切片类型，是则返回 `true`，反之返回 `false`。
- **格式**：

```go
func (v *Var) IsSlice() bool
```

- **示例**：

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

- **说明**：`IsMap` 判断 `v` 是否为 `map` 类型，是则返回 `true`，反之返回 `false`。
- **格式**：

```go
func (v *Var) IsMap() bool
```

- **示例**：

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

- **说明**：`IsStruct` 判断 `v` 是否为结构体（或结构体指针）类型，是则返回 `true`，反之返回 `false`。
- **格式**：

```go
func (v *Var) IsStruct() bool
```

- **示例**：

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

## 列表与结构体转换

### `ListItemValues`

- **说明**：`ListItemValues` 从 `v` 中提取所有 `struct` / `map` 元素指定键 `key` 对应的值并返回切片。要求 `v` 为元素是 `map` 或 `struct` 的切片类型，否则返回空切片。
- **格式**：

```go
func (v *Var) ListItemValues(key any) (values []any)
```

- **示例**：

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

- **说明**：`ListItemValuesUnique` 从 `v` 中提取所有 `struct` / `map` 元素指定键 `key` 对应的去重值切片。要求 `v` 为元素是 `map` 或 `struct` 的切片类型，否则返回空切片。
- **格式**：

```go
func (v *Var) ListItemValuesUnique(key string) []any
```

- **示例**：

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

- **说明**：`Struct` 将 `v` 的值映射到结构体指针 `pointer`。可选参数 `mapping` 用于指定自定义键名到结构体属性的映射规则。
- **格式**：

```go
func (v *Var) Struct(pointer any, mapping ...map[string]string) error
```

- **示例**：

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

- **说明**：`Structs` 将 `v` 转换为目标结构体切片并写入 `pointer`。可选参数 `mapping` 用于指定键名到结构体属性的映射规则。
- **格式**：

```go
func (v *Var) Structs(pointer any, mapping ...map[string]string) error
```

- **示例**：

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

- **说明**：`Scan` 会自动识别 `pointer` 的目标类型并将 `v` 的值转换并写入 `pointer`。`pointer` 支持 `*map`、`*[]map`、`*[]*map`、`*struct`、`**struct`、`*[]struct`、`*[]*struct` 等类型，底层调用 `gconv.Scan`。
- **格式**：

```go
func (v *Var) Scan(pointer any, mapping ...map[string]string) error
```

- **示例**：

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

## 切片类型转换

### `Bools`

- **说明**：`Bools` 将 `v` 转换为 `[]bool`。
- **格式**：

```go
func (v *Var) Bools() []bool
```

- **示例**：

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

- **说明**：`Ints` 将 `v` 转换为 `[]int`。
- **格式**：

```go
func (v *Var) Ints() []int
```

- **示例**：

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

- **说明**：`Int64s` 将 `v` 转换为 `[]int64`。
- **格式**：

```go
func (v *Var) Int64s() []int64
```

- **示例**：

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

- **说明**：`Uints` 将 `v` 转换为 `[]uint`。
- **格式**：

```go
func (v *Var) Uints() []uint
```

- **示例**：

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

- **说明**：`Uint64s` 将 `v` 转换为 `[]uint64`。
- **格式**：

```go
func (v *Var) Uint64s() []uint64
```

- **示例**：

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

- **说明**：`Floats` 是 `Float64s` 的别名，将 `v` 转换为 `[]float64`。
- **格式**：

```go
func (v *Var) Floats() []float64
```

- **示例**：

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

- **说明**：`Float32s` 将 `v` 转换为 `[]float32`。
- **格式**：

```go
func (v *Var) Float32s() []float32
```

- **示例**：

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

- **说明**：`Float64s` 将 `v` 转换为 `[]float64`。
- **格式**：

```go
func (v *Var) Float64s() []float64
```

- **示例**：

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

- **说明**：`Strings` 将 `v` 转换为 `[]string`。
- **格式**：

```go
func (v *Var) Strings() []string
```

- **示例**：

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

- **说明**：`Interfaces` 将 `v` 转换为 `[]any`。
- **格式**：

```go
func (v *Var) Interfaces() []any
```

- **示例**：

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

- **说明**：`Slice` 是 `Interfaces` 的别名，将 `v` 转换为 `[]any`。
- **格式**：

```go
func (v *Var) Slice() []any
```

- **示例**：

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

- **说明**：`Array` 是 `Interfaces` 的别名，将 `v` 转换为 `[]any`。
- **格式**：

```go
func (v *Var) Array() []any
```

- **示例**：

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

- **说明**：`Vars` 将 `v` 转换为 `[]*Var`。当 `v` 转换后的切片为空时返回 `nil`。
- **格式**：

```go
func (v *Var) Vars() []*Var
```

- **示例**：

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

## Map 类型转换

### `MapOption` 选项说明

`Map`、`MapStrAny`、`MapStrStr`、`MapStrVar`、`Maps` 均接收可选参数 `option ...MapOption`（`type MapOption = gconv.MapOption`），用于精细控制递归转换、空值过滤及自定义结构体标签读取：

```go
type MapOption = gconv.MapOption
```

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `Deep` | `bool` | 是否启用递归转换（若结构体字段本身也是 `struct`/`*struct`，则自动递归转为 `map[string]any`） |
| `OmitEmpty` | `bool` | 是否忽略带有 `json` `omitempty` 标签且值为空的字段 |
| `Tags` | `[]string` | 指定结构体转 `map` 时优先读取的结构体标签名列表 |
| `ContinueOnError` | `bool` | 当某个元素转换失败时是否继续转换后续元素 |

### `Map`

- **说明**：`Map` 将 `v` 转换为 `map[string]any`。可通过可选参数 `option` 控制递归转换、标签优先级等行为。
- **格式**：

```go
func (v *Var) Map(option ...MapOption) map[string]any
```

- **示例**：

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

- **说明**：`MapStrAny` 与 `Map` 功能一致，用于实现 `MapStrAny` 接口并将 `v` 转换为 `map[string]any`。
- **格式**：

```go
func (v *Var) MapStrAny(option ...MapOption) map[string]any
```

- **示例**：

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

- **说明**：`MapStrStr` 将 `v` 转换为 `map[string]string`。
- **格式**：

```go
func (v *Var) MapStrStr(option ...MapOption) map[string]string
```

- **示例**：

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

- **说明**：`MapStrVar` 将 `v` 转换为 `map[string]*Var`。
- **格式**：

```go
func (v *Var) MapStrVar(option ...MapOption) map[string]*Var
```

- **示例**：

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

- **说明**：`Maps` 将 `v` 转换为 `[]map[string]any`。
- **格式**：

```go
func (v *Var) Maps(option ...MapOption) []map[string]any
```

- **示例**：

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

- **说明**：`MapToMap` 将 `v` 转换为 `pointer` 指向的任意 `map` 类型，可选参数 `mapping` 用于指定键名映射规则。
- **格式**：

```go
func (v *Var) MapToMap(pointer any, mapping ...map[string]string) (err error)
```

- **示例**：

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

- **说明**：`MapToMaps` 将 `v` 转换为 `pointer` 指向的 `map` 切片类型，可选参数 `mapping` 用于指定键名映射规则。
- **格式**：

```go
func (v *Var) MapToMaps(pointer any, mapping ...map[string]string) (err error)
```

- **示例**：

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

- **说明**：`MapToMapsDeep` 将 `v` 转换为 `pointer` 指向的 `map` 切片类型，可选参数 `mapping` 用于指定键名映射规则。在 `GoFrame v2.10.6` 中，该方法内部直接委托给 `gconv.MapToMaps`，与 `MapToMaps` 行为一致。
- **格式**：

```go
func (v *Var) MapToMapsDeep(pointer any, mapping ...map[string]string) (err error)
```

- **示例**：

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

### 已废弃的 `*Deep` 方法

:::warning 已废弃（Deprecated）
以下 4 个 `*Deep` 方法在 `container/gvar/gvar_map.go` 中均已标记为 `Deprecated`，请勿在新代码中使用，应统一迁移至对应的 `Map` / `MapStrStr` / `MapStrVar` / `Maps` 方法并通过 `gvar.MapOption{Deep: true}` 启用递归转换。
:::

| 已废弃方法 | 源码废弃说明 | 推荐替代写法 |
| :--- | :--- | :--- |
| `func (v *Var) MapDeep(tags ...string) map[string]any` | `Deprecated: used Map instead.` | `v.Map(gvar.MapOption{Deep: true, Tags: tags})` |
| `func (v *Var) MapStrStrDeep(tags ...string) map[string]string` | `Deprecated: used MapStrStr instead.` | `v.MapStrStr(gvar.MapOption{Deep: true, Tags: tags})` |
| `func (v *Var) MapStrVarDeep(tags ...string) map[string]*Var` | `Deprecated: used MapStrVar instead.` | `v.MapStrVar(gvar.MapOption{Deep: true, Tags: tags})` |
| `func (v *Var) MapsDeep(tags ...string) []map[string]any` | `Deprecated: used Maps instead.` | `v.Maps(gvar.MapOption{Deep: true, Tags: tags})` |

- **迁移示例**：

```go
func ExampleVar_Map_deep() {
	var (
		p1 = g.MapStrAny{"product": g.Map{"id": 1, "price": 100}}
		p2 = g.MapStrAny{"product": g.Map{"id": 2, "price": 200}}
	)

	// 推荐写法：使用 Map / MapStrStr / MapStrVar / Maps 配合 MapOption{Deep: true}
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

## `Vars` 切片类型方法

`gvar.Vars` 是 `*Var` 的切片包装类型（定义于 `container/gvar/gvar_vars.go`），常用于批量接收与转换多值动态结果（如 `gredis` 多值命令返回值与 `gdb.Array`）。

```go
type Vars []*Var
```

### 全部导出方法一览

| 方法签名 | 返回类型 | 说明 |
| :--- | :--- | :--- |
| `func (vs Vars) Strings() []string` | `[]string` | 将切片中每个 `*Var` 依次转换为 `string` |
| `func (vs Vars) Bools() []bool` | `[]bool` | 将切片中每个 `*Var` 依次转换为 `bool` |
| `func (vs Vars) Interfaces() []any` | `[]any` | 提取切片中每个 `*Var` 的底层值 `Val()` |
| `func (vs Vars) Float32s() []float32` | `[]float32` | 将切片中每个 `*Var` 依次转换为 `float32` |
| `func (vs Vars) Float64s() []float64` | `[]float64` | 将切片中每个 `*Var` 依次转换为 `float64` |
| `func (vs Vars) Ints() []int` | `[]int` | 将切片中每个 `*Var` 依次转换为 `int` |
| `func (vs Vars) Int8s() []int8` | `[]int8` | 将切片中每个 `*Var` 依次转换为 `int8` |
| `func (vs Vars) Int16s() []int16` | `[]int16` | 将切片中每个 `*Var` 依次转换为 `int16` |
| `func (vs Vars) Int32s() []int32` | `[]int32` | 将切片中每个 `*Var` 依次转换为 `int32` |
| `func (vs Vars) Int64s() []int64` | `[]int64` | 将切片中每个 `*Var` 依次转换为 `int64` |
| `func (vs Vars) Uints() []uint` | `[]uint` | 将切片中每个 `*Var` 依次转换为 `uint` |
| `func (vs Vars) Uint8s() []uint8` | `[]uint8` | 将切片中每个 `*Var` 依次转换为 `uint8` |
| `func (vs Vars) Uint16s() []uint16` | `[]uint16` | 将切片中每个 `*Var` 依次转换为 `uint16` |
| `func (vs Vars) Uint32s() []uint32` | `[]uint32` | 将切片中每个 `*Var` 依次转换为 `uint32` |
| `func (vs Vars) Uint64s() []uint64` | `[]uint64` | 将切片中每个 `*Var` 依次转换为 `uint64` |
| `func (vs Vars) Scan(pointer any, mapping ...map[string]string) error` | `error` | 将 `vs` 批量映射转换为 `[]struct` 或 `[]*struct`（底层调用 `gconv.Structs`） |

### `Vars` 批量转换与 `Scan` 示例

```go
func ExampleVars() {
	// 1. 批量基础类型转换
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

	// 2. 批量 Scan 到结构体切片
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
