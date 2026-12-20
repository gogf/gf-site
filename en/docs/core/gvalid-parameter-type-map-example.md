---
title: "Map Validation - Example"
url: "https://goframe.org/en/docs/core/gvalid-parameter-type-map-example"
markdown_url: "https://goframe.org/en/docs/core/gvalid-parameter-type-map-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation / 数据校验-参数类型 / 数据校验-Map校验"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to validating Map data with the GoFrame gvalid component. Includes two practical examples covering default error messages and custom error messages via chained Rules and Messages methods, applying required, length, and same rules on fields like passport and password and inspecting error output formats."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "gvalid", "Parameter Validation", "Map Validation", "Custom Error Messages", "Default Error Messages", "Validation Rules", "Rules", "Messages", "Maps", "Chained Operations", "same rule", "length rule", "Code Example"]
---

# Map Validation - Example

## Default Error Messages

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
        rules = map[string]string{
            "passport":  "required|length:6,16",
            "password":  "required|length:6,16|same:password2",
            "password2": "required|length:6,16",
        }
    )
    err := g.Validator().Rules(rules).Data(params).Run(ctx)
    if err != nil {
        g.Dump(err.Maps())
    }
}
```

After execution, the terminal outputs:

```javascript
{
    "passport": {
        "required": "The passport field is required",
        "length":   "The passport value `` length must be between 6 and 16",
    },
    "password": {
        "same": "The password value `123456` must be the same as field password2 value `1234567`",
    },
}
```

## Custom Error Messages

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
        rules = map[string]string{
            "passport":  "required|length:6,16",
            "password":  "required|length:6,16|same:password2",
            "password2": "required|length:6,16",
        }
        messages = map[string]interface{}{
            "passport": "Account cannot be empty|Account length must be between {min} and {max}",
            "password": map[string]string{
                "required": "Password cannot be empty",
                "same":     "The two passwords do not match",
            },
        }
    )

    err := g.Validator().Messages(messages).Rules(rules).Data(params).Run(ctx)
    if err != nil {
        g.Dump(err.Maps())
    }
}
```

This example also demonstrates two data types for passing custom error messages through `messages`, either `string` or `map[string]string`. For `map[string]string`, you need to specify corresponding error messages for each field and rule, forming a two-dimensional associative map. After executing this example, the terminal outputs:

```javascript
{
    "passport": {
        "length":   "Account length must be between 6 and 16",
        "required": "Account cannot be empty",
    },
    "password": {
        "same": "The two passwords do not match",
    },
}
```
