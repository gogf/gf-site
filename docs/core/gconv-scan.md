---
title: "类型转换-Scan转换"
url: "https://goframe.org/docs/core/gconv-scan"
markdown_url: "https://goframe.org/docs/core/gconv-scan.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 `GoFrame` 框架 `gconv` 组件中的 `Scan` 与 `ScanWithOptions` 自动类型转换方法。涵盖基础数据类型、多级指针、结构体、结构体切片、映射以及映射切片的自动识别与安全赋值转换，完整呈现 `gconv.ScanOption` 结构体字段定义（包括 `ParamKeyToAttrMap`、`ContinueOnError`、`OmitEmpty`、`OmitNil`），重点解析 `Scan` 与 `ScanWithOptions` 在出错继续默认行为上的关键差异，并结合完整可运行的示例代码帮助开发者灵活高效地完成各类参数与结构体数据合并转换。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "gconv", "Scan", "ScanWithOptions", "ScanOption", "OmitEmpty", "OmitNil", "ContinueOnError", "ParamKeyToAttrMap", "struct转换", "map转换", "切片转换", "自动识别", "Go语言"]
---

# 类型转换-Scan转换

前面关于复杂类型的转换功能如果大家觉得还不够的话，那么您可以了解下 `Scan` 转换方法。该方法可以实现对任意参数到 **基础数据类型 / 指针 / 切片 / `struct` / `struct` 切片 / `map` / `map` 切片** 的转换，并根据开发者输入的目标指针类型自动识别并执行转换。

## 方法定义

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

参数说明：

- `srcValue`：待转换的源数据，可以为任意类型（为 `nil` 时直接返回 `nil`）。
- `dstPointer`：目标接收变量的指针（不能为 `nil`），支持基础类型指针、多级指针、`*struct` / `**struct`、`*[]struct` / `*[]*struct`、`*map`、`*[]map` / `*[]*map` 等。
- `paramKeyToAttrMap`：可选参数，自定义源 `map` 键名到目标 `struct` 属性名的映射关系。

## 基础数据类型转换

`Scan` 方法自 `v2.9` 版本起增强了对基础数据类型及其切片的转换支持，可以将各种类型的值转换为 `int`、`uint`、`float`、`string`、`bool` 等基础数据类型。

### 整数类型转换

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 字符串转整数
	var num int
	if err := gconv.Scan("123", &num); err != nil {
		panic(err)
	}
	g.Dump(num) // 输出: 123

	// 浮点数转整数
	var num2 int
	if err := gconv.Scan(123.45, &num2); err != nil {
		panic(err)
	}
	g.Dump(num2) // 输出: 123

	// 布尔值转整数
	var num3 int
	if err := gconv.Scan(true, &num3); err != nil {
		panic(err)
	}
	g.Dump(num3) // 输出: 1
}
```

### 字符串类型转换

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 整数转字符串
	var str string
	if err := gconv.Scan(123, &str); err != nil {
		panic(err)
	}
	g.Dump(str) // 输出: "123"

	// 浮点数转字符串
	var str2 string
	if err := gconv.Scan(123.45, &str2); err != nil {
		panic(err)
	}
	g.Dump(str2) // 输出: "123.45"

	// 布尔值转字符串
	var str3 string
	if err := gconv.Scan(true, &str3); err != nil {
		panic(err)
	}
	g.Dump(str3) // 输出: "true"
}
```

