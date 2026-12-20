---
title: "Error Handling - Methods"
url: "https://goframe.org/en/docs/core/gerror-funcs"
markdown_url: "https://goframe.org/en/docs/core/gerror-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling"
published: "2024-11-24"
updated: "2026-12-18"
description: "Covers the commonly used error creation and wrapping functions in GoFrame gerror, including New/Newf for creating errors with stack traces, Wrap/Wrapf for building multi-level error chains while inheriting error codes, and NewSkip/NewSkipf and WrapSkip/WrapSkipf for skipping caller stack frames, helping developers manage and debug errors effectively."
keywords: ["GoFrame", "GoFrame Framework", "Error Handling", "gerror", "Error Creation", "Error Wrapping", "New", "Newf", "Wrap", "Wrapf", "NewSkip", "NewSkipf", "WrapSkip", "WrapSkipf", "Stack Trace", "Error Code", "NewWithOption"]
---

# Error Handling - Methods

This chapter introduces the most commonly used error creation and wrapping methods in `gerror`. For the complete API reference, please see: [https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror](https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror).

To create or wrap errors with error codes (`NewCode*` / `WrapCode*`), refer to [Error Code - Example](https://goframe.org/en/docs/core/gerror-code-example); to customize stack recording and error codes via `NewWithOption`, refer to [Error Handling - Other Features](https://goframe.org/en/docs/core/gerror-other); to learn about custom error extension interfaces, refer to [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface).

## `New/Newf`

- Description: Creates a custom `error` object with stack trace information.
- Format:

    ```go
    // New creates and returns an error which is formatted from given text.
    func New(text string) error

    // Newf returns an error that formats as the given format and args.
    func Newf(format string, args ...any) error
    ```

## `Wrap/Wrapf`

- Description: Wraps another `error` object to build multi-level error messages with stack trace information. It returns `nil` if the given `err` is `nil`, and automatically inherits the error code from the wrapped error.
- Format:

    ```go
    // Wrap wraps error with text. It returns nil if given err is nil.
    // Note that it does not lose the error code of wrapped error, as it inherits the error code from it.
    func Wrap(err error, text string) error

    // Wrapf returns an error annotating err with a stack trace at the point Wrapf is called, and the format specifier.
    // It returns nil if given `err` is nil.
    // Note that it does not lose the error code of wrapped error, as it inherits the error code from it.
    func Wrapf(err error, format string, args ...any) error
    ```

## `NewSkip/NewSkipf`

- Description: Creates a custom `error` object while skipping a specified number of caller stack frames (`skip` levels upward from the current call site). This is an advanced feature typically used when building helper functions and is rarely needed in regular business code.
- Format:

    ```go
    // NewSkip creates and returns an error which is formatted from given text.
    // The parameter `skip` specifies the stack callers skipped amount.
    func NewSkip(skip int, text string) error

    // NewSkipf returns an error that formats as the given format and args.
    // The parameter `skip` specifies the stack callers skipped amount.
    func NewSkipf(skip int, format string, args ...any) error
    ```

## `WrapSkip/WrapSkipf`

- Description: Similar to `Wrap/Wrapf`, but skips a specified number of caller stack frames (`skip` levels upward from the current call site). It likewise returns `nil` when `err` is `nil` and inherits the error code of the wrapped error.
- Format:

    ```go
    // WrapSkip wraps error with text. It returns nil if given err is nil.
    // The parameter `skip` specifies the stack callers skipped amount.
    // Note that it does not lose the error code of wrapped error, as it inherits the error code from it.
    func WrapSkip(skip int, err error, text string) error

    // WrapSkipf wraps error with text that is formatted with given format and args. It returns nil if given err is nil.
    // The parameter `skip` specifies the stack callers skipped amount.
    // Note that it does not lose the error code of wrapped error, as it inherits the error code from it.
    func WrapSkipf(skip int, err error, format string, args ...any) error
    ```

## Related Documentation

- [Error Code - Example](https://goframe.org/en/docs/core/gerror-code-example) (`NewCode*` / `WrapCode*` error creation and wrapping with error codes)
- [Error Handling - Other Features](https://goframe.org/en/docs/core/gerror-other) (`NewWithOption` custom error creation and formatting)
- [Error Handling - Stack](https://goframe.org/en/docs/core/gerror-stack)
- [Error Handling - Comparison](https://goframe.org/en/docs/core/gerror-comparison)
- [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface)
