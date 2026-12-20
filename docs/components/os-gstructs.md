---
title: "对象信息-gstructs"
url: "https://goframe.org/docs/components/os-gstructs"
markdown_url: "https://goframe.org/docs/components/os-gstructs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架os/gstructs结构体对象信息检索组件的完整类型与API，涵盖Type与Field核心结构、RecursiveOption嵌入结构体递归选项常量、Fields/FieldMap/StructType/ParseTag/TagFields/TagMapName/TagMapField全部包级方法，以及Field全部反射与常用Tag辅助方法和Type.Signature/FieldKeys方法，并附完整可编译示例。"
keywords: ["GoFrame", "GoFrame框架", "gstructs", "结构体信息", "反射工具", "Fields", "FieldMap", "StructType", "ParseTag", "TagFields", "TagMapName", "TagMapField", "RecursiveOption", "Field方法", "Type方法", "结构体标签"]
---

# 对象信息-gstructs

## 基本介绍

`gstructs` 组件用于方便地通过反射获取结构体的类型元信息、字段列表与标签（`Struct Tag`）映射，支持自动解引用指针/切片及按策略递归展开匿名嵌入结构体。

这是一个偏底层的基础组件，一般业务代码中较少直接使用，主要应用于框架底层、基础库和中间件开发（如参数绑定、数据校验、`ORM` 字段映射与 `OpenAPI` 文档生成）。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gstructs"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gstructs](https://pkg.go.dev/github.com/gogf/gf/v2/os/gstructs)

## 核心类型与枚举常量

### 核心结构体

```go
// Type 包装标准库 reflect.Type，扩展了 Signature 与 FieldKeys 方法。
type Type struct {
	reflect.Type
}

// Field 封装单个结构体字段的反射值、反射字段元信息及按规则检索到的标签键值。
type Field struct {
	Value    reflect.Value       // 字段对应的底层 reflect.Value
	Field    reflect.StructField // 字段对应的底层 reflect.StructField
	TagName  string              // 按标签检索时命中的标签名（与 TagValue 配套）
	TagValue string              // 按标签检索时命中的标签值
}

// FieldsInput 是 Fields 函数的输入参数结构体。
type FieldsInput struct {
	Pointer         any             // 支持 struct / *struct / []struct / []*struct / reflect.Value
	RecursiveOption RecursiveOption // 匿名嵌入结构体递归选项，默认 RecursiveOptionNone
}

// FieldMapInput 是 FieldMap 函数的输入参数结构体。
type FieldMapInput struct {
	Pointer          any             // 支持 struct / *struct / []struct / []*struct / reflect.Value
	PriorityTagArray []string        // 按优先级从高到低检索的标签名列表；为 nil 时以字段名作为 map 的键
	RecursiveOption  RecursiveOption // 匿名嵌入结构体递归选项，默认 RecursiveOptionNone
}
```

### `RecursiveOption` 嵌入结构体递归选项

```go
type RecursiveOption int

const (
	RecursiveOptionNone          RecursiveOption = iota // 不递归展开匿名嵌入结构体
	RecursiveOptionEmbedded                             // 递归展开所有匿名嵌入结构体的字段
	RecursiveOptionEmbeddedNoTag                        // 仅当匿名嵌入结构体本身未定义任何 tag 时才递归展开其字段
)
```

| 常量 | 数值 | 行为说明 |
| --- | --- | --- |
| `RecursiveOptionNone` | `0` | 默认值，不递归展开匿名嵌入结构体字段。在 `Fields` 中会跳过嵌入结构体本身；在 `FieldMap` 中当嵌入结构体未命中标签时以其字段名收入映射表。 |
| `RecursiveOptionEmbedded` | `1` | 递归展开匿名嵌入结构体的字段；当外层结构体与嵌入结构体存在同名字段时，以外层结构体字段为准。 |
| `RecursiveOptionEmbeddedNoTag` | `2` | 仅当嵌入结构体本身没有 `Tag`（`field.TagStr() == ""`）时递归展开其字段；若嵌入结构体定义了 `Tag`，则不展开（在 `FieldMap` 中按该字段自身入表）。 |

## 包级方法

