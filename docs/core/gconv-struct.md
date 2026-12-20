---
title: "类型转换-Struct转换"
url: "https://goframe.org/docs/core/gconv-struct"
markdown_url: "https://goframe.org/docs/core/gconv-struct.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架类型转换模块中的结构体转换方法 `Struct` 与 `StructTag`，完整说明最新版本的字段映射与转换规则（包括字符串与字节切片自动反序列化、映射与结构体字段优先级匹配、普通标量输入错误返回行为）、自动创建多级指针对象、匿名嵌入结构体递归赋值、复杂嵌套属性自动初始化，以及通过 `StructTag` 指定自定义优先标签的完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "gconv", "类型转换", "结构体转换", "Struct", "StructTag", "数据映射", "自动创建对象", "递归转换", "映射规则", "JSON反序列化", "StructOption", "标签优先级", "嵌套结构体"]
---

# 类型转换-Struct转换

项目中我们经常会遇到大量 `struct` 的使用，以及各种数据类型到 `struct` 的转换与赋值（特别是 `JSON`、`XML` 与各类协议数据映射）。为提高编码及项目维护效率，`gconv` 模块提供了灵活且高性能的结构体转换方法。

## 方法定义

`gconv` 模块提供 `Struct` 与 `StructTag` 两个包级结构体转换方法（源码位于 `util/gconv/gconv_struct.go`）：

```go
// Struct 将 params 中的键值对映射到目标结构体 pointer 的公开属性上。
// 可选的第三个参数 paramKeyToAttrMap 用于指定自定义的“源键名 -> 结构体属性名”映射关系（区分大小写）。
func Struct(params any, pointer any, paramKeyToAttrMap ...map[string]string) (err error)

// StructTag 与 Struct 功能相同，但允许通过 priorityTag 指定优先识别的 struct tag 名称。
// priorityTag 支持使用逗号 "," 分隔多个标签名，如 "orm,mytag"。
func StructTag(params any, pointer any, priorityTag string) (err error)
```

参数说明：

1. `params`：待转换的源数据，支持 `map`、`struct` / `*struct`、`JSON` 字符串 / `[]byte`、实现了 `IVal` / `IInterface` 的对象（如 `*gvar.Var`）以及可转换为 `map[string]any` 的类型；
2. `pointer`：目标 `struct` 的指针（支持 `*struct` 与 `**struct`），转换成功后该结构体的公开属性将被更新；
3. `paramKeyToAttrMap`：可选的自定义映射表（键为源参数键名，值为目标 `struct` 的属性名称，区分大小写），适用于源数据为 `map` 或 `struct`（内部转为 `map[string]any`）时的精准字段重映射；大部分场景无需传递，直接使用默认规则或结构体标签即可；
4. `priorityTag`：`StructTag` 专属参数，指定优先解析的结构体标签名称（多个标签用英文逗号分隔），优先级高于默认标签顺序。

