---
title: "Error Code - Built-in Codes"
url: "https://goframe.org/en/docs/core/gerror-code-builtin"
markdown_url: "https://goframe.org/en/docs/core/gerror-code-builtin.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling / 错误处理-错误码特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete reference of all 22 built-in error codes predefined in GoFrame gcode (from CodeNil to CodeBusinessValidationFailed), including integer values, default messages, semantics, and usage examples. Highlights the numbering convention: integer error codes < 1000 are reserved by the framework, and custom business error codes should be defined as >= 1000."
keywords: ["GoFrame", "GoFrame framework", "error handling", "built-in error codes", "error code definition", "business error codes", "gcode", "framework reserved", "error code usage", "integer error codes", "CodeNil", "CodeOK", "CodeInternalError", "CodeValidationFailed", "CodeInvalidParameter", "CodeNotFound", "CodeBusinessValidationFailed"]
---

# Error Code - Built-in Codes

## Numbering Convention

:::warning
If your application uses integer error codes, codes `< 1000` are reserved internally by the `GoFrame` framework. Custom business error codes should be defined as `>= 1000` (for example, starting from `1000` or `10000`) to avoid conflicts with built-in framework codes.
:::

## Built-in Error Codes Reference

The `gcode` package predefines 22 common error codes (source: [errors/gcode/gcode.go](https://github.com/gogf/gf/blob/master/errors/gcode/gcode.go)). All built-in codes have `Detail()` set to `nil` by default and can be used directly:

| Error Code Variable | Integer (`Code()`) | Default Message (`Message()`) | Description |
| --- | --- | --- | --- |
| `gcode.CodeNil` | `-1` | `""` | No error code specified |
| `gcode.CodeOK` | `0` | `"OK"` | Operation succeeded |
| `gcode.CodeInternalError` | `50` | `"Internal Error"` | An error occurred internally |
| `gcode.CodeValidationFailed` | `51` | `"Validation Failed"` | Data validation failed |
| `gcode.CodeDbOperationError` | `52` | `"Database Operation Error"` | Database operation error |
| `gcode.CodeInvalidParameter` | `53` | `"Invalid Parameter"` | The given parameter for the current operation is invalid |
| `gcode.CodeMissingParameter` | `54` | `"Missing Parameter"` | A required parameter for the current operation is missing |
| `gcode.CodeInvalidOperation` | `55` | `"Invalid Operation"` | Invalid operation; the function cannot be used like this |
| `gcode.CodeInvalidConfiguration` | `56` | `"Invalid Configuration"` | The configuration is invalid for the current operation |
| `gcode.CodeMissingConfiguration` | `57` | `"Missing Configuration"` | The configuration is missing for the current operation |
| `gcode.CodeNotImplemented` | `58` | `"Not Implemented"` | The operation is not implemented yet |
| `gcode.CodeNotSupported` | `59` | `"Not Supported"` | The operation is not supported yet |
| `gcode.CodeOperationFailed` | `60` | `"Operation Failed"` | Operation execution failed |
| `gcode.CodeNotAuthorized` | `61` | `"Not Authorized"` | Not authorized |
| `gcode.CodeSecurityReason` | `62` | `"Security Reason"` | Restricted due to security reasons |
| `gcode.CodeServerBusy` | `63` | `"Server Is Busy"` | Server is busy, please try again later |
| `gcode.CodeUnknown` | `64` | `"Unknown Error"` | Unknown error |
| `gcode.CodeNotFound` | `65` | `"Not Found"` | Resource does not exist |
| `gcode.CodeInvalidRequest` | `66` | `"Invalid Request"` | Invalid request |
| `gcode.CodeNecessaryPackageNotImport` | `67` | `"Necessary Package Not Import"` | Missing a necessary package import (e.g., database driver) |
| `gcode.CodeInternalPanic` | `68` | `"Internal Panic"` | A panic occurred internally |
| `gcode.CodeBusinessValidationFailed` | `300` | `"Business Validation Failed"` | Business validation failed |

## Usage Example

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/errors/gcode"
    "github.com/gogf/gf/v2/errors/gerror"
)

func main() {
    // Create an error directly using a built-in error code
    err1 := gerror.NewCode(gcode.CodeNotFound, "user does not exist")
    fmt.Println(err1.Error())
    fmt.Println(gerror.Code(err1))

    // Attach custom Detail based on a built-in code without mutating the global variable
    codeWithDetail := gcode.WithCode(gcode.CodeInvalidParameter, map[string]any{
        "field": "age",
    })
    err2 := gerror.NewCode(codeWithDetail, "age must be greater than 0")
    fmt.Println(gerror.Code(err2).Code(), gerror.Code(err2).Message(), gerror.Code(err2).Detail())
}
```

Execution output example:

```text
user does not exist
65:Not Found
53 Invalid Parameter map[field:age]
```