### 布尔类型转换

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 整数转布尔值
	var b1 bool
	if err := gconv.Scan(1, &b1); err != nil {
		panic(err)
	}
	g.Dump(b1) // 输出: true

	// 字符串转布尔值
	var b2 bool
	if err := gconv.Scan("true", &b2); err != nil {
		panic(err)
	}
	g.Dump(b2) // 输出: true

	// 0值转布尔值
	var b3 bool
	if err := gconv.Scan(0, &b3); err != nil {
		panic(err)
	}
	g.Dump(b3) // 输出: false
}
```

### 指针类型转换

`Scan` 方法支持指针类型的转换，可以将值转换为指针类型，或者将指针类型转换为另一个指针类型（自动处理多级指针并按需分配内存）。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 值转指针
	var numPtr *int
	if err := gconv.Scan(123, &numPtr); err != nil {
		panic(err)
	}
	g.Dump(numPtr) // 输出: 123 (指针指向的值)

	// 指针转指针
	var num = 456
	var numPtr2 *int
	if err := gconv.Scan(&num, &numPtr2); err != nil {
		panic(err)
	}
	g.Dump(numPtr2) // 输出: 456 (指针指向的值)
}
```

## 自动识别转换 `Struct`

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

执行后，输出结果为：

```text
{
    Uid:  1,
    Name: "john",
}
```

## 自动识别转换 `Struct` 数组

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

执行后，终端输出：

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

## 自动识别转换 `Map`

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

执行后，输出结果为：

```text
{
    "uid":  "1",
    "name": "john",
}
```

## 自动识别转换 `Map` 数组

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

执行后，输出结果为：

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

## `Scan` 高级选项（`v2.10+`）

从 `v2.10.0` 版本开始，`gconv` 包新增了 `ScanWithOptions` 函数与 `ScanOption` 选项结构体，支持更精细的转换控制，包括字段名映射、出错继续控制、空值忽略以及 `nil` 值忽略。

### 方法与选项定义

```go
// ScanWithOptions automatically checks the type of `dstPointer` and converts `srcValue` to `dstPointer`.
// It is the same as Scan function, but accepts one or more ScanOption values for additional conversion control.
func ScanWithOptions(srcValue any, dstPointer any, option ...ScanOption) (err error)
```

`gconv.ScanOption` 完整结构体定义如下：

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

选项字段说明：

| 字段 | 类型 | 默认值（`ScanOption{}`） | 说明 |
| --- | --- | --- | --- |
| `ParamKeyToAttrMap` | `map[string]string` | `nil` | 自定义源参数键名到目标 `struct` 属性名（或 `map` 键名）的映射关系 |
| `ContinueOnError` | `bool` | `false` | 转换单个元素或字段失败时，是否忽略错误并继续转换后续元素/字段 |
| `OmitEmpty` | `bool` | `false` | 为 `true` 时，跳过源数据中空值（如 `""`、数值 `0`、零值时间、空切片/空 `map`）的赋值，保留目标结构体字段原有值 |
| `OmitNil` | `bool` | `false` | 为 `true` 时，跳过源数据中 `nil` 值的赋值，保留目标结构体字段原有值 |

:::warning `Scan` 与 `ScanWithOptions` 在 `ContinueOnError` 默认值上的重要差异
- `gconv.Scan` 内部默认设置 `ScanOption{ContinueOnError: true}`：当某个基础值、切片元素或结构体字段转换失败时，会容错跳过该错误并继续转换剩余内容（转换失败的字段/元素保留零值）。
- `gconv.ScanWithOptions` 直接使用调用方传入的 `ScanOption`（未传入或未显式指定时，Go 结构体零值下 `ContinueOnError` 默认为 **`false`**）：一旦发生类型转换失败，将立即返回错误并中止转换。

如果在迁移到 `ScanWithOptions`（例如仅想启用 `OmitEmpty` 或 `OmitNil`）时仍希望保持与 `gconv.Scan` 一致的容错行为，请显式指定 `ContinueOnError: true`。
:::

### `ContinueOnError` 与 `ParamKeyToAttrMap` 示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// 1. ContinueOnError 默认值差异演示
	var num int
	// gconv.Scan 默认 ContinueOnError: true，转换失败不会返回错误，num 保持为 0
	fmt.Println("Scan err:", gconv.Scan("abc", &num), "num:", num)

	// gconv.ScanWithOptions 默认 ContinueOnError: false，转换失败会直接返回错误
	fmt.Println("ScanWithOptions default err:", gconv.ScanWithOptions("abc", &num))

	// 显式开启 ContinueOnError: true 后行为与 gconv.Scan 一致
	err := gconv.ScanWithOptions("abc", &num, gconv.ScanOption{
		ContinueOnError: true,
	})
	fmt.Println("ScanWithOptions ContinueOnError err:", err, "num:", num)

	// 2. 使用 ParamKeyToAttrMap 指定参数键到结构体属性名的映射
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

