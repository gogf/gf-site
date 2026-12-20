---
title: "Type Conversion - Map"
url: "https://goframe.org/en/docs/core/gconv-map"
markdown_url: "https://goframe.org/en/docs/core/gconv-map.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Type Conversion"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to map conversion functions in GoFrame gconv, covering Map, MapStrStr, Maps/SliceMap, MapToMap, and MapToMaps with MapOption configuration. Explains default struct tag priority (gconv, param, c, p, json), why omitempty requires MapOption{OmitEmpty: true}, recursive conversion with Deep: true, JSON string and even/odd slice conversion, and migration from deprecated *Deep functions."
keywords: ["GoFrame", "GoFrame Framework", "Type Conversion", "gconv", "Map Conversion", "MapOption", "MapStrStr", "Maps", "SliceMap", "MapToMap", "MapToMaps", "Property Tags", "omitempty", "Recursive Conversion", "Custom Tags", "JSON to Map", "Slice to Map"]
---

# Type Conversion - Map

The `gconv` package provides a full suite of map conversion helpers supporting conversion from any `map`, `struct` / `*struct`, JSON object `string` / `[]byte`, or even/odd-indexed slice/array into `map[string]any`, `map[string]string`, map slices, or arbitrarily typed maps. Package-level conversion helpers return `nil` if the input cannot be converted.

## Method Signatures and `MapOption`

Common map conversion functions (source: `util/gconv/gconv_map.go`, `gconv_maps.go`, `gconv_maptomap.go`, `gconv_maptomaps.go`):

```go
// Convert any value to map[string]any
func Map(value any, option ...MapOption) map[string]any

// Convert any value to map[string]string
func MapStrStr(value any, option ...MapOption) map[string]string

// Convert a slice, JSON array string/[]byte, etc. to []map[string]any
func Maps(value any, option ...MapOption) []map[string]any

// SliceMap is an alias of Maps
func SliceMap(anyInput any, option ...MapOption) []map[string]any

// Convert any map (or map-convertible value) to a target map pointer (e.g., *map[int]string, *map[string]User)
func MapToMap(params any, pointer any, mapping ...map[string]string) error

// Convert a slice ([]map, []*map, []struct, []*struct) to a target map slice pointer (e.g., *[]map[string]string)
func MapToMaps(params any, pointer any, mapping ...map[string]string) error
```

`MapOption` is defined as follows (source: `util/gconv/internal/converter/converter_map.go`):

```go
type MapOption struct {
	// Recursively convert nested struct/*struct, map, and slice attributes
	Deep bool

	// Ignore struct attributes tagged with `omitempty` when their values are empty (nil, 0, "", empty slice/map, etc.)
	OmitEmpty bool

	// Custom priority struct tag names (prepended ahead of default tag priority)
	Tags []string

	// Whether to continue converting remaining elements if one element fails
	ContinueOnError bool
}
```

:::warning Deprecated `*Deep` Functions
The following legacy functions are marked `Deprecated` in the source code—use `MapOption{Deep: true}` instead:

| Deprecated Function | Recommended Replacement |
| --- | --- |
| `gconv.MapDeep(value, tags...)` | `gconv.Map(value, gconv.MapOption{Deep: true, Tags: tags})` |
| `gconv.MapStrStrDeep(value, tags...)` | `gconv.MapStrStr(value, gconv.MapOption{Deep: true, Tags: tags})` |
| `gconv.MapsDeep(value, tags...)` | `gconv.Maps(value, gconv.MapOption{Deep: true, Tags: tags})` |
| `gconv.SliceMapDeep(value)` | `gconv.SliceMap(value, gconv.MapOption{Deep: true})` |
:::

:::tip Handling Conversion Errors Explicitly
Package-level `gconv.Map`, `gconv.MapStrStr`, and `gconv.Maps` ignore internal errors and return the converted map (or `nil`). When explicit error handling is required, call `converter.Map`, `converter.MapStrStr`, or `converter.SliceMap` on `gconv.NewConverter()`; see [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter).
:::

## Basic Example

