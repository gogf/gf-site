---
title: "General Codec - Methods"
url: "https://goframe.org/en/docs/components/encoding-gjson-funcs"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive API reference for the encoding/gjson package in the GoFrame framework. Covers Options and ContentType constants, object creation and loading via New*/Load* (including LoadPath, LoadWithOptions, LoadProperties, and deprecated Load), standard JSON helpers, JSON/XML/YAML/TOML/INI/Properties conversion methods, interface implementations, and hierarchical data access and mutation."
keywords: ["GoFrame", "GoFrame Framework", "gjson", "Json Object", "Method Reference", "Options", "ContentType", "LoadPath", "LoadWithOptions", "LoadProperties", "LoadContent", "ToProperties", "ToJson", "ToYaml", "ToToml", "ToIni", "Codec", "Concurrency Safety"]
---

# General Codec - Methods

:::tip
The list below covers commonly used APIs. For the complete interface definitions and latest examples, please refer to the GoDoc documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)
:::

## Core Types & Constants

### `ContentType` and Format Constants

- Description: `ContentType` is an alias for `string`, used to specify the data content format when loading data in `gjson`.
- Definition:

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

- Description: `Options` configures concurrency safety, struct tag priority, explicit content type, and JSON number decoding behavior when creating or loading a `Json` object.
- Definition:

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

| Field | Type | Description |
| --- | --- | --- |
| `Safe` | `bool` | Enables concurrent-safe access (backed by a read/write mutex). Defaults to `false`. |
| `Tags` | `string` | Custom priority tags for struct-to-map conversion, separated by `,` (e.g., `"json,yaml,MyTag"`). |
| `Type` | `ContentType` | Explicitly specifies the data format (e.g., `ContentTypeJSON`, `ContentTypeYaml`, `ContentTypeProperties`). |
| `StrNumber` | `bool` | Uses `decoder.UseNumber()` when parsing `JSON` so numbers are decoded as string-backed `json.Number` instead of `float64`, preventing precision loss on large integers. |

## Object Creation & Loading

### `New`

- Description: `New` creates a `Json` object from any type of `data`. For hierarchical data access, `data` should be a `map`, `slice`, `struct`, or valid encoded content string/byte slice.
- Note: The `safe` parameter controls whether the `Json` object is concurrent-safe, defaulting to `false`.
- Format:

```go
func New(data any, safe ...bool) *Json
```

- Example:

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

- Description: `NewWithTag` creates a `Json` object from any type of `data` with custom tag priority for converting structs to maps.
- Note: The `tags` parameter specifies the priority of struct tag names when converting structs to maps, with multiple tags separated by `,`. The `safe` parameter controls whether the `Json` object is concurrent-safe, defaulting to `false`.
- Format:

```go
func NewWithTag(data any, tags string, safe ...bool) *Json
```

- Example:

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

- Description: `NewWithOptions` creates a `Json` object from any type of `data` with custom `Options`. When `data` is `[]byte` or `string`, any leading `UTF-8 BOM` is stripped automatically.
- Format:

```go
func NewWithOptions(data any, options Options) *Json
```

- Example:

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

- Description: `LoadPath` locates the specified file `path` via `gfile.Search`, reads its content, and creates a `Json` object using `options`. When `options.Type` is empty, the content format is inferred from the file extension (`JSON`, `XML`, `YAML/YML`, `TOML`, `INI`, `Properties`).
- Format:

```go
func LoadPath(path string, options Options) (*Json, error)
```

- Example:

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

### `Load` (Deprecated)

:::warning Deprecated
`Load` is marked as deprecated in source (`Deprecated: use LoadPath instead.`). Please use `LoadPath(path, gjson.Options{...})` instead.
:::

- Description: `Load` loads content from the specified file `path` and creates a `Json` object from it. Internally it delegates to `LoadPath(path, Options{Safe: isSafe})`.
- Format:

