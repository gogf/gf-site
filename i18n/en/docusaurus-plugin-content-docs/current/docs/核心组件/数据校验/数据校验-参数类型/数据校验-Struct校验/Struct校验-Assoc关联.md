---
slug: '/docs/core/gvalid-parameter-type-struct-assoc'
title: 'Struct Validation - Assoc'
sidebar_position: 1
hide_title: true
keywords: [GoFrame, GoFrame Framework, gvalid, Struct Validation, Assoc Method, Parameter Validation, Structure Validation, GoFrame v2.0, gvalid tag, Client Request Validation]
description: 'Detailed guide to using the Assoc method (v2.0+) in the GoFrame gvalid component to avoid validation pitfalls caused by struct field default values. Assoc validates structs strictly against the provided parameters rather than struct field values while still reading validation rules from struct gvalid tags, making it especially useful for validating client request parameters.'
---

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
