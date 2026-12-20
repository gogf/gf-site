---
title: "类型转换-Converter"
url: "https://goframe.org/docs/core/gconv-converter"
markdown_url: "https://goframe.org/docs/core/gconv-converter.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2025-03-17"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架新增的 `gconv.Converter` 类型转换接口与 `NewConverter` 独立实例构造方法，完整列出包含基本类型、整数、浮点数、时间、切片与结构体在内的十个子接口方法签名，以及 `StructOption`、`StructsOption`、`MapOption`、`SliceOption`、`SliceMapOption`、`ScanOption`、`ConvertOption` 等全部转换选项结构体定义。深入对比转换器实例方法（默认遇错即停）与包级便捷方法在错误处理、转换选项和自定义转换器隔离上的核心差异。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "gconv", "Converter", "NewConverter", "转换对象", "严谨转换", "错误处理", "StructOption", "MapOption", "ScanOption", "SliceOption", "ConvertOption", "ContinueOnError", "自定义转换", "类型转换接口"]
---

# 类型转换-Converter

`gconv.Converter` 是 `GoFrame v2.9` 版本新增的类型转换接口，通过创建转换对象的形式来使用类型转换能力，提供了一种更严谨、更灵活的类型转换机制。与传统的包级 `gconv` 方法不同，`Converter` 接口的转换方法在失败时会显式返回 `error`，而不是静默忽略错误并返回零值或空值。

**功能特点**：

1. **严谨的错误处理**：转换失败时返回具体错误信息，避免静默失败导致的潜在数据问题；
2. **类型安全**：提供更严格的类型检查，减少运行时异常；
3. **可扩展性**：支持独立注册自定义类型转换函数，适应复杂业务场景；
4. **一致的 API**：所有转换方法均遵循 `(result, error)` 或 `error` 的一致签名模式；
5. **独立实例**：可按模块或业务场景创建多个互不干扰的转换器实例，各自维护独立的自定义转换器注册表。

## 接口定义

`Converter` 是一个由 10 个子接口组合而成的综合接口（源码位于 `util/gconv/gconv.go`）：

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

### 10 个子接口完整定义

```go
// ConverterForBasic 基本类型与通用扫描转换接口
type ConverterForBasic interface {
	Scan(srcValue, dstPointer any, option ...ScanOption) (err error)
	String(anyInput any) (string, error)
	Bool(anyInput any) (bool, error)
	Rune(anyInput any) (rune, error)
}

// ConverterForInt 有符号整数类型转换接口
type ConverterForInt interface {
	Int(v any) (int, error)
	Int8(v any) (int8, error)
	Int16(v any) (int16, error)
	Int32(v any) (int32, error)
	Int64(v any) (int64, error)
}

// ConverterForUint 无符号整数类型转换接口
type ConverterForUint interface {
	Uint(v any) (uint, error)
	Uint8(v any) (uint8, error)
	Uint16(v any) (uint16, error)
	Uint32(v any) (uint32, error)
	Uint64(v any) (uint64, error)
}

// ConverterForFloat 浮点数类型转换接口
type ConverterForFloat interface {
	Float32(v any) (float32, error)
	Float64(v any) (float64, error)
}

// ConverterForTime 时间与时长类型转换接口
type ConverterForTime interface {
	Time(v any, format ...string) (time.Time, error)
	Duration(v any) (time.Duration, error)
	GTime(v any, format ...string) (*gtime.Time, error)
}

// ConverterForMap Map 类型转换接口
type ConverterForMap interface {
	Map(v any, option ...MapOption) (map[string]any, error)
	MapStrStr(v any, option ...MapOption) (map[string]string, error)
}

// ConverterForSlice 切片类型转换接口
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

// ConverterForStruct 结构体与结构体切片转换接口
type ConverterForStruct interface {
	Struct(params, pointer any, option ...StructOption) (err error)
	Structs(params, pointer any, option ...StructsOption) (err error)
}

// ConverterForConvert 动态类型转换接口
type ConverterForConvert interface {
	ConvertWithRefer(fromValue, referValue any, option ...ConvertOption) (any, error)
	ConvertWithTypeName(fromValue any, toTypeName string, option ...ConvertOption) (any, error)
}

// ConverterForRegister 自定义转换函数注册接口
type ConverterForRegister interface {
	RegisterTypeConverterFunc(f any) error
	RegisterAnyConverterFunc(f AnyConvertFunc, types ...reflect.Type)
}
```

## 转换选项结构体定义

`gconv` 包导出了 7 个用于精细控制 `Converter` 转换行为的选项结构体（均为 `internal/converter` 中对应类型的类型别名）：