:::tip 更多高级结构体转换选项
如需使用 `OmitEmpty`、`OmitNil`、`ContinueOnError: false` 等更细粒度的控制选项，请通过 `gconv.NewConverter().Struct(params, pointer, gconv.StructOption{...})` 调用，详见 [类型转换-Converter](https://goframe.org/docs/core/gconv-converter)。批量结构体切片转换可参考 [类型转换-Structs转换](https://goframe.org/docs/core/gconv-structs) 与 [类型转换-ScanList转换](https://goframe.org/docs/core/gconv-scan-list)。
:::

## 转换规则

在 `GoFrame v2` 中（源码位于 `util/gconv/internal/converter/converter_struct.go` 与 `converter_scan.go`），`Struct` 转换按以下顺序执行：

1. **仅映射公开属性**：`struct` 中只有首字母大写的导出属性可以被赋值；若 `params` 为 `nil`，不执行转换并直接返回 `nil`。
2. **不同 `params` 类型的处理逻辑**：
   - **`JSON` 字符串（`string`）或 `[]byte`**：若 `params` 是合法的 `JSON` 内容（`json.Valid` 校验通过），底层 `doConvertWithJSONCheck` 会自动调用 `json.UnmarshalUseNumber` 直接反序列化到目标 `struct`；
   - **同类型直接赋值**：若 `params` 与目标 `struct` 类型相同（含值与指针互转），直接赋值以获得最佳性能；
   - **自定义转换器与反序列化接口**：若已注册匹配的自定义类型转换器（`RegisterTypeConverterFunc` / `RegisterAnyConverterFunc`），或目标实现了 `IUnmarshalValue`、`encoding.TextUnmarshaler`、`json.Unmarshaler` 接口（以及 `time.Time` / `*gtime.Time` 时间目标），会优先执行对应转换逻辑；
   - **`map` / `struct` / `*struct` 等可转为 `map[string]any` 的类型**：将其转为 `map[string]any` 后，按下方“匹配规则优先级”逐字段映射赋值；如果目标属性是复杂类型（如 `slice`、`map`、`struct`、`*struct`），会自动递归执行转换赋值；
   - **普通标量类型（无法转为 `map[string]any`）**：若 `params` 是普通整数、布尔值或非 `JSON` 字符串，且未注册自定义转换器或实现反序列化接口，`Struct` 将直接返回错误 `convert params from "..." to "map[string]any" failed`（不再按 `v1` 逻辑匹配第一个字段）。
3. **未匹配键的忽略**：映射过程中，无法匹配到任何目标字段的源键名会被自动忽略。

## 匹配规则优先级说明（Map 到 Struct）

当 `params` 转换为 `map[string]any` 后映射到目标 `struct` 字段时，按以下 4 级优先级依次匹配：

1. **自定义映射表 `paramKeyToAttrMap`**：若传入了非空的 `paramKeyToAttrMap`，优先按其中的 `源键名 -> struct 字段名` 精确映射（区分大小写）；
2. **结构体标签（`struct tag`）**：
   - 若通过 `StructTag` 或 `StructOption.PriorityTag` 指定了优先标签，则优先按 `priorityTag` 查找，随后再回退到默认标签顺序；
   - 默认标签查找顺序为 `gconv, param, c, p, json`（定义于 `gtag.StructTagPriority`）；
3. **结构体字段名精确匹配**：直接按 `struct` 的字段原名匹配 `params` 中的 `key`；
4. **模糊匹配（兜底）**：若前三条均未命中，则遍历 `params` 中尚未使用的 `key`，按以下规则匹配：
   - 字段名：忽略大小写及下划线等符号；
   - 参数 `key`：忽略大小写、下划线及特殊符号（如 `-`、空格等）。

:::warning 性能提示
没有特殊情况，请尽量满足前三条规则（字段名或标签精确匹配）；第四条模糊匹配规则需要遍历并清洗键名，性能相对较差。
:::

以下是 `map` 键名与 `struct` 属性名称的匹配示例：

```
map键名    struct属性     是否匹配
name       Name           match
Email      Email          match
nickname   NickName       match
NICKNAME   NickName       match
Nick-Name  NickName       match
nick_name  NickName       match
nick name  NickName       match
NickName   Nick_Name      match
Nick-name  Nick_Name      match
nick_name  Nick_Name      match
nick name  Nick_Name      match
```

## `StructTag` 指定优先标签

当结构体同时包含多种标签（例如数据库 `orm` 标签与接口 `json` 标签）且希望优先按指定标签匹配源数据时，可使用 `gconv.StructTag`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Item struct {
		Id   int    `json:"id"   orm:"item_id"`
		Name string `json:"name" orm:"item_name"`
	}
	params := g.Map{
		"item_id":   20,
		"item_name": "pen",
	}
	var item Item
	// 指定优先识别 "orm" 标签（支持逗号分隔多个标签，如 "mytag,orm"）
	if err := gconv.StructTag(params, &item, "orm"); err != nil {
		panic(err)
	}
	g.Dump(item)
}
```

执行后，输出结果为：

```
{
    Id:   20,
    Name: "pen",
}
```

## 自动创建对象

当给定的 `pointer` 参数类型为 `**struct` 时，`Struct` 方法内部会自动创建该 `struct` 对象，并修改传递变量指向的指针地址（若转换失败则重置为 `nil`）：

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
	if err := gconv.Struct(params, &user); err != nil {
		panic(err)
	}
	g.Dump(user)
}
```

执行后，输出结果为：

```
{
    Uid:  1,
    Name: "john",
}
```

## `Struct` 递归转换