| 方法签名 | 说明 |
| --- | --- |
| `Fields(in FieldsInput) ([]Field, error)` | 按 `in.RecursiveOption` 检索结构体字段并以 `[]Field` 切片返回。`in.Pointer` 支持 `struct`、`*struct`（含 `nil` 指针）、`[]struct`、`[]*struct` 及 `reflect.Value`。 |
| `FieldMap(in FieldMapInput) (map[string]Field, error)` | 仅检索**可导出字段**并按 `map[key]Field` 返回：若 `PriorityTagArray` 命中了非空且不为 `"-"` 的标签值则以该标签值作为键，否则以字段名作为键，支持递归展开嵌入结构体。 |
| `StructType(object any) (*Type, error)` | 解析并返回对象底层结构体的 `*Type`（支持 `struct`、`*struct`、`[]struct`、`[]*struct`、`reflect.Type`、`reflect.Value`）；若底层不是结构体则返回错误。 |
| `ParseTag(tag string) map[string]string` | 将标准结构体标签字符串解析为 `map[string]string`，并自动通过 `gtag.Parse` 展开标签值中的占位符。 |
| `TagFields(pointer any, priority []string) ([]Field, error)` | 仅检索**可导出字段**中命中 `priority`（按顺序取第一个非空且不为 `"-"` 的标签）的字段列表，填充 `TagName` 与 `TagValue`，自动去重重复标签值并递归处理嵌入结构体。 |
| `TagMapName(pointer any, priority []string) (map[string]string, error)` | 基于 `TagFields` 返回 `map[tagValue]fieldName` 映射（仅包含可导出且命中了 `priority` 中标签的字段）。 |
| `TagMapField(object any, priority []string) (map[string]Field, error)` | 基于 `TagFields` 返回 `map[tagValue]Field` 映射，支持 `struct`、`*struct`、`[]struct`、`[]*struct`。 |

## `Type` 与 `Field` 方法

### `Type` 方法

`Type` 匿名嵌入了标准库 `reflect.Type`，并额外提供以下两个方法：

| 方法签名 | 说明 |
| --- | --- |
| `(t Type) Signature() string` | 返回类型的唯一签名字符串，格式为 `t.PkgPath() + "/" + t.String()`。 |
| `(t Type) FieldKeys() []string` | 返回当前结构体的所有顶层字段名切片。 |

### `Field` 基础与反射辅助方法

| 方法签名 | 说明 |
| --- | --- |
| `(f *Field) Name() string` | 返回字段名称（`f.Field.Name`）。 |
| `(f *Field) Type() Type` | 返回字段类型包装对象 `gstructs.Type`（如需原生 `reflect.Type` 请访问 `f.Type().Type`）。 |
| `(f *Field) Kind() reflect.Kind` | 返回字段值的 `reflect.Kind`（`f.Value.Kind()`）。 |
| `(f *Field) OriginalKind() reflect.Kind` | 逐层解引用指针类型后返回字段底层的原始 `reflect.Kind`。 |
| `(f *Field) OriginalValue() reflect.Value` | 在指针非 `nil` 时逐层解引用并返回字段底层的原始 `reflect.Value`。 |
| `(f *Field) IsEmbedded() bool` | 判断字段是否为匿名嵌入字段（`f.Field.Anonymous`）。 |
| `(f *Field) IsExported() bool` | 判断字段是否为可导出字段（`f.Field.PkgPath == ""`）。 |
| `(f *Field) IsEmpty() bool` | 判断字段值是否为空（零值、空字符串、空切片、`nil` 等）。 |
| `(f *Field) IsNil(traceSource ...bool) bool` | 判断字段值是否为 `nil`；`traceSource` 为 `true` 时会追踪接口/指针内部值。 |
| `(f *Field) Tag(key string) string` | 获取指定标签名 `key` 的值，并通过 `gtag.Parse` 解析占位符。 |
| `(f *Field) TagLookup(key string) (value string, ok bool)` | 查询指定标签名 `key` 是否存在及其解析后的值，语义同 `reflect.StructTag.Lookup`。 |
| `(f *Field) TagStr() string` | 返回字段完整的原始标签字符串。 |
| `(f *Field) TagMap() map[string]string` | 将字段所有标签解析为 `map[string]string`（自动执行 `gtag.Parse` 与反转义）。 |

### `Field` 常用标签快捷方法

| 方法签名 | 检索标签优先级 | 说明 |
| --- | --- | --- |
| `(f *Field) TagJsonName() string` | `json` | 返回 `json` 标签逗号前的字段名称（如 `json:"name,omitempty"` 返回 `"name"`）。 |
| `(f *Field) TagDefault() string` | `default` -> `d` | 返回默认值标签内容。 |
| `(f *Field) TagParam() string` | `param` -> `p` | 返回参数名标签内容。 |
| `(f *Field) TagValid() string` | `valid` -> `v` | 返回数据校验规则标签内容。 |
| `(f *Field) TagDescription() string` | `description` -> `dc` -> `des` | 返回字段详细描述标签内容。 |
| `(f *Field) TagSummary() string` | `summary` -> `sm` -> `sum` | 返回字段摘要标签内容。 |
| `(f *Field) TagAdditional() string` | `additional` -> `ad` | 返回附加说明标签内容。 |
| `(f *Field) TagExample() string` | `example` -> `eg` | 返回示例值标签内容。 |
| `(f *Field) TagIn() string` | `in` | 返回参数位置标签内容（常用于 `OpenAPI` 定义，如 `header`/`query`/`path`）。 |
| `(f *Field) TagPriorityName() string` | `gtag.StructTagPriority`（`gconv` -> `param` -> `c` -> `p` -> `json`） | 按框架标准优先级依次检索标签名并去除逗号后的选项（如 `,omitempty`）；若全部未命中则返回字段名 `f.Name()`。 |

