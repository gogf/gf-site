---
title: "类型转换-自定义类型转换"
url: "https://goframe.org/docs/core/gconv-register-converter-func"
markdown_url: "https://goframe.org/docs/core/gconv-register-converter-func.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2025-03-17"
updated: "2026-12-18"
description: "全面介绍 `GoFrame` 框架 `gconv` 组件的自定义类型转换机制，涵盖特定类型对注册的 `RegisterTypeConverterFunc` 与通用目标类型注册的 `RegisterAnyConverterFunc`（含接口类型匹配）。详细说明非指针入参校验规则、废弃函数 `RegisterConverter` 的迁移提示、嵌套结构体值类型与指针类型目标的安全处理范式，并提供结构体转换、非指针别名类型转换及嵌套 `map` 转换的完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "gconv", "自定义类型转换", "RegisterTypeConverterFunc", "RegisterAnyConverterFunc", "AnyConvertFunc", "RegisterConverter", "Converter", "结构体转换", "别名类型转换", "嵌套结构体转换", "反射转换", "接口类型转换"]
---

# 类型转换-自定义类型转换

`gconv` 转换组件提供了强大的自定义类型转换能力，允许开发者针对特定业务类型扩展或覆写默认转换逻辑。`gconv` 与 `gconv.Converter` 均提供两种注册机制：`RegisterTypeConverterFunc` 和 `RegisterAnyConverterFunc`。

:::info
自定义类型转换主要用于复杂数据结构类型（如 `struct`、`slice`、`map` 以及自定义衍生类型等），不支持直接覆写基础标量类型（如 `int`、`string`）的默认转换行为，以保证基础类型转换的高性能。
:::

:::warning 废弃 API 迁移提示
旧版包级函数 `gconv.RegisterConverter` 已在源码中标记为 `Deprecated: use RegisterTypeConverterFunc instead`（`util/gconv/gconv.go`），仅作为兼容包装保留。新代码请统一使用 `gconv.RegisterTypeConverterFunc` 或独立转换器实例上的 `converter.RegisterTypeConverterFunc`。
:::

## `RegisterTypeConverterFunc`

### 函数定义

`RegisterTypeConverterFunc` 用于注册两个特定类型（`T1` -> `*T2`）之间的转换函数，包级与 `Converter` 实例均提供该方法：

```go
// 注册到全局默认转换器
func RegisterTypeConverterFunc(fn any) (err error)

// 或注册到独立的 Converter 实例
func (c *Converter) RegisterTypeConverterFunc(f any) error
```

转换函数的签名必须严格符合以下格式（源码校验见 `util/gconv/internal/converter/converter.go`）：

```go
func(T1) (*T2, error)
```

注册校验规则：

1. `fn` 必须是接收 **1 个参数**、返回 **2 个值** 且第 2 个返回值实现了 `error` 接口的函数；
2. 输入参数 `T1` **不能是指针类型**（`inType.Kind() != reflect.Pointer`），否则注册会直接返回错误；
3. 输出参数 `*T2` **必须是指针类型**（`outType.Kind() == reflect.Pointer`），否则注册会直接返回错误；
4. 同一对 `(T1, *T2)` 不能重复注册，重复注册会返回 `CodeInvalidOperation` 错误。

:::tip 为什么 `T1` 禁止为指针类型？
1. 防止在自定义转换函数内部误修改调用方传入的源对象；
2. 即使注册时 `T1` 为非指针值类型，在实际调用 `Scan`/`Struct` 时，若源数据是指针类型（如 `*UserInfo` 或 `*gtime.Time`），`gconv` 底层会自动解引用并匹配到已注册的 `T1` 转换函数。
:::

### 使用示例

#### 示例 1：结构体类型转换（顶层与嵌套属性）

`RegisterTypeConverterFunc` 最常见的应用场景是结构体之间的业务映射转换。下面的示例同时演示了顶层结构体转换、结构体作为父结构体属性字段时的自动转换，以及转换错误处理：

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/util/gconv"
)

// UserInfo 源结构体
type UserInfo struct {
	ID       int
	Name     string
	Birthday time.Time
}

// UserDTO 目标结构体
type UserDTO struct {
	UserID   string
	UserName string
	Age      int
}

// UserWrap 包含 UserInfo 属性的父结构体
type UserWrap struct {
	Profile UserInfo
}

