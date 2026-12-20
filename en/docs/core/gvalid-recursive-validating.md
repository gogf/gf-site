---
title: "Data Validation - Recursive"
url: "https://goframe.org/en/docs/core/gvalid-recursive-validating"
markdown_url: "https://goframe.org/en/docs/core/gvalid-recursive-validating.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to recursive (nested) validation in the GoFrame gvalid component. Demonstrates automatic recursive validation for struct, slice, array, and map fields, explains the behavior difference between empty value structs and nil struct pointers, and introduces skipping recursive validation on specific fields or types via the nv tag and NoValidation() interface."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "gvalid", "Recursive Validation", "Nested Validation", "Struct Validation", "Map Validation", "Slice Validation", "Array Validation", "Empty Struct Validation", "Struct Pointer", "Skip Validation", "nv tag", "NoValidation", "iNoValidation"]
---

# Data Validation - Recursive

The validation component supports powerful recursive validation (nested validation) features. If the properties or key values in the given validation data are of type `struct/map/slice`, recursive validation will be automatically performed. Let's look at a few examples:

## Example 1, Recursive Validation: `struct`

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

After execution, the terminal outputs:

```
The Size value `10000` must be equal or lesser than 100
```

## Example 2, Recursive Validation: `slice`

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

After execution, the terminal outputs:

```
Student Name is required
```

## Example 3, Recursive Validation: `map`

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

After execution, the terminal outputs:

```
Student Name is required
```

## Note: Impact of Empty Objects on Recursive Validation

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

After execution, the terminal outputs:

```text
The Name field is required
```

Some may find it strange why the `Name` field of the `Student` struct is validated even though the `Student` field value was not passed. This is because the `Student` property is an empty value struct with default field values (the default value of `Name` is an empty string). In recursive validation, although `Student` is not a required parameter, any non-nil struct value (including a zero-value struct) triggers recursive validation of its inner fields. Compare this with the code below:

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

The only difference from the previous example is that the `Students` field is changed from a value struct `Student` to a struct pointer `*Student`, so when unset it is a `nil` pointer rather than a zero-value struct. After execution, the terminal outputs `<nil>`, indicating validation passed.

## Skipping Recursive Validation for Specific Fields

If a struct contains nested fields whose inner attributes should not be recursively validated (such as pass-through payloads, third-party structs, or large collections), `gvalid` provides two mechanisms to bypass recursive validation (see `util/gvalid/gvalid_validator_check_struct.go`):

1. **Field-level `nv` tag** (`gtag.NoValidation`): add `` `nv:""` `` to a field to skip recursive validation of its inner fields (any direct `v`/`valid` rule on the outer field still runs);
2. **Type-level `NoValidation()` interface** (unexported `iNoValidation`): implement `NoValidation()` on a custom type (just like GoFrame's built-in `*gtime.Time`) to automatically skip recursive validation whenever that type appears as a struct field.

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

// Implementing NoValidation() skips recursive validation whenever this type is a struct field.
func (PassThrough) NoValidation() {}

type BizReq struct {
    Name  string      `v:"required"`
    Extra Extra       `nv:""` // Skip recursive validation via the nv tag
    Raw   PassThrough         // Skip recursive validation via NoValidation()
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

After execution, the terminal outputs:

```text
<nil>
```

For full details on `nv` tags, value vs. pointer receivers for `NoValidation()`, execution boundaries, and more examples, refer to [Data Validation - Skip Validation](https://goframe.org/en/docs/core/gvalid-skip-validation).
