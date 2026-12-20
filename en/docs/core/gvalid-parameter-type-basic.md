---
title: "Data Type - Value"
url: "https://goframe.org/en/docs/core/gvalid-parameter-type-basic"
markdown_url: "https://goframe.org/en/docs/core/gvalid-parameter-type-basic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation / 数据校验-参数类型"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to single-value data validation in the GoFrame gvalid component, using the Data method to specify the value to validate and the Rules method to specify validation rules. Includes practical examples covering data length validation (length rule), data type and range validation (integer and between rules with custom error messages via string or map), and regex format validation (regex rule)."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "Single Data Validation", "Validation Rules", "Error Messages", "Data Length", "Validation Types", "Regex Validation", "Custom Messages"]
---

# Data Type - Value

We can treat a given variable as a single standalone parameter for validation, known as single-value validation. Scenarios where a variable is a complex `Struct/Map` type and we need to validate its internal fields or key-value pairs are covered in subsequent chapters. Single-value validation requires specifying the data to be validated via the `Data` method and the validation rules via the `Rules` method. Single-value validation is straightforward; let's look at a few examples.

## Validate Data Length With Default Error Messages

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx  = gctx.New()
        rule = "length:6,16"
    )

    if err := g.Validator().Rules(rule).Data("123456").Run(ctx); err != nil {
        fmt.Println(err.String())
    }
    if err := g.Validator().Rules(rule).Data("12345").Run(ctx); err != nil {
        fmt.Println(err.String())
    }
}
```

After execution, the terminal outputs:

```text
The value `12345` length must be between 6 and 16
```

## Validate Data Type and Size With Custom Error Messages

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx      = gctx.New()
        rule     = "integer|between:6,16"
        messages = "Please enter an integer|The parameter value is out of range, buddy"
        value    = 5.66
    )

    if err := g.Validator().Rules(rule).Messages(messages).Data(value).Run(ctx); err != nil {
        g.Dump(err.Map())
    }
}
```

After execution, the terminal outputs:

```text
{
    "integer": "Please enter an integer",
    "between": "The parameter value is out of range, buddy",
}
```

As shown above, multiple rules and multiple custom error messages are separated by the pipe character `|`. Note that the order of custom error messages corresponds one-to-one with the order of the rules. In addition to `string`, the `messages` parameter also supports `map[string]string`, as shown in the following example:

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx      = gctx.New()
        rule     = "url|min-length:11"
        value    = "goframe.org"
        messages = map[string]string{
            "url":        "Please enter a valid URL address",
            "min-length": "The address must be at least {min} characters long",
        }
    )
    if err := g.Validator().Rules(rule).Messages(messages).Data(value).Run(ctx); err != nil {
        g.Dump(err.Map())
    }
}
```

After execution, the terminal outputs:

```text
{
    "url": "Please enter a valid URL address",
}
```

## Use Custom Regex to Validate Data Format With Default Error Messages

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx  = gctx.New()
        rule = `regex:\d{6,}|\D{6,}|max-length:16`
    )

    if err := g.Validator().Rules(rule).Data(`123456`).Run(ctx); err != nil {
        fmt.Println(err)
    }

    if err := g.Validator().Rules(rule).Data(`abcde6`).Run(ctx); err != nil {
        fmt.Println(err)
    }
}
```

After execution, the terminal outputs:

```text
The value `abcde6` must be in regex of: \d{6,}|\D{6,}
```