// UserDTOWrap 包含 UserDTO 属性的目标父结构体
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
	// 注册自定义类型转换函数：UserInfo -> *UserDTO
	if err := converter.RegisterTypeConverterFunc(userInfoToUserDTO); err != nil {
		panic(err)
	}

	userInfo := UserInfo{
		ID:       101,
		Name:     "张三",
		Birthday: time.Date(1990, 5, 15, 0, 0, 0, 0, time.Local),
	}

	// 1. 顶层结构体直接转换
	var userDTO UserDTO
	if err := converter.Scan(userInfo, &userDTO); err != nil {
		panic(err)
	}
	fmt.Printf("顶层转换结果: %#v\n", userDTO)

	// 2. 作为嵌套结构体属性自动触发转换
	var wrapDTO UserDTOWrap
	if err := converter.Scan(UserWrap{Profile: userInfo}, &wrapDTO); err != nil {
		panic(err)
	}
	fmt.Printf("嵌套属性转换结果: %#v\n", wrapDTO)

	// 3. 转换错误处理
	invalidUser := UserInfo{ID: -1, Name: "无效用户"}
	if err := converter.Scan(invalidUser, &userDTO); err != nil {
		fmt.Println("预期的错误:", err)
	}
}
```

#### 示例 2：别名类型转换

使用 `RegisterTypeConverterFunc` 注册**别名类型**转换函数时，务必将别名定义为**非指针类型**（例如 `type MyTime = gtime.Time`），而不能定义为指针别名（`type MyTime = *gtime.Time`）。当源数据为 `*MyTime`（等价于 `*gtime.Time`）时，`gconv` 会自动解引用并调用该转换函数：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/util/gconv"
)

// 注意：必须定义为非指针类型别名，不能写为 type MyTime = *gtime.Time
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

// myTimeToDst 自定义 MyTime 到 *DstTime 的转换函数
func myTimeToDst(src MyTime) (*DstTime, error) {
	return &DstTime{
		Formatted: src.Format("Y-m-d H:i:s"),
	}, nil
}

func main() {
	converter := gconv.NewConverter()
	// 注册自定义转换函数
	if err := converter.RegisterTypeConverterFunc(myTimeToDst); err != nil {
		panic(err)
	}

	t := gtime.NewFromStr("2026-01-15 10:30:00")

	// 1. 直接将 *gtime.Time（*MyTime）转换为 *DstTime，gconv 自动解引用入参
	var dst *DstTime
	if err := converter.Scan(t, &dst); err != nil {
		panic(err)
	}
	fmt.Println("直接转换结果:", dst.Formatted)

	// 2. 作为结构体属性字段转换
	var wrap DstWrap
	if err := converter.Scan(SrcWrap{Time: t}, &wrap); err != nil {
		panic(err)
	}
	fmt.Println("嵌套属性转换结果:", wrap.Time.Formatted)
}
```

执行后，输出结果为：

```
直接转换结果: 2026-01-15 10:30:00
嵌套属性转换结果: 2026-01-15 10:30:00
```

:::warning 避免将指针类型别名作为输入参数
如果错误地定义 `type MyTime = *gtime.Time` 并注册 `func(src MyTime) (*DstTime, error)`，由于 `MyTime` 的底层类型是 `*gtime.Time`（指针类型），`RegisterTypeConverterFunc` 在注册阶段会直接返回错误：`invalid input parameter type "*gtime.Time", should not be type of pointer`。请始终以值类型作为 `T1` 注册。
:::

## `RegisterAnyConverterFunc`

`RegisterAnyConverterFunc` 提供了更灵活的类型转换机制，允许单个转换函数处理**任意来源类型**到指定目标类型（或多个目标类型，甚至**接口类型**）的转换。

### 函数定义

```go
// 注册到全局默认转换器
func RegisterAnyConverterFunc(f AnyConvertFunc, types ...reflect.Type)

// 或注册到独立的 Converter 实例
func (c *Converter) RegisterAnyConverterFunc(f AnyConvertFunc, types ...reflect.Type)
```

其中 `AnyConvertFunc` 定义为：

```go
// AnyConvertFunc is the function type for converting any to specified type.
type AnyConvertFunc func(from any, to reflect.Value) error
```

:::tip 同时支持具体类型与接口类型注册
1. 注册 `types` 时传入值类型（如 `reflect.TypeOf(UserDTO{})`）或指针类型（如 `reflect.TypeOf(&UserDTO{})`）效果等价，内部会自动解引用到底层类型。
2. 也可以注册接口类型（例如 `reflect.TypeOf((*sql.Scanner)(nil))`），所有指针类型实现了该接口的目标字段都会匹配到该转换函数。
:::

