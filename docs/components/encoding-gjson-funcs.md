---
title: "通用编解码-方法介绍"
url: "https://goframe.org/docs/components/encoding-gjson-funcs"
markdown_url: "https://goframe.org/docs/components/encoding-gjson-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码 / 通用编解码-gjson"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame 框架 encoding/gjson 模块的所有公开类型、常量、函数及 Json 对象方法，涵盖 Options 与 ContentType 定义、New*/Load* 对象创建（含 LoadPath、LoadWithOptions、LoadProperties 与已废弃的 Load）、JSON 标准编解码函数、JSON/XML/YAML/TOML/INI/Properties 格式转换、接口实现及层级查询修改方法。"
keywords: ["GoFrame", "GoFrame框架", "gjson", "Json对象", "方法介绍", "Options", "ContentType", "LoadPath", "LoadWithOptions", "LoadProperties", "LoadContent", "ToProperties", "ToJson", "ToYaml", "ToToml", "ToIni", "编解码", "并发安全"]
---

# 通用编解码-方法介绍

:::tip
以下为常用方法列表，更多接口定义及最新示例请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)
:::

## 核心类型与常量

### `ContentType` 与格式常量

- 说明：`ContentType` 是 `string` 的类型别名，用于指定 `gjson` 加载数据时使用的内容格式类型。
- 定义：

```go
type ContentType = string

const (
	ContentTypeJSON       ContentType = `json`
	ContentTypeJs         ContentType = `js`
	ContentTypeXML        ContentType = `xml`
	ContentTypeIni        ContentType = `ini`
	ContentTypeYaml       ContentType = `yaml`
	ContentTypeYml        ContentType = `yml`
	ContentTypeToml       ContentType = `toml`
	ContentTypeProperties ContentType = `properties`
)
```

### `Options`

- 说明：`Options` 用于在创建或加载 `Json` 对象时指定并发安全、结构体标签优先级、显式格式类型及数字解码选项。
- 定义：

