---
title: "Object Information"
url: "https://goframe.org/en/docs/components/os-gstructs"
markdown_url: "https://goframe.org/en/docs/components/os-gstructs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive reference for GoFrame's os/gstructs reflection and struct metadata component. Covers Type and Field structs, RecursiveOption constants for embedded structs, all package functions (Fields, FieldMap, StructType, ParseTag, TagFields, TagMapName, TagMapField), Type methods (Signature, FieldKeys), all Field reflection and shortcut tag methods, and complete compilable examples."
keywords: ["GoFrame", "GoFrame Framework", "gstructs", "Struct Information", "Reflection Utility", "Fields", "FieldMap", "StructType", "ParseTag", "TagFields", "TagMapName", "TagMapField", "RecursiveOption", "Field Methods", "Type Methods", "Struct Tags"]
---

# Object Information

## Introduction

The `gstructs` component provides convenient reflection utilities for inspecting Go struct types, field lists, and struct tags. It automatically dereferences pointers and slices and supports configurable recursive traversal of embedded (anonymous) structs.

Because `gstructs` is a low-level component, it is rarely needed in routine business logic and is primarily used when building frameworks, foundational libraries, and middleware (such as request binding, validation, `ORM` mapping, and `OpenAPI` schema generation).

**Usage**:

```go
import "github.com/gogf/gf/v2/os/gstructs"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gstructs](https://pkg.go.dev/github.com/gogf/gf/v2/os/gstructs)

## Core Types and Constants

### Core Structs

```go
// Type wraps reflect.Type and adds Signature and FieldKeys methods.
type Type struct {
	reflect.Type
}

// Field encapsulates a struct field's reflect.Value, reflect.StructField, and matched tag metadata.
type Field struct {
	Value    reflect.Value       // Underlying reflect.Value of the field.
	Field    reflect.StructField // Underlying reflect.StructField of the field.
	TagName  string              // Matched tag name when retrieved by tag rules (paired with TagValue).
	TagValue string              // Matched tag value when retrieved by tag rules.
}

// FieldsInput is the input parameter struct for Fields.
type FieldsInput struct {
	Pointer         any             // Accepts struct / *struct / []struct / []*struct / reflect.Value.
	RecursiveOption RecursiveOption // Strategy for embedded structs; defaults to RecursiveOptionNone.
}

// FieldMapInput is the input parameter struct for FieldMap.
type FieldMapInput struct {
	Pointer          any             // Accepts struct / *struct / []struct / []*struct / reflect.Value.
	PriorityTagArray []string        // Ordered tag priority list (high to low); nil keys the map by field name.
	RecursiveOption  RecursiveOption // Strategy for embedded structs; defaults to RecursiveOptionNone.
}
```

### `RecursiveOption` Constants

```go
type RecursiveOption int

