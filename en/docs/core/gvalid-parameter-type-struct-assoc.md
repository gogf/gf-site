---
title: "Struct Validation - Assoc"
url: "https://goframe.org/en/docs/core/gvalid-parameter-type-struct-assoc"
markdown_url: "https://goframe.org/en/docs/core/gvalid-parameter-type-struct-assoc.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation / 数据校验-参数类型 / 数据校验-Struct校验"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to using the Assoc method (v2.0+) in the GoFrame gvalid component to avoid validation pitfalls caused by struct field default values. Assoc validates structs strictly against the provided parameters rather than struct field values while still reading validation rules from struct gvalid tags, making it especially useful for validating client request parameters."
keywords: ["GoFrame", "GoFrame Framework", "gvalid", "Struct Validation", "Assoc Method", "Parameter Validation", "Structure Validation", "GoFrame v2.0", "gvalid tag", "Client Request Validation"]
---

# Struct Validation - Assoc

To avoid confusion caused by default values in structs, starting from `GoFrame v2.0`, we added an `Assoc` method so that struct validation is performed strictly against the given parameters rather than the struct's field values (avoiding interference from struct field default values), while validation rules are still automatically read from the struct's `gvalid tag`.

:::tip
This feature is particularly useful for scenarios involving validation of client request parameters.
:::

## Usage Example

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type User struct {
        Name string `v:"required#Please enter user name"`
        Type int    `v:"required#Please select user type"`
    }
    var (
        ctx  = gctx.New()
        user = User{}
        data = g.Map{
            "name": "john",
        }
    )
    err := g.Validator().Assoc(data).Data(user).Run(ctx)
    if err != nil {
        g.Dump(err.Items())
    }
}
```

After execution, the terminal outputs:

```text
[
    {
        "Type": {
            "required": "Please select user type"
        }
    }
]
```

As shown above, the `required` validation rule for the struct field `Type` is not affected by its default value and still executes the expected validation check.