```go
type Options struct {
	// Mark this object is for in concurrent-safe usage. This is especially for Json object creating.
	Safe bool

	// Custom priority tags for decoding, eg: "json,yaml,MyTag".
	// This is specially for struct parsing into Json object.
	Tags string

	// Type specifies the data content type, eg: json, xml, yaml, toml, ini, properties.
	Type ContentType

	// StrNumber causes the Decoder to unmarshal a number into an any as a string instead of as a float64.
	// This is specially for json content parsing into Json object.
	StrNumber bool
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `Safe` | `bool` | 是否启用并发安全（底层使用读写锁），默认为 `false`。 |
| `Tags` | `string` | 结构体转 `map` 时的优先标签列表，多个标签用 `,` 分隔（如 `"json,yaml,MyTag"`）。 |
| `Type` | `ContentType` | 显式指定数据内容格式（如 `ContentTypeJSON`、`ContentTypeYaml`、`ContentTypeProperties` 等）。 |
| `StrNumber` | `bool` | 解析 `JSON` 时启用 `decoder.UseNumber()`，将数字保留为字符串形式（`json.Number`）而非 `float64`，避免大整数精度丢失。 |

## 对象创建与加载

### `New`

- 说明：`New` 可以用任意类型的值 `data` 创建一个 `Json` 对象，但是由于层级数据访问的关系，`data` 应该是一个 `map`、`slice`、`struct` 或合法的编码内容字符串/字节切片，否则无法进行层级检索。
- 注意：`safe` 参数决定了 `Json` 对象是否是并发安全的，默认为 `false`。
- 格式：

```go
func New(data any, safe ...bool) *Json
```

- 示例：

```go
func ExampleNew() {
	jsonContent := `{"name":"john", "score":"100"}`
	j := gjson.New(jsonContent)
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	// Output:
	// john
	// 100
}
```

### `NewWithTag`

- 说明：`NewWithTag` 可以用任意类型的值 `data` 创建一个 `Json` 对象，并指定结构体转换到 `map` 时的标签名优先级。
- 注意：`tags` 参数指定了结构体转换到 `map` 的标签名优先级，多个标签用 `,` 分隔；`safe` 参数决定了 `Json` 对象是否是并发安全的，默认为 `false`。
- 格式：

```go
func NewWithTag(data any, tags string, safe ...bool) *Json
```

- 示例：

```go
func ExampleNewWithTag() {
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
	j := gjson.NewWithTag(me, "tag", true)
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))
	fmt.Println(j.Get("Title"))

	// Output:
	// john
	// 100
	// engineer
}
```

### `NewWithOptions`

- 说明：`NewWithOptions` 通过自定义 `Options` 配置从任意类型的值 `data` 创建一个 `Json` 对象。当传入 `[]byte` 或 `string` 时支持自动去除 `UTF-8 BOM`。
- 格式：

```go
func NewWithOptions(data any, options Options) *Json
```

- 示例：

```go
func ExampleNewWithOptions() {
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

	j := gjson.NewWithOptions(me, gjson.Options{
		Tags: "tag",
	})
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))
	fmt.Println(j.Get("Title"))

	// Output:
	// john
	// 100
	// engineer
}
```

```go
func ExampleNewWithOptions_UTF8BOM() {
	jsonContent := `{"name":"john", "score":"100"}`

	content := make([]byte, 3, len(jsonContent)+3)
	content[0] = 0xEF
	content[1] = 0xBB
	content[2] = 0xBF
	content = append(content, jsonContent...)

	j := gjson.NewWithOptions(content, gjson.Options{
		Tags: "tag",
	})
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	// Output:
	// john
	// 100
}
```

### `LoadPath`

- 说明：`LoadPath` 通过 `gfile.Search` 查找并读取指定文件路径 `path` 的内容，根据 `options` 创建并返回一个 `Json` 对象。若 `options.Type` 为空，则自动根据文件扩展名确定内容格式（支持 `JSON`、`XML`、`YAML/YML`、`TOML`、`INI`、`Properties`）。
- 格式：

```go
func LoadPath(path string, options Options) (*Json, error)
```

- 示例：

```go
func ExampleLoadPath() {
	jsonFilePath := gtest.DataPath("json", "data1.json")
	j, err := gjson.LoadPath(jsonFilePath, gjson.Options{
		Safe:      true,
		StrNumber: true,
	})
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

### `Load`（已废弃）

:::warning 已废弃（Deprecated）
`Load` 在源码中已标注为废弃（`Deprecated: use LoadPath instead.`），请改用 `LoadPath(path, gjson.Options{...})`。
:::

- 说明：`Load` 从指定的文件 `path` 中加载内容，并根据其内容创建一个 `Json` 对象。内部实现为 `LoadPath(path, Options{Safe: isSafe})`。
- 格式：

```go
// Deprecated: use LoadPath instead.
func Load(path string, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoad() {
	jsonFilePath := gtest.DataPath("json", "data1.json")
	j, _ := gjson.Load(jsonFilePath)
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	notExistFilePath := gtest.DataPath("json", "data2.json")
	j2, _ := gjson.Load(notExistFilePath)
	fmt.Println(j2.Get("name"))

	// Output:
	// john
	// 100
}
```

### `LoadWithOptions`

- 说明：`LoadWithOptions` 根据给定的字节内容 `data` 和 `options` 配置创建一个 `Json` 对象。当 `options.Type` 为空时会自动识别内容格式；当显式指定 `options.Type` 时则直接按该格式解析（支持 `JSON`、`XML`、`YAML/YML`、`TOML`、`INI`、`Properties`）。
- 格式：

```go
func LoadWithOptions(data []byte, options Options) (*Json, error)
```

- 示例：

```go
func ExampleLoadWithOptions() {
	jsonContent := []byte(`{"id":1492404095703580672, "name":"john"}`)
	j, err := gjson.LoadWithOptions(jsonContent, gjson.Options{
		Type:      gjson.ContentTypeJSON,
		Safe:      true,
		StrNumber: true,
	})
	if err != nil {
		panic(err)
	}
	fmt.Println(j.Get("id"))
	fmt.Println(j.Get("name"))

	// Output:
	// 1492404095703580672
	// john
}
```

### `LoadJson`

- 说明：`LoadJson` 用给定的 `JSON` 格式字节内容创建一个 `Json` 对象。
- 格式：

```go
func LoadJson(data []byte, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoadJson() {
	jsonContent := []byte(`{"name":"john", "score":"100"}`)
	j, _ := gjson.LoadJson(jsonContent)
	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	// Output:
	// john
	// 100
}
```

### `LoadXml`

- 说明：`LoadXml` 用给定的 `XML` 格式字节内容创建一个 `Json` 对象。
- 格式：

```go
func LoadXml(data []byte, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoadXml() {
	xmlContent := []byte(`<?xml version="1.0" encoding="UTF-8"?>
	<base>
		<name>john</name>
		<score>100</score>
	</base>`)
	j, _ := gjson.LoadXml(xmlContent)
	fmt.Println(j.Get("base.name"))
	fmt.Println(j.Get("base.score"))

	// Output:
	// john
	// 100
}
```

### `LoadIni`

- 说明：`LoadIni` 用给定的 `INI` 格式字节内容创建一个 `Json` 对象。
- 格式：

```go
func LoadIni(data []byte, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoadIni() {
	iniContent := []byte(`
	[base]
	name = john
	score = 100
	`)
	j, _ := gjson.LoadIni(iniContent)
	fmt.Println(j.Get("base.name"))
	fmt.Println(j.Get("base.score"))

	// Output:
	// john
	// 100
}
```

### `LoadYaml`

- 说明：`LoadYaml` 用给定的 `YAML` 格式字节内容创建一个 `Json` 对象。
- 格式：

```go
func LoadYaml(data []byte, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoadYaml() {
	yamlContent := []byte(`base:
  name: john
  score: 100`)

	j, _ := gjson.LoadYaml(yamlContent)
	fmt.Println(j.Get("base.name"))
	fmt.Println(j.Get("base.score"))

	// Output:
	// john
	// 100
}
```

### `LoadToml`

- 说明：`LoadToml` 用给定的 `TOML` 格式字节内容创建一个 `Json` 对象。
- 格式：

```go
func LoadToml(data []byte, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoadToml() {
	tomlContent := []byte(`[base]
  name = "john"
  score = 100`)

	j, _ := gjson.LoadToml(tomlContent)
	fmt.Println(j.Get("base.name"))
	fmt.Println(j.Get("base.score"))

	// Output:
	// john
	// 100
}
```

### `LoadProperties`

- 说明：`LoadProperties` 用给定的 `Properties` 格式字节内容创建一个 `Json` 对象。
- 格式：

```go
func LoadProperties(data []byte, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoadProperties() {
	propContent := []byte(`
pr.name = john
pr.score = 100
pr.sex = 0
`)
	j, _ := gjson.LoadProperties(propContent)
	fmt.Println(j.Get("pr.name"))
	fmt.Println(j.Get("pr.score"))
	fmt.Println(j.Get("pr.sex"))

	// Output:
	// john
	// 100
	// 0
}
```

### `LoadContent`

- 说明：`LoadContent` 根据给定的字节内容创建一个 `Json` 对象，内部自动去除 `UTF-8 BOM` 并识别数据类型，支持的内容类型包括：`JSON`、`XML`、`INI`、`YAML`、`TOML` 和 `Properties`。内部调用 `LoadContentType("", data, safe...)`（默认启用 `StrNumber: true`）。
- 格式：

```go
func LoadContent(data []byte, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoadContent() {
	jsonContent := []byte(`{"name":"john", "score":"100"}`)

	j, _ := gjson.LoadContent(jsonContent)

	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	// Output:
	// john
	// 100
}
```

```go
func ExampleLoadContent_UTF8BOM() {
	jsonContent := `{"name":"john", "score":"100"}`

	content := make([]byte, 3, len(jsonContent)+3)
	content[0] = 0xEF
	content[1] = 0xBB
	content[2] = 0xBF
	content = append(content, jsonContent...)

	j, _ := gjson.LoadContent(content)

	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))

	// Output:
	// john
	// 100
}
```

```go
func ExampleLoadContent_Xml() {
	xmlContent := []byte(`<?xml version="1.0" encoding="UTF-8"?>
	<base>
		<name>john</name>
		<score>100</score>
	</base>`)

	x, _ := gjson.LoadContent(xmlContent)

	fmt.Println(x.Get("base.name"))
	fmt.Println(x.Get("base.score"))

	// Output:
	// john
	// 100
}
```

```go
func ExampleLoadContent_Properties() {
	propContent := []byte("pr.name = john\npr.score = 100\n")

	p, _ := gjson.LoadContent(propContent)

	fmt.Println(p.Get("pr.name"))
	fmt.Println(p.Get("pr.score"))

	// Output:
	// john
	// 100
}
```

### `LoadContentType`

- 说明：`LoadContentType` 根据给定的类型 `dataType` 和字节内容 `data` 创建一个 `Json` 对象，支持的内容类型包括：`JSON`（含 `js`）、`XML`、`INI`、`YAML`（含 `yml`）、`TOML` 和 `Properties`。当 `dataType` 为空字符串时会自动识别内容格式；内部默认启用 `StrNumber: true`。
- 格式：

```go
func LoadContentType(dataType ContentType, data []byte, safe ...bool) (*Json, error)
```

- 示例：

```go
func ExampleLoadContentType() {
	jsonContent := []byte(`{"name":"john", "score":"100"}`)
	xmlContent := []byte(`<?xml version="1.0" encoding="UTF-8"?>
	<base>
		<name>john</name>
		<score>100</score>
	</base>`)
	propContent := []byte("pr.name = john\npr.score = 100\n")

	j, _ := gjson.LoadContentType(gjson.ContentTypeJSON, jsonContent)
	x, _ := gjson.LoadContentType(gjson.ContentTypeXML, xmlContent)
	p, _ := gjson.LoadContentType(gjson.ContentTypeProperties, propContent)
	j1, _ := gjson.LoadContentType(gjson.ContentTypeJSON, []byte(""))

	fmt.Println(j.Get("name"))
	fmt.Println(j.Get("score"))
	fmt.Println(x.Get("base.name"))
	fmt.Println(x.Get("base.score"))
	fmt.Println(p.Get("pr.name"))
	fmt.Println(j1.Get(""))

	// Output:
	// john
	// 100
	// john
	// 100
	// john
}
```

### `IsValidDataType`

- 说明：`IsValidDataType` 检查给定的 `dataType`（支持带前导点 `.`，如 `".json"`、`".properties"`）是否为支持加载的有效数据格式类型。
- 格式：

```go
func IsValidDataType(dataType ContentType) bool
```

- 示例：

```go
func ExampleIsValidDataType() {
	fmt.Println(gjson.IsValidDataType("json"))
	fmt.Println(gjson.IsValidDataType("yml"))
	fmt.Println(gjson.IsValidDataType("js"))
	fmt.Println(gjson.IsValidDataType("mp4"))
	fmt.Println(gjson.IsValidDataType("xsl"))
	fmt.Println(gjson.IsValidDataType("txt"))
	fmt.Println(gjson.IsValidDataType(""))
	fmt.Println(gjson.IsValidDataType(".json"))
	fmt.Println(gjson.IsValidDataType(".properties"))

	// Output:
	// true
	// true
	// true
	// false
	// false
	// false
	// false
	// true
	// true
}
```

## JSON 标准编解码工具函数

### `Valid`

- 说明：`Valid` 检查 `data` 是否为有效的 `JSON` 数据。参数 `data` 指定 `JSON` 格式数据，可以是 `[]byte` 或 `string` 类型。
- 格式：

```go
func Valid(data any) bool
```

- 示例：

```go
func ExampleValid() {
	data1 := []byte(`{"n":123456789, "m":{"k":"v"}, "a":[1,2,3]}`)
	data2 := []byte(`{"n":123456789, "m":{"k":"v"}, "a":[1,2,3]`)
	fmt.Println(gjson.Valid(data1))
	fmt.Println(gjson.Valid(data2))

	// Output:
	// true
	// false
}
```

### `Marshal`

- 说明：`Marshal` 是 `Encode` 的别名，用于贴合标准库 `json.Marshal` 的使用习惯。
- 格式：

```go
func Marshal(v any) (marshaledBytes []byte, err error)
```

- 示例：

```go
func ExampleMarshal() {
	data := map[string]any{
		"name":  "john",
		"score": 100,
	}

	jsonData, _ := gjson.Marshal(data)
	fmt.Println(string(jsonData))

	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "Guo Qiang",
		Age:  18,
	}

	infoData, _ := gjson.Marshal(info)
	fmt.Println(string(infoData))

	// Output:
	// {"name":"john","score":100}
	// {"Name":"Guo Qiang","Age":18}
}
```

### `MarshalIndent`

- 说明：`MarshalIndent` 是 `json.MarshalIndent` 的别名。
- 格式：

```go
func MarshalIndent(v any, prefix, indent string) (marshaledBytes []byte, err error)
```

- 示例：

```go
func ExampleMarshalIndent() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	infoData, _ := gjson.MarshalIndent(info, "", "\t")
	fmt.Println(string(infoData))

	// Output:
	// {
	//	"Name": "John",
	//	"Age": 18
	// }
}
```

### `Unmarshal`

- 说明：`Unmarshal` 是 `DecodeTo` 的别名，用于贴合标准库 `json.Unmarshal` 的使用习惯。
- 格式：

```go
func Unmarshal(data []byte, v any) (err error)
```

- 示例：

```go
func ExampleUnmarshal() {
	type BaseInfo struct {
		Name  string
		Score int
	}

	var info BaseInfo

	jsonContent := `{"name":"john","score":100}`
	_ = gjson.Unmarshal([]byte(jsonContent), &info)
	fmt.Printf("%+v", info)

	// Output:
	// {Name:john Score:100}
}
```

### `Encode`

- 说明：`Encode` 将任意类型 `value` 序列化为 `JSON` 格式的 `[]byte`。
- 格式：

```go
func Encode(value any) ([]byte, error)
```

- 示例：

```go
func ExampleEncode() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	infoData, _ := gjson.Encode(info)
	fmt.Println(string(infoData))

	// Output:
	// {"Name":"John","Age":18}
}
```

### `MustEncode`

- 说明：`MustEncode` 执行 `Encode` 操作，如果发生任何错误则会 `panic`。
- 格式：

```go
func MustEncode(value any) []byte
```

- 示例：

```go
func ExampleMustEncode() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	infoData := gjson.MustEncode(info)
	fmt.Println(string(infoData))

	// Output:
	// {"Name":"John","Age":18}
}
```

### `EncodeString`

- 说明：`EncodeString` 将任意类型 `value` 序列化为 `JSON` 格式的 `string`。
- 格式：

```go
func EncodeString(value any) (string, error)
```

- 示例：

```go
func ExampleEncodeString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	infoData, _ := gjson.EncodeString(info)
	fmt.Println(infoData)

	// Output:
	// {"Name":"John","Age":18}
}
```

### `MustEncodeString`

- 说明：`MustEncodeString` 将任意类型 `value` 序列化为 `JSON` 格式的 `string`，如果发生任何错误则会 `panic`。
- 格式：

```go
func MustEncodeString(value any) string
```

- 示例：

```go
func ExampleMustEncodeString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	infoData := gjson.MustEncodeString(info)
	fmt.Println(infoData)

	// Output:
	// {"Name":"John","Age":18}
}
```

### `Decode`

- 说明：`Decode` 将 `JSON` 格式的内容 `data` 解码为 `any`。参数 `data` 可以是 `[]byte` 或 `string`。
- 格式：

```go
func Decode(data any, options ...Options) (any, error)
```

- 示例：

```go
func ExampleDecode() {
	jsonContent := `{"name":"john","score":100}`
	info, _ := gjson.Decode([]byte(jsonContent))
	fmt.Println(info)

	// Output:
	// map[name:john score:100]
}
```

### `DecodeTo`

- 说明：`DecodeTo` 将 `JSON` 格式的数据 `data` 解码到指定的 Go 变量 `v` 中。参数 `data` 可以是 `[]byte` 或 `string`，参数 `v` 必须是指针类型。
- 格式：

```go
func DecodeTo(data any, v any, options ...Options) (err error)
```

- 示例：

```go
func ExampleDecodeTo() {
	type BaseInfo struct {
		Name  string
		Score int
	}

	var info BaseInfo

	jsonContent := `{"name":"john","score":100}`
	_ = gjson.DecodeTo([]byte(jsonContent), &info)
	fmt.Printf("%+v", info)

	// Output:
	// {Name:john Score:100}
}
```

### `DecodeToJson`

- 说明：`DecodeToJson` 将 `JSON` 格式的数据 `data` 解码为 `*Json` 对象。参数 `data` 可以是 `[]byte` 或 `string`。
- 格式：

```go
func DecodeToJson(data any, options ...Options) (*Json, error)
```

- 示例：

```go
func ExampleDecodeToJson() {
	jsonContent := `{"name":"john","score":100}`
	j, _ := gjson.DecodeToJson([]byte(jsonContent))
	fmt.Println(j.Map())

	// Output:
	// map[name:john score:100]
}
```

## `Json` 对象配置

### `SetSplitChar`

- 说明：`SetSplitChar` 设置数据层级访问的分隔符，默认为 `.`。
- 格式：

```go
func (j *Json) SetSplitChar(char byte)
```

- 示例：

```go
func ExampleJson_SetSplitChar() {
	data := `{
		"users" : {
			"count" : 2,
			"list"  : [
				{"name" : "Ming", "score" : 60},
				{"name" : "John", "score" : 99.5}
			]
		}
	}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		j.SetSplitChar('#')
		fmt.Println("John Score:", j.Get("users#list#1#score").Float32())
	}
	// Output:
	// John Score: 99.5
}
```

### `SetViolenceCheck`

- 说明：`SetViolenceCheck` 启用或禁用数据层级访问的冲突检测（暴力检查），用于处理键名本身包含层级分隔符的情况，默认为 `false`。
- 格式：

```go
func (j *Json) SetViolenceCheck(enabled bool)
```

- 示例：

```go
func ExampleJson_SetViolenceCheck() {
	data := `{
		"users" : {
			"count" : 100
		},
		"users.count" : 101
	}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		fmt.Println(err)
	} else {
		j.SetViolenceCheck(false)
		fmt.Println("Users Count:", j.Get("users.count"))
		j.SetViolenceCheck(true)
		fmt.Println("Users Count:", j.Get("users.count"))
	}
	// Output:
	// Users Count: 100
	// Users Count: 101
}
```

## 数据格式转换

### `ToJson`

- 说明：`ToJson` 返回类型为 `[]byte` 的 `JSON` 内容。
- 格式：

```go
func (j *Json) ToJson() ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToJson() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonBytes, _ := j.ToJson()
	fmt.Println(string(jsonBytes))

	// Output:
	// {"Age":18,"Name":"John"}
}
```

### `ToJsonString`

- 说明：`ToJsonString` 返回类型为 `string` 的 `JSON` 内容。
- 格式：

```go
func (j *Json) ToJsonString() (string, error)
```

- 示例：

```go
func ExampleJson_ToJsonString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonStr, _ := j.ToJsonString()
	fmt.Println(jsonStr)

	// Output:
	// {"Age":18,"Name":"John"}
}
```

### `ToJsonIndent`

- 说明：`ToJsonIndent` 返回类型为 `[]byte` 的带缩进格式的 `JSON` 内容。
- 格式：

```go
func (j *Json) ToJsonIndent() ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToJsonIndent() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonBytes, _ := j.ToJsonIndent()
	fmt.Println(string(jsonBytes))

	// Output:
	// {
	//	"Age": 18,
	//	"Name": "John"
	// }
}
```

### `ToJsonIndentString`

- 说明：`ToJsonIndentString` 返回类型为 `string` 的带缩进格式的 `JSON` 内容。
- 格式：

```go
func (j *Json) ToJsonIndentString() (string, error)
```

- 示例：

```go
func ExampleJson_ToJsonIndentString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonStr, _ := j.ToJsonIndentString()
	fmt.Println(jsonStr)

	// Output:
	// {
	//	"Age": 18,
	//	"Name": "John"
	// }
}
```

### `MustToJson`

- 说明：`MustToJson` 返回类型为 `[]byte` 的 `JSON` 内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToJson() []byte
```

- 示例：

```go
func ExampleJson_MustToJson() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonBytes := j.MustToJson()
	fmt.Println(string(jsonBytes))

	// Output:
	// {"Age":18,"Name":"John"}
}
```

### `MustToJsonString`

- 说明：`MustToJsonString` 返回类型为 `string` 的 `JSON` 内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToJsonString() string
```

