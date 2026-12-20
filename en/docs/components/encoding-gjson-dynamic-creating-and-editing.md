---
title: "General Codec - Dynamic Creation and Modification"
url: "https://goframe.org/en/docs/components/encoding-gjson-dynamic-creating-and-editing"
markdown_url: "https://goframe.org/en/docs/components/encoding-gjson-dynamic-creating-and-editing.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Encoding & Decoding / 通用编解码-gjson"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to dynamically creating, modifying, and deleting hierarchical data structures with gjson in the GoFrame framework. Demonstrates Set/MustSet for building objects and arrays, Append/MustAppend for slices, and clearly distinguishes Set(pattern, nil) (sets value to null) from Remove/MustRemove (actually deletes keys or array elements)."
keywords: ["GoFrame", "GoFrame Framework", "gjson", "Dynamic Creation", "Dynamic Modification", "Dynamic Removal", "Set", "MustSet", "Remove", "MustRemove", "Append", "MustAppend", "Data Structure", "JSON Parsing", "Encoding", "Go Language"]
---

# General Codec - Dynamic Creation and Modification

In addition to flexibly parsing and querying unknown data structures, `gjson` supports dynamically creating, modifying, and removing hierarchical nodes at runtime.

## Dynamic Creation

### Example 1: Simple Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	j := gjson.New(nil)
	_ = j.Set("name", "John")
	_ = j.Set("score", 99.5)
	fmt.Printf(
		"Name: %s, Score: %v\n",
		j.Get("name").String(),
		j.Get("score").Float32(),
	)
	fmt.Println(j.MustToJsonString())

	// Output:
	// Name: John, Score: 99.5
	// {"name":"John","score":99.5}
}
```

### Example 2: Creating Arrays

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	j := gjson.New(nil)
	for i := 0; i < 5; i++ {
		_ = j.Set(fmt.Sprintf(`%d.id`, i), i)
		_ = j.Set(fmt.Sprintf(`%d.name`, i), fmt.Sprintf(`student-%d`, i))
	}
	fmt.Println(j.MustToJsonString())

	// Output:
	// [{"id":0,"name":"student-0"},{"id":1,"name":"student-1"},{"id":2,"name":"student-2"},{"id":3,"name":"student-3"},{"id":4,"name":"student-4"}]
}
```

## Dynamic Modification

After loading data with `gjson`, you can add or update values along any hierarchical path with `Set` / `MustSet`, or append elements to a slice with `Append` / `MustAppend`:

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
			{"name" : "John", "score" : 59}
		]
	}
}`
	if j, err := gjson.DecodeToJson(data); err != nil {
		panic(err)
	} else {
		_ = j.Set("users.list.1.score", 100)
		fmt.Println("John Score:", j.Get("users.list.1.score").Float32())
		fmt.Println(j.MustToJsonString())
	}
	// Output:
	// John Score: 100
	// {"users":{"count":2,"list":[{"name":"Ming","score":60},{"name":"John","score":100}]}}
}
```

## Dynamic Removal

:::warning `Set(pattern, nil)` Does Not Delete Nodes
Calling `j.Set(pattern, nil)` **only assigns `nil` (serialized as `null` in `JSON`) to the key or array element**—it does not delete the key or shrink the slice. To actually delete a map key or remove a slice element, you must call `j.Remove(pattern)` or `j.MustRemove(pattern)`.
:::

The following example contrasts `Set(pattern, nil)` with `Remove` / `MustRemove` for both map keys and array elements:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/encoding/gjson"
)

func main() {
	j, _ := gjson.DecodeToJson(`{"name":"John","age":18,"tags":["go","gf","json"]}`)

	// Set with nil sets the value to null; the key still exists.
	_ = j.Set("age", nil)
	fmt.Println(j.MustToJsonString())

	// Remove deletes the key from the map and removes the element at index 1 from the slice.
	_ = j.Remove("age")
	j.MustRemove("tags.1")
	fmt.Println(j.MustToJsonString())

	// Output:
	// {"age":null,"name":"John","tags":["go","gf","json"]}
	// {"name":"John","tags":["go","json"]}
}
```

With runtime mutation methods such as `Set` / `MustSet`, `Append` / `MustAppend`, and `Remove` / `MustRemove`, building, reshaping, and re-encoding complex hierarchical data structures becomes straightforward and concise.
