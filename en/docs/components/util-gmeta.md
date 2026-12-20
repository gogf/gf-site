---
title: "Metadata"
url: "https://goframe.org/en/docs/components/util-gmeta"
markdown_url: "https://goframe.org/en/docs/components/util-gmeta.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Utilities"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to the util/gmeta metadata package in GoFrame, explaining how to embed gmeta.Meta (aliased as g.Meta) into custom structs to attach metadata tags and retrieve them dynamically at runtime. Covers type Meta struct{}, exact signatures and return-value edge cases for gmeta.Data(object any) map[string]string and gmeta.Get(object any, key string) *gvar.Var, non-intrusive JSON/Map serialization, and compilable examples."
keywords: ["GoFrame", "GoFrame Framework", "gmeta", "gmeta.Meta", "g.Meta", "metadata", "struct metadata", "struct tag", "dynamic retrieval", "gmeta.Data", "gmeta.Get", "gvar.Var", "gtag placeholder", "ORM metadata", "utilities"]
---

# Metadata

## Basic Introduction

The `gmeta` package (`github.com/gogf/gf/v2/util/gmeta`) allows embedding an empty struct `gmeta.Meta` (commonly via its alias `g.Meta`) into user-defined structs so you can attach custom metadata through Go struct tags and dynamically retrieve that metadata at runtime via `Data` or `Get`.

Across the `GoFrame` ecosystem, `gmeta` is widely used for standardized HTTP route request definitions (such as `path`, `method`, `tags`, and `summary`) as well as `ORM` and custom domain metadata. Because `Meta` is an empty struct, embedding it does not pollute `json.Marshal` or `gconv.Map` output.

**Usage:**

```go
import "github.com/gogf/gf/v2/util/gmeta"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gmeta](https://pkg.go.dev/github.com/gogf/gf/v2/util/gmeta)

**Types & Methods:**

```go
type Meta struct{}

func Data(object any) map[string]string
func Get(object any, key string) *gvar.Var
```

:::tip
In most cases, struct definitions use the `g.Meta` alias for `gmeta.Meta` (defined in `github.com/gogf/gf/v2/frame/g`). Under the hood, `gmeta` parses tags via `gstructs.ParseTag`, which automatically supports `{key}` placeholder expansion from [Tag Management-gtag](https://goframe.org/en/docs/components/util-gtag).
:::

## Return Values & Edge Cases

1. **`Data(object any) map[string]string`**:
   - Accepts a struct value or pointer (resolved internally by `gstructs.StructType`).
   - Returns `nil` if `object` is not a struct (or cannot be resolved to a struct type).
   - Returns an empty `map[string]string{}` (non-`nil`) if the struct does not embed `gmeta.Meta` (i.e., no field named `Meta` of type `gmeta.Meta`).
2. **`Get(object any, key string) *gvar.Var`**:
   - Returns the metadata value for `key` wrapped in `*gvar.Var` for convenient type conversion.
   - Returns `nil` if `key` does not exist (or if `object` is not a struct / does not embed `Meta`).

## Usage Examples

### `Data` Method

The `Data` method retrieves all metadata tags of a specified `struct` object and returns them as `map[string]string`.

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gmeta"
)

func main() {
	type User struct {
		g.Meta `orm:"user" db:"mysql"`
		Id     int
		Name   string
	}
	g.Dump(gmeta.Data(User{}))
}
```

After execution, the terminal outputs:

```text
{
    "db":  "mysql",
    "orm": "user",
}
```

### `Get` Method

The `Get` method retrieves the metadata tag with a specified name from a `struct` object and returns `*gvar.Var`, or `nil` when the key does not exist.

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gmeta"
)

func main() {
	type User struct {
		g.Meta `orm:"user" db:"mysql"`
		Id     int
		Name   string
	}
	user := User{}
	fmt.Println(gmeta.Get(user, "orm").String())
	fmt.Println(gmeta.Get(user, "db").String())
	fmt.Println(gmeta.Get(user, "none") == nil)
}
```

After execution, the terminal outputs:

```text
user
mysql
true
```