- 示例：

```go
func ExampleJson_MustToJsonString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonStr := j.MustToJsonString()
	fmt.Println(jsonStr)

	// Output:
	// {"Age":18,"Name":"John"}
}
```

### `MustToJsonIndent`

- 说明：`MustToJsonIndent` 返回类型为 `[]byte` 的带缩进格式的 `JSON` 内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToJsonIndent() []byte
```

- 示例：

```go
func ExampleJson_MustToJsonIndent() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonBytes := j.MustToJsonIndent()
	fmt.Println(string(jsonBytes))

	// Output:
	// {
	//	"Age": 18,
	//	"Name": "John"
	// }
}
```

### `MustToJsonIndentString`

- 说明：`MustToJsonIndentString` 返回类型为 `string` 的带缩进格式的 `JSON` 内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToJsonIndentString() string
```

- 示例：

```go
func ExampleJson_MustToJsonIndentString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonStr := j.MustToJsonIndentString()
	fmt.Println(jsonStr)

	// Output:
	// {
	//	"Age": 18,
	//	"Name": "John"
	// }
}
```

### `ToXml`

- 说明：`ToXml` 返回类型为 `[]byte` 的 `XML` 格式内容，可通过可选参数 `rootTag` 自定义根节点标签名。
- 格式：

