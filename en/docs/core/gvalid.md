---
title: "Data Validation"
url: "https://goframe.org/en/docs/core/gvalid"
markdown_url: "https://goframe.org/en/docs/core/gvalid.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2024-11-27"
description: "The gvalid component in the GoFrame framework is a powerful, flexible, and easily extensible tool for data and form validation. The gvalid component offers a variety of common validation rules, supports multi-data and multi-rule validation, custom error messages, internationalization processing, and more, making it the most powerful data validation module in Go language."
keywords: ["GoFrame", "GoFrame framework", "data validation", "form validation", "gvalid", "validation rules", "custom validation", "internationalization", "struct attribute validation", "server automation validation"]
---

# Data Validation

## Introduction

The `goframe` framework provides a powerful, easy-to-use, flexible, and easily extensible data/form validation component implemented by the `gvalid` component. The `gvalid` component implements a very powerful data validation functionality, with dozens of built-in common validation rules. It supports single data multiple rule validation, multi-data multi-rule batch validation, custom error messages, custom regular expression validation, custom validation rule registration, supports `i18n` internationalization processing, supports `struct tag` rules and prompt information binding and other features, making it currently the most powerful `Go` data validation module.
:::tip
The design inspiration for data validation comes from the classic `PHP Laravel` framework [https://laravel.com/docs/8.x/validation](https://laravel.com/docs/8.x/validation). Thank you `Laravel` ❤️
:::
**Usage**：

```go
import "github.com/gogf/gf/v2/util/gvalid"
```

**API Documentation**：

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)

## Features

The `gvalid` component has the following notable features:

- Built-in dozens of common data validation rules, supporting most business scenarios
- Supports `Server` layer and command-line component automated validation
- Supports basic types and complex object type parameter validation
- Supports sequential validation and flexible validation result handling
- Supports custom validation error messages
- Supports recursive validation of struct attributes
- Supports custom validation rules
- Supports internationalization feature `I18n`

## Documentation

## Directory Index

- [Data Validation - Rules](https://goframe.org/en/docs/core/gvalid-rules.md): Data validation rules and their applications in the GoFrame framework. The GoFrame framework comes with multiple…
- [Data Validation - Object](https://goframe.org/en/docs/core/gvalid-validator.md): Using the data validation component in the GoFrame framework for data validation, including configuration management…
- [Data Validation - Result](https://goframe.org/en/docs/core/gvalid-result-handling.md): Using the GoFrame framework for data validation, this document describes the implementation and usage of the…
- **[Data Validation - Data Type](https://goframe.org/en/docs/core/gvalid-parameter-type.md)** (5 docs): Handling parameter types in data validation using the GoFrame framework. This chapter elaborates on data validation…
- [Data Validation - Optional Rule](https://goframe.org/en/docs/core/gvalid-optional-rule.md): Using the GoFrame framework for data validation, especially focusing on the use of optional validation rules. When the…
- [Data Validation - Recursive](https://goframe.org/en/docs/core/gvalid-recursive-validating.md): The recursive validation feature of the data validation component in the GoFrame framework. Through example code, it…
- **[Data Validation - Custom](https://goframe.org/en/docs/core/gvalid-custom-rules.md)** (3 docs): Using gvalid for data validation with custom rules in the GoFrame framework. By flexible configuration, developers can…
- [Data Validation - Error Msg](https://goframe.org/en/docs/core/gvalid-custom-validating-message.md): When using the data validation component of the GoFrame framework, customize error messages and support the i18n…
- [Data Validation - Methods](https://goframe.org/en/docs/core/gvalid-funcs.md): The data validation function in the GoFrame framework, detailing the use of common validation methods including New,…
- [Data Validation - FAQ](https://goframe.org/en/docs/core/gvalid-faq.md): The impact of Struct's default values on the required rule and its solutions when using the GoFrame framework for data…
