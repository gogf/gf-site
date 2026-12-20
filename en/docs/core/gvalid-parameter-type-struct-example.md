---
title: "Struct Validation - Example"
url: "https://goframe.org/en/docs/core/gvalid-parameter-type-struct-example"
markdown_url: "https://goframe.org/en/docs/core/gvalid-parameter-type-struct-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation / 数据校验-参数类型 / 数据校验-Struct校验"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to validating Go structs with the GoFrame gvalid component. Explains the [FieldAlias@]ValidationRule[#ErrorMessage] tag format, v/valid validation tags, automatic p/param alias tags, the nv tag for skipping recursive validation, map-based rule overrides, and recursive validation for both anonymous embedded structs and named nested struct fields."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "gvalid", "Struct Validation", "Parameter Validation", "Field Alias", "Validation Rules", "v tag", "valid tag", "p tag", "param tag", "nv tag", "Chained Operations", "Nested Validation", "Recursive Validation"]
---

# Struct Validation - Example

`Struct` validation is often used in the following chain operation method:

```go
g.Validator().Data(object).Run(ctx)
```

## Validation `tag` Rules Introduction

Before introducing `Struct` parameter type validation, let's introduce some common validation `tag` rules. The rules are as follows:

```
[FieldAlias@]ValidationRule[#ErrorMessage]
```

Where:

- `FieldAlias` and `ErrorMessage` are **optional fields**, and `ValidationRule` is a **mandatory field**.
- `FieldAlias` is an optional field specifying the alias of the corresponding `struct` property used during validation. The `error` object returned after validation will also use this alias. This is particularly useful when dealing with request forms, as form field names often differ from `struct` property names. In most scenarios, you do not need to set a field alias and can simply use the property name directly.
- `ValidationRule` is the validation rule for the current property. Multiple validation rules are combined using the `|` symbol, for example: `required|between:1,100`.
- `ErrorMessage` is an optional field representing a custom error message that overrides the default error message when validation fails.

:::tip Related Struct Tags
In addition to the `valid` / `v` validation tags, `gvalid` also recognizes the following auxiliary tags during struct validation (see `util/gvalid/gvalid.go`):

- **Parameter alias tag `param` / `p`**: If `alias@rule` is not explicitly specified inside `v`/`valid`, `gvalid` automatically reads the field's `param` or `p` tag as the parameter alias (priority: `alias@` in `v`/`valid` > `param` > `p` > original field name);
- **Skip recursive validation tag `nv`**: Adding `` `nv:""` `` to a nested `struct`, `slice`, `array`, or `map` field skips recursive validation into that field (while any direct `v`/`valid` rule on the outer field still runs); see [Data Validation - Skip Validation](https://goframe.org/en/docs/core/gvalid-skip-validation).
:::

## Validation `tag` Usage Example

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

type User struct {
    Uid   int    `v:"uid      @integer|min:1#|Please enter the user ID"`
    Name  string `v:"name     @required|length:6,30#Please enter the user name|Invalid length for user name"`
    Pass1 string `v:"password1@required|password3"`
    Pass2 string `v:"password2@required|password3|same:Pass1#|Invalid password format|The two passwords do not match, please re-enter"`
}

func main() {
    var (
        ctx  = gctx.New()
        user = &User{
            Name:  "john",
            Pass1: "Abc123!@#",
            Pass2: "123",
        }
    )

    err := g.Validator().Data(user).Run(ctx)
    if err != nil {
        g.Dump(err.Items())
    }
}
```

As you can see, we can bind validation rules and error messages using `v`/`valid` tags when defining the `struct`. In this sample code, the rule `same:password1` has the same effect as `same:Pass1`. **This means that data validation can reference either the original `struct` property name or its alias, while the returned error object always uses the alias—which is the primary purpose of field aliases.** Also, when validating a `struct` object, you can pass validation rules and custom messages via `.Rules(...)` and `.Messages(...)`, which will override the corresponding settings bound in the `struct` tags.

After executing the above example, the output is:

```text
[
    {
        "uid": {
            "min": "Please enter the user ID",
        },
    },
    {
        "name": {
            "length": "Invalid length for user name",
        },
    },
    {
        "password2": {
            "password3": "Invalid password format",
            "same":      "The two passwords do not match, please re-enter",
        },
    },
]
```

## Using `map` to Specify Validation Rules

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type User struct {
        Age  int
        Name string
    }
    var (
        ctx   = gctx.New()
        user  = User{Name: "john"}
        rules = map[string]string{
            "Name": "required|length:6,16",
            "Age":  "between:18,30",
        }
        messages = map[string]interface{}{
            "Name": map[string]string{
                "required": "Name cannot be empty",
                "length":   "Name length must be between {min} and {max} characters",
            },
            "Age": "Age must be between 18 to 30 years old",
        }
    )

    err := g.Validator().Rules(rules).Messages(messages).Data(user).Run(ctx)
    if err != nil {
        g.Dump(err.Maps())
    }
}
```

In the above example, the `Age` property has a default value of `0`, which can cause the `required` rule to be ineffective. Therefore, we use the `between` rule for validation instead. After executing the example, the terminal outputs:

```
{
    "Age": {
        "between": "Age must be between 18 to 30 years old"
    },
    "Name": {
        "length": "Name length must be between 6 to 16 characters"
    }
}
```

## Struct Recursive Validation (Nested Validation)

`gvalid` supports recursive struct validation (nested validation): whether a field is an anonymous embedded struct (`embedded`) or a regular named nested struct field, its inner fields are validated recursively automatically.

For example, with an anonymous embedded struct (`embedded`):

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Pass struct {
        Pass1 string `v:"password1@required|same:password2#Please enter your password|The two passwords do not match"`
        Pass2 string `v:"password2@required|same:password1#Please re-enter your password|The two passwords do not match"`
    }
    type User struct {
        Pass
        Id   int
        Name string `valid:"name@required#Please enter your name"`
    }
    var (
        ctx  = gctx.New()
        user = &User{
            Name: "john",
            Pass: Pass{
                Pass1: "1",
                Pass2: "2",
            },
        }
    )
    err := g.Validator().Data(user).Run(ctx)
    g.Dump(err.Maps())
}
```

Or when a property is a named nested struct field:

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type Pass struct {
        Pass1 string `v:"password1@required|same:password2#Please enter your password|The two passwords do not match"`
        Pass2 string `v:"password2@required|same:password1#Please re-enter your password|The two passwords do not match"`
    }
    type User struct {
        Id   int
        Name string `valid:"name@required#Please enter your name"`
        Pass Pass
    }
    var (
        ctx  = gctx.New()
        user = &User{
            Name: "john",
            Pass: Pass{
                Pass1: "1",
                Pass2: "2",
            },
        }
    )
    err := g.Validator().Data(user).Run(ctx)
    g.Dump(err.Maps())
}
```

Once executed, the terminal output is:

```text
{
    "password1": {
        "same": "The two passwords do not match",
    },
    "password2": {
        "same": "The two passwords do not match",
    },
}
```

For more details on recursive validation, please refer to [Data Validation - Recursive](https://goframe.org/en/docs/core/gvalid-recursive-validating). To skip recursive validation on specific nested fields, see [Data Validation - Skip Validation](https://goframe.org/en/docs/core/gvalid-skip-validation).
