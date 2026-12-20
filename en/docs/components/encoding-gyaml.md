---
title: "YAML"
url: "https://goframe.org/en/docs/components/encoding-gyaml"
markdown_url: "https://goframe.org/en/docs/components/encoding-gyaml.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gyaml package in GoFrame for encoding, indented serialization, map decoding, struct unmarshaling, and YAML-to-JSON conversion. Covers Encode, EncodeIndent, Decode, DecodeTo, and ToJson with yaml struct tag examples, plus details on migrating to go.yaml.in/yaml/v3 and YAML 1.2 parsing semantics."
keywords: ["GoFrame", "GoFrame framework", "gyaml", "YAML", "YAML encoding", "YAML decoding", "YAML 1.2", "go.yaml.in/yaml/v3", "Encode", "EncodeIndent", "Decode", "DecodeTo", "ToJson", "yaml struct tag", "configuration parsing", "JSON conversion", "gjson"]
---

# YAML

## Introduction

The `gyaml` component provides serialization, deserialization, indented output, and `JSON` conversion for `YAML` data, supporting `yaml` struct tags and deep nested `map[string]any` decoding.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gyaml"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gyaml](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gyaml)

:::tip Working Together with `gjson`
If you need path-based querying, runtime mutations, typed conversions, or cross-format conversion with `JSON`, `XML`, `TOML`, `INI`, and `Properties`, consider using [General Codec](https://goframe.org/en/docs/components/encoding-gjson), which integrates `gyaml` internally.
:::

## API Reference

| Signature | Description |
| --- | --- |
| `Encode(value any) (out []byte, err error)` | Encodes any Go value (struct, map, slice, etc.) into `YAML` bytes. |
| `EncodeIndent(value any, indent string) (out []byte, err error)` | Encodes `value` to `YAML` via `Encode`, and if `indent` is non-empty, prepends `indent` to every output line (useful for embedding `YAML` blocks). |
| `Decode(content []byte) (map[string]any, error)` | Unmarshals `YAML` bytes into `map[string]any` and recursively normalizes nested maps via `gconv.Map`. |
| `DecodeTo(value []byte, result any) (err error)` | Unmarshals `YAML` bytes directly into `result` (typically a pointer to a struct, slice, or map), honoring `yaml` struct tags. |
| `ToJson(content []byte) (out []byte, err error)` | Decodes `YAML` into `map[string]any` via `Decode` and marshals the result to `JSON` bytes. |

## Underlying Engine & `YAML 1.2` Notes

:::note Underlying Dependency Migrated to `go.yaml.in/yaml/v3`
`gyaml` has migrated its underlying YAML dependency from `gopkg.in/yaml.v3` to the canonical maintained module path **`go.yaml.in/yaml/v3`** (PR `#4982`). Both belong to the same `v3` lineage with an identical API, so no caller code changes are required.
:::

Keep the following behaviors in mind when working with `gyaml`:

1. **`YAML 1.2` Specification Compliance (Key Differences from `YAML 1.1`)**:
   - Only `true` / `false` (and case variants such as `True` or `FALSE`) are parsed as booleans. Unquoted `yes`, `no`, `on`, `off`, `y`, and `n` are parsed as **`string` values**, not booleans (unlike legacy `yaml.v2` / `YAML 1.1`).
   - Octal integers use the `0o` prefix (e.g., `0o755`).
2. **Struct `yaml` Tags**:
   - `Encode` and `DecodeTo` support standard tags including `yaml:"field_name,omitempty,inline,flow"` and `yaml:"-"` (to ignore a field).
   - Exported struct fields without an explicit `yaml` tag map to their lowercase field name by default.
3. **Choosing Between `Decode` and `DecodeTo`**:
   - `Decode` always returns `map[string]any` and is intended for `YAML` documents whose root is a mapping. For top-level sequences (e.g., `- a\n- b`) or strongly typed structs, use `DecodeTo(data, &target)`.

## Examples

### 1. Encoding & Decoding Structs with `yaml` Tags (`Encode` / `DecodeTo`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gyaml"
)

type ServerConfig struct {
	Host   string   `yaml:"host"`
	Port   int      `yaml:"port"`
	Enable bool     `yaml:"enable"`
	Tags   []string `yaml:"tags,omitempty"`
	Secret string   `yaml:"-"` // Ignored during encoding and decoding
}

func main() {
	cfg := ServerConfig{
		Host:   "127.0.0.1",
		Port:   8080,
		Enable: true,
		Tags:   []string{"api", "v2"},
		Secret: "do-not-export",
	}

	// Encode struct to YAML
	yamlBytes, err := gyaml.Encode(cfg)
	if err != nil {
		panic(err)
	}
	fmt.Print("--- Encoded YAML ---\n" + string(yamlBytes))

	// Decode YAML back into struct
	var decoded ServerConfig
	if err = gyaml.DecodeTo(yamlBytes, &decoded); err != nil {
		panic(err)
	}
	fmt.Printf("--- Decoded Struct ---\n%+v\n", decoded)
}
```

Output:

```text
--- Encoded YAML ---
host: 127.0.0.1
port: 8080
enable: true
tags:
    - api
    - v2
--- Decoded Struct ---
{Host:127.0.0.1 Port:8080 Enable:true Tags:[api v2] Secret:}
```

### 2. Decoding Maps, Indented Output & `YAML 1.2` Scalars (`Decode` / `EncodeIndent`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gyaml"
)

func main() {
	content := []byte(`
url: https://goframe.org
hasChild: true
confirm: yes
switch: off
servers:
  - 10.0.0.1
  - 10.0.0.2
`)

	// Decode into map[string]any
	m, err := gyaml.Decode(content)
	if err != nil {
		panic(err)
	}
	fmt.Printf("hasChild: %v (%T)\n", m["hasChild"], m["hasChild"])
	fmt.Printf("confirm:  %v (%T)\n", m["confirm"], m["confirm"])
	fmt.Printf("switch:   %v (%T)\n", m["switch"], m["switch"])

	// Prepend uniform indentation to every line using EncodeIndent
	indented, err := gyaml.EncodeIndent([]string{"10.0.0.1", "10.0.0.2"}, "  ")
	if err != nil {
		panic(err)
	}
	fmt.Print("servers:\n" + string(indented))
}
```

Under `YAML 1.2`, unquoted `yes` and `off` are parsed as `string`:

```text
hasChild: true (bool)
confirm:  yes (string)
switch:   off (string)
servers:
  - 10.0.0.1
  - 10.0.0.2
```

### 3. Converting `YAML` to `JSON` (`ToJson`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gyaml"
)

func main() {
	content := []byte(`
app:
  name: demo-service
  port: 8080
  debug: true
`)

	jsonBytes, err := gyaml.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

Output:

```text
{"app":{"debug":true,"name":"demo-service","port":8080}}
```

## Related Components

- [General Codec](https://goframe.org/en/docs/components/encoding-gjson)
- [XML](https://goframe.org/en/docs/components/encoding-gxml)
- [TOML](https://goframe.org/en/docs/components/encoding-gtoml)
- [INI](https://goframe.org/en/docs/components/encoding-gini)
- [Properties](https://goframe.org/en/docs/components/encoding-gproperties)
