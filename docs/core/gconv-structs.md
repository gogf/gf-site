---
title: "类型转换-Structs转换"
url: "https://goframe.org/docs/core/gconv-structs"
markdown_url: "https://goframe.org/docs/core/gconv-structs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 类型转换"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架类型转换组件 `gconv` 中用于结构体切片批量转换的 `Structs`、`SliceStruct` 与 `StructsTag` 核心方法。系统说明目标指针参数类型要求、自定义参数键名到结构体属性名的字段映射规则、通过 `priorityTag` 指定多级优先级标签匹配字段的用法，以及直接传入 `JSON` 数组字符串或字节切片自动解析转换为结构体切片的便捷特性，并提供完整可运行的示例代码帮助开发者快速掌握批量结构体转换技巧。"
keywords: ["GoFrame", "GoFrame框架", "类型转换", "gconv", "Struct", "Structs", "SliceStruct", "StructsTag", "结构体切片", "struct数组", "优先级标签", "JSON数组转换", "字段映射", "批量转换", "Go语言"]
---

# 类型转换-Structs转换

## 基本介绍

我们之前提到可以使用 `Struct` 方法实现对单个 `struct` 对象的转换，而对于 `struct` 切片/数组的批量转换，则可以使用 `Structs`（或其别名 `SliceStruct`）以及支持指定标签优先级的 `StructsTag` 方法。

`Structs` 系列方法建立在 `Struct` 方法的基础之上，所有字段匹配、类型转换与递归规则与 `Struct` 完全一致，只是扩展了对结构体切片类型的支持。在了解 `Structs` 之前，建议您先阅读：[类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct)。

## 方法定义

```go
// Structs converts any slice to given struct slice.
// Also see Scan, Struct.
func Structs(params any, pointer any, paramKeyToAttrMap ...map[string]string) (err error)

// SliceStruct is alias of Structs.
func SliceStruct(params any, pointer any, mapping ...map[string]string) (err error)

// StructsTag acts as Structs but also with support for priority tag feature, which retrieves the
// specified priorityTagAndFieldName for `params` key-value items to struct attribute names mapping.
// The parameter `priorityTag` supports multiple priorityTagAndFieldName that can be joined with char ','.
func StructsTag(params any, pointer any, priorityTag string) (err error)
```

方法说明：

| 方法 | 说明 |
| --- | --- |
| `Structs` | 将任意切片/数组或 `JSON` 数组数据转换为目标结构体切片；可选传入 `paramKeyToAttrMap` 自定义参数键名到结构体属性名的映射 |
| `SliceStruct` | `Structs` 的别名方法，功能与参数完全一致 |
| `StructsTag` | 与 `Structs` 类似，但支持通过 `priorityTag` 指定优先匹配的结构体标签名（支持多个标签以英文逗号 `,` 分隔，例如 `"orm,json"`），优先于默认标签顺序匹配字段 |

注意事项：

1. `pointer` 目标转换参数必须为结构体切片指针，类型通常为 `*[]struct` 或 `*[]*struct`（如果切片元素为指针类型，转换时会自动创建内部对象）。
2. `params` 不仅支持 Go 切片/数组（如 `[]map[string]any`、`g.Slice`、`g.List`、`[]OtherStruct` 等），还支持直接传入 **`JSON` 数组字符串（`string`）或 `[]byte`**，底层会自动解析 `JSON` 数组并转换为目标结构体切片。

## 使用示例

### 1. 基本使用（`Structs` / `SliceStruct`）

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
	if err := gconv.Structs(params, &users); err != nil {
		panic(err)
	}
	g.Dump(users)

	// SliceStruct 为 Structs 的别名，用法完全一致
	var users2 []User
	if err := gconv.SliceStruct(params, &users2); err != nil {
		panic(err)
	}
	g.Dump(users2)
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

### 2. 直接从 `JSON` 数组字符串或 `[]byte` 转换

`params` 支持直接传入 `JSON` 数组字符串或字节切片 `[]byte`，`gconv.Structs` 会自动完成解析与转换：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int    `json:"uid"`
		Name string `json:"name"`
	}
	jsonStr := `[{"uid":1,"name":"john"},{"uid":2,"name":"smith"}]`

	var users []*User
	if err := gconv.Structs(jsonStr, &users); err != nil {
		panic(err)
	}
	g.Dump(users)

	var usersFromBytes []User
	if err := gconv.Structs([]byte(jsonStr), &usersFromBytes); err != nil {
		panic(err)
	}
	g.Dump(usersFromBytes)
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

### 3. 指定优先标签转换（`StructsTag`）

当结构体定义了多种自定义标签（例如同时存在 `orm`、`db`、`json` 标签），希望批量转换时优先按指定标签匹配字段，可以使用 `gconv.StructsTag`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int    `orm:"user_id"   json:"id"`
		Name string `orm:"user_name" json:"name"`
	}
	params := g.Slice{
		g.Map{
			"user_id":   101,
			"user_name": "john",
			"id":        1,
			"name":      "fallback",
		},
		g.Map{
			"user_id":   102,
			"user_name": "smith",
		},
	}

	var users []*User
	// 指定优先匹配 orm 标签，多个标签可用逗号分隔（如 "orm,json"）
	if err := gconv.StructsTag(params, &users, "orm,json"); err != nil {
		panic(err)
	}
	g.Dump(users)
}
```

执行后，终端输出：

```text
[
    {
        Uid:  101,
        Name: "john",
    },
    {
        Uid:  102,
        Name: "smith",
    },
]
```
