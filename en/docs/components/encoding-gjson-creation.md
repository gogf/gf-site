---
title: "General Codec - Creation"
url: "https://goframe.org/en/docs/components/encoding-gjson-creation"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson-creation.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on creating and loading Json objects using the encoding/gjson module in the GoFrame framework. Covers in-memory creation via New, NewWithTag, and NewWithOptions, recommended file and content loading via LoadPath, LoadWithOptions, LoadContent, and LoadProperties, full Options and ContentType documentation, and migration from the deprecated Load function."
keywords: ["GoFrame", "GoFrame Framework", "gjson", "Object Creation", "New", "NewWithTag", "NewWithOptions", "LoadPath", "LoadContent", "LoadWithOptions", "LoadProperties", "Options", "JSON", "XML", "YAML", "TOML", "INI", "Properties", "Struct Objects"]
---

# General Codec - Creation

In addition to creating `Json` objects from the standard `JSON` data format, the `gjson` module supports creating `Json` objects from common data formats and files. Currently supported formats include `JSON`, `XML`, `INI`, `YAML/YML`, `TOML`, and `Properties`. It also supports creating `Json` objects directly from `map`, `slice`, or `struct` values.

Commonly used functions for object creation belong to the `New*` and `Load*` families. For the full list of APIs, please refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

## `Options` and `ContentType` Constants

When using option-based functions such as `NewWithOptions`, `LoadWithOptions`, or `LoadPath`, you can configure concurrency safety, struct tag priority, explicit content type, and large-number precision via `gjson.Options`:

```go
type Options struct {
	Safe      bool        // Enables concurrent-safe access (backed by RWMutex); defaults to false.
	Tags      string      // Custom priority tags for struct-to-map conversion, comma-separated (e.g., "json,yaml,MyTag").
	Type      ContentType // Explicit data content type; inferred from extension or auto-detected when empty.
	StrNumber bool        // Decodes JSON numbers as json.Number (string) instead of float64 to preserve precision.
}
```

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `Safe` | `bool` | `false` | Marks the `Json` object for concurrent-safe usage. When `true`, internal read/write mutex protection is enabled. |
| `Tags` | `string` | `""` | Priority struct tags used when converting a `struct` to a `map`, separated by commas `,` (e.g., `"json,yaml,MyTag"`). |
| `Type` | `ContentType` | `""` | Explicitly specifies the data format to parse. If omitted, `LoadPath` infers it from the file extension, while `LoadWithOptions` auto-detects the format from the content. |
| `StrNumber` | `bool` | `false` | Applies to `JSON` decoding only. When `true`, calls `decoder.UseNumber()` so numbers are unmarshaled as strings (`json.Number`) instead of `float64`, preventing precision loss on 64-bit integers. |

`ContentType` (an alias for `string`) provides the following built-in constants:

| Constant | Value | Description |
| --- | --- | --- |
| `gjson.ContentTypeJSON` | `"json"` | `JSON` format |
| `gjson.ContentTypeJs` | `"js"` | `JS` format (parsed as `JSON`) |
| `gjson.ContentTypeXML` | `"xml"` | `XML` format |
| `gjson.ContentTypeIni` | `"ini"` | `INI` format |
| `gjson.ContentTypeYaml` | `"yaml"` | `YAML` format |
| `gjson.ContentTypeYml` | `"yml"` | `YML` format (parsed as `YAML`) |
| `gjson.ContentTypeToml` | `"toml"` | `TOML` format |
| `gjson.ContentTypeProperties` | `"properties"` | `Properties` format |

## Creating with `New*` Functions

`New`, `NewWithTag`, and `NewWithOptions` create a `Json` object directly from any Go value (`string`, `[]byte`, `map`, `slice`, `struct`, etc.). When a `string` or `[]byte` is passed, `gjson` automatically strips any `UTF-8 BOM` and detects the data format.

### Creating from `JSON` Data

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

### Creating from `XML` Data

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	xmlContent := `<?xml version="1.0" encoding="UTF-8"?><doc><name>john</name><score>100</score></doc>`
	j := gjson.New(xmlContent)
	// Note that there is a root node in the XML content.
	fmt.Println(j.Get("doc.name"))
	fmt.Println(j.Get("doc.score"))

	// Output:
	// john
	// 100
}
```

### Creating from a `Struct` Object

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

### Custom `Struct` Conversion Tags (`NewWithTag`)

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
	// The tags parameter specifies custom priority tags for struct-to-map conversion,
	// with multiple tags joined by ','.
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

### Creating with Custom Options (`NewWithOptions`)

`NewWithOptions` lets you combine `Safe`, `Tags`, `Type`, and `StrNumber` in one call—for example, setting `StrNumber: true` when parsing `JSON` containing 64-bit integer IDs to avoid floating-point precision loss:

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

## Creating with `Load*` Functions

Functions in the `Load*` family return an explicit `error` if parsing fails, making them ideal for configuration loading and scenarios requiring strict error handling.

- **Loading from file paths**: Use `LoadPath(path string, options Options) (*Json, error)` (recommended).
- **Loading from byte content**: All content-loading functions (`LoadContent`, `LoadContentType`, `LoadWithOptions`, `LoadJson`, `LoadXml`, `LoadIni`, `LoadYaml`, `LoadToml`, `LoadProperties`) accept `data []byte`. Convert strings with `[]byte(...)` when passing string content.

### Loading from a File with `LoadPath` (Recommended)

`LoadPath` locates the file via `gfile.Search`, reads its bytes, and parses them into a `Json` object. When `options.Type` is empty, the format is automatically inferred from the file extension (`.json`, `.xml`, `.yaml`, `.toml`, `.ini`, `.properties`, etc.); you can also set `options.Type` explicitly.

1. Loading a `JSON` file (format inferred from extension):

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

2. Loading an `XML` file:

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

3. Loading a `Properties` file (explicitly specified or inferred from `.properties` extension):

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

:::warning `Load` Is Deprecated
`gjson.Load(path string, safe ...bool) (*Json, error)` is marked as deprecated in source (`Deprecated: use LoadPath instead.`). It is simply a wrapper around `LoadPath(path, Options{Safe: isSafe})`. Please use `gjson.LoadPath(path, gjson.Options{...})` in new code.
:::

### Auto-Detecting Content Format with `LoadContent`

`LoadContent(data []byte, safe ...bool) (*Json, error)` accepts raw `[]byte` data, automatically strips `UTF-8 BOM`, detects the content format (`JSON`, `XML`, `YAML`, `TOML`, `INI`, or `Properties`), and enables `StrNumber: true` internally:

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

### Loading Content with Custom Options (`LoadWithOptions`)

When you know the exact format in advance or want fine-grained control over `Type`, `Safe`, and `StrNumber`, use `LoadWithOptions(data []byte, options Options) (*Json, error)` to avoid format auto-detection overhead or ambiguity:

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

### Loading Specific Formats (`LoadProperties` and Other `Load*` Functions)

When the input format is known, you can directly call format-specific helpers: `LoadJson`, `LoadXml`, `LoadIni`, `LoadYaml`, `LoadToml`, and `LoadProperties` (all sharing the signature `func LoadXxx(data []byte, safe ...bool) (*Json, error)`).

For example, loading `.properties` content with `LoadProperties`:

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