```go
// ScanOption 用于 Scan / ScanWithOptions 的转换控制选项
type ScanOption struct {
	ParamKeyToAttrMap map[string]string // 自定义源键名到目标结构体属性名的映射关系
	ContinueOnError   bool              // 某个字段/元素转换失败时是否继续转换其余部分
	OmitEmpty         bool              // 源值为空值（如 ""、0、零时间、空切片/Map）时跳过赋值，保留目标字段原值
	OmitNil           bool              // 源值为 nil 时跳过赋值，保留目标字段原值
}

// StructOption 用于 Struct 的转换控制选项
type StructOption struct {
	ParamKeyToAttrMap map[string]string // 自定义源键名到目标结构体属性名的映射关系
	PriorityTag       string            // 自定义优先识别的 struct tag 名称（支持逗号分隔多个标签，如 "orm,json"）
	ContinueOnError   bool              // 某个字段转换失败时是否继续转换其余字段
	OmitEmpty         bool              // 源值为空值时跳过赋值，保留目标字段原值
	OmitNil           bool              // 源值为 nil 时跳过赋值，保留目标字段原值
}

// StructsOption 用于 Structs 的转换控制选项
type StructsOption struct {
	SliceOption  SliceOption
	StructOption StructOption
}

// MapOption 用于 Map / MapStrStr 的转换控制选项
type MapOption struct {
	Deep            bool     // 是否递归转换嵌套的 struct/*struct、map、slice 属性
	OmitEmpty       bool     // 是否过滤带有 omitempty 标签且为空值的结构体属性
	Tags            []string // 自定义优先识别的 struct tag 名称列表
	ContinueOnError bool     // 单个元素转换失败时是否继续转换其余元素
}

// SliceOption 用于各类 Slice* 方法的转换控制选项
type SliceOption struct {
	ContinueOnError bool // 单个元素转换失败时是否继续转换其余元素
}

// SliceMapOption 用于 SliceMap 的转换控制选项
type SliceMapOption struct {
	SliceOption SliceOption
	MapOption   MapOption
}

// ConvertOption 用于 ConvertWithTypeName / ConvertWithRefer 的转换控制选项
type ConvertOption struct {
	ExtraParams  []any // 额外转换参数（例如时间转换时的格式字符串）
	SliceOption  SliceOption
	MapOption    MapOption
	StructOption StructOption
}
```

## 创建 `Converter` 对象

使用 `gconv.NewConverter()` 函数可以创建一个新的独立 `Converter` 实例：

```go
converter := gconv.NewConverter()
```

## 基本用法

### 基本类型转换

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 创建转换对象
	converter := gconv.NewConverter()

	// 整数转换
	intValue, err := converter.Int("123")
	if err != nil {
		fmt.Println("转换失败:", err)
	} else {
		fmt.Println("Int转换结果:", intValue) // 输出: 123
	}

	// 浮点数转换
	floatValue, err := converter.Float64("123.456")
	if err != nil {
		fmt.Println("转换失败:", err)
	} else {
		fmt.Println("Float64转换结果:", floatValue) // 输出: 123.456
	}

	// 布尔值转换
	boolValue, err := converter.Bool("true")
	if err != nil {
		fmt.Println("转换失败:", err)
	} else {
		fmt.Println("Bool转换结果:", boolValue) // 输出: true
	}

	// 字符串转换
	strValue, err := converter.String(123)
	if err != nil {
		fmt.Println("转换失败:", err)
	} else {
		fmt.Println("String转换结果:", strValue) // 输出: 123
	}
}
```

### 结构体转换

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

	// Map 转结构体
	data := map[string]any{
		"id":   1,
		"name": "John",
		"age":  30,
	}

	var user User
	err := converter.Struct(data, &user, gconv.StructOption{})
	if err != nil {
		fmt.Println("转换失败:", err)
	} else {
		fmt.Printf("结构体转换结果: %+v\n", user) // 输出: {Id:1 Name:John Age:30}
	}
}
```

### 自定义类型转换

:::info
自定义类型转换主要用于复杂类型（如 `struct`、`slice`、`map` 等）之间的转换，不支持基础类型（如 `int`、`string`）的直接覆写。这是为了避免不必要的反射查找开销，保证基础类型转换的高性能。
:::

以下是一个使用独立 `Converter` 实例注册复杂类型自定义转换函数的示例：

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/util/gconv"
)

// UserInfo 源结构体类型
type UserInfo struct {
	ID       int
	Name     string
	Birthday time.Time
}

// UserDTO 目标结构体类型
type UserDTO struct {
	UserID   string
	UserName string
	Age      int
}

