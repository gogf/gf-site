---
title: "Data Validation - FAQ"
url: "https://goframe.org/en/docs/core/gvalid-faq"
markdown_url: "https://goframe.org/en/docs/core/gvalid-faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2026-12-18"
description: "Solutions for how Struct default values affect the required rule during data validation in the GoFrame framework. Covers three approaches: using pointer types to bypass default values, using combined validation rules to compensate for default values, and using the Assoc joint validation method—especially useful for structured Server API input/output scenarios."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "Struct Default Value", "required Rule", "Pointer Type", "Combined Validation Rules", "Assoc Joint Validation", "API Input/Output", "Server"]
---

# Data Validation - FAQ

## Impact of `Struct` Default Values on the `required` Rule

Fields of a `Struct` have `default values`, which in some cases can prevent the `required` rule from taking effect. For example:

```go
type User struct {
    Name string `v:"required"`
    Age  uint   `v:"required"`
}
```

In this struct validation, the `required` check on the `Age` field will not take effect, because `Age` has a default value of `0` even if no input is provided.

There are **three** solutions:

1. Change the field to a pointer type, such as `*int`, `*float64`, `*g.Var`, etc., leveraging the fact that a pointer's default value is `nil` to bypass this issue.
2. Use combined validation rules to compensate for the impact of default values on the `required` rule. For example, changing the validation rule of the `Age` field above to `required|min:1` achieves the expected business validation behavior.
3. Use the `Assoc` joint validation method in `Struct` validation to specify associated validation parameters. When validating `Struct` parameters, the values provided in `Assoc` are used as the basis for validation. If you use the framework's `Server` with structured `API` input/output (`XxxReq/XxxRes`), `Server` automatically invokes `Assoc` during validation, so developers do not need to worry about the impact of default values. Documentation link: [Struct Validation - Assoc](https://goframe.org/en/docs/core/gvalid-parameter-type-struct-assoc)