```go
func (j *Json) ToXml(rootTag ...string) ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToXml() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	xmlBytes, _ := j.ToXml()
	fmt.Println(string(xmlBytes))

	// Output:
	// <doc><Age>18</Age><Name>John</Name></doc>
}
```

### `ToXmlString`

- 说明：`ToXmlString` 返回类型为 `string` 的 `XML` 格式内容。
- 格式：

```go
func (j *Json) ToXmlString(rootTag ...string) (string, error)
```

- 示例：

```go
func ExampleJson_ToXmlString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	xmlStr, _ := j.ToXmlString()
	fmt.Println(xmlStr)

	// Output:
	// <doc><Age>18</Age><Name>John</Name></doc>
}
```

### `ToXmlIndent`

- 说明：`ToXmlIndent` 返回类型为 `[]byte` 的带缩进格式的 `XML` 内容。
- 格式：

```go
func (j *Json) ToXmlIndent(rootTag ...string) ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToXmlIndent() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	xmlBytes, _ := j.ToXmlIndent()
	fmt.Println(string(xmlBytes))

	// Output:
	// <doc>
	//	<Age>18</Age>
	//	<Name>John</Name>
	// </doc>
}
```

### `ToXmlIndentString`

- 说明：`ToXmlIndentString` 返回类型为 `string` 的带缩进格式的 `XML` 内容。
- 格式：

