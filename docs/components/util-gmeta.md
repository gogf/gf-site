---
title: "元数据-gmeta"
url: "https://goframe.org/docs/components/util-gmeta"
markdown_url: "https://goframe.org/docs/components/util-gmeta.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 实用工具"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架实用工具中的元数据组件util/gmeta，说明如何通过嵌入gmeta.Meta（常用别名为g.Meta）为自定义结构体附加元数据标签并在程序运行时动态获取这些标签内容。文章全面涵盖空结构体定义、Data与Get方法的准确签名与返回值边界说明、非结构体与未嵌入元数据的返回值区别、标签占位符展开机制、序列化无侵入特性以及可直接编译运行的完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "gmeta", "gmeta.Meta", "g.Meta", "元数据", "结构体元数据", "结构体标签", "Struct Tag", "动态获取", "gmeta.Data", "gmeta.Get", "gvar.Var", "gtag占位符", "ORM元数据", "实用工具"]
---

# 元数据-gmeta

## 基本介绍

`gmeta` 组件（`github.com/gogf/gf/v2/util/gmeta`）用于在用户自定义的结构体中嵌入空结构体 `gmeta.Meta`（通常使用别名 `g.Meta`），通过结构体标签（`Struct Tag`）为结构体附加自定义的元数据信息，并在运行时通过 `Data` 或 `Get` 方法动态获取这些标签内容。

在 `GoFrame` 生态中，`gmeta` 广泛应用于规范路由请求对象（如 `path`、`method`、`tags`、`summary`）以及 `ORM` / 业务自定义元信息描述，且由于 `Meta` 本身为空结构体，嵌入后不会污染 `json.Marshal` 或 `gconv.Map` 的序列化结果。

**使用方式**：

```go
import "github.com/gogf/gf/v2/util/gmeta"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gmeta](https://pkg.go.dev/github.com/gogf/gf/v2/util/gmeta)

**类型与方法列表**：

```go
type Meta struct{}

func Data(object any) map[string]string
func Get(object any, key string) *gvar.Var
```

:::tip
大部分时候，在结构体定义中我们会使用 `gmeta.Meta` 的类型别名 `g.Meta`（定义于 `github.com/gogf/gf/v2/frame/g`）。此外，`gmeta` 底层使用 `gstructs.ParseTag` 解析标签，天然支持 [标签管理-gtag](https://goframe.org/docs/components/util-gtag) 的 `{key}` 占位符自动展开。
:::

## 返回值与边界说明

1. **`Data(object any) map[string]string`**：
   - 支持传入结构体值、结构体指针（包括指向结构体的指针或切片元素类型，内部由 `gstructs.StructType` 解析）。
   - 若 `object` 不是结构体（或无法解析出结构体类型），返回 `nil`。
   - 若结构体中未嵌入 `gmeta.Meta`（即不存在类型为 `gmeta.Meta` 的 `Meta` 字段），返回空 `map[string]string{}`（非 `nil`）。
2. **`Get(object any, key string) *gvar.Var`**：
   - 返回指定 `key` 对应的元数据值（封装为 `*gvar.Var`，方便进行类型转换）。
   - 若指定的 `key` 不存在（或 `object` 非结构体 / 未嵌入 `Meta`），返回 `nil`。

## 使用示例

### `Data` 方法

`Data` 方法用于获取指定 `struct` 对象的全部元数据标签，返回 `map[string]string`。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gmeta"
)

func main() {
	type User struct {
		g.Meta `orm:"user" db:"mysql"`
		Id     int
		Name   string
	}
	g.Dump(gmeta.Data(User{}))
}
```

执行后，终端输出：

```text
{
    "db":  "mysql",
    "orm": "user",
}
```

### `Get` 方法

`Get` 方法用于获取指定 `struct` 对象中指定名称的元数据标签信息，返回 `*gvar.Var`；当键不存在时返回 `nil`。

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gmeta"
)

func main() {
	type User struct {
		g.Meta `orm:"user" db:"mysql"`
		Id     int
		Name   string
	}
	user := User{}
	fmt.Println(gmeta.Get(user, "orm").String())
	fmt.Println(gmeta.Get(user, "db").String())
	fmt.Println(gmeta.Get(user, "none") == nil)
}
```

执行后，终端输出：

```text
user
mysql
true
```
