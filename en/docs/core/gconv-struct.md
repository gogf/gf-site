---
title: "Type Conversion - Struct"
url: "https://goframe.org/en/docs/core/gconv-struct"
markdown_url: "https://goframe.org/en/docs/core/gconv-struct.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to struct conversion in GoFrame gconv with Struct and StructTag. Explains v2 conversion rules (including automatic JSON string/[]byte unmarshaling, map/struct field priority matching, and scalar error behavior), automatic pointer allocation (**struct), embedded struct recursion, custom priority tags via StructTag, and runnable examples."
keywords: ["GoFrame", "GoFrame framework", "gconv", "type conversion", "struct conversion", "Struct", "StructTag", "data mapping", "automatic object creation", "recursive conversion", "mapping rules", "JSON unmarshal", "StructOption", "tag priority", "embedded struct"]
---

# Type Conversion - Struct

Applications frequently convert maps, JSON payloads, structs, and protocol data into Go `struct` objects. The `gconv` package provides flexible, high-performance struct conversion functions to simplify data binding and improve maintainability.

## Method Signatures

The `gconv` package provides two package-level struct conversion functions (source: `util/gconv/gconv_struct.go`):

```go
// Struct maps key-value pairs from params onto exported fields of the target struct pointer.
// Optional paramKeyToAttrMap specifies custom "source key -> struct field name" mappings (case-sensitive).
func Struct(params any, pointer any, paramKeyToAttrMap ...map[string]string) (err error)

// StructTag behaves like Struct while giving priority to the specified struct tag name(s).
// priorityTag supports multiple comma-separated tag names, e.g., "orm,mytag".
func StructTag(params any, pointer any, priorityTag string) (err error)
```

Parameters:

1. `params`: Source data to convert—supports `map`, `struct` / `*struct`, JSON `string` / `[]byte`, types implementing `IVal` / `IInterface` (such as `*gvar.Var`), or other values convertible to `map[string]any`;
2. `pointer`: Target struct pointer (`*struct` or `**struct`), whose exported fields are populated upon success;
3. `paramKeyToAttrMap`: Optional custom mapping from source key names to target `struct` field names (case-sensitive), applicable when `params` is a `map` or `struct` (converted internally to `map[string]any`). Usually omitted in favor of default matching rules or struct tags;
4. `priorityTag`: Specific to `StructTag`; specifies custom struct tag name(s) (comma-separated) checked ahead of the default tag priority list.