:::warning 关键注意事项：同时兼容指针目标与值目标 `out`
在编写 `AnyConvertFunc(in any, out reflect.Value) error` 时，**切勿硬编码假定 `out` 一定是指针类型**（例如只判断 `out.Type() == reflect.TypeOf(&UserDTO{})` 后直接调用 `out.Elem().Set(...)`）：
- 当 `UserDTO` 作为顶层目标指针传入 `Scan(src, &dto)` 时，`out` 的类型是 `*UserDTO`；
- 当 `UserDTO` 作为父结构体的**非指针属性字段**被递归转换时（`converter_struct.go` 直接传入 `fieldValue`），`out` 的类型是**值类型 `UserDTO`**；若此时强行调用 `out.Elem()` 会直接 `panic`，若仅判断 `*UserDTO` 则会匹配失败报错；
- 当 `UserDTO` 作为父结构体的**指针属性字段**（`User *UserDTO`）且初始为 `nil` 时，`out` 为 `nil` 指针，需要先通过 `out.Set(reflect.New(out.Type().Elem()))` 初始化后再写入。

因此，推荐在 `AnyConvertFunc` 开头统一规范化 `out`（如下方示例所示）。
:::

### 使用示例

#### 示例 1：基础结构体转换（兼容指针与值目标）

```go
package main

import (
	"fmt"
	"reflect"

	"github.com/gogf/gf/v2/util/gconv"
)

// UserInput 源结构体
type UserInput struct {
	Name     string
	Age      int
	IsActive bool
}

// UserModel 目标结构体
type UserModel struct {
	ID       int
	FullName string
	Age      int
	Status   int
}

func userInput2Model(in any, out reflect.Value) error {
	// 统一兼容指针目标（*UserModel，含 nil 指针字段）与值目标（UserModel）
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
		return fmt.Errorf("不支持转换到 %s", out.Type())
	}

	input, ok := in.(UserInput)
	if !ok {
		return fmt.Errorf("不支持从 %T 转换到 UserModel", in)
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
		input = UserInput{Name: "张三", Age: 30, IsActive: true}
	)
	if err := converter.Scan(input, &model); err != nil {
		panic(err)
	}
	fmt.Printf(
		"转换结果: ID=%d, 名称=%s, 年龄=%d, 状态=%d\n",
		model.ID, model.FullName, model.Age, model.Status,
	)
}
```

#### 示例 2：复杂嵌套结构体与嵌套 `map` 转换

下面的示例演示了同一个 `AnyConvertFunc` 同时支持：
1. 顶层 `UserDetail` -> `UserDTO` 转换；
2. 嵌套结构体中的非指针字段（`OrderDTO.User UserDTO`）与指针字段（`OrderPtrDTO.User *UserDTO`）自动递归转换；
3. 从嵌套 `map[string]any` -> `UserDTO` 的转换。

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

// UserDetail 源数据结构
type UserDetail struct {
	UserID  int
	Name    string
	Address Address
}

// UserDTO 目标数据结构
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
	User    UserDTO // 非指针嵌套字段：回调中 out 为值类型 UserDTO
}

type OrderPtrDTO struct {
	OrderNo string
	User    *UserDTO // 指针嵌套字段：回调中 out 为可能为 nil 的 *UserDTO
}

func userDetail2DTO(in any, out reflect.Value) error {
	// 1. 统一解包目标 reflect.Value，同时兼容 *UserDTO（含 nil 指针）与 UserDTO 值类型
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
		return fmt.Errorf("不支持转换到 %s", out.Type())
	}

	// 2. 根据不同来源类型动态转换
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
		return fmt.Errorf("不支持从 %T 转换到 UserDTO", in)
	}

	target.Set(reflect.ValueOf(dto))
	return nil
}