```go
func (j *Json) ToXmlIndentString(rootTag ...string) (string, error)
```

- 示例：

```go
func ExampleJson_ToXmlIndentString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	xmlStr, _ := j.ToXmlIndentString()
	fmt.Println(xmlStr)

	// Output:
	// <doc>
	//	<Age>18</Age>
	//	<Name>John</Name>
	// </doc>
}
```

### `MustToXml`

- 说明：`MustToXml` 返回类型为 `[]byte` 的 `XML` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToXml(rootTag ...string) []byte
```

- 示例：

```go
func ExampleJson_MustToXml() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	xmlBytes := j.MustToXml()
	fmt.Println(string(xmlBytes))

	// Output:
	// <doc><Age>18</Age><Name>John</Name></doc>
}
```

### `MustToXmlString`

- 说明：`MustToXmlString` 返回类型为 `string` 的 `XML` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToXmlString(rootTag ...string) string
```

- 示例：

```go
func ExampleJson_MustToXmlString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	xmlStr := j.MustToXmlString()
	fmt.Println(xmlStr)

	// Output:
	// <doc><Age>18</Age><Name>John</Name></doc>
}
```

### `MustToXmlIndent`

- 说明：`MustToXmlIndent` 返回类型为 `[]byte` 的带缩进格式的 `XML` 内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToXmlIndent(rootTag ...string) []byte
```

- 示例：

```go
func ExampleJson_MustToXmlIndent() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	xmlBytes := j.MustToXmlIndent()
	fmt.Println(string(xmlBytes))

	// Output:
	// <doc>
	//	<Age>18</Age>
	//	<Name>John</Name>
	// </doc>
}
```

### `MustToXmlIndentString`

- 说明：`MustToXmlIndentString` 返回类型为 `string` 的带缩进格式的 `XML` 内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToXmlIndentString(rootTag ...string) string
```

- 示例：

```go
func ExampleJson_MustToXmlIndentString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	xmlStr := j.MustToXmlIndentString()
	fmt.Println(xmlStr)

	// Output:
	// <doc>
	//	<Age>18</Age>
	//	<Name>John</Name>
	// </doc>
}
```

### `ToYaml`

- 说明：`ToYaml` 返回类型为 `[]byte` 的 `YAML` 格式内容。
- 格式：

```go
func (j *Json) ToYaml() ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToYaml() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	yamlBytes, _ := j.ToYaml()
	fmt.Println(string(yamlBytes))

	// Output:
	// Age: 18
	// Name: John
}
```

### `ToYamlIndent`

- 说明：`ToYamlIndent` 返回类型为 `[]byte` 的带指定前缀缩进的 `YAML` 内容。
- 格式：

```go
func (j *Json) ToYamlIndent(indent string) ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToYamlIndent() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	yamlBytes, _ := j.ToYamlIndent("  ")
	fmt.Println(string(yamlBytes))

	// Output:
	//   Age: 18
	//   Name: John
}
```

### `ToYamlString`

- 说明：`ToYamlString` 返回类型为 `string` 的 `YAML` 格式内容。
- 格式：

```go
func (j *Json) ToYamlString() (string, error)
```

- 示例：

```go
func ExampleJson_ToYamlString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	yamlStr, _ := j.ToYamlString()
	fmt.Println(yamlStr)

	// Output:
	// Age: 18
	// Name: John
}
```

### `MustToYaml`

- 说明：`MustToYaml` 返回类型为 `[]byte` 的 `YAML` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToYaml() []byte
```

- 示例：

```go
func ExampleJson_MustToYaml() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	yamlBytes := j.MustToYaml()
	fmt.Println(string(yamlBytes))

	// Output:
	// Age: 18
	// Name: John
}
```

### `MustToYamlString`

- 说明：`MustToYamlString` 返回类型为 `string` 的 `YAML` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToYamlString() string
```

- 示例：

```go
func ExampleJson_MustToYamlString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	yamlStr := j.MustToYamlString()
	fmt.Println(yamlStr)

	// Output:
	// Age: 18
	// Name: John
}
```

### `ToToml`

- 说明：`ToToml` 返回类型为 `[]byte` 的 `TOML` 格式内容。
- 格式：

```go
func (j *Json) ToToml() ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToToml() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	tomlBytes, _ := j.ToToml()
	fmt.Println(string(tomlBytes))

	// Output:
	// Age = 18
	// Name = "John"
}
```

### `ToTomlString`

- 说明：`ToTomlString` 返回类型为 `string` 的 `TOML` 格式内容。
- 格式：

```go
func (j *Json) ToTomlString() (string, error)
```

- 示例：

```go
func ExampleJson_ToTomlString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	tomlStr, _ := j.ToTomlString()
	fmt.Println(tomlStr)

	// Output:
	// Age = 18
	// Name = "John"
}
```

### `MustToToml`

