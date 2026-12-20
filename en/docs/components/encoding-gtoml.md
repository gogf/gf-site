---
title: "TOML"
url: "https://goframe.org/en/docs/components/encoding-gtoml"
markdown_url: "https://goframe.org/en/docs/components/encoding-gtoml.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to the encoding/gtoml package in GoFrame, built on github.com/BurntSushi/toml for encoding, decoding, struct unmarshaling, and converting TOML content to JSON. Covers Encode, Decode, DecodeTo, and ToJson, including toml struct tags, decoded type mappings, error handling, and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gtoml", "TOML", "TOML encoding", "TOML decoding", "configuration parsing", "Encode", "Decode", "DecodeTo", "ToJson", "BurntSushi/toml", "struct unmarshaling", "JSON conversion", "codec", "gjson"]
---

# TOML

## Introduction

The `gtoml` component provides `TOML` encoding, decoding, and `JSON` conversion. Built on top of `github.com/BurntSushi/toml`, it lets you encode Go structs or maps to `TOML` and decode `TOML` content into either a dynamic map or strongly typed Go structs.

**Usage**:

```go
import "github.com/gogf/gf/v2/encoding/gtoml"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gtoml](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gtoml)

:::tip Working Together with `gjson`
If you need path-based querying, runtime mutations, typed conversions, or cross-format conversion with `JSON`, `XML`, `YAML`, `INI`, and `Properties`, consider using [General Codec](https://goframe.org/en/docs/components/encoding-gjson), which integrates `gtoml` internally.
:::

## API Reference

| Signature | Description |
| --- | --- |
| `Encode(v any) ([]byte, error)` | Encodes a Go value (such as a struct or map) into `TOML` bytes, returning a wrapped error on failure. |
| `Decode(v []byte) (any, error)` | Unmarshals `TOML` bytes into a generic `any` value (typically `map[string]any` for standard `TOML` documents). |
| `DecodeTo(v []byte, result any) (err error)` | Unmarshals `TOML` bytes directly into the target pointer `result` (such as a struct pointer or map pointer), supporting `toml:"..."` field tags. |
| `ToJson(v []byte) ([]byte, error)` | Decodes `TOML` bytes via `Decode` and marshals the result into `JSON` bytes. |

## Usage Notes

1. **Struct Tag Support**: Both `Encode` and `DecodeTo` follow `BurntSushi/toml` mapping rules, supporting `toml:"field_name"` tags to customize field names and `toml:"-"` to omit fields.
2. **Pointer Target Required**: When calling `DecodeTo(v, result)`, `result` must be a non-nil pointer to a struct or map; otherwise decoding fails with an error.
3. **Native Decoded Types**: `Decode(v)` returns a `map[string]any` for standard `TOML` documents while preserving native `TOML` value types (`int64` for integers, `float64` for floats, `bool` for booleans, `string` for strings, `[]any` for arrays, `map[string]any` for tables, and `time.Time` for datetimes).
4. **Syntax Validation**: Malformed `TOML` syntax or duplicate table definitions (for example, defining `[redis]` twice) cause `Decode`, `DecodeTo`, and `ToJson` to return a wrapped error.

## Examples

### 1. Encoding to `TOML` (`Encode`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gtoml"
)

type ServerConfig struct {
	Address string   `toml:"address"`
	Port    int      `toml:"port"`
	Debug   bool     `toml:"debug"`
	Hosts   []string `toml:"hosts"`
}

type AppConfig struct {
	Name   string       `toml:"name"`
	Server ServerConfig `toml:"server"`
}

func main() {
	cfg := AppConfig{
		Name: "demo-service",
		Server: ServerConfig{
			Address: "127.0.0.1",
			Port:    8080,
			Debug:   true,
			Hosts:   []string{"a.example.com", "b.example.com"},
		},
	}

	encoded, err := gtoml.Encode(cfg)
	if err != nil {
		panic(err)
	}
	fmt.Print(string(encoded))
}
```

Output:

```toml
name = "demo-service"

[server]
  address = "127.0.0.1"
  port = 8080
  debug = true
  hosts = ["a.example.com", "b.example.com"]
```

### 2. Decoding `TOML` to a Dynamic Value (`Decode`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gtoml"
)

func main() {
	content := []byte(`
# Template directory
viewpath = "/home/www/templates/"

[redis]
disk  = "127.0.0.1:6379,0"
cache = "127.0.0.1:6379,1"
port  = 6379
`)

	res, err := gtoml.Decode(content)
	if err != nil {
		panic(err)
	}

	m := res.(map[string]any)
	redisCfg := m["redis"].(map[string]any)
	fmt.Println("viewpath:", m["viewpath"])
	fmt.Println("redis.disk:", redisCfg["disk"])
	fmt.Println("redis.cache:", redisCfg["cache"])
	fmt.Printf("redis.port: %v (%T)\n", redisCfg["port"], redisCfg["port"])
}
```

Output:

```text
viewpath: /home/www/templates/
redis.disk: 127.0.0.1:6379,0
redis.cache: 127.0.0.1:6379,1
redis.port: 6379 (int64)
```

### 3. Decoding `TOML` into a Struct or Map (`DecodeTo`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gtoml"
)

type Config struct {
	ViewPath string `toml:"viewpath"`
	Redis    struct {
		Disk  string `toml:"disk"`
		Cache string `toml:"cache"`
	} `toml:"redis"`
}

func main() {
	content := []byte(`
viewpath = "/home/www/templates/"

[redis]
disk  = "127.0.0.1:6379,0"
cache = "127.0.0.1:6379,1"
`)

	var cfg Config
	if err := gtoml.DecodeTo(content, &cfg); err != nil {
		panic(err)
	}
	fmt.Printf("%+v\n", cfg)
}
```

Output:

```text
{ViewPath:/home/www/templates/ Redis:{Disk:127.0.0.1:6379,0 Cache:127.0.0.1:6379,1}}
```

### 4. Converting `TOML` to `JSON` (`ToJson`)

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gtoml"
)

func main() {
	content := []byte(`
viewpath = "/home/www/templates/"

[redis]
disk  = "127.0.0.1:6379,0"
cache = "127.0.0.1:6379,1"
`)

	jsonBytes, err := gtoml.ToJson(content)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(jsonBytes))
}
```

Output:

```text
{"redis":{"cache":"127.0.0.1:6379,1","disk":"127.0.0.1:6379,0"},"viewpath":"/home/www/templates/"}
```

## Related Components

- [General Codec](https://goframe.org/en/docs/components/encoding-gjson)
- [YAML](https://goframe.org/en/docs/components/encoding-gyaml)
- [INI](https://goframe.org/en/docs/components/encoding-gini)
- [Properties](https://goframe.org/en/docs/components/encoding-gproperties)
