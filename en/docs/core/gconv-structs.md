---
title: "Type Conversion - Structs"
url: "https://goframe.org/en/docs/core/gconv-structs"
markdown_url: "https://goframe.org/en/docs/core/gconv-structs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to batch struct slice conversion in GoFrame using gconv.Structs, gconv.SliceStruct, and gconv.StructsTag. Covers target pointer requirements, custom key-to-attribute mapping, priorityTag matching, and automatic conversion from JSON array strings or []byte into struct slices with complete runnable Go examples."
keywords: ["GoFrame", "GoFrame framework", "type conversion", "gconv", "Struct", "Structs", "SliceStruct", "StructsTag", "struct slice", "struct array", "priority tag", "JSON array conversion", "field mapping", "batch conversion", "Go language"]
---

# Type Conversion - Structs

## Introduction

As previously introduced, the `Struct` method converts source data into a single `struct` object. For batch conversion into a `struct` slice, GoFrame provides `Structs` (and its alias `SliceStruct`) as well as `StructsTag` for priority-tag-based field matching.

The `Structs` family is built directly on top of `Struct`: all field matching, type conversion, and recursion rules are identical to `Struct`, extended to support struct slices. Before using `Structs`, it is recommended to review [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct).

## Method Definitions

```go
// Structs converts any slice to given struct slice.
// Also see Scan, Struct.
func Structs(params any, pointer any, paramKeyToAttrMap ...map[string]string) (err error)

// SliceStruct is alias of Structs.
func SliceStruct(params any, pointer any, mapping ...map[string]string) (err error)

// StructsTag acts as Structs but also with support for priority tag feature, which retrieves the
// specified priorityTagAndFieldName for `params` key-value items to struct attribute names mapping.
// The parameter `priorityTag` supports multiple priorityTagAndFieldName that can be joined with char ','.
func StructsTag(params any, pointer any, priorityTag string) (err error)
```

Method summary:

| Method | Description |
| --- | --- |
| `Structs` | Converts any slice/array or JSON array payload into the target struct slice; optionally accepts `paramKeyToAttrMap` to customize source key to struct field name mapping |
| `SliceStruct` | Alias of `Structs` with identical parameters and behavior |
| `StructsTag` | Behaves like `Structs` while supporting `priorityTag` to specify custom struct tag names (multiple tags can be comma-separated, e.g., `"orm,json"`) matched ahead of default tags |

Notes:

1. The destination parameter `pointer` must be a pointer to a struct slice, typically `*[]struct` or `*[]*struct` (for pointer-element slices, elements are allocated automatically during conversion).
2. `params` accepts not only Go slices/arrays (such as `[]map[string]any`, `g.Slice`, `g.List`, or `[]OtherStruct`), but also **JSON array `string` or `[]byte`** values, which are automatically decoded and converted into the target struct slice.

## Usage Examples

### 1. Basic Usage (`Structs` / `SliceStruct`)

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int
		Name string
	}
	params := g.Slice{
		g.Map{
			"uid":  1,
			"name": "john",
		},
		g.Map{
			"uid":  2,
			"name": "smith",
		},
	}
	var users []*User
	if err := gconv.Structs(params, &users); err != nil {
		panic(err)
	}
	g.Dump(users)

	// SliceStruct is an alias of Structs with identical usage
	var users2 []User
	if err := gconv.SliceStruct(params, &users2); err != nil {
		panic(err)
	}
	g.Dump(users2)
}
```

After execution, the terminal output is:

```text
[
    {
        Uid:  1,
        Name: "john",
    },
    {
        Uid:  2,
        Name: "smith",
    },
]
[
    {
        Uid:  1,
        Name: "john",
    },
    {
        Uid:  2,
        Name: "smith",
    },
]
```

### 2. Converting Directly from a JSON Array `string` or `[]byte`

`params` can be a JSON array string or `[]byte`; `gconv.Structs` automatically decodes and binds it into the target struct slice:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int    `json:"uid"`
		Name string `json:"name"`
	}
	jsonStr := `[{"uid":1,"name":"john"},{"uid":2,"name":"smith"}]`

	var users []*User
	if err := gconv.Structs(jsonStr, &users); err != nil {
		panic(err)
	}
	g.Dump(users)

	var usersFromBytes []User
	if err := gconv.Structs([]byte(jsonStr), &usersFromBytes); err != nil {
		panic(err)
	}
	g.Dump(usersFromBytes)
}
```

After execution, the terminal output is:

```text
[
    {
        Uid:  1,
        Name: "john",
    },
    {
        Uid:  2,
        Name: "smith",
    },
]
[
    {
        Uid:  1,
        Name: "john",
    },
    {
        Uid:  2,
        Name: "smith",
    },
]
```

### 3. Converting with Priority Tags (`StructsTag`)

When a struct carries multiple custom tags (such as `orm`, `db`, and `json`) and you want batch conversion to prioritize specific tags over the defaults, use `gconv.StructsTag`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int    `orm:"user_id"   json:"id"`
		Name string `orm:"user_name" json:"name"`
	}
	params := g.Slice{
		g.Map{
			"user_id":   101,
			"user_name": "john",
			"id":        1,
			"name":      "fallback",
		},
		g.Map{
			"user_id":   102,
			"user_name": "smith",
		},
	}

	var users []*User
	// Prioritize the orm tag; multiple tags can be comma-separated (e.g., "orm,json")
	if err := gconv.StructsTag(params, &users, "orm,json"); err != nil {
		panic(err)
	}
	g.Dump(users)
}
```

After execution, the terminal output is:

```text
[
    {
        Uid:  101,
        Name: "john",
    },
    {
        Uid:  102,
        Name: "smith",
    },
]
```
