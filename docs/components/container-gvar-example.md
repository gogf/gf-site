---
title: "泛型类型-基本使用"
url: "https://goframe.org/docs/components/container-gvar-example"
markdown_url: "https://goframe.org/docs/components/container-gvar-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 泛型类型-gvar"
published: "2024-10-21"
updated: "2024-11-11"
description: "在使用GoFrame框架时，利用gvar.Var容器进行泛型类型的基本使用，包括基本类型转换和slice转换。还展示了如何实现JSON格式的数据序列化和反序列化操作，借助GoFrame框架提供的接口，用户能够轻松操作复杂数据结构，实现高效的数据处理。"
keywords: ["GoFrame", "GoFrame框架", "泛型类型", "JSON序列化", "JSON反序列化", "基本类型转换", "slice转换", "gvar.Var", "Marshal", "Unmarshal"]
---

# 泛型类型-基本使用

### 基本使用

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

    // 基本类型转换
    fmt.Println(v.Int())
    fmt.Println(v.Uint())
    fmt.Println(v.Float64())

    // slice转换
    fmt.Println(v.Ints())
    fmt.Println(v.Floats())
    fmt.Println(v.Strings())
}
```

执行后，输出结果为：

```html
123
123
123
123
[123]
[123]
[123]
```

### `JSON` 序列化/反序列

`gvar.Var` 容器实现了标准库 `json` 数据格式的序列化/反序列化接口。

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

执行后，输出结果：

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

执行后，输出结果：

```bash
    {1 john [100,99,98]}
```
