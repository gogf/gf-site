---
title: "Error Code - Example"
url: "https://goframe.org/en/docs/core/gerror-code-example"
markdown_url: "https://goframe.org/en/docs/core/gerror-code-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling / 错误处理-错误码特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to creating and manipulating error objects with error codes in GoFrame gerror, covering NewCode/NewCodef, WrapCode/WrapCodef, NewCodeSkip/WrapCodeSkip for skipping caller stack frames, Code/HasCode for traversing error chains, (*Error).SetCode for dynamically updating codes, and the gerror.ICode extension interface for custom error types."
keywords: ["GoFrame", "GoFrame Framework", "Error Handling", "Error Code", "Stack Information", "NewCode", "NewCodef", "NewCodeSkip", "WrapCode", "WrapCodef", "WrapCodeSkip", "HasCode", "SetCode", "ICode", "error", "gerror", "gcode"]
---

# Error Code - Example

## Create an `error` with Error Code

### `NewCode/NewCodef`

- Description: Functions the same as `New/Newf`, creating an `error` object with an error code and stack trace. In `NewCode`, `text` is a variadic parameter joined with `", "` when multiple strings are provided; if `text` is omitted, `err.Error()` automatically falls back to `code.Message()`.
- Format:

    ```go
    // NewCode creates and returns an error that has error code and given text.
    func NewCode(code gcode.Code, text ...string) error

    // NewCodef returns an error that has error code and formats as the given format and args.
    func NewCodef(code gcode.Code, format string, args ...any) error
    ```

- Examples:

    ```go
    func ExampleNewCode() {
        err := gerror.NewCode(gcode.New(10000, "", nil), "My Error")
        fmt.Println(err.Error())
        fmt.Println(gerror.Code(err))

        // Output:
        // My Error
        // 10000
    }

    func ExampleNewCodef() {
        err := gerror.NewCodef(gcode.New(10000, "", nil), "It's %s", "My Error")
        fmt.Println(err.Error())
        fmt.Println(gerror.Code(err).Code())

        // Output:
        // It's My Error
        // 10000
    }
    ```

### `WrapCode/WrapCodef`

- Description: Functions the same as `Wrap/Wrapf`, wrapping another `error` object into a multi-level error chain with stack information while attaching the specified `gcode.Code`. Returns `nil` if the given `err` is `nil`.
- Format:

    ```go
    // WrapCode wraps error with code and text.
    // It returns nil if given err is nil.
    func WrapCode(code gcode.Code, err error, text ...string) error

    // WrapCodef wraps error with code and format specifier.
    // It returns nil if given `err` is nil.
    func WrapCodef(code gcode.Code, err error, format string, args ...any) error
    ```

- Examples:

    ```go
    func ExampleWrapCode() {
        err1 := errors.New("permission denied")
        err2 := gerror.WrapCode(gcode.New(10000, "", nil), err1, "Custom Error")
        fmt.Println(err2.Error())
        fmt.Println(gerror.Code(err2).Code())

        // Output:
        // Custom Error: permission denied
        // 10000
    }

    func ExampleWrapCodef() {
        err1 := errors.New("permission denied")
        err2 := gerror.WrapCodef(gcode.New(10000, "", nil), err1, "It's %s", "Custom Error")
        fmt.Println(err2.Error())
        fmt.Println(gerror.Code(err2).Code())

        // Output:
        // It's Custom Error: permission denied
        // 10000
    }
    ```

### `NewCodeSkip/NewCodeSkipf`

- Description: Functions the same as `NewCode/NewCodef`, creating an `error` object with an error code while skipping `skip` caller stack frames upward from the current call site. Useful when building helper functions that construct errors without polluting the stack trace with wrapper helpers.
- Format:

    ```go
    // NewCodeSkip creates and returns an error which has error code and is formatted from given text.
    // The parameter `skip` specifies the stack callers skipped amount.
    func NewCodeSkip(code gcode.Code, skip int, text ...string) error

    // NewCodeSkipf returns an error that has error code and formats as the given format and args.
    // The parameter `skip` specifies the stack callers skipped amount.
    func NewCodeSkipf(code gcode.Code, skip int, format string, args ...any) error
    ```

