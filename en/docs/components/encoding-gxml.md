---
title: "XML"
url: "https://goframe.org/en/docs/components/encoding-gxml"
markdown_url: "https://goframe.org/en/docs/components/encoding-gxml.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gxml package in GoFrame, built on github.com/clbanning/mxj/v2 for XML decoding, encoding, indented formatting, special character escaping, and JSON conversion. Covers Decode, DecodeWithoutRoot, Encode, EncodeWithIndent, ToJson, and XMLEscapeChars, along with automatic XML declaration encoding detection and UTF-8 conversion."
keywords: ["GoFrame", "GoFrame framework", "gxml", "XML", "XML encoding", "XML decoding", "Decode", "DecodeWithoutRoot", "Encode", "EncodeWithIndent", "ToJson", "XMLEscapeChars", "mxj", "GBK", "charset conversion", "JSON conversion", "gjson"]
---

# XML

## Introduction

The `gxml` component provides parsing, encoding, and `JSON` conversion for `XML` data, built on top of `github.com/clbanning/mxj/v2` and `gcharset`. In addition to converting between Go maps and `XML`, it automatically detects the `encoding` attribute in the `XML` declaration header (such as `GBK`, `GB2312`, `GB18030`, or `Big5`) and converts the content to `UTF-8` before parsing.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gxml"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gxml](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gxml)