:::tip Advanced Struct Conversion Options
For fine-grained control such as `OmitEmpty`, `OmitNil`, or `ContinueOnError: false`, call `gconv.NewConverter().Struct(params, pointer, gconv.StructOption{...})`; see [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter). For slice-of-struct conversions and relational slice binding, see [Type Conversion - Structs](https://goframe.org/en/docs/core/gconv-structs) and [Type Conversion - ScanList](https://goframe.org/en/docs/core/gconv-scan-list).
:::

## Conversion Rules

In `GoFrame v2` (source: `util/gconv/internal/converter/converter_struct.go` and `converter_scan.go`), `Struct` evaluates inputs in the following order:

1. **Exported fields only**: Only exported `struct` fields (uppercase first letter) can be assigned. If `params` is `nil`, no conversion is performed and `nil` is returned.
2. **Behavior by `params` type**:
   - **JSON `string` or `[]byte`**: When `params` is valid JSON (`json.Valid`), `doConvertWithJSONCheck` automatically unmarshals it into `pointer` via `json.UnmarshalUseNumber`;
   - **Direct same-type assignment**: When `params` already matches the target `struct` type (including value/pointer pairs), it is assigned directly for optimal performance;
   - **Custom converters and unmarshal interfaces**: Registered custom converters (`RegisterTypeConverterFunc` / `RegisterAnyConverterFunc`), time destinations (`time.Time` / `*gtime.Time`), and target types implementing `IUnmarshalValue`, `encoding.TextUnmarshaler`, or `json.Unmarshaler` are handled before generic map conversion;
   - **`map` / `struct` / `*struct` and map-convertible values**: Converted to `map[string]any` and bound to struct fields following the priority rules below; complex field types (`slice`, `map`, `struct`, `*struct`) are recursively converted;
   - **Plain scalar values (not convertible to `map[string]any`)**: If `params` is a plain scalar (such as an `int`, `bool`, or non-JSON `string`) and neither a custom converter nor an unmarshal interface applies, `Struct` returns an error: `convert params from "..." to "map[string]any" failed` (the legacy `v1` behavior of matching the first struct field no longer applies).
3. **Unmatched keys**: Source keys that do not match any target field are silently ignored.

## Matching Rules Priority (Map to Struct)

When mapping `map[string]any` keys onto `struct` fields, `gconv` matches in 4 tiers of priority:

1. **Custom mapping (`paramKeyToAttrMap`)**: If non-empty, keys listed in `paramKeyToAttrMap` map directly to the specified `struct` field names (case-sensitive);
2. **Struct tags**:
   - If a custom `priorityTag` is supplied (via `StructTag` or `StructOption.PriorityTag`), those tag names are checked first before falling back to the default tags;
   - Default tag priority order is `gconv, param, c, p, json` (defined by `gtag.StructTagPriority`);
3. **Exact field name match**: Matches the exact Go field name against `params` keys;
4. **Fuzzy matching (fallback)**: For remaining unmatched fields, scans unused `params` keys matching:
   - Field name: case-insensitive, ignoring underscores/symbols;
   - Parameter key: case-insensitive, ignoring underscores and special characters (such as `-` and spaces).

:::warning Performance Tip
Whenever possible, satisfy one of the first three rules (exact tag or field name match). The fourth fuzzy-matching tier scans and normalizes keys, which is slower.
:::

Examples of `map` key names matching `struct` field names:

```
map key     struct attribute   match?
name        Name               match
Email       Email              match
nickname    NickName           match
NICKNAME    NickName           match
Nick-Name   NickName           match
nick_name   NickName           match
nick name   NickName           match
NickName    Nick_Name          match
Nick-name   Nick_Name          match
nick_name   Nick_Name          match
nick name   Nick_Name          match
```

## Priority Tag Matching with `StructTag`

When a struct carries multiple tags (for example, both `orm` and `json`) and you want to prioritize specific tag(s) during binding, use `gconv.StructTag`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Item struct {
		Id   int    `json:"id"   orm:"item_id"`
		Name string `json:"name" orm:"item_name"`
	}
	params := g.Map{
		"item_id":   20,
		"item_name": "pen",
	}
	var item Item
	// Prioritize the "orm" tag (comma-separated tags such as "mytag,orm" are also supported)
	if err := gconv.StructTag(params, &item, "orm"); err != nil {
		panic(err)
	}
	g.Dump(item)
}
```

After execution, the output is:

```
{
    Id:   20,
    Name: "pen",
}
```

## Automatic Object Creation

When `pointer` is of type `**struct`, `Struct` automatically allocates the `struct` instance and updates the pointer variable (resetting it to `nil` if conversion fails):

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
	params := g.Map{
		"uid":  1,
		"name": "john",
	}
	var user *User
	if err := gconv.Struct(params, &user); err != nil {
		panic(err)
	}
	g.Dump(user)
}
```

After execution, the output is:

```
{
    Uid:  1,
    Name: "john",
}
```

## `Struct` Recursive Conversion