func userInfoToUserDTO(in UserInfo) (*UserDTO, error) {
	if in.ID <= 0 {
		return nil, fmt.Errorf("invalid user ID: %d", in.ID)
	}
	// 计算年龄
	age := time.Now().Year() - in.Birthday.Year()
	return &UserDTO{
		UserID:   fmt.Sprintf("U%d", in.ID),
		UserName: in.Name,
		Age:      age,
	}, nil
}

func main() {
	converter := gconv.NewConverter()
	// 注册自定义类型转换函数（从 UserInfo 到 *UserDTO）
	err := converter.RegisterTypeConverterFunc(userInfoToUserDTO)
	if err != nil {
		fmt.Println("注册转换函数失败:", err)
		return
	}

	// 执行自定义类型转换
	userInfo := UserInfo{
		ID:       101,
		Name:     "张三",
		Birthday: time.Date(1990, 5, 15, 0, 0, 0, 0, time.Local),
	}

	var userDTO UserDTO
	err = converter.Scan(userInfo, &userDTO)
	if err != nil {
		fmt.Println("转换失败:", err)
	} else {
		fmt.Printf("自定义类型转换结果: %#v\n", userDTO)
	}

	// 测试错误处理
	invalidUser := UserInfo{ID: -1, Name: "无效用户"}
	err = converter.Scan(invalidUser, &userDTO)
	if err != nil {
		fmt.Println("预期的错误:", err) // 输出: 预期的错误: invalid user ID: -1
	}
}
```

更多关于 `RegisterTypeConverterFunc` 与 `RegisterAnyConverterFunc` 的详细用法，请参考 [类型转换-自定义类型转换](https://goframe.org/docs/core/gconv-register-converter-func)。

## 与包级 `gconv` 方法的核心区别

### 1. 错误处理与 `ContinueOnError` 默认值差异

| 维度 | `Converter` 实例方法（`gconv.NewConverter()`） | 包级便捷方法（`gconv.*`） |
| --- | --- | --- |
| **返回值** | 统一返回 `(T, error)` 或 `error` | 大多数方法（如 `gconv.Int`、`gconv.Map`、`gconv.Ints`、`gconv.Convert`）吞掉错误并直接返回值或零值 |
| **`ContinueOnError` 默认值** | **默认为 `false`**（未传选项时，遇到任意字段或元素转换失败立即中止并返回错误） | **默认为 `true`**（如 `gconv.Scan`、`gconv.Struct`、`gconv.StructTag`、`gconv.Structs`、`gconv.Map`、`gconv.Maps`、`gconv.Ints`、`gconv.Convert` 等在不传自定义选项时，遇到单项失败会继续转换其余项） |
| **自定义转换器隔离** | 注册在当前实例上，不影响全局 | 注册在全局默认转换器上，全局生效 |

:::tip 关于 `gconv.ScanWithOptions` 与 `gconv.Map` 传参细节
1. 包级方法 `gconv.ScanWithOptions(src, dst, option...)` 会直接将选项透传给内部转换器，因此未设置 `ContinueOnError: true` 时默认同样为 `false`。
2. 包级方法 `gconv.Map(value, option...)` 在不传 `option` 时默认 `ContinueOnError: true`；当显式传入 `MapOption{...}` 时，将完全按您传入的 `MapOption` 字段值生效（其中 `ContinueOnError` 零值为 `false`）。
:::

```go
// 包级便捷方法：忽略错误并返回零值
value := gconv.Int("not-a-number") // 返回 0，不返回错误

// Converter 实例方法：显式返回错误
converter := gconv.NewConverter()
value, err := converter.Int("not-a-number") // 返回 0 及非 nil 错误
```

### 2. 使用 `StructOption` 精细控制转换行为

通过 `gconv.StructOption` 可以组合字段映射、优先标签、严格错误中断以及 `OmitEmpty`/`OmitNil` 保护已有字段值等能力：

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

	// 已有目标对象：期望仅更新有效非空字段，保留原有的 Name 和 Email
	user := UserProfile{
		Name:  "ExistingName",
		Email: "old@example.com",
	}

	data := map[string]any{
		"uid":       "1001",
		"user_name": "",  // 空字符串，将被 OmitEmpty 跳过
		"email":     nil, // nil 值，将被 OmitNil 跳过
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

执行后，输出结果为：

```
{UserId:1001 Name:ExistingName Email:old@example.com}
```

## 相关文档

- [类型转换-Map转换](https://goframe.org/docs/core/gconv-map)
- [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct)
- [类型转换-Scan转换](https://goframe.org/docs/core/gconv-scan)
- [类型转换-ScanList转换](https://goframe.org/docs/core/gconv-scan-list)
- [类型转换-动态与指针转换](https://goframe.org/docs/core/gconv-dynamic-and-ptr)
- [类型转换-自定义类型转换](https://goframe.org/docs/core/gconv-register-converter-func)
