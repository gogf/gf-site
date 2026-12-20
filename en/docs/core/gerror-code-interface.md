---
title: "Error Code - Interface"
url: "https://goframe.org/en/docs/core/gerror-code-interface"
markdown_url: "https://goframe.org/en/docs/core/gerror-code-interface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling / 错误处理-错误码特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to the interface-based design of GoFrame gcode, covering the Code interface (Code(), Message(), Detail() any), the built-in New and WithCode constructors with runnable examples, fmt.Stringer formatting behavior of the default implementation, and how to provide custom Code implementations."
keywords: ["GoFrame", "GoFrame Framework", "gcode", "gerror", "Error Handling", "Error Code Interface", "Code", "New", "WithCode", "Detail", "Message", "fmt.Stringer", "ICode", "High Scalability", "Custom Error Code", "Interface Design"]
---

# Error Code - Interface

## Introduction

Previous chapters focused on `gerror` for error management. This section covers the `gcode` component, which extends `gerror` with structured error codes. `gcode` adopts an interface-driven design for high extensibility and works seamlessly with `gerror.ICode` (see [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface)).

**Usage:**

```go
import "github.com/gogf/gf/v2/errors/gcode"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/errors/gcode](https://pkg.go.dev/github.com/gogf/gf/v2/errors/gcode)

## Interface Definition

```go
// Code is universal error code interface definition.
type Code interface {
    // Code returns the integer number of current error code.
    Code() int

    // Message returns the brief message for current error code.
    Message() string

    // Detail returns the detailed information of current error code,
    // which is mainly designed as an extension field for error code.
    Detail() any
}
```

## Default Implementation

The framework provides a built-in default struct implementing `gcode.Code`. Developers can create error codes directly using `gcode.New` and `gcode.WithCode`:

- Signatures:

    ```go
    // New creates and returns an error code.
    // Note that it returns an interface object of Code.
    func New(code int, message string, detail any) Code

    // WithCode creates and returns a new error code based on given Code.
    // The code and message is from given `code`, but the detail is from given `detail`.
    func WithCode(code Code, detail any) Code
    ```

- Examples:

    ```go
    func ExampleNew() {
        c := gcode.New(1, "custom error", "detailed description")
        fmt.Println(c.Code())
        fmt.Println(c.Message())
        fmt.Println(c.Detail())
        fmt.Println(c)

        // Output:
        // 1
        // custom error
        // detailed description
        // 1:custom error detailed description
    }

    func ExampleWithCode() {
        c := gcode.WithCode(gcode.CodeInternalError, "extra detail")
        fmt.Println(c.Code())
        fmt.Println(c.Message())
        fmt.Println(c.Detail())
        fmt.Println(c)

        // Output:
        // 50
        // Internal Error
        // extra detail
        // 50:Internal Error extra detail
    }
    ```

### String Formatting (`fmt.Stringer`)

The default implementation also implements `fmt.Stringer` (`String() string`), allowing error codes to be formatted directly with `fmt.Println`, `fmt.Sprintf("%s", code)`, or logging APIs. The formatting rules are:

| Field State | Output Format | Example |
| --- | --- | --- |
| `detail != nil` | `code:message detail` | `1:custom error detailed description` |
| `detail == nil` and `message != ""` | `code:message` | `50:Internal Error` |
| `detail == nil` and `message == ""` | `code` | `-1` (e.g. `gcode.CodeNil`) |

If the framework's default `gcode.Code` implementation does not meet your business requirements, you can define your own struct as long as it implements the `gcode.Code` interface (see [Error Code - Implementation](https://goframe.org/en/docs/core/gerror-code-custom)).

## Related Documentation

- [Error Code - Example](https://goframe.org/en/docs/core/gerror-code-example)
- [Error Code - Extension](https://goframe.org/en/docs/core/gerror-code-extension)
- [Error Code - Implementation](https://goframe.org/en/docs/core/gerror-code-custom)
- [Error Code - Built-in Codes](https://goframe.org/en/docs/core/gerror-code-builtin)
- [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface)
