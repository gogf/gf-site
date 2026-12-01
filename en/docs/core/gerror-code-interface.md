---
title: "Error Code - Interface"
url: "https://goframe.org/en/docs/core/gerror-code-interface"
markdown_url: "https://goframe.org/en/docs/core/gerror-code-interface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling / 错误处理-错误码特性"
published: "2024-11-24"
updated: "2024-12-17"
description: "The error code interface in the GoFrame framework is used for error handling, primarily describing the interface design and high scalability of the error code component gcode. By implementing the Code interface, developers can customize error codes. The framework provides a default implementation, but developers can also extend and implement their own error code logic as needed."
keywords: ["GoFrame", "GoFrame Framework", "gcode", "Error Handling", "Error Code Interface", "Interface Definition", "High Scalability", "Error Code Component", "Custom Error Code", "Interface Design"]
---

# Error Code - Interface

## Introduction

Previously, we discussed the usage of the `gerror` component, which is mainly used for error management. In subsequent chapters, we will primarily explain the use of the `gcode` component, which is mainly used to extend the capabilities of the `gerror` component by providing error code features. The `gcode` error code component uses an interface design to offer high scalability.

**Usage:**

```go
import "github.com/gogf/gf/v2/errors/gcode"
```

**Interface Documentation:**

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
    Detail() interface{}
}
```

## Default Implementation

The framework provides a default implementation structure for `gcode.Code`. Developers can directly use the `gcode` component's `New/WithCode` methods to create error codes:

- Format:

    ```go
    // New creates and returns an error code.
    // Note that it returns an interface object of Code.
    func New(code int, message string, detail interface{}) Code
    ```

- Example:

    ```go
    func ExampleNew() {
        c := gcode.New(1, "custom error", "detailed description")
        fmt.Println(c.Code())
        fmt.Println(c.Message())
        fmt.Println(c.Detail())

        // Output:
        // 1
        // custom error
        // detailed description
    }
    ```

If developers find that the framework's default implementation structure for `gcode.Code` does not meet their needs, they can define their own implementation as long as they implement `gcode.Code`.
