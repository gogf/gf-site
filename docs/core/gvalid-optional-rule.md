---
title: "数据校验-可选校验"
url: "https://goframe.org/docs/core/gvalid-optional-rule"
markdown_url: "https://goframe.org/docs/core/gvalid-optional-rule.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "使用GoFrame框架进行数据校验，尤其是针对可选校验规则的使用。当校验规则中不包含required时，可选校验规则不会强制校验空字符串或nil值。文档提供了多个实际代码示例，展示了在Go语言中通过GoFrame框架实现可选数据校验的过程和注意事项，适合开发者在项目中应用。"
keywords: ["GoFrame", "GoFrame框架", "数据校验", "可选校验", "校验规则", "示例", "校验组件", "参数校验", "编程", "GoFrame框架"]
---

# 数据校验-可选校验

## 可选校验规则

当给定的数据校验规则中不包含 `required*` 规则时，表示该规则不是一个必须规则。如果当给定的值为 `nil` 或者 `空字符串` 时，将会忽略其校验。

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

    // Output:
    // <nil>
}
```

执行后，终端输出：

```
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

```
{
    "password": {
        "same": "The password value `123456` must be the same as field password2",
    },
}
```
