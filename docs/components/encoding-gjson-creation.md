---
title: "通用编解码-对象创建"
url: "https://goframe.org/docs/components/encoding-gjson-creation"
markdown_url: "https://goframe.org/docs/components/encoding-gjson-creation.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码 / 通用编解码-gjson"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在 GoFrame 框架中使用 encoding/gjson 模块创建和加载 Json 对象。涵盖 New、NewWithTag、NewWithOptions 等内存创建方式，以及推荐使用的 LoadPath、LoadWithOptions、LoadContent、LoadProperties 等文件与内容加载方法，并完整说明 Options 配置项、ContentType 常量及已废弃的 Load 方法迁移指南。"
keywords: ["GoFrame", "GoFrame框架", "gjson", "对象创建", "New", "NewWithTag", "NewWithOptions", "LoadPath", "LoadContent", "LoadWithOptions", "LoadProperties", "Options", "JSON", "XML", "YAML", "TOML", "INI", "Properties", "结构体对象"]
---

# 通用编解码-对象创建

`gjson` 模块除了支持从基础的 `JSON` 数据格式创建 `Json` 对象外，还支持从常见的数据格式内容及文件创建 `Json` 对象。当前支持的数据格式包括：`JSON`、`XML`、`INI`、`YAML/YML`、`TOML`、`Properties`，同时也支持直接通过 `map`、`slice` 或 `struct` 对象创建 `Json` 对象。

对象创建常用 `New*` 和 `Load*` 系列方法，更多方法请查看接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

## `Options` 配置项与 `ContentType` 常量

在使用 `NewWithOptions`、`LoadWithOptions`、`LoadPath` 等带选项的方法时，可以通过 `gjson.Options` 结构体控制并发安全、结构体标签优先级、显式数据类型以及大数字精度处理：

```go
type Options struct {
	Safe      bool        // 是否开启并发安全开关（底层使用 RWMutex），默认为 false
	Tags      string      // 结构体转 map 时的自定义标签优先级，多个标签用逗号 ',' 分隔，例如 "json,yaml,MyTag"
	Type      ContentType // 显式指定内容格式类型，为空时按文件扩展名或内容自动识别
	StrNumber bool        // 解析 JSON 时将数字解码为字符串（json.Number）而非 float64，避免大整数精度丢失
}
```

| 字段名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `Safe` | `bool` | `false` | 标记创建的 `Json` 对象是否用于并发安全场景，设为 `true` 时内部会启用读写锁保护。 |
| `Tags` | `string` | `""` | 将 `struct` 转换为 `map` 时优先读取的结构体标签名，多个标签以英文逗号 `,` 分隔（如 `"json,yaml,MyTag"`）。 |
| `Type` | `ContentType` | `""` | 显式指定待加载数据的内容格式类型；在 `LoadPath` 中留空时会自动根据文件扩展名推断，在 `LoadWithOptions` 中留空时会自动检测内容格式。 |
| `StrNumber` | `bool` | `false` | 仅对 `JSON` 内容解析生效；设为 `true` 时使用 `decoder.UseNumber()` 将数字解码为字符串形式，避免 64 位大整数经 `float64` 转换导致精度丢失。 |

`ContentType`（底层为 `string` 类型别名）提供以下内置常量：

| 常量名 | 值 | 说明 |
| --- | --- | --- |
| `gjson.ContentTypeJSON` | `"json"` | `JSON` 格式 |
| `gjson.ContentTypeJs` | `"js"` | `JS` 格式（按 `JSON` 解析） |
| `gjson.ContentTypeXML` | `"xml"` | `XML` 格式 |
| `gjson.ContentTypeIni` | `"ini"` | `INI` 格式 |
| `gjson.ContentTypeYaml` | `"yaml"` | `YAML` 格式 |
| `gjson.ContentTypeYml` | `"yml"` | `YML` 格式（按 `YAML` 解析） |
| `gjson.ContentTypeToml` | `"toml"` | `TOML` 格式 |
| `gjson.ContentTypeProperties` | `"properties"` | `Properties` 格式 |

## 使用 `New*` 方法创建

`New`、`NewWithTag` 和 `NewWithOptions` 适用于从任意 Go 变量（如 `string`、`[]byte`、`map`、`slice`、`struct`）直接创建 `Json` 对象。当传入 `string` 或 `[]byte` 时，内部会自动识别并解析内容格式（支持自动去除 `UTF-8 BOM`）。

### 通过 `JSON` 数据创建

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	jsonContent := `{"name":"john", "score":"100"}`
	j := gjson.New(jsonContent)
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	// Output:
	// john
	// 100
}
```

### 通过 `XML` 数据创建

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	xmlContent := `<?xml version="1.0" encoding="UTF-8"?><doc><name>john</name><score>100</score></doc>`
	j := gjson.New(xmlContent)
	// Note that there's a root node in the XML content.
	fmt.Println(j.Get("doc.name"))
	fmt.Println(j.Get("doc.score"))

	// Output:
	// john
	// 100
}
```

### 通过 `Struct` 对象创建

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	type Me struct {
		Name  string `json:"name"`
		Score int    `json:"score"`
	}
	me := Me{
		Name:  "john",
		Score: 100,
	}
	j := gjson.New(me)
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	// Output:
	// john
	// 100
}
```

### 自定义 `Struct` 转换标签（`NewWithTag`）

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	type Me struct {
		Name  string `tag:"name"`
		Score int    `tag:"score"`
		Title string
	}
	me := Me{
		Name:  "john",
		Score: 100,
		Title: "engineer",
	}
	// The parameter tags specifies custom priority tags for struct conversion to map,
	// multiple tags joined with char ','.
	j := gjson.NewWithTag(me, "tag")
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))
	fmt.Println(j.Get("Title"))

	// Output:
	// john
	// 100
	// engineer
}
```