### `WrapCodeSkip/WrapCodeSkipf`

- Description: Functions the same as `WrapCode/WrapCodef`, wrapping an `error` object with an error code while skipping `skip` caller stack frames upward from the current call site. Returns `nil` if the given `err` is `nil`.
- Format:

    ```go
    // WrapCodeSkip wraps error with code and text.
    // It returns nil if given err is nil.
    // The parameter `skip` specifies the stack callers skipped amount.
    func WrapCodeSkip(code gcode.Code, skip int, err error, text ...string) error

    // WrapCodeSkipf wraps error with code and text that is formatted with given format and args.
    // It returns nil if given err is nil.
    // The parameter `skip` specifies the stack callers skipped amount.
    func WrapCodeSkipf(code gcode.Code, skip int, err error, format string, args ...any) error
    ```

## `Code`

- Description: Retrieves the error code from an error object. Returns `gcode.CodeNil` if `err == nil`. If `err` implements `gerror.ICode`, it returns `e.Code()` (for `*gerror.Error`, if the current level's code is `gcode.CodeNil`, it recursively checks wrapped lower-level errors); if `err` does not implement `ICode` but implements `gerror.IUnwrap`, it recursively calls `Code(e.Unwrap())`. If no error in the chain carries an error code, `gcode.CodeNil` is returned.
- Format:

    ```go
    // Code returns the error code of `current error`.
    // It returns `CodeNil` if it has no error code neither it does not implement interface Code.
    func Code(err error) gcode.Code
    ```

- Examples:

    ```go
    func ExampleCode() {
        err1 := gerror.NewCode(gcode.CodeInternalError, "permission denied")
        err2 := gerror.Wrap(err1, "operation failed")
        fmt.Println(gerror.Code(err1))
        fmt.Println(gerror.Code(err2))

        // Output:
        // 50:Internal Error
        // 50:Internal Error
    }
    ```

## `HasCode`

- Description: Checks whether the given error object contains the specified error code. Similar to `Code`, it traverses the error chain via `IUnwrap` to inspect lower-level errors.
- Format:

    ```go
    // HasCode checks and reports whether `err` has `code` in its chaining errors.
    func HasCode(err error, code gcode.Code) bool
    ```

- Examples:

    ```go
    func ExampleHasCode() {
        err1 := gerror.NewCode(gcode.CodeInternalError, "permission denied")
        err2 := gerror.Wrap(err1, "operation failed")
        fmt.Println(gerror.HasCode(err1, gcode.CodeOK))
        fmt.Println(gerror.HasCode(err2, gcode.CodeInternalError))

        // Output:
        // false
        // true
    }
    ```

## `(*Error).SetCode`

- Description: `*gerror.Error` provides `SetCode` to dynamically update or assign its internal `gcode.Code` after creation (a call on a `nil` receiver is safely ignored).
- Format:

    ```go
    // SetCode updates the internal code with given code.
    func (err *Error) SetCode(code gcode.Code)
    ```

- Example:

    ```go
    package main

    import (
        "fmt"

        "github.com/gogf/gf/v2/errors/gcode"
        "github.com/gogf/gf/v2/errors/gerror"
    )

    func main() {
        err := gerror.New("invalid user id")
        fmt.Println("Before:", gerror.Code(err))

        var e *gerror.Error
        if gerror.As(err, &e) {
            e.SetCode(gcode.CodeInvalidParameter)
        }
        fmt.Println("After:", gerror.Code(err))
    }
    ```

    Execution output example:

    ```text
    Before: -1
    After: 53:Invalid Parameter
    ```

## Custom Error Code Interface `ICode`

`gerror.Code` and `gerror.HasCode` are designed around interfaces rather than tightly coupling to `*gerror.Error`. The `gerror` package exports the `ICode` interface (source: `errors/gerror/gerror.go`):

```go
// ICode is the interface for Code feature.
type ICode interface {
    error
    Code() gcode.Code
}
```

Any custom error struct that implements `Code() gcode.Code` seamlessly integrates with `gerror.Code`, `gerror.HasCode`, and framework middleware such as `ghttp` response handlers. For all extension interfaces in `gerror`, see [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface).
