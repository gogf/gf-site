---
title: "General Codec - Data Format"
url: "https://goframe.org/en/docs/components/encoding-gjson-format-converting"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson-format-converting.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to cross-format data conversion using gjson in the GoFrame framework, supporting mutual conversion among JSON, XML, YAML/YML, TOML, INI, Properties, and Struct. Includes a full reference table of To* and MustTo* methods, a runnable example covering all six text formats, and notes on number formatting and key ordering."
keywords: ["GoFrame", "GoFrame Framework", "gjson", "Data Format Conversion", "JSON", "XML", "YAML", "TOML", "INI", "Properties", "MustToJsonString", "MustToXmlString", "MustToYamlString", "MustToTomlString", "MustToIniString", "MustToPropertiesString", "Codec"]
---

# General Codec - Data Format

## Supported Formats & Conversion Methods

`gjson` supports mutual conversion among `JSON`, `XML`, `INI`, `YAML/YML`, `TOML`, `Properties`, and `Struct`. For the complete list of conversion APIs, see the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gjson)

| Target Format | Error-Returning Methods | Panicking `Must*` Methods |
| --- | --- | --- |
| `JSON` | `ToJson`, `ToJsonString`, `ToJsonIndent`, `ToJsonIndentString` | `MustToJson`, `MustToJsonString`, `MustToJsonIndent`, `MustToJsonIndentString` |
| `XML` | `ToXml`, `ToXmlString`, `ToXmlIndent`, `ToXmlIndentString` | `MustToXml`, `MustToXmlString`, `MustToXmlIndent`, `MustToXmlIndentString` |
| `YAML` | `ToYaml`, `ToYamlIndent`, `ToYamlString` | `MustToYaml`, `MustToYamlString` |
| `TOML` | `ToToml`, `ToTomlString` | `MustToToml`, `MustToTomlString` |
| `INI` | `ToIni`, `ToIniString` | `MustToIni`, `MustToIniString` |
| `Properties` | `ToProperties`, `ToPropertiesString` | `MustToProperties`, `MustToPropertiesString` |

:::info
Methods prefixed with `Must*` panic immediately if conversion fails. When explicit error handling is required in production code, prefer the `To*` methods that return an `error`.
:::

## Multi-Format Conversion Example

The following example decodes a `JSON` string into a `*gjson.Json` object and converts it into `JSON`, `XML`, `YAML`, `TOML`, `INI`, and `Properties`:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `{
	"users" : {
		"count" : 1,
		"array" : ["John", "Ming"]
	}
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		fmt.Println("JSON:")
		fmt.Println(j.MustToJsonString())
		fmt.Println("======================")

		fmt.Println("XML:")
		fmt.Println(j.MustToXmlString())
		fmt.Println("======================")

		fmt.Println("YAML:")
		fmt.Println(j.MustToYamlString())
		fmt.Println("======================")

		fmt.Println("TOML:")
		fmt.Println(j.MustToTomlString())
		fmt.Println("======================")

		fmt.Println("INI:")
		fmt.Println(j.MustToIniString())
		fmt.Println("======================")

		fmt.Println("PROPERTIES:")
		fmt.Println(j.MustToPropertiesString())
	}

	// May Output:
	// JSON:
	// {"users":{"array":["John","Ming"],"count":1}}
	// ======================
	// XML:
	// <users><array>John</array><array>Ming</array><count>1</count></users>
	// ======================
	// YAML:
	// users:
	//     array:
	//         - John
	//         - Ming
	//     count: 1
	//
	// ======================
	// TOML:
	// [users]
	//   array = ["John", "Ming"]
	//   count = 1.0
	//
	// ======================
	// INI:
	// [users]
	// count=1
	// array=[John Ming]
	//
	// ======================
	// PROPERTIES:
	// users.array = ["John","Ming"]
	// users.count = 1
}
```

:::note Output Details
1. **Number Types and `StrNumber`**: The example above uses the default `gjson.DecodeToJson(data)` (with `StrNumber: false`), where standard `JSON` decoding parses numbers as `float64`, resulting in `count = 1.0` in `TOML`. If you pass `gjson.Options{StrNumber: true}` or use `gjson.LoadContent([]byte(data))`, numbers are kept as `json.Number`, which outputs `count = 1` in `TOML` and quotes the value as `count: "1"` in `YAML`.
2. **Key Ordering**: `INI` encoding iterates over a Go `map`, so key order within a section is non-deterministic. `Properties` encoding converts flattened keys to lowercase and sorts them lexicographically for deterministic output.
:::