- 说明：`MustToToml` 返回类型为 `[]byte` 的 `TOML` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToToml() []byte
```

- 示例：

```go
func ExampleJson_MustToToml() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	tomlBytes := j.MustToToml()
	fmt.Println(string(tomlBytes))

	// Output:
	// Age = 18
	// Name = "John"
}
```

### `MustToTomlString`

- 说明：`MustToTomlString` 返回类型为 `string` 的 `TOML` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToTomlString() string
```

- 示例：

```go
func ExampleJson_MustToTomlString() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	tomlStr := j.MustToTomlString()
	fmt.Println(tomlStr)

	// Output:
	// Age = 18
	// Name = "John"
}
```

### `ToIni`

- 说明：`ToIni` 返回类型为 `[]byte` 的 `INI` 格式内容。
- 格式：

```go
func (j *Json) ToIni() ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToIni() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	iniBytes, _ := j.ToIni()
	fmt.Println(string(iniBytes))

	// May Output:
	// Name=John
	// Age=18
}
```

### `ToIniString`

- 说明：`ToIniString` 返回类型为 `string` 的 `INI` 格式内容。
- 格式：

```go
func (j *Json) ToIniString() (string, error)
```

- 示例：

```go
func ExampleJson_ToIniString() {
	type BaseInfo struct {
		Name string
	}

	info := BaseInfo{
		Name: "John",
	}

	j := gjson.New(info)
	iniStr, _ := j.ToIniString()
	fmt.Println(iniStr)

	// Output:
	// Name=John
}
```

### `MustToIni`

- 说明：`MustToIni` 返回类型为 `[]byte` 的 `INI` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToIni() []byte
```

- 示例：

```go
func ExampleJson_MustToIni() {
	type BaseInfo struct {
		Name string
	}

	info := BaseInfo{
		Name: "John",
	}

	j := gjson.New(info)
	iniBytes := j.MustToIni()
	fmt.Println(string(iniBytes))

	// Output:
	// Name=John
}
```

### `MustToIniString`

- 说明：`MustToIniString` 返回类型为 `string` 的 `INI` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToIniString() string
```

- 示例：

```go
func ExampleJson_MustToIniString() {
	type BaseInfo struct {
		Name string
	}

	info := BaseInfo{
		Name: "John",
	}

	j := gjson.New(info)
	iniStr := j.MustToIniString()
	fmt.Println(iniStr)

	// Output:
	// Name=John
}
```

### `ToProperties`

- 说明：`ToProperties` 返回类型为 `[]byte` 的 `Properties` 格式内容（键名展平为小写并按字典序排序）。
- 格式：

```go
func (j *Json) ToProperties() ([]byte, error)
```

- 示例：

```go
func ExampleJson_ToProperties() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	propBytes, _ := j.ToProperties()
	fmt.Println(string(propBytes))

	// Output:
	// age = 18
	// name = John
}
```

### `ToPropertiesString`

- 说明：`ToPropertiesString` 返回类型为 `string` 的 `Properties` 格式内容。
- 格式：

```go
func (j *Json) ToPropertiesString() (string, error)
```

- 示例：

```go
func ExampleJson_ToPropertiesString() {
	type BaseInfo struct {
		Name string
	}

	info := BaseInfo{
		Name: "John",
	}

	j := gjson.New(info)
	propStr, _ := j.ToPropertiesString()
	fmt.Println(propStr)

	// Output:
	// name = John
}
```

### `MustToProperties`

- 说明：`MustToProperties` 返回类型为 `[]byte` 的 `Properties` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToProperties() []byte
```

- 示例：

```go
func ExampleJson_MustToProperties() {
	type BaseInfo struct {
		Name string
	}

	info := BaseInfo{
		Name: "John",
	}

	j := gjson.New(info)
	propBytes := j.MustToProperties()
	fmt.Println(string(propBytes))

	// Output:
	// name = John
}
```

### `MustToPropertiesString`

- 说明：`MustToPropertiesString` 返回类型为 `string` 的 `Properties` 格式内容，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustToPropertiesString() string
```

- 示例：

```go
func ExampleJson_MustToPropertiesString() {
	type BaseInfo struct {
		Name string
	}

	info := BaseInfo{
		Name: "John",
	}

	j := gjson.New(info)
	propStr := j.MustToPropertiesString()
	fmt.Println(propStr)

	// Output:
	// name = John
}
```

## 标准接口实现

### `MarshalJSON`

- 说明：`MarshalJSON` 实现了标准库 `json.Marshaler` 接口。
- 格式：

```go
func (j Json) MarshalJSON() ([]byte, error)
```

- 示例：

```go
func ExampleJson_MarshalJSON() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	jsonBytes, _ := j.MarshalJSON()
	fmt.Println(string(jsonBytes))

	// Output:
	// {"Age":18,"Name":"John"}
}
```

### `UnmarshalJSON`

- 说明：`UnmarshalJSON` 实现了标准库 `json.Unmarshaler` 接口（内部启用 `StrNumber: true`）。
- 格式：

```go
func (j *Json) UnmarshalJSON(b []byte) error
```

- 示例：

```go
func ExampleJson_UnmarshalJSON() {
	jsonStr := `{"Age":18,"Name":"John"}`

	j := gjson.New("")
	_ = j.UnmarshalJSON([]byte(jsonStr))
	fmt.Println(j.Map())

	// Output:
	// map[Age:18 Name:John]
}
```

### `UnmarshalValue`

- 说明：`UnmarshalValue` 实现了 `GoFrame` 的自定义类型赋值接口，可将任意类型的值（包括 `YAML`、`XML`、`JSON` 等字节内容）解析并写入当前 `Json` 对象。
- 格式：

```go
func (j *Json) UnmarshalValue(value any) error
```

- 示例：

```go
func ExampleJson_UnmarshalValue_Yaml() {
	yamlContent := `base:
  name: john
  score: 100`

	j := gjson.New("")
	_ = j.UnmarshalValue([]byte(yamlContent))
	fmt.Println(j.Var().String())

	// Output:
	// {"base":{"name":"john","score":100}}
}
```

```go
func ExampleJson_UnmarshalValue_Xml() {
	xmlStr := `<?xml version="1.0" encoding="UTF-8"?><doc><name>john</name><score>100</score></doc>`

	j := gjson.New("")
	_ = j.UnmarshalValue([]byte(xmlStr))
	fmt.Println(j.Var().String())

	// Output:
	// {"doc":{"name":"john","score":"100"}}
}
```

### `MapStrAny`

- 说明：`MapStrAny` 实现了 `MapStrAny()` 接口，将当前 `Json` 对象转为 `map[string]any`（若 `j == nil` 则返回 `nil`）。
- 格式：