### 通过 `NewWithOptions` 带选项创建

使用 `NewWithOptions` 可以一次性组合 `Safe`、`Tags`、`Type`、`StrNumber` 等选项，例如在解析包含 64 位大整数的 `JSON` 时开启 `StrNumber: true` 防止精度丢失：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	jsonContent := `{"id":1492404095703580672, "name":"john"}`
	j := gjson.NewWithOptions(jsonContent, gjson.Options{
		Safe:      true,
		Type:      gjson.ContentTypeJSON,
		StrNumber: true,
	})
	fmt.Println(j.Get("id"))
	fmt.Println(j.Get("name"))

	// Output:
	// 1492404095703580672
	// john
}
```

## 使用 `Load*` 方法创建

`Load*` 系列方法会在解析失败时返回具体的 `error`，更适合配置文件加载和需要严格错误处理的场景。

- **按文件路径加载**：推荐使用 `LoadPath(path string, options Options) (*Json, error)`。
- **按字节内容加载**：所有内容加载函数（`LoadContent`、`LoadContentType`、`LoadWithOptions`、`LoadJson`、`LoadXml`、`LoadIni`、`LoadYaml`、`LoadToml`、`LoadProperties`）的参数 `data` 类型均为 `[]byte`，传入字符串时请使用 `[]byte(...)` 转换。

### 通过 `LoadPath` 从文件加载（推荐）

`LoadPath` 会通过 `gfile.Search` 搜索指定文件并读取内容创建 `Json` 对象。当 `options.Type` 为空时，会自动根据文件扩展名（如 `.json`、`.xml`、`.yaml`、`.toml`、`.ini`、`.properties`）确定解析格式；也可以在 `options.Type` 中显式指定格式。

1. 加载 `JSON` 文件（自动根据扩展名识别格式）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	// Assuming data1.json contains: {"name":"john", "score":"100"}
	j, err := gjson.LoadPath("data1.json", gjson.Options{
		Safe:      true,
		StrNumber: true,
	})
	if err != nil {
		panic(err)
	}
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))
}
```

2. 加载 `XML` 文件：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	// Assuming data1.xml contains: <doc><name>john</name><score>100</score></doc>
	j, err := gjson.LoadPath("data1.xml", gjson.Options{})
	if err != nil {
		panic(err)
	}
	fmt.Println(j.Get("doc.name"))
	fmt.Println(j.Get("doc.score"))
}
```

3. 加载 `Properties` 文件（显式指定或自动根据 `.properties` 扩展名识别）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	// Assuming data1.properties contains:
	// pr.name=john
	// pr.score=100
	j, err := gjson.LoadPath("data1.properties", gjson.Options{
		Type: gjson.ContentTypeProperties,
	})
	if err != nil {
		panic(err)
	}
	fmt.Println(j.Get("pr.name"))
	fmt.Println(j.Get("pr.score"))
}
```

:::warning `Load` 方法已废弃
`gjson.Load(path string, safe ...bool) (*Json, error)` 在源码中已标注为废弃（`Deprecated: use LoadPath instead.`），内部仅是调用 `LoadPath(path, Options{Safe: isSafe})` 的封装。新代码请统一改用 `gjson.LoadPath(path, gjson.Options{...})`。
:::

### 通过 `LoadContent` 自动识别内容格式创建

`LoadContent(data []byte, safe ...bool) (*Json, error)` 接收 `[]byte` 类型的原始数据，自动去除 `UTF-8 BOM` 并识别内容格式（支持 `JSON`、`XML`、`YAML`、`TOML`、`INI`、`Properties`），内部默认启用 `StrNumber: true`：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	jsonContent := []byte(`{"name":"john", "score":"100"}`)
	j, err := gjson.LoadContent(jsonContent)
	if err != nil {
		panic(err)
	}
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	// Output:
	// john
	// 100
}
```

### 通过 `LoadWithOptions` 按自定义选项加载内容

当内容格式明确，或需要精确控制 `Type`、`Safe`、`StrNumber` 等选项时，推荐使用 `LoadWithOptions(data []byte, options Options) (*Json, error)`，可避免自动格式探测的开销和歧义：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	yamlContent := []byte(`
base:
  name: john
  score: 100
`)
	j, err := gjson.LoadWithOptions(yamlContent, gjson.Options{
		Type: gjson.ContentTypeYaml,
		Safe: true,
	})
	if err != nil {
		panic(err)
	}
	fmt.Println(j.Get("base.name"))
	fmt.Println(j.Get("base.score"))

	// Output:
	// john
	// 100
}
```

### 通过 `LoadProperties` 及其他指定格式方法创建

对于已知格式的字节内容，还可以直接调用对应的专用加载函数：`LoadJson`、`LoadXml`、`LoadIni`、`LoadYaml`、`LoadToml`、`LoadProperties`（签名均为 `func LoadXxx(data []byte, safe ...bool) (*Json, error)`）。

以 `LoadProperties` 为例：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	propContent := []byte(`
pr.name = john
pr.score = 100
pr.sex = 0
`)
	j, err := gjson.LoadProperties(propContent)
	if err != nil {
		panic(err)
	}
	fmt.Println(j.Get("pr.name"))
	fmt.Println(j.Get("pr.score"))
	fmt.Println(j.Get("pr.sex"))

	// Output:
	// john
	// 100
	// 0
}
```