const (
	RecursiveOptionNone          RecursiveOption = iota // Do not recursively expand embedded structs.
	RecursiveOptionEmbedded                             // Recursively expand all embedded structs.
	RecursiveOptionEmbeddedNoTag                        // Recursively expand embedded structs only when they have no struct tags.
)
```

| Constant | Value | Behavior |
| --- | --- | --- |
| `RecursiveOptionNone` | `0` | Default. Does not expand embedded structs. `Fields` skips embedded struct fields; `FieldMap` stores untagged embedded structs under their field name. |
| `RecursiveOptionEmbedded` | `1` | Recursively expands embedded structs; outer-level fields take precedence over same-name inner fields. |
| `RecursiveOptionEmbeddedNoTag` | `2` | Recursively expands embedded structs only when `field.TagStr() == ""`; tagged embedded structs are not expanded (`FieldMap` records them as standalone entries). |

## Package-Level Functions

| Signature | Description |
| --- | --- |
| `Fields(in FieldsInput) ([]Field, error)` | Returns struct fields as `[]Field` according to `in.RecursiveOption`. `in.Pointer` accepts `struct`, `*struct` (including `nil` pointers), `[]struct`, `[]*struct`, and `reflect.Value`. |
| `FieldMap(in FieldMapInput) (map[string]Field, error)` | Retrieves **exported fields only** as `map[key]Field`. Uses the first non-empty, non-`"-"` tag value matched in `PriorityTagArray` as the map key, falling back to the field name, with optional recursive embedded-struct expansion. |
| `StructType(object any) (*Type, error)` | Resolves and returns the underlying struct's `*Type` (accepts `struct`, `*struct`, `[]struct`, `[]*struct`, `reflect.Type`, `reflect.Value`). Returns an error if the underlying kind is not `reflect.Struct`. |
| `ParseTag(tag string) map[string]string` | Parses a raw struct tag string into `map[string]string`, automatically expanding placeholders via `gtag.Parse`. |
| `TagFields(pointer any, priority []string) ([]Field, error)` | Retrieves **exported fields** matching the first non-empty, non-`"-"` tag in `priority`, populates `TagName` and `TagValue`, deduplicates repeated tag values, and recursively traverses embedded structs. |
| `TagMapName(pointer any, priority []string) (map[string]string, error)` | Wraps `TagFields` and returns `map[tagValue]fieldName` (exported fields matching a tag in `priority` only). |
| `TagMapField(object any, priority []string) (map[string]Field, error)` | Wraps `TagFields` and returns `map[tagValue]Field` (accepts `struct`, `*struct`, `[]struct`, `[]*struct`). |

## `Type` and `Field` Methods

### `Type` Methods

`Type` embeds standard `reflect.Type` and provides two additional methods:

| Signature | Description |
| --- | --- |
| `(t Type) Signature() string` | Returns a unique type signature formatted as `t.PkgPath() + "/" + t.String()`. |
| `(t Type) FieldKeys() []string` | Returns the slice of top-level field names of the struct. |

### `Field` Reflection and Tag Methods

| Signature | Description |
| --- | --- |
| `(f *Field) Name() string` | Returns the field name (`f.Field.Name`). |
| `(f *Field) Type() Type` | Returns the wrapped `gstructs.Type` (access `f.Type().Type` for raw `reflect.Type`). |
| `(f *Field) Kind() reflect.Kind` | Returns `f.Value.Kind()`. |
| `(f *Field) OriginalKind() reflect.Kind` | Unwraps pointer types iteratively and returns the underlying `reflect.Kind`. |
| `(f *Field) OriginalValue() reflect.Value` | Dereferences non-nil pointer values iteratively and returns the underlying `reflect.Value`. |
| `(f *Field) IsEmbedded() bool` | Reports whether the field is an anonymous/embedded field (`f.Field.Anonymous`). |
| `(f *Field) IsExported() bool` | Reports whether the field is exported (`f.Field.PkgPath == ""`). |
| `(f *Field) IsEmpty() bool` | Reports whether the field value is empty (zero value, empty string/slice, `nil`, etc.). |
| `(f *Field) IsNil(traceSource ...bool) bool` | Reports whether the field value is `nil`; when `traceSource` is `true`, inspects the underlying value behind interfaces/pointers. |
| `(f *Field) Tag(key string) string` | Returns the tag value for `key`, expanding placeholders via `gtag.Parse`. |
| `(f *Field) TagLookup(key string) (value string, ok bool)` | Looks up `key` in the struct tag (like `reflect.StructTag.Lookup`) and expands placeholders via `gtag.Parse`. |
| `(f *Field) TagStr() string` | Returns the raw full tag string of the field. |
| `(f *Field) TagMap() map[string]string` | Parses all tags on the field into `map[string]string` (with `gtag.Parse` expansion and unescaping). |

### `Field` Shortcut Tag Helpers

| Signature | Tag Lookup Order | Description |
| --- | --- | --- |
| `(f *Field) TagJsonName() string` | `json` | Returns the name portion before the first comma of the `json` tag (e.g., `json:"name,omitempty"` -> `"name"`). |
| `(f *Field) TagDefault() string` | `default` -> `d` | Returns the default-value tag. |
| `(f *Field) TagParam() string` | `param` -> `p` | Returns the parameter-name tag. |
| `(f *Field) TagValid() string` | `valid` -> `v` | Returns the validation-rule tag. |
| `(f *Field) TagDescription() string` | `description` -> `dc` -> `des` | Returns the description tag. |
| `(f *Field) TagSummary() string` | `summary` -> `sm` -> `sum` | Returns the summary tag. |
| `(f *Field) TagAdditional() string` | `additional` -> `ad` | Returns the additional-description tag. |
| `(f *Field) TagExample() string` | `example` -> `eg` | Returns the example tag. |
| `(f *Field) TagIn() string` | `in` | Returns the parameter location tag (commonly used in `OpenAPI`, e.g., `header`/`query`/`path`). |
| `(f *Field) TagPriorityName() string` | `gtag.StructTagPriority` (`gconv` -> `param` -> `c` -> `p` -> `json`) | Resolves the first non-empty tag name according to GoFrame's priority list (stripping comma options such as `,omitempty`), falling back to `f.Name()`. |

## Usage Examples

### `Fields` and `Field` Helpers

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gstructs"
)

func main() {
	type User struct {
		Id   int
		Name string `params:"name" json:"user_name,omitempty" v:"required" d:"guest"`
		Pass string `my-tag1:"pass1" my-tag2:"pass2" params:"pass"`
	}
	var user *User
	fields, err := gstructs.Fields(gstructs.FieldsInput{
		Pointer:         user,
		RecursiveOption: gstructs.RecursiveOptionNone,
	})
	if err != nil {
		panic(err)
	}

	g.Dump(fields)

	// Inspect tags using Field helper methods.
	fmt.Println("Name TagJsonName:", fields[1].TagJsonName())
	fmt.Println("Name TagValid   :", fields[1].TagValid())
	fmt.Println("Name TagDefault :", fields[1].TagDefault())
	fmt.Println("Name TagMap     :", fields[1].TagMap())
}
```

