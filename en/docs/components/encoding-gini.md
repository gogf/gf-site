---
title: "INI"
url: "https://goframe.org/en/docs/components/encoding-gini"
markdown_url: "https://goframe.org/en/docs/components/encoding-gini.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gini package in GoFrame for decoding, encoding, and converting INI content to JSON. Covers Decode (requiring at least one [section] header, supporting ; and # comments, values containing '=', trailing lines without newline, and arbitrarily long lines), Encode, and ToJson, with parsing rules and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gini", "INI", "INI encoding", "INI decoding", "configuration parsing", "Decode", "Encode", "ToJson", "section", "comments", "JSON conversion", "codec", "gjson"]
---

# INI

## Introduction

The `gini` component provides parsing, encoding, and `JSON` conversion for `INI` configuration content. It supports `[section]` headers, `;` and `#` comments, and values containing `=` characters.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gini"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gini](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gini)

:::tip Working Together with `gjson`
If you need path-based querying, runtime mutations, typed conversions, or cross-format conversion with `JSON`, `XML`, `YAML`, `TOML`, and `Properties`, consider using [General Codec](https://goframe.org/en/docs/components/encoding-gjson), which integrates `gini` internally.
:::

## API Reference

| Signature | Description |
| --- | --- |
| `Decode(data []byte) (res map[string]any, err error)` | Parses `INI` bytes into a nested `map[string]any` keyed by section name. Returns an error if no `[section]` header is found in the input. |
| `Encode(data map[string]any) (res []byte, err error)` | Encodes a `map[string]any` into `INI` bytes, supporting nested sectioned maps (`map[string]any` values) as well as flat key-value maps. |
| `ToJson(data []byte) (res []byte, err error)` | Decodes `INI` bytes via `Decode` into a nested `map[string]any` and marshals the result into `JSON` bytes. |

## Parsing & Encoding Rules

Keep the following behaviors in mind when using `gini`:

1. **A `[section]` Header Is Required**:
   - `Decode` and `ToJson` require at least one valid non-empty `[section]` header; otherwise they return an error with code `gcode.CodeInvalidParameter` (`failed to parse INI file, section not found`).
   - Key-value lines appearing before the first valid `[section]` header are ignored.
2. **Comments, Whitespace, and Key-Value Splitting**:
   - Blank lines (after trimming whitespace) and full-line comments starting with `;` or `#` are skipped automatically.
   - Each key-value line is split on the first `=` (`strings.Cut`) with surrounding whitespace trimmed from both key and value, so values may safely contain `=` (for example, `command=/bin/echo "gf=GoFrame"`). All decoded values are stored as `string`.
3. **Final Line Without Newline, Long Lines, and Malformed Brackets**:
   - `Decode` scans lines with `bufio.Scanner` and removes the default `64KB` token limit. Starting from `v2.10.6`, the last line is properly parsed even without a trailing newline, and lines longer than `64KB` are also supported.
   - Lines where `]` appears before `[` (such as `ab]c[d`) are safely ignored instead of causing a slice bounds panic.
4. **`Encode` Output Structure**:
   - When top-level map values are `map[string]any`, `Encode` emits `[section]` headers followed by `key=value` lines.
   - If a top-level value is not a `map[string]any`, `Encode` outputs flat `key=value` lines for the top-level map and stops. Note that flat output without `[section]` headers cannot be decoded back by `gini.Decode`.
   - Because Go map iteration order is randomized, the order of sections and keys emitted by `Encode` is non-deterministic.

## Examples

### 1. Decoding `INI` Content (`Decode`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gini"
)

func main() {
	content := []byte(`
; Semicolon comment
orphan = ignored

[addr]
# Hash comment
ip = 127.0.0.1
port = 9001
command = /bin/echo "gf=GoFrame"

[db]
type = mysql
user = root`)

	m, err := gini.Decode(content)
	if err != nil {
		panic(err)
	}

	addr := m["addr"].(map[string]any)
	db := m["db"].(map[string]any)

	fmt.Println("addr.ip:", addr["ip"])
	fmt.Println("addr.port:", addr["port"])
	fmt.Println("addr.command:", addr["command"])
	fmt.Println("db.type:", db["type"])
	fmt.Println("db.user:", db["user"])

	// Input without a [section] header returns an error
	_, err = gini.Decode([]byte("a = b"))
	fmt.Println("no section err:", err)
}
```

Output:

```text
addr.ip: 127.0.0.1
addr.port: 9001
addr.command: /bin/echo "gf=GoFrame"
db.type: mysql
db.user: root
no section err: failed to parse INI file, section not found
```

### 2. Encoding a Map to `INI` (`Encode`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gini"
)

func main() {
	data := map[string]any{
		"server": map[string]any{
			"address": ":8080",
			"debug":   true,
		},
		"redis": map[string]any{
			"address": "127.0.0.1:6379",
			"db":      1,
		},
	}

	encoded, err := gini.Encode(data)
	if err != nil {
		panic(err)
	}
	fmt.Print(string(encoded))
}
```

Output (section and key ordering may vary due to Go map iteration order):

```ini
[server]
address=:8080
debug=true
[redis]
address=127.0.0.1:6379
db=1
```

### 3. Converting `INI` to `JSON` (`ToJson`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gini"
)

func main() {
	content := []byte(`
[addr]
ip = 127.0.0.1
port = 9001

[db]
type = mysql
user = root
`)

	jsonBytes, err := gini.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

Output:

```text
{"addr":{"ip":"127.0.0.1","port":"9001"},"db":{"type":"mysql","user":"root"}}
```

## Related Components

- [General Codec](https://goframe.org/en/docs/components/encoding-gjson)
- [Properties](https://goframe.org/en/docs/components/encoding-gproperties)
- [YAML](https://goframe.org/en/docs/components/encoding-gyaml)
- [TOML](https://goframe.org/en/docs/components/encoding-gtoml)
