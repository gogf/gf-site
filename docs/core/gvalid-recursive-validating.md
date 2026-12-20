---
title: "数据校验-递归校验"
url: "https://goframe.org/docs/core/gvalid-recursive-validating"
markdown_url: "https://goframe.org/docs/core/gvalid-recursive-validating.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `gvalid` 数据校验组件的递归校验（嵌套校验）特性。支持对 `struct`、`slice`、`array`、`map` 等复杂数据类型进行自动递归校验，通过多个示例演示嵌套结构体的校验行为，重点说明空结构体值与结构体指针在递归校验中的差异，并介绍如何通过 `nv` 标签或 `NoValidation()` 接口跳过特定字段的递归校验。"
keywords: ["GoFrame", "GoFrame框架", "数据校验", "gvalid", "递归校验", "嵌套校验", "struct校验", "map校验", "slice校验", "array校验", "空对象校验", "结构体指针", "跳过校验", "nv标签", "NoValidation", "iNoValidation"]
---

# 数据校验-递归校验

校验组件支持强大的递归校验（嵌套校验）特性。如果给定的校验数据中的属性或者键值为`struct`/`map`/`slice`类型时，将会被自动执行递归校验。我们来看几个示例：

## 示例1，递归校验：`struct`

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

type SearchReq struct {
    Key    string `v:"required"`
    Option SearchOption
}

type SearchOption struct {
    Page int `v:"min:1"`
    Size int `v:"max:100"`
}

func main() {
    var (
        ctx = gctx.New()
        req = SearchReq{
            Key: "GoFrame",
            Option: SearchOption{
                Page: 1,
                Size: 10000,
            },
        }
    )
    err := g.Validator().Data(req).Run(ctx)
    fmt.Println(err)
}
```

执行后，终端输出：

```
The Size value `10000` must be equal or lesser than 100
```

## 示例2，递归校验：`slice`

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Student struct {
        Name string `v:"required#Student Name is required"`
        Age  int
    }
    type Teacher struct {
        Name     string
        Students []Student
    }
    var (
        ctx     = gctx.New()
        teacher = Teacher{}
        data    = g.Map{
            "name":     "john",
            "students": `[{"age":2},{"name":"jack", "age":4}]`,
        }
    )
    err := g.Validator().Assoc(data).Data(teacher).Run(ctx)
    fmt.Println(err)
}
```

执行后，终端输出：

```
Student Name is required
```

## 示例3，递归校验：`map`

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Student struct {
        Name string `v:"required#Student Name is required"`
        Age  int
    }
    type Teacher struct {
        Name     string
        Students map[string]Student
    }
    var (
        ctx     = gctx.New()
        teacher = Teacher{
            Name: "Smith",
            Students: map[string]Student{
                "john": {Name: "", Age: 18},
            },
        }
    )
    err := g.Validator().Data(teacher).Run(ctx)
    fmt.Println(err)
}
```

执行后，终端输出：

```
Student Name is required
```

## 注意事项：空对象对递归校验的影响

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Student struct {
        Name string `v:"required"`
    }
    type Teacher struct {
        Students Student
    }
    var (
        ctx     = gctx.New()
        teacher = Teacher{}
        data    = g.Map{
            "students": nil,
        }
    )
    err := g.Validator().Assoc(data).Data(teacher).Run(ctx)
    fmt.Println(err)
}
```

执行后，终端输出：

```text
The Name field is required
```

有同学可能会觉得奇怪，明明我都没有传递 `Student` 字段值，为什么还会递归校验 `Student` 结构体里面的 `Name` 字段？这是因为这里的 `Student` 属性是个空结构体，是带有默认值的（`Name` 默认值为空字符串）。递归校验里面，虽然 `Student` 不是必须参数，这个意思是你可以不传递，但是只要传递了就会按照里面属性的校验规则执行校验（带有默认值的空对象也算是有值）。可以对比和以下代码的差别：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Student struct {
        Name string `v:"required"`
    }
    type Teacher struct {
        Students *Student
    }
    var (
        ctx     = gctx.New()
        teacher = Teacher{}
        data    = g.Map{
            "students": nil,
        }
    )
    err := g.Validator().Assoc(data).Data(teacher).Run(ctx)
    fmt.Println(err)
}
```

和前一示例的唯一差异在于 `Student` 属性从结构体改为了结构体指针 `*Student`，这样该属性在未赋值时为 `nil` 指针而不再包含零值结构体。执行后，终端输出 `<nil>`，表示校验通过。

## 跳过特定字段的递归校验

如果结构体中包含某些不需要递归检查内部属性的嵌套字段（如透传载荷、第三方库结构体或大体积集合），可以通过以下两种机制在递归阶段跳过校验（源码见 `util/gvalid/gvalid_validator_check_struct.go`）：

1. **字段级标签 `nv`**（常量 `gtag.NoValidation`）：为需要跳过递归校验的字段添加 `` `nv:""` `` 标签（不影响外层字段自身声明的 `v`/`valid` 校验规则）；
2. **类型级接口 `NoValidation()`**（隐式接口 `iNoValidation`）：为自定义类型实现 `NoValidation()` 方法（如框架内置的 `*gtime.Time`），该类型作为结构体成员字段时将自动跳过递归校验。

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

type Extra struct {
    Code string `v:"required"`
}

type PassThrough struct {
    Token string `v:"required"`
}

// 实现 NoValidation() 方法后，作为其他结构体字段时自动跳过递归校验
func (PassThrough) NoValidation() {}

type BizReq struct {
    Name  string      `v:"required"`
    Extra Extra       `nv:""` // 通过 nv 标签跳过递归校验
    Raw   PassThrough         // 通过 NoValidation() 接口跳过递归校验
}

func main() {
    var (
        ctx = gctx.New()
        req = BizReq{
            Name: "john",
        }
    )
    err := g.Validator().Data(req).Run(ctx)
    fmt.Println(err)
}
```

执行后，终端输出：

```text
<nil>
```

关于 `nv` 标签与 `NoValidation()` 接口的值/指针接收者差异、执行边界及更多示例，请参考专门章节：[数据校验-跳过校验](https://goframe.org/docs/core/gvalid-skip-validation)。