Output (notice `Field` includes `Value`, `Field`, `TagName`, and `TagValue`; `TagName` and `TagValue` are empty when called via `Fields`):

```text
[
    {
        Value:    {
        },
        Field:    {
            Name:      "Id",
            PkgPath:   "",
            Type:      "int",
            Tag:       "",
            Offset:    0,
            Index:     [
                0,
            ],
            Anonymous: false,
        },
        TagName:  "",
        TagValue: "",
    },
    {
        Value:    {
        },
        Field:    {
            Name:      "Name",
            PkgPath:   "",
            Type:      "string",
            Tag:       "params:\"name\" json:\"user_name,omitempty\" v:\"required\" d:\"guest\"",
            Offset:    8,
            Index:     [
                1,
            ],
            Anonymous: false,
        },
        TagName:  "",
        TagValue: "",
    },
    {
        Value:    {
        },
        Field:    {
            Name:      "Pass",
            PkgPath:   "",
            Type:      "string",
            Tag:       "my-tag1:\"pass1\" my-tag2:\"pass2\" params:\"pass\"",
            Offset:    24,
            Index:     [
                2,
            ],
            Anonymous: false,
        },
        TagName:  "",
        TagValue: "",
    },
]
Name TagJsonName: user_name
Name TagValid   : required
Name TagDefault : guest
Name TagMap     : map[d:guest json:user_name,omitempty params:name v:required]
```

### `FieldMap` with Embedded Struct Recursion

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gstructs"
)

func main() {
	type Base struct {
		Id int `params:"id"`
	}
	type User struct {
		Base
		Name string `params:"name"`
		Pass string `my-tag1:"pass1" params:"pass"`
	}

	m, err := gstructs.FieldMap(gstructs.FieldMapInput{
		Pointer:          new(User),
		PriorityTagArray: []string{"params"},
		RecursiveOption:  gstructs.RecursiveOptionEmbedded,
	})
	if err != nil {
		panic(err)
	}
	for k, f := range m {
		fmt.Printf("key=%s -> field=%s (kind=%s)\n", k, f.Name(), f.OriginalKind())
	}
}
```

### `StructType`, `TagFields`, `TagMapName`, `TagMapField`, and `ParseTag`

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gstructs"
)

func main() {
	type User struct {
		Id   int
		Name string `params:"name"`
		Pass string `my-tag1:"pass1" my-tag2:"pass2" params:"pass"`
	}

	// 1. StructType / Signature / FieldKeys (works on slices or pointers too).
	var users []*User
	st, err := gstructs.StructType(users)
	if err != nil {
		panic(err)
	}
	fmt.Println("Signature:", st.Signature())
	fmt.Println("FieldKeys:", st.FieldKeys())

	// 2. TagMapName: returns map[tagValue]fieldName.
	nameMap, _ := gstructs.TagMapName(User{}, []string{"params"})
	g.Dump(nameMap)

	// 3. TagMapField / TagFields: returns Field objects populated with TagName & TagValue.
	fieldMap, _ := gstructs.TagMapField(User{}, []string{"my-tag1", "params"})
	passField := fieldMap["pass1"]
	fmt.Printf("pass1 -> field=%s, tagName=%s, tagValue=%s\n",
		passField.Name(), passField.TagName, passField.TagValue,
	)

	// 4. ParseTag: parses a raw tag string into a map.
	parsed := gstructs.ParseTag(`v:"required" p:"id" d:"1"`)
	fmt.Println("ParseTag:", parsed)
}
```

Output:

```text
Signature: main/main.User
FieldKeys: [Id Name Pass]
{
    "name": "Name",
    "pass": "Pass",
}
pass1 -> field=Pass, tagName=my-tag1, tagValue=pass1
ParseTag: map[d:1 p:id v:required]
```