```go
func (j *Json) MapStrAny() map[string]any
```

- 示例：

```go
func ExampleJson_MapStrAny() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	fmt.Println(j.MapStrAny())

	// Output:
	// map[Age:18 Name:John]
}
```

### `Interfaces`

- 说明：`Interfaces` 实现了 `Interfaces()` 接口，将当前 `Json` 对象转为 `[]any`（若 `j == nil` 则返回 `nil`）。
- 格式：

```go
func (j *Json) Interfaces() []any
```

- 示例：

```go
func ExampleJson_Interfaces() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	infoList := []BaseInfo{
		{
			Name: "John",
			Age:  18,
		},
		{
			Name: "Tom",
			Age:  20,
		},
	}

	j := gjson.New(infoList)
	fmt.Println(j.Interfaces())

	// Output:
	// [{John 18} {Tom 20}]
}
```

### `String`

- 说明：`String` 实现了 `fmt.Stringer` 接口，返回当前 `Json` 对象的 `JSON` 字符串表示。当 `j.IsNil()` 为 `true` 时返回空字符串 `""`，否则返回 `j.MustToJsonString()`。
- 格式：

```go
func (j *Json) String() string
```

- 示例：

```go
func ExampleJson_String() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	j := gjson.New(BaseInfo{
		Name: "John",
		Age:  18,
	})
	fmt.Println(j.String())

	var nilJ *gjson.Json
	fmt.Printf("%q\n", nilJ.String())

	// Output:
	// {"Age":18,"Name":"John"}
	// ""
}
```

## 数据查询、修改与调试

### `Interface`

- 说明：`Interface` 返回 `Json` 对象的底层值。
- 格式：

```go
func (j *Json) Interface() any
```

- 示例：

```go
func ExampleJson_Interface() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	fmt.Println(j.Interface())

	var nilJ *gjson.Json = nil
	fmt.Println(nilJ.Interface())

	// Output:
	// map[Age:18 Name:John]
	// <nil>
}
```

### `Var`

- 说明：`Var` 返回类型为 `*gvar.Var` 的 `Json` 对象值。
- 格式：

```go
func (j *Json) Var() *gvar.Var
```

- 示例：

```go
func ExampleJson_Var() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	fmt.Println(j.Var().String())
	fmt.Println(j.Var().Map())

	// Output:
	// {"Age":18,"Name":"John"}
	// map[Age:18 Name:John]
}
```

### `IsNil`

- 说明：`IsNil` 检查 `Json` 对象本身或其底层指向的值是否为 `nil`。
- 格式：

```go
func (j *Json) IsNil() bool
```

- 示例：

```go
func ExampleJson_IsNil() {
	data1 := []byte(`{"n":123456789, "m":{"k":"v"}, "a":[1,2,3]}`)
	data2 := []byte(`{"n":123456789, "m":{"k":"v"}, "a":[1,2,3]`)

	j1, _ := gjson.LoadContent(data1)
	fmt.Println(j1.IsNil())

	j2, _ := gjson.LoadContent(data2)
	fmt.Println(j2.IsNil())

	// Output:
	// false
	// true
}
```

### `Get`

- 说明：`Get` 根据指定的 `pattern` 检索并返回值。如果 `pattern` 为 `"."`，将返回当前 `Json` 对象的所有值；若未找到对应值且指定了默认值参数 `def`，则返回 `def[0]`，否则返回 `nil`。切片下标仅支持非负整数。
- 格式：

```go
func (j *Json) Get(pattern string, def ...any) *gvar.Var
```

- 示例：

```go
func ExampleJson_Get() {
	data := []byte(`{
		"users" : {
			"count" : 1,
			"array" : ["John", "Ming"]
		}
	}`)

	j, _ := gjson.LoadContent(data)
	fmt.Println(j.Get("."))
	fmt.Println(j.Get("users"))
	fmt.Println(j.Get("users.count"))
	fmt.Println(j.Get("users.array"))

	var nilJ *gjson.Json = nil
	fmt.Println(nilJ.Get("."))

	// Output:
	// {"users":{"array":["John","Ming"],"count":1}}
	// {"array":["John","Ming"],"count":1}
	// 1
	// ["John","Ming"]
}
```

### `GetJson`

- 说明：`GetJson` 通过指定的 `pattern` 获取值，并将其转换为一个非并发安全的 `Json` 对象。
- 格式：

```go
func (j *Json) GetJson(pattern string, def ...any) *Json
```

- 示例：

```go
func ExampleJson_GetJson() {
	data := []byte(`{
		"users" : {
			"count" : 1,
			"array" : ["John", "Ming"]
		}
	}`)

	j, _ := gjson.LoadContent(data)

	fmt.Println(j.GetJson("users.array").Array())

	// Output:
	// [John Ming]
}
```

### `GetJsons`

- 说明：`GetJsons` 通过指定的 `pattern` 获取值，并将其转换为一个非并发安全的 `Json` 对象切片。
- 格式：

```go
func (j *Json) GetJsons(pattern string, def ...any) []*Json
```

- 示例：

```go
func ExampleJson_GetJsons() {
	data := []byte(`{
		"users" : {
			"count" : 3,
			"array" : [{"Age":18,"Name":"John"}, {"Age":20,"Name":"Tom"}]
		}
	}`)

	j, _ := gjson.LoadContent(data)

	jsons := j.GetJsons("users.array")
	for _, item := range jsons {
		fmt.Println(item.Interface())
	}

	// Output:
	// map[Age:18 Name:John]
	// map[Age:20 Name:Tom]
}
```

### `GetJsonMap`

- 说明：`GetJsonMap` 通过指定的 `pattern` 获取值，并将其转换为一个非并发安全的 `Json` 对象 `map`。
- 格式：

```go
func (j *Json) GetJsonMap(pattern string, def ...any) map[string]*Json
```

- 示例：

```go
func ExampleJson_GetJsonMap() {
	data := []byte(`{
		"users" : {
			"count" : 1,
			"array" : {
				"info" : {"Age":18,"Name":"John"},
				"addr" : {"City":"Chengdu","Company":"Tencent"}
			}
		}
	}`)

	j, _ := gjson.LoadContent(data)

	jsonMap := j.GetJsonMap("users.array")

	for _, item := range jsonMap {
		fmt.Println(item.Interface())
	}

	// May Output:
	// map[City:Chengdu Company:Tencent]
	// map[Age:18 Name:John]
}
```

### `Set`

- 说明：`Set` 设置指定 `pattern` 的值，默认支持通过字符 `.` 进行层级写入。注意：传入 `nil` 只会将该键的值设为 `nil`（`JSON` 中为 `null`），不会删除节点；如需删除请使用 `Remove`。切片下标仅支持非负整数，负数索引会返回 `gcode.CodeInvalidParameter` 错误且不会产生部分写入。
- 格式：

```go
func (j *Json) Set(pattern string, value any) error
```

- 示例：

```go
func ExampleJson_Set() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	_ = j.Set("Addr", "ChengDu")
	_ = j.Set("Friends.0", "Tom")
	fmt.Println(j.Var().String())

	// Output:
	// {"Addr":"ChengDu","Age":18,"Friends":["Tom"],"Name":"John"}
}
```

### `MustSet`

- 说明：`MustSet` 执行 `Set`，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustSet(pattern string, value any)
```

- 示例：

```go
func ExampleJson_MustSet() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	j.MustSet("Addr", "ChengDu")
	fmt.Println(j.Var().String())

	// Output:
	// {"Addr":"ChengDu","Age":18,"Name":"John"}
}
```

### `Remove`

- 说明：`Remove` 删除指定 `pattern` 对应的键值或数组元素，默认支持通过字符 `.` 进行层级访问。
- 格式：

```go
func (j *Json) Remove(pattern string) error
```

- 示例：

```go
func ExampleJson_Remove() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	_ = j.Remove("Age")
	fmt.Println(j.Var().String())

	// Output:
	// {"Name":"John"}
}
```

### `MustRemove`

- 说明：`MustRemove` 执行 `Remove`，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustRemove(pattern string)
```