When a `struct` embeds anonymous sub-structs (`embedded` structs), `Struct` recursively maps `params` fields into all embedded struct levels, which is ideal for composed struct hierarchies:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Ids struct {
		Id  int `json:"id"`
		Uid int `json:"uid"`
	}
	type Base struct {
		Ids
		CreateTime string `json:"create_time"`
	}
	type User struct {
		Base
		Passport string `json:"passport"`
		Password string `json:"password"`
		Nickname string `json:"nickname"`
	}
	data := g.Map{
		"id":          1,
		"uid":         100,
		"passport":    "john",
		"password":    "123456",
		"nickname":    "John",
		"create_time": "2026-01-01",
	}
	user := new(User)
	if err := gconv.Struct(data, user); err != nil {
		panic(err)
	}
	g.Dump(user)
}
```

After execution, the terminal output is:

```
{
    Base: {
        Ids: {
            Id:  1,
            Uid: 100,
        },
        CreateTime: "2026-01-01",
    },
    Passport: "john",
    Password: "123456",
    Nickname: "John",
}
```

## Example 1: Basic Usage and JSON String Conversion

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

type User struct {
	Uid      int    `json:"uid"`
	Name     string `json:"name"`
	SiteUrl  string `json:"site_url"`
	NickName string `json:"nick_name"`
	Pass1    string `c:"password1"`
	Pass2    string `c:"password2"`
}

func main() {
	// 1. Bind map to struct using default fuzzy matching rules
	user1 := new(User)
	params1 := g.Map{
		"uid":       1,
		"Name":      "john",
		"site_url":  "https://goframe.org",
		"nick_name": "johng",
		"PASS1":     "123",
		"PASS2":     "456",
	}
	if err := gconv.Struct(params1, user1); err == nil {
		g.Dump(user1)
	}

	// 2. Bind map to struct using struct tags
	user2 := new(User)
	params2 := g.Map{
		"uid":       2,
		"name":      "smith",
		"site-url":  "https://goframe.org",
		"nick name": "johng",
		"password1": "111",
		"password2": "222",
	}
	if err := gconv.Struct(params2, user2); err == nil {
		g.Dump(user2)
	}

	// 3. Automatically unmarshal JSON string into struct
	user3 := new(User)
	jsonStr := `{"uid":3,"name":"alice","site_url":"https://goframe.org","nick_name":"ali"}`
	if err := gconv.Struct(jsonStr, user3); err == nil {
		g.Dump(user3)
	}

	// 4. Plain scalar that cannot convert to map[string]any returns an error
	user4 := new(User)
	if err := gconv.Struct(12345, user4); err != nil {
		fmt.Println("scalar error:", err)
	}
}
```

After execution, the output is:

```
{
    Uid:      1,
    Name:     "john",
    SiteUrl:  "https://goframe.org",
    NickName: "johng",
    Pass1:    "123",
    Pass2:    "456",
}
{
    Uid:      2,
    Name:     "smith",
    SiteUrl:  "https://goframe.org",
    NickName: "johng",
    Pass1:    "111",
    Pass2:    "222",
}
{
    Uid:      3,
    Name:     "alice",
    SiteUrl:  "https://goframe.org",
    NickName: "ali",
    Pass1:    "",
    Pass2:    "",
}
scalar error: convert params from "12345" to "map[string]any" failed
```

## Example 2: Complex Attribute Types

Nested fields support both `struct` values and `*struct` pointers (nil pointers are initialized automatically during conversion):

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Score struct {
		Name   string
		Result int
	}
	type User1 struct {
		Scores Score
	}
	type User2 struct {
		Scores *Score
	}

	user1 := new(User1)
	user2 := new(User2)
	scores := g.Map{
		"Scores": g.Map{
			"Name":   "john",
			"Result": 100,
		},
	}

	if err := gconv.Struct(scores, user1); err != nil {
		fmt.Println(err)
	} else {
		g.Dump(user1)
	}
	if err := gconv.Struct(scores, user2); err != nil {
		fmt.Println(err)
	} else {
		g.Dump(user2)
	}
}
```

After execution, the output is:

```
{
    Scores: {
        Name:   "john",
        Result: 100,
    },
}
{
    Scores: {
        Name:   "john",
        Result: 100,
    },
}
```

## Related Documentation

- [Type Conversion - Structs](https://goframe.org/en/docs/core/gconv-structs)
- [Type Conversion - Scan](https://goframe.org/en/docs/core/gconv-scan)
- [Type Conversion - ScanList](https://goframe.org/en/docs/core/gconv-scan-list)
- [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter)
- [Type Conversion - Interface](https://goframe.org/en/docs/core/gconv-unmarshal-value)
- [Type Conversion - Dynamic & Pointer](https://goframe.org/en/docs/core/gconv-dynamic-and-ptr)
