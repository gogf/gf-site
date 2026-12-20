---
title: "Properties"
url: "https://goframe.org/en/docs/components/encoding-gproperties"
markdown_url: "https://goframe.org/en/docs/components/encoding-gproperties.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete guide to the encoding/gproperties package in GoFrame for decoding, encoding, and converting .properties content to JSON. Covers Decode (UTF-8 parsing via magiconair/properties, splitting dotted keys into nested maps with lowercased leaf keys), Encode (flattening nested maps into sorted, lowercased dotted key-value pairs), and ToJson, including casing rules, error handling, and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gproperties", "Properties encoding", "Properties decoding", ".properties", "configuration parsing", "Decode", "Encode", "ToJson", "magiconair/properties", "UTF-8", "nested map", "dotted keys", "JSON conversion", "gjson"]
---

# Properties

## Introduction

The `gproperties` component provides parsing, encoding, and `JSON` conversion for Java-style `.properties` content. Built on top of `github.com/magiconair/properties` with `UTF-8` encoding, it enables bidirectional conversion between dot-delimited keys and nested `map[string]any` hierarchies.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gproperties"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gproperties](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gproperties)

:::tip Working Together with `gjson`
If you need path-based querying, runtime mutations, typed conversions, or cross-format conversion with `JSON`, `XML`, `YAML`, `TOML`, and `INI`, consider using [General Codec](https://goframe.org/en/docs/components/encoding-gjson), which integrates `gproperties` internally.
:::

## API Reference

| Signature | Description |
| --- | --- |
| `Decode(data []byte) (res map[string]any, err error)` | Parses `.properties` bytes in `UTF-8`, recursively splits keys by `.` into nested `map[string]any` objects, and converts leaf key names to lowercase. |
| `Encode(data map[string]any) (res []byte, err error)` | Recursively flattens a nested `map[string]any` (also supporting `map[any]any`) into lowercased dot-separated keys sorted in lexicographical order, and writes `UTF-8` `.properties` bytes. |
| `ToJson(data []byte) (res []byte, err error)` | Decodes `.properties` content into a nested `map[string]any` via `Decode` and marshals the result into `JSON` bytes. |

## Parsing & Encoding Rules

Keep the following implementation behaviors in mind when using `gproperties`:

1. **`UTF-8` Parsing and Standard Syntax**:
   - `Decode` uses `properties.Load(data, properties.UTF8)`, supporting `#` / `!` comments, `=` or `:` delimiters, `\uXXXX` Unicode escapes, and `${key}` property expansion.
   - Malformed Unicode literals, unclosed `${...` expressions, or circular references (such as `a=${b}` and `b=${a}`) cause `Decode` and `ToJson` to return a wrapped error.
2. **Dot Splitting and Value Types**:
   - `Decode` splits keys by `.` to build nested `map[string]any` maps; all decoded leaf values are of type `string`.
   - If a key acts as both a scalar and a parent prefix of a deeper key, the deeper key replaces that intermediate node with a nested `map[string]any`.
3. **Key Casing Behavior**:
   - **`Decode`**: Converts only the **leaf (final) key segment** to lowercase (`strings.ToLower(path[len(path)-1])`), preserving the original casing of intermediate path segments.
   - **`Encode`**: Converts the **entire flattened dotted key** to lowercase (`strings.ToLower(fullKey)`), converts values to strings using `gconv.String`, and sorts all keys lexicographically for deterministic output.

## Examples

### 1. Decoding `.properties` to a Nested Map (`Decode`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gproperties"
)

func main() {
	content := []byte(`
# Application settings
app.Name = demo-service
app.Port = 8080

# Database settings
database.default.type = mysql
database.default.host = 127.0.0.1
database.default.userName = root
`)

	m, err := gproperties.Decode(content)
	if err != nil {
		panic(err)
	}

	appCfg := m["app"].(map[string]any)
	dbCfg := m["database"].(map[string]any)["default"].(map[string]any)

	// Leaf keys Name, Port, and userName are lowercased
	fmt.Println("app.name:", appCfg["name"])
	fmt.Println("app.port:", appCfg["port"])
	fmt.Println("database.default.type:", dbCfg["type"])
	fmt.Println("database.default.username:", dbCfg["username"])
}
```

Output:

```text
app.name: demo-service
app.port: 8080
database.default.type: mysql
database.default.username: root
```

### 2. Encoding a Nested Map to `.properties` (`Encode`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gproperties"
)

func main() {
	data := map[string]any{
		"Server": map[string]any{
			"Address": ":8080",
			"Timeout": 30,
		},
		"Redis": map[string]any{
			"Default": map[string]any{
				"Address": "127.0.0.1:6379",
				"DB":      1,
			},
		},
		"Debug": true,
	}

	encoded, err := gproperties.Encode(data)
	if err != nil {
		panic(err)
	}
	fmt.Print(string(encoded))
}
```

All keys are flattened to lowercase dot-separated keys and sorted alphabetically:

```text
debug = true
redis.default.address = 127.0.0.1:6379
redis.default.db = 1
server.address = :8080
server.timeout = 30
```

### 3. Converting `.properties` to `JSON` (`ToJson`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gproperties"
)

func main() {
	content := []byte(`
sql.userName = admin
sql.password = 123456
user = admin
no = 123
`)

	jsonBytes, err := gproperties.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

Output:

```text
{"no":"123","sql":{"password":"123456","username":"admin"},"user":"admin"}
```

## Related Components

- [General Codec](https://goframe.org/en/docs/components/encoding-gjson)
- [INI](https://goframe.org/en/docs/components/encoding-gini)
- [YAML](https://goframe.org/en/docs/components/encoding-gyaml)
- [TOML](https://goframe.org/en/docs/components/encoding-gtoml)