递归转换是指当 `struct` 对象包含以匿名嵌入（`embedded`）方式定义的子结构体时，可以将 `params` 数据同时递归映射到各级子结构体属性上，常用于组合/继承结构的复用：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Ids struct {
		Id  int `json:"id"`
		Uid int `json:"uid"`
	}
	type Base struct {
		Ids
		CreateTime string `json:"create_time"`
	}
	type User struct {
		Base
		Passport string `json:"passport"`
		Password string `json:"password"`
		Nickname string `json:"nickname"`
	}
	data := g.Map{
		"id":          1,
		"uid":         100,
		"passport":    "john",
		"password":    "123456",
		"nickname":    "John",
		"create_time": "2026-01-01",
	}
	user := new(User)
	if err := gconv.Struct(data, user); err != nil {
		panic(err)
	}
	g.Dump(user)
}
```

执行后，终端输出结果为：

```
{
    Base: {
        Ids: {
            Id:  1,
            Uid: 100,
        },
        CreateTime: "2026-01-01",
    },
    Passport: "john",
    Password: "123456",
    Nickname: "John",
}
```

## 示例 1：基本使用与 `JSON` 字符串转换

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

type User struct {
	Uid      int    `json:"uid"`
	Name     string `json:"name"`
	SiteUrl  string `json:"site_url"`
	NickName string `json:"nick_name"`
	Pass1    string `c:"password1"`
	Pass2    string `c:"password2"`
}

func main() {
	// 1. 使用默认模糊匹配规则绑定 map 到 struct
	user1 := new(User)
	params1 := g.Map{
		"uid":       1,
		"Name":      "john",
		"site_url":  "https://goframe.org",
		"nick_name": "johng",
		"PASS1":     "123",
		"PASS2":     "456",
	}
	if err := gconv.Struct(params1, user1); err == nil {
		g.Dump(user1)
	}

	// 2. 使用 struct tag 映射绑定 map 到 struct
	user2 := new(User)
	params2 := g.Map{
		"uid":       2,
		"name":      "smith",
		"site-url":  "https://goframe.org",
		"nick name": "johng",
		"password1": "111",
		"password2": "222",
	}
	if err := gconv.Struct(params2, user2); err == nil {
		g.Dump(user2)
	}

	// 3. JSON 字符串自动反序列化为 struct
	user3 := new(User)
	jsonStr := `{"uid":3,"name":"alice","site_url":"https://goframe.org","nick_name":"ali"}`
	if err := gconv.Struct(jsonStr, user3); err == nil {
		g.Dump(user3)
	}

	// 4. 传入无法转为 map[string]any 的普通标量时返回错误
	user4 := new(User)
	if err := gconv.Struct(12345, user4); err != nil {
		fmt.Println("scalar error:", err)
	}
}
```

执行后，输出结果为：

```
{
    Uid:      1,
    Name:     "john",
    SiteUrl:  "https://goframe.org",
    NickName: "johng",
    Pass1:    "123",
    Pass2:    "456",
}
{
    Uid:      2,
    Name:     "smith",
    SiteUrl:  "https://goframe.org",
    NickName: "johng",
    Pass1:    "111",
    Pass2:    "222",
}
{
    Uid:      3,
    Name:     "alice",
    SiteUrl:  "https://goframe.org",
    NickName: "ali",
    Pass1:    "",
    Pass2:    "",
}
scalar error: convert params from "12345" to "map[string]any" failed
```

## 示例 2：复杂属性类型

属性支持嵌套的 `struct` 对象或 `struct` 对象指针（目标为指针且为 `nil` 时，转换时会自动初始化）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Score struct {
		Name   string
		Result int
	}
	type User1 struct {
		Scores Score
	}
	type User2 struct {
		Scores *Score
	}

	user1 := new(User1)
	user2 := new(User2)
	scores := g.Map{
		"Scores": g.Map{
			"Name":   "john",
			"Result": 100,
		},
	}

	if err := gconv.Struct(scores, user1); err != nil {
		fmt.Println(err)
	} else {
		g.Dump(user1)
	}
	if err := gconv.Struct(scores, user2); err != nil {
		fmt.Println(err)
	} else {
		g.Dump(user2)
	}
}
```

执行后，输出结果为：

```
{
    Scores: {
        Name:   "john",
        Result: 100,
    },
}
{
    Scores: {
        Name:   "john",
        Result: 100,
    },
}
```

## 相关文档

- [类型转换-Structs转换](https://goframe.org/docs/core/gconv-structs)
- [类型转换-Scan转换](https://goframe.org/docs/core/gconv-scan)
- [类型转换-ScanList转换](https://goframe.org/docs/core/gconv-scan-list)
- [类型转换-Converter](https://goframe.org/docs/core/gconv-converter)
- [类型转换-UnmarshalValue](https://goframe.org/docs/core/gconv-unmarshal-value)
- [类型转换-动态与指针转换](https://goframe.org/docs/core/gconv-dynamic-and-ptr)