执行后，输出结果为：

```text
Scan err: <nil> num: 0
ScanWithOptions default err: converting string to float64 failed for: abc: strconv.ParseFloat: parsing "abc": invalid syntax
ScanWithOptions ContinueOnError err: <nil> num: 0
{
    Uid:  1001,
    Name: "john",
}
```

### `OmitEmpty` 选项

`OmitEmpty` 选项用于在转换时跳过空值字段的赋值，保留目标结构体中已有的非空值。

**什么是空值？**

- 空字符串（`""`）
- 零数值（`0`、`0.0`）
- 零时间值
- 空切片或空映射（`nil` 或长度为 `0`）

**使用场景：** 当你需要将源数据合并到目标数据中，但不希望源数据中的空值覆盖目标数据中已有的值时，可以使用此选项。

**示例：**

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

	// 目标结构体包含初始值
	person := User{
		Name:  "张三",
		Age:   30,
		Email: "zhangsan@example.com",
	}

	// 源数据包含一些空值
	sourceData := g.Map{
		"Name":  "", // 空字符串
		"Age":   25, // 非空值
		"Email": "", // 空字符串
	}

	// 使用 OmitEmpty 选项进行转换
	err := gconv.ScanWithOptions(sourceData, &person, gconv.ScanOption{
		OmitEmpty: true,
	})
	if err != nil {
		panic(err)
	}

	g.Dump(person)
}
```

执行后，输出结果为：

```text
{
    Name:  "张三",                 // 保持原值，因为源值为空字符串
    Age:   25,                     // 更新为源值
    Email: "zhangsan@example.com", // 保持原值，因为源值为空字符串
}
```

### `OmitNil` 选项

`OmitNil` 选项用于在转换时跳过 `nil` 值字段的赋值，保留目标结构体中已有的值。

**使用场景：** 当你的源数据是 `map[string]any` 类型，其中可能包含 `nil` 值，而你不希望这些 `nil` 值覆盖目标结构体中已有的值时，可以使用此选项。

**示例：**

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

	// 目标结构体包含初始值
	person := Person{
		Name:  "李四",
		Age:   0,
		Email: "lisi@example.com",
	}

	// 源数据包含 nil 值
	sourceData := map[string]any{
		"Name":  nil, // nil 值
		"Age":   30,  // 非 nil 值
		"Email": nil, // nil 值
	}

	// 使用 OmitNil 选项进行转换
	err := gconv.ScanWithOptions(sourceData, &person, gconv.ScanOption{
		OmitNil: true,
	})
	if err != nil {
		panic(err)
	}

	g.Dump(person)
}
```

执行后，输出结果为：

```text
{
    Name:  "李四",             // 保持原值，因为源值为 nil
    Age:   30,                 // 更新为源值
    Email: "lisi@example.com", // 保持原值，因为源值为 nil
}
```

### 同时使用 `OmitEmpty` 和 `OmitNil`

你可以同时使用这两个选项来实现更灵活的转换控制：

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

	// 目标结构体包含初始值
	user := User{
		Name:  "王五",
		Age:   0,
		Email: "wangwu@example.com",
	}

	// 源数据同时包含空值和 nil 值
	sourceData := map[string]any{
		"Name":  "",  // 空字符串
		"Age":   25,  // 非空值
		"Email": nil, // nil 值
	}

	// 同时使用 OmitEmpty 和 OmitNil 选项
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

执行后，输出结果为：

```text
{
    Name:  "王五",               // 保持原值，因为源值为空字符串
    Age:   25,                   // 更新为源值
    Email: "wangwu@example.com", // 保持原值，因为源值为 nil
}
```
