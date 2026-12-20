---
title: "Data Validation"
url: "https://goframe.org/en/docs/core/gvalid"
markdown_url: "https://goframe.org/en/docs/core/gvalid.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2026-12-18"
description: "Introduction to the GoFrame gvalid data validation component, providing dozens of built-in validation rules, multi-data multi-rule batch validation, custom error messages, internationalization support, and struct tag binding."
keywords: ["GoFrame", "GoFrame Framework", "Data Validation", "Form Validation", "gvalid", "Validation Rules", "Custom Validation", "Internationalization", "Struct Field Validation", "Server Automated Validation"]
---

# Data Validation

## Introduction

The GoFrame framework provides a powerful, easy-to-use, flexible, and easily extensible data and form validation component implemented by `gvalid`. The `gvalid` component offers comprehensive data validation capabilities, including dozens of built-in common validation rules, single-value multi-rule validation, multi-value multi-rule batch validation, custom error messages, custom regular expression validation, custom validation rule registration, `i18n` internationalization support, and `struct tag` rule and error message binding, making it the most powerful Go data validation module available.

:::tip
The design of data validation was inspired by the classic `PHP Laravel` framework [https://laravel.com/docs/8.x/validation](https://laravel.com/docs/8.x/validation). Thank you `Laravel` ❤️
:::

**Usage**:

```go
import "github.com/gogf/gf/v2/util/gvalid"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)

## Features

The `gvalid` component offers the following notable features:

- Dozens of built-in common data validation rules covering most business scenarios
- Automated validation support for the `Server` layer and command-line components
- Support for both basic types and complex object parameter validation
- Support for sequential validation and flexible validation result handling
- Support for custom validation error messages
- Support for recursive validation of struct fields
- Support for custom validation rules
- Support for `I18n` internationalization

## Related Documentation

## Directory Index

- [Data Validation - Rules](https://goframe.org/en/docs/core/gvalid-rules.md): Comprehensive reference for all 67 built-in validation rules in the GoFrame gvalid component, covering modifier rules (…
- [Data Validation - Object](https://goframe.org/en/docs/core/gvalid-validator.md): A comprehensive overview of the Validator object and its complete chaining API in GoFrame gvalid. Covers New(cached ...…
- [Data Validation - Result](https://goframe.org/en/docs/core/gvalid-result-handling.md): A detailed guide to validation result handling in GoFrame gvalid, covering every method of the gvalid.Error interface (…
- **[Data Validation - Data Type](https://goframe.org/en/docs/core/gvalid-parameter-type.md)** (5 docs): Overview of the parameter types supported by the GoFrame gvalid component, covering single-value validation, Struct…
- [Data Validation - Optional Rule](https://goframe.org/en/docs/core/gvalid-optional-rule.md): Comprehensive guide to optional validation rules in the GoFrame gvalid component. When validation rules do not contain…
- [Data Validation - Recursive](https://goframe.org/en/docs/core/gvalid-recursive-validating.md): Comprehensive guide to recursive (nested) validation in the GoFrame gvalid component. Demonstrates automatic recursive…
- [Data Validation - Skip Validation](https://goframe.org/en/docs/core/gvalid-skip-validation.md): A comprehensive guide to the two built-in mechanisms for skipping recursive validation in the GoFrame gvalid component:…
- **[Data Validation - Custom](https://goframe.org/en/docs/core/gvalid-custom-rules.md)** (3 docs): Overview of custom validation rules in the GoFrame gvalid component. Although gvalid includes dozens of built-in…
- [Data Validation - Error Msg](https://goframe.org/en/docs/core/gvalid-custom-validating-message.md): Comprehensive guide to customizing validation error messages and i18n internationalization in the GoFrame gvalid…
- [Data Validation - Methods](https://goframe.org/en/docs/core/gvalid-funcs.md): A comprehensive reference to all Validator chaining methods and package-level exported functions in GoFrame gvalid.…
- [Data Validation - FAQ](https://goframe.org/en/docs/core/gvalid-faq.md): Solutions for how Struct default values affect the required rule during data validation in the GoFrame framework.…
