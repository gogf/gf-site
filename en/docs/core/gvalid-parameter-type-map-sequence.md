---
title: "Map Validation - Sequence"
url: "https://goframe.org/en/docs/core/gvalid-parameter-type-map-sequence"
markdown_url: "https://goframe.org/en/docs/core/gvalid-parameter-type-map-sequence.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation / 数据校验-参数类型 / 数据校验-Map校验"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to enforce deterministic validation order for Map validation in the GoFrame gvalid component. Because Go maps are unordered, changing the rules parameter to a []string slice using the field@rule#message format preserves rule order in error outputs, while custom messages can also be passed via the chained .Messages(...) method and inspected deterministically with FirstItem and FirstError."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "gvalid", "Map Validation", "Validation Order", "Sequential Validation", "Parameter Validation", "Go", "map Type", "Slice Rules", "Rule Order", "FirstItem", "FirstError", "Messages", "Chained Methods"]
---

# Map Validation - Sequence

## Introduction

If you execute the previous example code several times, you will find that the returned results are unordered, and the order of the fields and rules is completely random. Even if we use methods like `FirstItem` or `FirstError()` to obtain validation results, the returned validation results are still not fixed. This is because the rules we passed are of the `map` type, and the `map` type in Go does not guarantee iteration order, so the validation results are random and repeated executions may return different first errors.

## Sequential Validation

Let's improve the above example: If the validation result does not satisfy the `required` rule, it returns the corresponding error message; otherwise, it returns the subsequent validation error message. In other words, the returned error messages should be consistent with the sequence defined in the rules. As follows:

```go
package main

import (
    "fmt"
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
            "passport@required|length:6,16#Account cannot be empty|Account length must be between {min} and {max}",
            "password@required|length:6,16|same:password2#Password cannot be empty|Password length must be between {min} and {max}|The two passwords do not match",
            "password2@required|length:6,16#",
        }
    )
    err := g.Validator().Rules(rules).Data(params).Run(ctx)
    if err != nil {
        fmt.Println(err.Map())
        fmt.Println(err.FirstItem())
        fmt.Println(err.FirstError())
    }
}
```

After execution, the terminal output:

```text
map[length:Account length must be between 6 and 16 required:Account cannot be empty]
passport map[length:Account length must be between 6 and 16 required:Account cannot be empty]
Account cannot be empty
```

As you can see, to make validation results deterministic in order, simply change the type of the `rules` parameter to `[]string` using the sequence tag format. Furthermore, custom error messages can either be defined inline in the `rules` slice (`#message`) or passed separately via the chained `.Messages(...)` method. For detailed syntax on writing validation rules, please refer to [Struct Validation - Example](https://goframe.org/en/docs/core/gvalid-parameter-type-struct-example).
