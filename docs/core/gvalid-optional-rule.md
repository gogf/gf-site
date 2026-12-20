---
title: "数据校验-可选校验"
url: "https://goframe.org/docs/core/gvalid-optional-rule"
markdown_url: "https://goframe.org/docs/core/gvalid-optional-rule.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架 `gvalid` 数据校验组件中的可选校验规则使用方法。当校验规则中不包含 `required*` 规则时，对于 `nil` 或空字符串将忽略校验。通过空字符串、空指针属性、空整型属性和 `map` 传参四个实际代码示例，帮助开发者理解可选校验的处理逻辑及注意事项（如 `0` 和 `false` 仍会被校验），并说明与 `nv` 跳过递归校验机制的区别。"
keywords: ["GoFrame", "GoFrame框架", "数据校验", "gvalid", "可选校验", "校验规则", "required规则", "空字符串", "空指针", "零值校验", "结构体校验", "Map校验", "跳过校验", "nv标签", "参数校验", "代码示例"]
---

# 数据校验-可选校验

## 可选校验规则

当给定的数据校验规则中不包含`required*`规则时，表示该规则不是一个必须规则。如果当给定的值为`nil`或者`空字符串`时，将会忽略其校验。

## 示例1，空字符串

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Params struct {
        Page      int    `v:"required|min:1         # page is required"`
        Size      int    `v:"required|between:1,100 # size is required"`
        ProjectId string `v:"between:1,10000        # project id must between {min}, {max}"`
    }
    var (
        ctx = gctx.New()
        obj = &Params{
            Page: 1,
            Size: 10,
        }
    )

    err := g.Validator().Data(obj).Run(ctx)
    fmt.Println(err)

    // Output:
    // <nil>
}
```

## 示例2，空指针属性

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gvar"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Params struct {
        Page      int       `v:"required|min:1         # page is required"`
        Size      int       `v:"required|between:1,100 # size is required"`
        ProjectId *gvar.Var `v:"between:1,10000        # project id must between {min}, {max}"`
    }
    var (
        ctx = gctx.New()
        obj = &Params{
            Page: 1,
            Size: 10,
        }
    )
    err := g.Validator().Data(obj).Run(ctx)
    fmt.Println(err)

    // Output:
    // <nil>
}
```

## 示例3，空整型属性

**需要注意的是，如果键值为 `0` 或者 `false`，参数值将仍然会被校验。**

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Params struct {
        Page      int `v:"required|min:1         # page is required"`
        Size      int `v:"required|between:1,100 # size is required"`
        ProjectId int `v:"between:1,10000        # project id must between {min}, {max}"`
    }
    var (
        ctx = gctx.New()
        obj = &Params{
            Page: 1,
            Size: 10,
        }
    )
    err := g.Validator().Data(obj).Run(ctx)
    fmt.Println(err)
}
```

执行后，终端输出：

```text
project id must between 1, 10000
```

## 示例4，通过 `map` 传参

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx    = gctx.New()
        params = map[string]interface{}{
            "passport":  "",
            "password":  "123456",
            "password2": "1234567",
        }
        rules = []string{
            "passport@length:6,16",
            "password@required|length:6,16|same:password2",
            "password2@required|length:6,16",
        }
    )
    err := g.Validator().Rules(rules).Data(params).Run(ctx)
    if err != nil {
        g.Dump(err.Maps())
    }
}
```

需要注意，其中的 `passport` 键名并没有 `required` 规则，因此即便给定的 `passport` 参数为空字符串，不满足规则时，也并没有报错，因为校验组件将其看做可选校验规则。

执行后，终端输出：

```text
{
    "password": {
        "same": "The password value `123456` must be the same as field password2 value `1234567`",
    },
}
```

:::tip 可选校验 vs 跳过校验
- **可选校验**适用于“字段为空（`nil` 或空字符串）时不校验、非空时正常校验”的场景；
- 如果需要完全跳过结构体中某个嵌套 `struct`、`slice`、`array`、`map` 字段的递归校验（即使字段非空），请使用 `nv` 标签或 `NoValidation()` 接口，详见：[数据校验-跳过校验](https://goframe.org/docs/core/gvalid-skip-validation)。
:::