## 使用示例

### `Fields` 与 `Field` 辅助方法

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gstructs"
)

func main() {
	type User struct {
		Id   int
		Name string `params:"name" json:"user_name,omitempty" v:"required" d:"guest"`
		Pass string `my-tag1:"pass1" my-tag2:"pass2" params:"pass"`
	}
	var user *User
	fields, err := gstructs.Fields(gstructs.FieldsInput{
		Pointer:         user,
		RecursiveOption: gstructs.RecursiveOptionNone,
	})
	if err != nil {
		panic(err)
	}

	g.Dump(fields)

	// 使用 Field 的反射与标签快捷方法
	fmt.Println("Name TagJsonName:", fields[1].TagJsonName())
	fmt.Println("Name TagValid   :", fields[1].TagValid())
	fmt.Println("Name TagDefault :", fields[1].TagDefault())
	fmt.Println("Name TagMap     :", fields[1].TagMap())
}
```

执行后，`g.Dump(fields)` 的输出包含 `Value`、`Field`、`TagName`、`TagValue` 四个结构体字段（其中 `Fields` 未指定标签优先级时 `TagName` 与 `TagValue` 为空字符串）：

```text
[
    {
        Value:    {
        },
        Field:    {
            Name:      "Id",
            PkgPath:   "",
            Type:      "int",
            Tag:       "",
            Offset:    0,
            Index:     [
                0,
            ],
            Anonymous: false,
        },
        TagName:  "",
        TagValue: "",
    },
    {
        Value:    {
        },
        Field:    {
            Name:      "Name",
            PkgPath:   "",
            Type:      "string",
            Tag:       "params:\"name\" json:\"user_name,omitempty\" v:\"required\" d:\"guest\"",
            Offset:    8,
            Index:     [
                1,
            ],
            Anonymous: false,
        },
        TagName:  "",
        TagValue: "",
    },
    {
        Value:    {
        },
        Field:    {
            Name:      "Pass",
            PkgPath:   "",
            Type:      "string",
            Tag:       "my-tag1:\"pass1\" my-tag2:\"pass2\" params:\"pass\"",
            Offset:    24,
            Index:     [
                2,
            ],
            Anonymous: false,
        },
        TagName:  "",
        TagValue: "",
    },
]
Name TagJsonName: user_name
Name TagValid   : required
Name TagDefault : guest
Name TagMap     : map[d:guest json:user_name,omitempty params:name v:required]
```

### `FieldMap` 与嵌入结构体递归

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gstructs"
)

func main() {
	type Base struct {
		Id int `params:"id"`
	}
	type User struct {
		Base
		Name string `params:"name"`
		Pass string `my-tag1:"pass1" params:"pass"`
	}

	m, err := gstructs.FieldMap(gstructs.FieldMapInput{
		Pointer:          new(User),
		PriorityTagArray: []string{"params"},
		RecursiveOption:  gstructs.RecursiveOptionEmbedded,
	})
	if err != nil {
		panic(err)
	}
	for k, f := range m {
		fmt.Printf("key=%s -> field=%s (kind=%s)\n", k, f.Name(), f.OriginalKind())
	}
}
```

### `StructType`、`TagFields`、`TagMapName`、`TagMapField` 与 `ParseTag`

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gstructs"
)

func main() {
	type User struct {
		Id   int
		Name string `params:"name"`
		Pass string `my-tag1:"pass1" my-tag2:"pass2" params:"pass"`
	}

	// 1. StructType / Signature / FieldKeys（支持结构体切片或指针）
	var users []*User
	st, err := gstructs.StructType(users)
	if err != nil {
		panic(err)
	}
	fmt.Println("Signature:", st.Signature())
	fmt.Println("FieldKeys:", st.FieldKeys())

	// 2. TagMapName：返回 map[tagValue]fieldName
	nameMap, _ := gstructs.TagMapName(User{}, []string{"params"})
	g.Dump(nameMap)

	// 3. TagMapField / TagFields：返回带 TagName/TagValue 的 Field 对象
	fieldMap, _ := gstructs.TagMapField(User{}, []string{"my-tag1", "params"})
	passField := fieldMap["pass1"]
	fmt.Printf("pass1 -> field=%s, tagName=%s, tagValue=%s\n",
		passField.Name(), passField.TagName, passField.TagValue,
	)

	// 4. ParseTag：解析原始标签字符串
	parsed := gstructs.ParseTag(`v:"required" p:"id" d:"1"`)
	fmt.Println("ParseTag:", parsed)
}
```

示例输出：

```text
Signature: main/main.User
FieldKeys: [Id Name Pass]
{
    "name": "Name",
    "pass": "Pass",
}
pass1 -> field=Pass, tagName=my-tag1, tagValue=pass1
ParseTag: map[d:1 p:id v:required]
```
