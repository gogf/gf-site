---
title: "Data Validation - FAQ"
url: "https://goframe.org/en/docs/core/gvalid-faq"
markdown_url: "https://goframe.org/en/docs/core/gvalid-faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2024-11-25"
description: "The impact of Struct's default values on the required rule and its solutions when using the GoFrame framework for data validation, including using pointer types to bypass default value impacts, combined validation rules, and the Assoc joint validation method to ensure validation accuracy."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "Struct Default Value", "Required Rule", "Pointer Type", "Combined Validation Rules", "Assoc Joint Validation", "API Input/Output", "Server"]
---

# Data Validation - FAQ

## Impact of `Struct` Default Values on the `required` Rule

The properties of a `Struct` have `default values`, which in some cases can cause the `required` rule to become ineffective. For example:

```go
type User struct {
    Name string `v:"required"`
    Age  uint   `v:"required"`
}
```

In this structure validation, the `required` check for the `Age` property will fail because `Age` will have a default value of `0` even if no input is provided.

There are **three** solutions:

1. Change the attribute to a pointer type, such as `*int`, `*float64`, `*g.Var`, etc., taking advantage of the pointer type's default value of `nil` to bypass this issue.
2. Use a combined validation rule to compensate for the impact of default values on the `required` rule. For example, modifying the validation rule of the `Age` attribute in the example above to `required|min:1` will achieve the desired business validation effect.
3. Use the `Assoc` joint validation method in `Struct` validation to set joint validation parameters. When validating parameters of the `Struct` type, the parameter values will be validated according to the parameters given in the `Assoc` method. If using the framework's `Server`, with structured `API` input/output (`XxxReq/XxxRes`), the `Server` will automatically call `Assoc` for validation, so developers need not worry about the impact of default values. Documentation link: [Struct Validation - Assoc](https://goframe.org/en/docs/core/gvalid-parameter-type-struct-assoc)
