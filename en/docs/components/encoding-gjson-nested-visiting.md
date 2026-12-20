---
title: "General Codec - Nested Visiting"
url: "https://goframe.org/en/docs/components/encoding-gjson-nested-visiting"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson-nested-visiting.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to hierarchical data access with gjson in the GoFrame framework. Covers querying unknown data structures with default or custom separators, resolving keys containing dots via SetViolenceCheck, non-negative array index bounds without partial writes, and reference semantics when mutating returned maps or slices."
keywords: ["GoFrame", "GoFrame Framework", "gjson", "Data Hierarchical Access", "Get", "SetSplitChar", "SetViolenceCheck", "Hierarchical Separator", "Conflict Detection", "Slice Index", "Negative Index", "Reference Types", "JSON Decoding", "Go Language", "Encoding"]
---

# General Codec - Nested Visiting

## Nested Visiting

`gjson` supports hierarchical data retrieval using `.` as the default path separator. Retrieval via `Get` returns a `*gvar.Var` (allowing chained type conversions such as `.Int()`, `.Float32()`, and `.String()`), making it effortless to traverse unknown data structures.

### Example 1: Basic Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `{
	"users" : {
		"count" : 2,
		"list"  : [
			{"name" : "Ming", "score" : 60},
			{"name" : "John", "score" : 99.5}
		]
	}
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		fmt.Println("John Score:", j.Get("users.list.1.score").Float32())
	}
	// Output:
	// John Score: 99.5
}
```

As shown above, `gjson.Json` provides flexible hierarchical querying (such as `j.Get("users.list.1.score").Float32()`) to locate and convert nested fields.

### Example 2: Custom Hierarchical Separator

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	data := `{
	"users" : {
		"count" : 2,
		"list"  : [
			{"name" : "Ming", "score" : 60},
			{"name" : "John", "score" : 99.5}
		]
	}
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		j.SetSplitChar('#')
		fmt.Println("John Score:", j.Get("users#list#1#score").Float32())
	}
	// Output:
	// John Score: 99.5
}
```

You can configure a custom path separator using `SetSplitChar`.

### Example 3: Handling Keys That Contain the Separator `.`

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	data := `{
	"users" : {
		"count" : 100
	},
	"users.count" : 101
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		glog.Error(gctx.New(), err)
	} else {
		j.SetViolenceCheck(true)
		fmt.Println("Users Count:", j.Get("users.count"))
	}
	// Output:
	// Users Count: 101
}
```

Running the example prints `101`. When a key name itself contains `.`, call `SetViolenceCheck(true)` to enable conflict detection. Lookups will then prioritize exact key names before falling back to nested paths, avoiding ambiguity. Because conflict detection performs additional backtracking checks, lookup performance is lower, so it is disabled (`false`) by default.

## Precautions

### 1. Slice Index Bounds

When accessing or mutating slice elements via a hierarchical pattern, array indices **only support non-negative integers** (`>= 0`):

- **Reading (`Get`)**: Passing a negative index (such as `list.-1`) or an out-of-bounds index never panics; it returns `nil` (or the default value `def` if provided).
- **Writing / Removing (`Set` / `Remove`)**: Any pattern containing a negative array index (such as `list.-1` or a nested path like `a.b.-1.c`) is rejected immediately with a `gcode.CodeInvalidParameter` error, and **no partial writes occur** (existing data remains untouched and no intermediate nodes are created).

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	j, _ := gjson.DecodeToJson(`{"list":[1,2,3]}`)

	// Negative index in Get returns nil (or default value if provided).
	fmt.Println(j.Get("list.-1") == nil)
	fmt.Println(j.Get("list.-1", "default"))

	// Negative index in Set returns a CodeInvalidParameter error without partial writes.
	if err := j.Set("a.b.-1.c", 99); err != nil {
		fmt.Println(err)
	}
	fmt.Println(j.MustToJsonString())

	// Output:
	// true
	// default
	// invalid array index "-1" in pattern "a.b.-1.c"
	// {"list":[1,2,3]}
}
```

### 2. Returned `map` / `slice` Values Share Underlying References

In `Go`, `map` and `slice` are reference types, so mutating their entries or elements also mutates the underlying data. For performance, `gjson` does not deep-copy `map` or `slice` values returned by retrieval methods—modifying a returned `map` or `slice` will directly mutate the underlying `gjson` data.

For example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	jsonContent := []byte(`{"map":{"key":"value"}, "slice":[59,90]}`)
	j, _ := gjson.LoadJson(jsonContent)
	m := j.Get("map")
	mMap := m.Map()
	fmt.Println(mMap)

	// Change the key-value pair.
	mMap["key"] = "john"

	// It changes the underlying key-value pair.
	fmt.Println(j.Get("map").Map())

	s := j.Get("slice")
	sArray := s.Array()
	fmt.Println(sArray)

	// Change the value of specified index.
	sArray[0] = 100

	// It changes the underlying slice.
	fmt.Println(j.Get("slice").Array())

	// Output:
	// map[key:value]
	// map[key:john]
	// [59 90]
	// [100 90]
}
```