- 示例：

```go
func ExampleJson_MustRemove() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	j.MustRemove("Age")
	fmt.Println(j.Var().String())

	// Output:
	// {"Name":"John"}
}
```

### `Contains`

- 说明：`Contains` 检查指定 `pattern` 的值是否存在。
- 格式：

```go
func (j *Json) Contains(pattern string) bool
```

- 示例：

```go
func ExampleJson_Contains() {
	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{
		Name: "John",
		Age:  18,
	}

	j := gjson.New(info)
	fmt.Println(j.Contains("Age"))
	fmt.Println(j.Contains("Addr"))

	// Output:
	// true
	// false
}
```

### `Len`

- 说明：`Len` 根据指定的 `pattern` 返回对应值的长度/大小。目标值类型应为 `slice` 或 `map`；如果找不到目标值或类型无效，则返回 `-1`。
- 格式：

```go
func (j *Json) Len(pattern string) int
```

- 示例：

```go
func ExampleJson_Len() {
	data := []byte(`{
		"users" : {
			"count" : 1,
			"nameArray" : ["John", "Tom"],
			"infoMap" : {
				"name" : "John",
				"age" : 18,
				"addr" : "ChengDu"
			}
		}
	}`)

	j, _ := gjson.LoadContent(data)

	fmt.Println(j.Len("users.nameArray"))
	fmt.Println(j.Len("users.infoMap"))

	// Output:
	// 2
	// 3
}
```

### `Append`

- 说明：`Append` 向指定 `pattern` 对应的切片末尾追加元素。目标值应为 `slice` 类型（若不存在则会自动创建切片）。
- 格式：

```go
func (j *Json) Append(pattern string, value any) error
```

- 示例：

```go
func ExampleJson_Append() {
	data := []byte(`{
		"users" : {
			"count" : 1,
			"array" : ["John", "Ming"]
		}
	}`)

	j, _ := gjson.LoadContent(data)

	_ = j.Append("users.array", "Lily")

	fmt.Println(j.Get("users.array").Array())

	// Output:
	// [John Ming Lily]
}
```

### `MustAppend`

- 说明：`MustAppend` 执行 `Append`，如果发生任何错误则会 `panic`。
- 格式：

```go
func (j *Json) MustAppend(pattern string, value any)
```

- 示例：

```go
func ExampleJson_MustAppend() {
	data := []byte(`{
		"users" : {
			"count" : 1,
			"array" : ["John", "Ming"]
		}
	}`)

	j, _ := gjson.LoadContent(data)

	j.MustAppend("users.array", "Lily")

	fmt.Println(j.Get("users.array").Array())

	// Output:
	// [John Ming Lily]
}
```

### `Map`

- 说明：`Map` 将当前 `Json` 对象转换为 `map[string]any`。如果转换失败，则返回 `nil`。
- 格式：

```go
func (j *Json) Map() map[string]any
```

- 示例：

```go
func ExampleJson_Map() {
	data := []byte(`{
		"users" : {
			"count" : 1,
			"info" : {
				"name" : "John",
				"age" : 18,
				"addr" : "ChengDu"
			}
		}
	}`)

	j, _ := gjson.LoadContent(data)

	fmt.Println(j.GetJson("users.info").Map())

	// Output:
	// map[addr:ChengDu age:18 name:John]
}
```

### `Array`

- 说明：`Array` 将当前 `Json` 对象转换为 `[]any`。如果转换失败，则返回 `nil`。
- 格式：

```go
func (j *Json) Array() []any
```

- 示例：

```go
func ExampleJson_Array() {
	data := []byte(`{
		"users" : {
			"count" : 1,
			"array" : ["John", "Ming"]
		}
	}`)

	j, _ := gjson.LoadContent(data)

	fmt.Println(j.GetJson("users.array").Array())

	// Output:
	// [John Ming]
}
```

### `Scan`

- 说明：`Scan` 根据参数 `pointer` 的类型自动调用 `Struct` 或 `Structs` 转换，将当前 `Json` 对象的内容映射到目标结构体或切片指针中，并支持传入可选的字段名映射表 `mapping`。
- 格式：

```go
func (j *Json) Scan(pointer any, mapping ...map[string]string) error
```

- 示例：

```go
func ExampleJson_Scan() {
	data := []byte(`{"name":"john","age":"18"}`)

	type BaseInfo struct {
		Name string
		Age  int
	}

	info := BaseInfo{}

	j, _ := gjson.LoadContent(data)
	_ = j.Scan(&info)

	fmt.Println(info)

	// Output:
	// {john 18}
}
```

### `Dump`

- 说明：`Dump` 以更具可读性的缩进格式打印 `Json` 对象内容，常用于开发调试。
- 格式：

```go
func (j *Json) Dump()
```

- 示例：

```go
func ExampleJson_Dump() {
	data := []byte(`{"name":"john","age":"18"}`)

	j, _ := gjson.LoadContent(data)
	j.Dump()

	// May Output:
	// {
	//     "name": "john",
	//     "age":  "18",
	// }
}
```
