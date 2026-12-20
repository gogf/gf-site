---
title: "General Codec - Struct"
url: "https://goframe.org/en/docs/components/encoding-gjson-struct-converting"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson-struct-converting.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to converting a gjson.Json object or nested node into Go structs and struct slices using the Scan method in GoFrame. Covers the Scan signature, automatic single-struct vs. slice detection, optional custom field mappings, and complete runnable examples for root objects, nested nodes, and JSON arrays."
keywords: ["GoFrame", "GoFrame Framework", "gjson", "Struct Conversion", "Scan", "Struct Mapping", "Slice Conversion", "JSON Parsing", "Data Format Conversion", "Object Conversion", "mapping", "gvar", "Encoding", "Go Language", "Data Scanning"]
---

# General Codec - Struct

## Converting to `Struct` with `Scan`

The `(*Json).Scan` method converts the data contained in a `Json` object into a target struct pointer or struct slice pointer. Its signature is:

```go
func (j *Json) Scan(pointer any, mapping ...map[string]string) error
```

Under the hood, it delegates to `j.Var().Scan(pointer, mapping...)`, automatically dispatching to `Struct` (for a single struct) or `Structs` (for a slice of structs) based on the type of `pointer`, and optionally accepts custom field name mappings via `mapping`. To convert a nested node rather than the root object, call `j.Get(pattern).Scan(pointer, mapping...)`.

### Example 1: Converting the Entire `Json` Object to a Struct

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `{
	"count" : 1,
	"array" : ["John", "Ming"]
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		type Users struct {
			Count int
			Array []string
		}
		users := new(Users)
		if err := j.Scan(users); err != nil {
			panic(err)
		}
		fmt.Printf(`%+v`, users)
	}

	// Output:
	// &{Count:1 Array:[John Ming]}
}
```

### Example 2: Converting a Nested Node to a Struct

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
		type Users struct {
			Count int
			Array []string
		}
		users := new(Users)
		if err := j.Get("users").Scan(users); err != nil {
			panic(err)
		}
		fmt.Printf(`%+v`, users)
	}

	// Output:
	// &{Count:1 Array:[John Ming]}
}
```

### Example 3: Converting a JSON Array to a Slice of Structs

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `[
	{"name": "John", "score": 100},
	{"name": "Ming", "score": 90}
]`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		type User struct {
			Name  string
			Score int
		}
		var users []User
		if err := j.Scan(&users); err != nil {
			panic(err)
		}
		fmt.Printf(`%+v`, users)
	}

	// Output:
	// [{Name:John Score:100} {Name:Ming Score:90}]
}
```