func main() {
	converter := gconv.NewConverter()
	converter.RegisterAnyConverterFunc(userDetail2DTO, reflect.TypeOf(UserDTO{}))

	detail := UserDetail{
		UserID:  12345,
		Name:    "张三",
		Address: Address{City: "北京", Country: "中国"},
	}

	// 1. 顶层 UserDetail -> UserDTO
	var dto UserDTO
	if err := converter.Scan(detail, &dto); err != nil {
		panic(err)
	}
	fmt.Printf("顶层转换: %+v\n", dto)

	// 2. 嵌套非指针属性字段 OrderDetail -> OrderDTO
	var orderDTO OrderDTO
	if err := converter.Scan(OrderDetail{OrderNo: "ORD-001", User: detail}, &orderDTO); err != nil {
		panic(err)
	}
	fmt.Printf("嵌套值字段转换: %+v\n", orderDTO)

	// 3. 嵌套指针属性字段 OrderDetail -> OrderPtrDTO
	var orderPtrDTO OrderPtrDTO
	if err := converter.Scan(OrderDetail{OrderNo: "ORD-002", User: detail}, &orderPtrDTO); err != nil {
		panic(err)
	}
	fmt.Printf("嵌套指针字段转换: OrderNo=%s User=%+v\n", orderPtrDTO.OrderNo, *orderPtrDTO.User)

	// 4. 嵌套 map[string]any -> UserDTO
	nestedMap := map[string]any{
		"user_id": 67890,
		"name":    "李四",
		"address": map[string]any{
			"city":    "上海",
			"country": "中国",
		},
	}
	var dtoFromMap UserDTO
	if err := converter.Scan(nestedMap, &dtoFromMap); err != nil {
		panic(err)
	}
	fmt.Printf("嵌套Map转换: %+v\n", dtoFromMap)
}
```

执行后，输出结果为：

```
顶层转换: {ID:USER-12345 DisplayName:张三 Location:北京, 中国}
嵌套值字段转换: {OrderNo:ORD-001 User:{ID:USER-12345 DisplayName:张三 Location:北京, 中国}}
嵌套指针字段转换: OrderNo=ORD-002 User={ID:USER-12345 DisplayName:张三 Location:北京, 中国}
嵌套Map转换: {ID:USER-67890 DisplayName:李四 Location:上海, 中国}
```

## 两种转换函数的比较

两种注册方式各有其优缺点和适用场景：

### `RegisterTypeConverterFunc`

**优点**：

1. **类型安全**：由于函数签名已经定义了输入和输出类型，编译器可以在编译时进行类型检查；
2. **使用简单**：定义和使用直观，不需要手动处理 `reflect.Value`；
3. **适合特定类型对转换**：当只需要处理两个特定类型之间的转换时，语义清晰。

**缺点**：

1. **灵活性有限**：每个函数只能处理一种特定输入类型到一种特定输出类型的转换；
2. **需要多个函数**：若需要从多种输入类型转换到同一目标类型，需分别定义和注册多个函数。

### `RegisterAnyConverterFunc`

**优点**：

1. **高度灵活**：单个函数可处理多种输入类型（如 `struct`、`map`、`string`）到同一目标类型的转换，且支持按接口类型批量匹配；
2. **代码重用**：可以在一个函数中集中处理相关的转换逻辑，减少重复代码；
3. **动态判断**：可以在运行时根据输入值类型与内容动态决定转换策略。

**缺点**：

1. **类型安全性降低**：使用 `any` 与反射，编译器无法在编译期检查输入输出类型；
2. **使用更复杂**：需要手动处理指针/值类型 `reflect.Value` 解包、空指针初始化与类型断言；
3. **错误处理更复杂**：需要显式覆盖各类边界类型和错误分支。

### 选择建议

1. 只需处理两个明确类型之间的转换时，优先使用 `RegisterTypeConverterFunc`；
2. 需要处理多种来源类型到同一目标类型、或为实现了同一接口的一组类型（如 `sql.Scanner`）统一注册转换逻辑时，使用 `RegisterAnyConverterFunc`；
3. 大型项目中可结合使用两者，并在多模块场景下优先使用 `gconv.NewConverter()` 创建独立转换器实例，避免全局状态污染。

## 最佳实践

1. **在程序启动阶段注册**：将自定义转换函数的注册放在应用初始化（`init` 或启动引导）阶段完成，避免在并发请求处理期间动态注册或重复注册；
2. **完善错误处理**：始终返回有意义的错误信息，便于排查数据源异常；
3. **兼容值与指针目标**：编写 `RegisterAnyConverterFunc` 时务必同时兼容值类型与指针类型（含未初始化 `nil` 指针）的 `reflect.Value`；
4. **注意转换器优先级**：在 `Struct`/`Scan`/`ConvertWithRefer` 中，已注册的自定义转换器优先于默认字段反射映射执行（也优先于内置时间快速路径）；
5. **编写单元测试**：同时覆盖顶层转换、结构体值/指针嵌套字段转换以及非法输入错误分支。

## 相关文档

- [类型转换-Converter](https://goframe.org/docs/core/gconv-converter)
- [类型转换-UnmarshalValue](https://goframe.org/docs/core/gconv-unmarshal-value)
- [类型转换-动态与指针转换](https://goframe.org/docs/core/gconv-dynamic-and-ptr)
- [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct)