:::tip Working Together with `gjson`
If you need path-based querying, runtime mutations, typed conversions, or cross-format conversion with `JSON`, `YAML`, `TOML`, `INI`, and `Properties`, consider using [General Codec](https://goframe.org/en/docs/components/encoding-gjson), which integrates `gxml` internally.
:::

## API Reference

| Signature | Description |
| --- | --- |
| `Decode(content []byte) (map[string]any, error)` | Parses `XML` bytes into a `map[string]any` preserving the root element, automatically converting declared non-`UTF-8` encodings to `UTF-8`. |
| `DecodeWithoutRoot(content []byte) (map[string]any, error)` | Parses `XML` bytes into a `map[string]any` and strips the outer root wrapper (returning the child map directly when the root value is a `map[string]any`). |
| `Encode(m map[string]any, rootTag ...string) ([]byte, error)` | Encodes a `map[string]any` into compact `XML` bytes. The optional `rootTag` specifies the root XML element name. |
| `EncodeWithIndent(m map[string]any, rootTag ...string) ([]byte, error)` | Encodes a `map[string]any` into pretty-printed `XML` bytes indented with tabs (`\t`). The optional `rootTag` specifies the root XML element name. |
| `ToJson(content []byte) ([]byte, error)` | Converts `XML` bytes directly into `JSON` bytes after automatically converting any declared non-`UTF-8` charset to `UTF-8`. |
| `XMLEscapeChars(b ...bool)` | Controls whether special XML characters (`"`, `'`, `<`, `>`, `&`) in element and attribute values are forcibly escaped during encoding (disabled by default). |

## Features & Behavior Notes

1. **Automatic `XML` Declaration Charset Detection and `UTF-8` Conversion**:
   - Before parsing, `Decode`, `DecodeWithoutRoot`, and `ToJson` inspect the `encoding` attribute in the `XML` declaration header (matching `<?xml ... encoding="..." ?>` with either single or double quotes, case-insensitively).
   - The declaration header is stripped; if the declared encoding is neither `UTF-8` nor `UTF8`, the body is automatically converted to `UTF-8` using [Charset Conversion](https://goframe.org/en/docs/components/encoding-gcharset) (`GBK`, `GB18030`, `GB2312`, `Big5`, and any other charset supported by `gcharset`). Unsupported encodings cause parsing to return an error.
2. **`rootTag` and Alphabetical Ordering**:
   - If `m` has a single top-level key and `rootTag` is omitted, that key becomes the root element name; if `m` has multiple top-level keys and `rootTag` is omitted, `mxj` wraps them in the default `<doc>` root tag.
   - Passing an explicit `rootTag` (for example, `gxml.Encode(m, "xml")`) wraps `m` inside that tag.
   - Sibling element tags and attributes are emitted in alphabetical order for deterministic output.
3. **Special Character Escaping (`XMLEscapeChars`) Caveats**:
   - Calling `gxml.XMLEscapeChars(true)` escapes five characters during encoding: `"` → `&quot;`, `'` → `&apos;`, `<` → `&lt;`, `>` → `&gt;`, and `&` → `&amp;`.
   - This controls a **package-level global switch** in `mxj` (calling it with no arguments toggles the current state). Configure it once during initialization rather than toggling it concurrently across goroutines.
   - Escaping is brute-force and does not inspect whether `&` is already part of an entity: an existing `&amp;` will be re-escaped as `&amp;amp;`.

## Examples

### 1. Decoding `XML` (`Decode` & `DecodeWithoutRoot`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	content := []byte(`<?xml version="1.0" encoding="UTF-8"?>
<doc>
	<username>johngcn</username>
	<age>18</age>
</doc>`)

	// Decode keeping the root element
	m1, err := gxml.Decode(content)
	if err != nil {
		panic(err)
	}
	fmt.Println("Decode:", m1)

	// Decode without the root wrapper
	m2, err := gxml.DecodeWithoutRoot(content)
	if err != nil {
		panic(err)
	}
	fmt.Println("DecodeWithoutRoot:", m2)
}
```

Output:

```text
Decode: map[doc:map[age:18 username:johngcn]]
DecodeWithoutRoot: map[age:18 username:johngcn]
```

### 2. Automatic Parsing of Non-`UTF-8` `XML`

When an `XML` declaration specifies a non-`UTF-8` charset such as `encoding="GBK"`, `Decode`, `DecodeWithoutRoot`, and `ToJson` automatically convert the content to `UTF-8`:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gcharset"
	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	// Build a GBK-encoded XML payload
	utf8XML := `<?xml version="1.0" encoding="GBK"?><doc><name>GoFrame框架</name></doc>`
	gbkXML, err := gcharset.UTF8To("GBK", utf8XML)
	if err != nil {
		panic(err)
	}

	// Automatically detects encoding="GBK", converts to UTF-8, and decodes
	m, err := gxml.DecodeWithoutRoot([]byte(gbkXML))
	if err != nil {
		panic(err)
	}
	fmt.Println("name:", m["name"])
}
```

Output:

```text
name: GoFrame框架
```

### 3. Encoding a Map to `XML` (`Encode` & `EncodeWithIndent`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	m := map[string]any{
		"root": map[string]any{
			"string": "hello world",
			"int":    123,
			"float":  100.92,
			"bool":   true,
		},
	}

	// Compact XML (single top-level key "root" is used as the root element)
	compact, err := gxml.Encode(m)
	if err != nil {
		panic(err)
	}
	fmt.Println("Encode:")
	fmt.Println(string(compact))

	// Indented XML with an explicit outer root tag "xml"
	indented, err := gxml.EncodeWithIndent(m, "xml")
	if err != nil {
		panic(err)
	}
	fmt.Println("EncodeWithIndent:")
	fmt.Println(string(indented))
}
```

Output:

```text
Encode:
<root><bool>true</bool><float>100.92</float><int>123</int><string>hello world</string></root>
EncodeWithIndent:
<xml>
	<root>
		<bool>true</bool>
		<float>100.92</float>
		<int>123</int>
		<string>hello world</string>
	</root>
</xml>
```

### 4. Converting `XML` to `JSON` (`ToJson`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	content := []byte(`<?xml version="1.0" encoding="UTF-8"?>
<doc>
	<username>johngcn</username>
	<age>18</age>
</doc>`)

	jsonBytes, err := gxml.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

Output:

```text
{"doc":{"age":"18","username":"johngcn"}}
```

### 5. Escaping Special Characters (`XMLEscapeChars`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gxml"
)

func main() {
	m := map[string]any{
		"Person": map[string]any{
			"Name": `<>&'"AAA`,
			"Bio":  "I am a developer & I love Go.",
		},
	}

	// Enable XML special character escaping
	gxml.XMLEscapeChars(true)
	defer gxml.XMLEscapeChars(false)

	encoded, err := gxml.Encode(m)
	if err != nil {
		panic(err)
	}
	fmt.Println("Encoded:", string(encoded))

	decoded, err := gxml.Decode(encoded)
	if err != nil {
		panic(err)
	}
	fmt.Println("Decoded:", decoded)
}
```

Output:

```text
Encoded: <Person><Bio>I am a developer &amp; I love Go.</Bio><Name>&lt;&gt;&amp;&apos;&quot;AAA</Name></Person>
Decoded: map[Person:map[Bio:I am a developer & I love Go. Name:<>&'"AAA]]
```

## Related Components

- [General Codec](https://goframe.org/en/docs/components/encoding-gjson)
- [Charset Conversion](https://goframe.org/en/docs/components/encoding-gcharset)
- [HTML](https://goframe.org/en/docs/components/encoding-ghtml)
- [YAML](https://goframe.org/en/docs/components/encoding-gyaml)