`gconv.Map` accepts structs, struct pointers, maps of any key/value types, JSON object strings / `[]byte`, and slices/arrays (even indices become keys, odd indices become values; if the length is odd, the last key's value is `nil`):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid  int    `c:"uid"`
		Name string `c:"name"`
	}
	// Struct value
	g.Dump(gconv.Map(User{
		Uid:  1,
		Name: "john",
	}))
	// Struct pointer
	g.Dump(gconv.Map(&User{
		Uid:  1,
		Name: "john",
	}))
	// Arbitrary map type
	g.Dump(gconv.Map(map[int]int{
		100: 10000,
	}))
	// JSON object string or []byte
	g.Dump(gconv.Map(`{"id":1,"name":"john"}`))
	g.Dump(gconv.Map([]byte(`{"city":"Beijing"}`)))
	// Even/odd-indexed slice: even index as key, odd index as value (trailing odd element maps to nil)
	g.Dump(gconv.Map([]string{"k1", "v1", "k2", "v2"}))
	g.Dump(gconv.Map([]string{"k1", "v1", "k2"}))
}
```

After execution, the terminal outputs:

```
{
    "name": "john",
    "uid":  1,
}
{
    "name": "john",
    "uid":  1,
}
{
    "100": 10000,
}
{
    "id":   1,
    "name": "john",
}
{
    "city": "Beijing",
}
{
    "k1": "v1",
    "k2": "v2",
}
{
    "k1": "v1",
    "k2": nil,
}
```

## Property Tags and `omitempty`

When converting `struct` or `*struct` values, only exported fields (uppercase first letter) are converted. The default tag priority order is defined by `gtag.StructTagPriority` (source: `util/gtag/gtag.go`):

**`gconv` > `param` > `c` > `p` > `json`** (falling back to the Go struct field name when no matching tag is present; short tags `c`/`p` or standard `json` are recommended).

Supported tag options:

- **`-` ignore field**: e.g., `` `c:"-"` `` or `` `json:"-"` `` omits the field from the converted map;
- **`omitempty` omit empty values**: e.g., `` `c:"nickname,omitempty"` `` or `` `json:"nickname,omitempty"` ``. **Note**: per `converter_map.go`, `,omitempty` **only filters empty values** (`nil`, `0`, `""`, empty slice/map, etc.) **when `gconv.MapOption{OmitEmpty: true}` is passed**. Without `OmitEmpty: true`, the key is still included with its empty value.

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid      int
		Name     string `c:"-"`
		NickName string `c:"nickname,omitempty"`
		Pass1    string `c:"password1"`
		Pass2    string `c:"password2"`
	}
	user := User{
		Uid:   100,
		Name:  "john",
		Pass1: "123",
		Pass2: "456",
	}

	// Default call: omitempty is NOT enforced, so "nickname": "" is kept
	g.Dump(gconv.Map(user))

	// With OmitEmpty: true, empty fields marked with omitempty are omitted
	g.Dump(gconv.Map(user, gconv.MapOption{OmitEmpty: true}))
}
```

After execution, the terminal outputs:

```
{
    "Uid":       100,
    "nickname":  "",
    "password1": "123",
    "password2": "456",
}
{
    "Uid":       100,
    "password1": "123",
    "password2": "456",
}
```

## Custom Tags

You can define custom struct tags and specify their priority via `gconv.MapOption{Tags: []string{...}}`. Custom tags are prepended ahead of the default priority list (`gconv, param, c, p, json`). A single comma-separated string element (e.g., `[]string{"my-tag,orm"}`) is also supported.

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Id   int    `c:"uid"`
		Name string `my-tag:"nick-name" c:"name"`
	}
	user := &User{
		Id:   1,
		Name: "john",
	}
	g.Dump(gconv.Map(user, gconv.MapOption{
		Tags: []string{"my-tag"},
	}))
}
```

After execution, the output is:

```
{
    "nick-name": "john",
    "uid":       1,
}
```

## Recursive Conversion (`Deep: true`)

By default, when a named struct field holds another `struct` or `*struct` (not an untagged embedded struct), `gconv.Map(user)` keeps that nested struct value as-is. To recursively convert nested structs, maps, and slice elements into `map[string]any`, pass `gconv.MapOption{Deep: true}`:

```go
package main