```go
// Deprecated: use LoadPath instead.
func Load(path string, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `LoadWithOptions` creates a `Json` object from the given byte slice `data` and `options`. If `options.Type` is empty, the format is auto-detected; if specified, it parses directly using that format (`JSON`, `XML`, `YAML/YML`, `TOML`, `INI`, `Properties`).
- Format:

```go
func LoadWithOptions(data []byte, options Options) (*Json, error)
```

- Example:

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

- Description: `LoadJson` creates a `Json` object from the given `JSON` byte content.
- Format:

```go
func LoadJson(data []byte, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `LoadXml` creates a `Json` object from the given `XML` byte content.
- Format:

```go
func LoadXml(data []byte, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `LoadIni` creates a `Json` object from the given `INI` byte content.
- Format:

```go
func LoadIni(data []byte, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `LoadYaml` creates a `Json` object from the given `YAML` byte content.
- Format:

```go
func LoadYaml(data []byte, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `LoadToml` creates a `Json` object from the given `TOML` byte content.
- Format:

```go
func LoadToml(data []byte, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `LoadProperties` creates a `Json` object from the given `Properties` byte content.
- Format:

```go
func LoadProperties(data []byte, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `LoadContent` creates a `Json` object from the given byte slice `data`. It automatically strips `UTF-8 BOM` and detects the content format, supporting `JSON`, `XML`, `INI`, `YAML`, `TOML`, and `Properties`. Internally it calls `LoadContentType("", data, safe...)` (with `StrNumber: true` enabled by default).
- Format:

```go
func LoadContent(data []byte, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `LoadContentType` creates a `Json` object from the given `dataType` and byte content `data`, supporting `JSON` (including `js`), `XML`, `INI`, `YAML` (including `yml`), `TOML`, and `Properties`. When `dataType` is empty, the format is auto-detected; `StrNumber: true` is enabled by default.
- Format:

```go
func LoadContentType(dataType ContentType, data []byte, safe ...bool) (*Json, error)
```

- Example:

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

- Description: `IsValidDataType` checks whether the given `dataType` (with or without a leading `.`, such as `".json"` or `".properties"`) is a valid format supported for loading.
- Format:

```go
func IsValidDataType(dataType ContentType) bool
```

- Example:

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

## Standard JSON Encoding & Decoding Helpers

### `Valid`

- Description: `Valid` checks whether `data` is valid `JSON`. The `data` parameter can be either `[]byte` or `string`.
- Format:

```go
func Valid(data any) bool
```

- Example:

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

- Description: `Marshal` is an alias for `Encode`, matching the standard library `json.Marshal` convention.
- Format:

```go
func Marshal(v any) (marshaledBytes []byte, err error)
```

- Example:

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

- Description: `MarshalIndent` is an alias for `json.MarshalIndent`.
- Format:

```go
func MarshalIndent(v any, prefix, indent string) (marshaledBytes []byte, err error)
```

- Example:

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

- Description: `Unmarshal` is an alias for `DecodeTo`, matching the standard library `json.Unmarshal` convention.
- Format:

```go
func Unmarshal(data []byte, v any) (err error)
```

- Example:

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

- Description: `Encode` serializes any value `value` into `JSON` bytes (`[]byte`).
- Format:

```go
func Encode(value any) ([]byte, error)
```

- Example:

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

- Description: `MustEncode` performs `Encode` and panics if any error occurs.
- Format:

```go
func MustEncode(value any) []byte
```

- Example:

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

- Description: `EncodeString` serializes any value `value` into a `JSON` `string`.
- Format:

```go
func EncodeString(value any) (string, error)
```

- Example:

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

- Description: `MustEncodeString` serializes any value `value` into a `JSON` `string` and panics if any error occurs.
- Format:

```go
func MustEncodeString(value any) string
```

- Example:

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

- Description: `Decode` decodes `JSON` formatted `data` into `any`. The `data` parameter can be `[]byte` or `string`.
- Format:

```go
func Decode(data any, options ...Options) (any, error)
```

- Example:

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

- Description: `DecodeTo` decodes `JSON` formatted `data` into the target Go variable `v`. The `data` parameter can be `[]byte` or `string`, and `v` must be a pointer.
- Format:

```go
func DecodeTo(data any, v any, options ...Options) (err error)
```

- Example:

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

- Description: `DecodeToJson` decodes `JSON` formatted `data` into a `*Json` object. The `data` parameter can be `[]byte` or `string`.
- Format:

```go
func DecodeToJson(data any, options ...Options) (*Json, error)
```

- Example:

```go
func ExampleDecodeToJson() {
	jsonContent := `{"name":"john","score":100}`
	j, _ := gjson.DecodeToJson([]byte(jsonContent))
	fmt.Println(j.Map())

	// Output:
	// map[name:john score:100]
}
```

## `Json` Configuration Methods

### `SetSplitChar`

- Description: `SetSplitChar` sets the separator character used for hierarchical data access (defaults to `.`).
- Format:

```go
func (j *Json) SetSplitChar(char byte)
```

- Example:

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

- Description: `SetViolenceCheck` enables or disables violence (conflict) checking for hierarchical data access when keys themselves contain the separator character. Defaults to `false`.
- Format:

```go
func (j *Json) SetViolenceCheck(enabled bool)
```

- Example:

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

## Data Format Conversion Methods

### `ToJson`

- Description: `ToJson` returns the `JSON` content as `[]byte`.
- Format:

```go
func (j *Json) ToJson() ([]byte, error)
```

- Example:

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

- Description: `ToJsonString` returns the `JSON` content as `string`.
- Format:

```go
func (j *Json) ToJsonString() (string, error)
```

- Example:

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

- Description: `ToJsonIndent` returns the indented `JSON` content as `[]byte`.
- Format:

```go
func (j *Json) ToJsonIndent() ([]byte, error)
```

- Example:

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

- Description: `ToJsonIndentString` returns the indented `JSON` content as `string`.
- Format:

```go
func (j *Json) ToJsonIndentString() (string, error)
```

- Example:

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

- Description: `MustToJson` returns the `JSON` content as `[]byte` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToJson() []byte
```

- Example:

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

- Description: `MustToJsonString` returns the `JSON` content as `string` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToJsonString() string
```

- Example:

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

- Description: `MustToJsonIndent` returns the indented `JSON` content as `[]byte` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToJsonIndent() []byte
```

- Example:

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

- Description: `MustToJsonIndentString` returns the indented `JSON` content as `string` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToJsonIndentString() string
```

- Example:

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

- Description: `ToXml` returns the `XML` content as `[]byte`. An optional `rootTag` can be provided to customize the root element name.
- Format:

```go
func (j *Json) ToXml(rootTag ...string) ([]byte, error)
```

- Example:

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

- Description: `ToXmlString` returns the `XML` content as `string`.
- Format:

```go
func (j *Json) ToXmlString(rootTag ...string) (string, error)
```

- Example:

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

- Description: `ToXmlIndent` returns the indented `XML` content as `[]byte`.
- Format:

```go
func (j *Json) ToXmlIndent(rootTag ...string) ([]byte, error)
```

- Example:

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

- Description: `ToXmlIndentString` returns the indented `XML` content as `string`.
- Format:

```go
func (j *Json) ToXmlIndentString(rootTag ...string) (string, error)
```

- Example:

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

- Description: `MustToXml` returns the `XML` content as `[]byte` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToXml(rootTag ...string) []byte
```

- Example:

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

- Description: `MustToXmlString` returns the `XML` content as `string` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToXmlString(rootTag ...string) string
```

- Example:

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

- Description: `MustToXmlIndent` returns the indented `XML` content as `[]byte` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToXmlIndent(rootTag ...string) []byte
```

- Example:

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

- Description: `MustToXmlIndentString` returns the indented `XML` content as `string` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToXmlIndentString(rootTag ...string) string
```

- Example:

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

- Description: `ToYaml` returns the `YAML` content as `[]byte`.
- Format:

```go
func (j *Json) ToYaml() ([]byte, error)
```

- Example:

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

- Description: `ToYamlIndent` returns the `YAML` content prefixed with the given `indent` string as `[]byte`.
- Format:

```go
func (j *Json) ToYamlIndent(indent string) ([]byte, error)
```

- Example:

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

- Description: `ToYamlString` returns the `YAML` content as `string`.
- Format:

```go
func (j *Json) ToYamlString() (string, error)
```

- Example:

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

- Description: `MustToYaml` returns the `YAML` content as `[]byte` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToYaml() []byte
```

- Example:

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

- Description: `MustToYamlString` returns the `YAML` content as `string` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToYamlString() string
```

- Example:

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

- Description: `ToToml` returns the `TOML` content as `[]byte`.
- Format:

```go
func (j *Json) ToToml() ([]byte, error)
```

- Example:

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

- Description: `ToTomlString` returns the `TOML` content as `string`.
- Format:

```go
func (j *Json) ToTomlString() (string, error)
```

- Example:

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

- Description: `MustToToml` returns the `TOML` content as `[]byte` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToToml() []byte
```

- Example:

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

- Description: `MustToTomlString` returns the `TOML` content as `string` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToTomlString() string
```

- Example:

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

- Description: `ToIni` returns the `INI` content as `[]byte`.
- Format:

```go
func (j *Json) ToIni() ([]byte, error)
```

- Example:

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

- Description: `ToIniString` returns the `INI` content as `string`.
- Format:

```go
func (j *Json) ToIniString() (string, error)
```

- Example:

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

- Description: `MustToIni` returns the `INI` content as `[]byte` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToIni() []byte
```

- Example:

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

- Description: `MustToIniString` returns the `INI` content as `string` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToIniString() string
```

- Example:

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

- Description: `ToProperties` returns the `Properties` content as `[]byte` (keys are flattened, lowercased, and sorted lexicographically).
- Format:

```go
func (j *Json) ToProperties() ([]byte, error)
```

- Example:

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

- Description: `ToPropertiesString` returns the `Properties` content as `string`.
- Format:

```go
func (j *Json) ToPropertiesString() (string, error)
```

- Example:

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

- Description: `MustToProperties` returns the `Properties` content as `[]byte` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToProperties() []byte
```

- Example:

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

- Description: `MustToPropertiesString` returns the `Properties` content as `string` and panics if any error occurs.
- Format:

```go
func (j *Json) MustToPropertiesString() string
```

- Example:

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

## Standard Interface Implementations

### `MarshalJSON`

- Description: `MarshalJSON` implements the standard library `json.Marshaler` interface.
- Format:

```go
func (j Json) MarshalJSON() ([]byte, error)
```

- Example:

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

- Description: `UnmarshalJSON` implements the standard library `json.Unmarshaler` interface (enabling `StrNumber: true` internally).
- Format:

```go
func (j *Json) UnmarshalJSON(b []byte) error
```

- Example:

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

- Description: `UnmarshalValue` implements GoFrame's custom value-unmarshaling interface, allowing any type of value (including `YAML`, `XML`, `JSON`, etc.) to be parsed and assigned to the `Json` object.
- Format:

```go
func (j *Json) UnmarshalValue(value any) error
```

- Example:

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

- Description: `MapStrAny` implements the `MapStrAny()` interface, converting the current `Json` object to `map[string]any` (returns `nil` if `j == nil`).
- Format:

```go
func (j *Json) MapStrAny() map[string]any
```

- Example:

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

- Description: `Interfaces` implements the `Interfaces()` interface, converting the current `Json` object to `[]any` (returns `nil` if `j == nil`).
- Format:

```go
func (j *Json) Interfaces() []any
```

- Example:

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

- Description: `String` implements `fmt.Stringer`, returning the `JSON` string representation of the current `Json` object. Returns `""` when `j.IsNil()` is `true`; otherwise returns `j.MustToJsonString()`.
- Format:

```go
func (j *Json) String() string
```

- Example:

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

## Data Retrieval, Mutation & Debugging

### `Interface`

- Description: `Interface` returns the underlying value of the `Json` object.
- Format:

```go
func (j *Json) Interface() any
```

- Example:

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

- Description: `Var` returns the value of the `Json` object wrapped as `*gvar.Var`.
- Format:

```go
func (j *Json) Var() *gvar.Var
```

- Example:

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

- Description: `IsNil` checks whether the `Json` receiver or the value it points to is `nil`.
- Format:

```go
func (j *Json) IsNil() bool
```

- Example:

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

- Description: `Get` retrieves and returns the value matching `pattern`. If `pattern` is `"."`, it returns the entire value of the current `Json` object. If not found, it returns `def[0]` when a default value `def` is provided, or `nil` otherwise. Array indices only support non-negative integers.
- Format:

```go
func (j *Json) Get(pattern string, def ...any) *gvar.Var
```

- Example:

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

- Description: `GetJson` retrieves the value specified by `pattern` and converts it into a non-concurrent-safe `Json` object.
- Format:

```go
func (j *Json) GetJson(pattern string, def ...any) *Json
```

- Example:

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

- Description: `GetJsons` retrieves the value specified by `pattern` and converts it into a slice of non-concurrent-safe `Json` objects.
- Format:

```go
func (j *Json) GetJsons(pattern string, def ...any) []*Json
```

- Example:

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

- Description: `GetJsonMap` retrieves the value specified by `pattern` and converts it into a map of non-concurrent-safe `Json` objects.
- Format:

```go
func (j *Json) GetJsonMap(pattern string, def ...any) map[string]*Json
```

- Example:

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

- Description: `Set` sets the value at the specified `pattern`, supporting hierarchical paths delimited by `.` by default. Note: passing `nil` sets the key's value to `nil` (`null` in `JSON`) rather than deleting it; use `Remove` to delete keys or slice elements. Array indices must be non-negative; negative indices return a `gcode.CodeInvalidParameter` error without partial writes.
- Format:

```go
func (j *Json) Set(pattern string, value any) error
```

- Example:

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

- Description: `MustSet` performs `Set` and panics if any error occurs.
- Format:

```go
func (j *Json) MustSet(pattern string, value any)
```

- Example:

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

- Description: `Remove` deletes the key or array element at the specified `pattern`, supporting hierarchical paths delimited by `.` by default.
- Format:

```go
func (j *Json) Remove(pattern string) error
```

- Example:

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

- Description: `MustRemove` performs `Remove` and panics if any error occurs.
- Format:

```go
func (j *Json) MustRemove(pattern string)
```

- Example:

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

- Description: `Contains` checks whether a value exists at the specified `pattern`.
- Format:

```go
func (j *Json) Contains(pattern string) bool
```

- Example:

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

- Description: `Len` returns the length/size of the value at the specified `pattern`. The target value must be a `slice` or `map`; returns `-1` if not found or if the type is invalid.
- Format:

```go
func (j *Json) Len(pattern string) int
```

- Example:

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

- Description: `Append` appends a value to the slice at the specified `pattern` (creating a new slice if the node does not exist yet).
- Format:

```go
func (j *Json) Append(pattern string, value any) error
```

- Example:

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

- Description: `MustAppend` performs `Append` and panics if any error occurs.
- Format:

```go
func (j *Json) MustAppend(pattern string, value any)
```

- Example:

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

- Description: `Map` converts the current `Json` object to `map[string]any`. Returns `nil` if conversion fails.
- Format:

```go
func (j *Json) Map() map[string]any
```

- Example:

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

- Description: `Array` converts the current `Json` object to `[]any`. Returns `nil` if conversion fails.
- Format:

```go
func (j *Json) Array() []any
```

- Example:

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

- Description: `Scan` automatically invokes `Struct` or `Structs` conversion according to the type of `pointer`, mapping the current `Json` object into a struct or slice pointer, with optional custom field `mapping`.
- Format:

```go
func (j *Json) Scan(pointer any, mapping ...map[string]string) error
```

- Example:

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

- Description: `Dump` prints the `Json` object in a human-readable indented format for debugging.
- Format:

```go
func (j *Json) Dump()
```

- Example:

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
