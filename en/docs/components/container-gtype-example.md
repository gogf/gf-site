---
title: "Safe Type - Usage"
url: "https://goframe.org/en/docs/components/container-gtype-example"
markdown_url: "https://goframe.org/en/docs/components/container-gtype-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 安全类型-gtype"
published: "2024-11-24"
updated: "2026-12-18"
description: "Basic usage guide for concurrency-safe types in GoFrame's gtype package, including the complete method list of gtype.Int, method availability differences across numeric and reference types (Add/Cas), atomic read/write/increment examples, and JSON marshaling and unmarshaling."
keywords: ["GoFrame", "GoFrame framework", "gtype", "concurrent safety", "JSON serialization", "JSON deserialization", "Go language", "basic usage", "thread safety", "container type", "data manipulation", "DeepCopy", "MarshalJSON", "UnmarshalJSON", "UnmarshalValue", "Cas", "Add"]
---

# Safe Type - Usage

Using `gtype` concurrency-safe basic types is straightforward. Taking `gtype.Int` as an example, its complete exported methods are:

```go
func NewInt(value ...int) *Int
func (v *Int) Add(delta int) (new int)
func (v *Int) Cas(old, new int) (swapped bool)
func (v *Int) Clone() *Int
func (v *Int) DeepCopy() any
func (v Int) MarshalJSON() ([]byte, error)
func (v *Int) Set(value int) (old int)
func (v *Int) String() string
func (v *Int) UnmarshalJSON(b []byte) error
func (v *Int) UnmarshalValue(value any) error
func (v *Int) Val() int
```

:::note
- `Add` is only available on **numeric types** (`Byte`, `Int`, `Int32`, `Int64`, `Uint`, `Uint32`, `Uint64`, `Float32`, `Float64`).
- `Cas` is only available on **numeric types** and `Bool`; `String`, `Bytes`, `Interface`, and `Any` do **not** have `Add` or `Cas`.
- `Clone`, `DeepCopy`, `Set`, `Val`, `String`, `MarshalJSON`, `UnmarshalJSON`, and `UnmarshalValue` are supported across all 14 types.
- For the full type comparison matrix, detailed method semantics, and `atomic.Value` caveats, see [Safe Type - Methods](https://goframe.org/en/docs/components/container-gtype-funcs).
:::

## Basic Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gtype"
)

func main() {
	// Create a concurrency-safe Int object
	i := gtype.NewInt()

	// Set the value (returns the previous value)
	fmt.Println(i.Set(10))

	// Get the value
	fmt.Println(i.Val())

	// Decrement by 1 and return the updated value
	fmt.Println(i.Add(-1))
}
```

After execution, the output is:

```text
0
10
9
```

## `JSON` Serialization/Deserialization

All types under the `gtype` package implement the standard library `encoding/json` serialization/deserialization interfaces (`MarshalJSON` / `UnmarshalJSON`), as well as `GoFrame`'s `UnmarshalValue` interface.

1. `Marshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gtype"
)

func main() {
	type Student struct {
		Id     *gtype.Int
		Name   *gtype.String
		Scores *gtype.Interface
	}
	s := Student{
		Id:     gtype.NewInt(1),
		Name:   gtype.NewString("john"),
		Scores: gtype.NewInterface([]int{100, 99, 98}),
	}
	b, _ := json.Marshal(s)
	fmt.Println(string(b))
}
```

After execution, the output is:

```text
{"Id":1,"Name":"john","Scores":[100,99,98]}
```

2. `Unmarshal`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/container/gtype"
)

func main() {
	b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
	type Student struct {
		Id     *gtype.Int
		Name   *gtype.String
		Scores *gtype.Interface
	}
	s := Student{}
	_ = json.Unmarshal(b, &s)
	fmt.Println(s)
}
```

After execution, the output is:

```text
{1 john [100,99,98]}
```