import (
	"fmt"
	"reflect"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type Base struct {
		Id   int    `c:"id"`
		Date string `c:"date"`
	}
	type User struct {
		UserBase Base   `c:"base"`
		Passport string `c:"passport"`
		Password string `c:"password"`
		Nickname string `c:"nickname"`
	}
	user := &User{
		UserBase: Base{
			Id:   1,
			Date: "2026-01-01",
		},
		Passport: "john",
		Password: "123456",
		Nickname: "JohnGuo",
	}

	m1 := gconv.Map(user)
	m2 := gconv.Map(user, gconv.MapOption{Deep: true})
	g.Dump(m1, m2)
	fmt.Println(reflect.TypeOf(m1["base"]))
	fmt.Println(reflect.TypeOf(m2["base"]))
}
```

After execution, the terminal output is:

```
{
    "base":     {
        Id:   1,
        Date: "2026-01-01",
    },
    "nickname": "JohnGuo",
    "passport": "john",
    "password": "123456",
}
{
    "base":     {
        "date": "2026-01-01",
        "id":   1,
    },
    "nickname": "JohnGuo",
    "passport": "john",
    "password": "123456",
}
main.Base
map[string]interface {}
```

## Other Map Conversion Functions

### `MapStrStr`: Convert to String Key-Value Map

`gconv.MapStrStr` converts any `map`, `struct`, or JSON object string into `map[string]string`, supporting `gconv.MapOption` (`Deep`, `OmitEmpty`, `Tags`, etc.):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Uid      int    `c:"uid"`
		Name     string `c:"name"`
		NickName string `c:"nickname,omitempty"`
	}
	m := gconv.MapStrStr(User{Uid: 100, Name: "john"}, gconv.MapOption{
		OmitEmpty: true,
	})
	g.Dump(m)
}
```

Output:

```
{
    "name": "john",
    "uid":  "100",
}
```

### `Maps` / `SliceMap`: Convert to Map Slice

`gconv.Maps` (and its alias `gconv.SliceMap`) converts struct slices, map slices, or JSON array strings / `[]byte` into `[]map[string]any`, also supporting `gconv.MapOption`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	type User struct {
		Id   int    `c:"uid"`
		Name string `c:"name"`
	}
	// Struct slice to []map[string]any
	list := gconv.Maps([]User{
		{Id: 1, Name: "john"},
		{Id: 2, Name: "smith"},
	})
	g.Dump(list)

	// JSON array string to []map[string]any
	jsonList := gconv.SliceMap(`[{"uid":1,"name":"john"},{"uid":2,"name":"smith"}]`)
	g.Dump(jsonList)
}
```

### `MapToMap` and `MapToMaps`: Arbitrary Typed Map Conversion

When converting into a specifically typed map (e.g., `map[int]string`, `map[string]User`) or typed map slice (e.g., `[]map[string]string`), use `gconv.MapToMap` and `gconv.MapToMaps` (internally delegated to `gconv.Scan`, with an optional `mapping` parameter for struct-valued entries):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	// map[string]any -> map[int]string
	var intStrMap map[int]string
	if err := gconv.MapToMap(map[string]any{"1": 100, "2": "hello"}, &intStrMap); err != nil {
		panic(err)
	}
	g.Dump(intStrMap)

	// []map[string]any -> []map[string]string
	var strMapSlice []map[string]string
	srcSlice := []map[string]any{
		{"id": 1, "name": "john"},
		{"id": 2, "name": "smith"},
	}
	if err := gconv.MapToMaps(srcSlice, &strMapSlice); err != nil {
		panic(err)
	}
	g.Dump(strMapSlice)
}
```

After execution, the output is:

```
{
    1: "100",
    2: "hello",
}
[
    {
        "id":   "1",
        "name": "john",
    },
    {
        "id":   "2",
        "name": "smith",
    },
]
```

## Related Documentation

- [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct)
- [Type Conversion - Scan](https://goframe.org/en/docs/core/gconv-scan)
- [Type Conversion - ScanList](https://goframe.org/en/docs/core/gconv-scan-list)
- [Type Conversion - Dynamic & Pointer](https://goframe.org/en/docs/core/gconv-dynamic-and-ptr)
- [Type Conversion - Converter](https://goframe.org/en/docs/core/gconv-converter)
