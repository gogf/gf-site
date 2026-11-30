---
title: "Safe Type - Usage"
url: "https://goframe.org/en/docs/components/container-gtype-example"
markdown_url: "https://goframe.org/en/docs/components/container-gtype-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 安全类型-gtype"
published: "2024-11-24"
updated: "2024-11-24"
description: "Implement concurrent safe basic type operations using the gtype module in the GoFrame framework. The example code demonstrates how to create and operate on thread-safe basic types, such as increment and decrement operations on integer types, as well as JSON serialization and deserialization functions of gtype container types, helping developers manage data conveniently."
keywords: ["GoFrame", "GoFrame framework", "gtype", "concurrent safety", "JSON serialization", "Go language", "basic usage", "thread safety", "container type", "data manipulation"]
---

# Safe Type - Usage

The use of `gtype` concurrent safe basic types is very simple, often similar to the following methods (taking the `gtype.Int` type as an example):

```go
func NewInt(value ...int) *Int
func (v *Int) Add(delta int) (new int)
func (v *Int) Cas(old, new int) bool
func (v *Int) Clone() *Int
func (v *Int) Set(value int) (old int)
func (v *Int) String() string
func (v *Int) Val() int
```

## Basic Usage

```go
package main

import (
    "github.com/gogf/gf/v2/container/gtype"
    "fmt"
)

func main() {
    // Create a concurrently safe basic type object for Int
    i := gtype.NewInt()

    // Set the value
    fmt.Println(i.Set(10))

    // Get the value
    fmt.Println(i.Val())

    // Decrement by 1, and return the modified value
    fmt.Println(i.Add(-1))
}
```

After execution, the output result is:

```0
10
9
```

## `JSON` Serialization/Deserialization

All container types under the `gtype` module implement the serialization/deserialization interface of the standard library `json` data format.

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

After execution, the output result:

```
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
    json.Unmarshal(b, &s)
    fmt.Println(s)
}
```

After execution, the output result:

```
{1 john [100,99,98]}
```
