---
title: "Generic - Usage"
url: "https://goframe.org/en/docs/components/container-gvar-example"
markdown_url: "https://goframe.org/en/docs/components/container-gvar-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 泛型类型-gvar"
published: "2024-11-24"
updated: "2024-11-24"
description: "When using the GoFrame framework, utilize the gvar.Var container for the basic usage of generic types, including basic type conversion and slice conversion. It also demonstrates how to perform JSON format data serialization and deserialization operations. With the interfaces provided by the GoFrame framework, users can easily manipulate complex data structures to achieve efficient data processing."
keywords: ["GoFrame", "GoFrame Framework", "Generic Type", "JSON Serialization", "JSON Deserialization", "Basic Type Conversion", "slice Conversion", "gvar.Var", "Marshal", "Unmarshal"]
---

# Generic - Usage

### Basic Usage

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "fmt"
)

func main() {
    var v g.Var

    v.Set("123")

    fmt.Println(v.Val())

    // Basic type conversion
    fmt.Println(v.Int())
    fmt.Println(v.Uint())
    fmt.Println(v.Float64())

    // Slice conversion
    fmt.Println(v.Ints())
    fmt.Println(v.Floats())
    fmt.Println(v.Strings())
}
```

After execution, the output is:

```html
123
123
123
123
[123]
[123]
[123]
```

### `JSON` Serialization/Deserialization

The `gvar.Var` container implements the serialization/deserialization interface of the standard library `json` data format.

1. `Marshal`

```go
    package main

    import (
        "encoding/json"
        "fmt"
        "github.com/gogf/gf/v2/frame/g"
    )

    func main() {
        type Student struct {
            Id     *g.Var
            Name   *g.Var
            Scores *g.Var
        }
        s := Student{
            Id:     g.NewVar(1),
            Name:   g.NewVar("john"),
            Scores: g.NewVar([]int{100, 99, 98}),
        }
        b, _ := json.Marshal(s)
        fmt.Println(string(b))
    }
```

After execution, the output is:

```bash
    {"Id":1,"Name":"john","Scores":[100,99,98]}
```

2. `Unmarshal`

```go
    package main

    import (
        "encoding/json"
        "fmt"
        "github.com/gogf/gf/v2/frame/g"
    )

    func main() {
        b := []byte(`{"Id":1,"Name":"john","Scores":[100,99,98]}`)
        type Student struct {
            Id     *g.Var
            Name   *g.Var
            Scores *g.Var
        }
        s := Student{}
        json.Unmarshal(b, &s)
        fmt.Println(s)
    }
```

After execution, the output is:

```bash
    {1 john [100,99,98]}
```
