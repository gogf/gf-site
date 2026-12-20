---
title: "Error Handling - Stack"
url: "https://goframe.org/en/docs/core/gerror-stack"
markdown_url: "https://goframe.org/en/docs/core/gerror-stack.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling"
published: "2024-11-24"
updated: "2026-12-18"
description: "In-depth guide to stack tracing and automatic duplicate stack-frame deduplication in the GoFrame gerror component. Covers automatic stack capture with New and Wrap, exact return behaviors and edge cases of HasStack, Stack, Current, Unwrap, and Cause, and public extension interface definitions (IStack, ICause, ICurrent, IUnwrap) for integrating custom error types."
keywords: ["GoFrame", "GoFrame framework", "error handling", "stack features", "gerror", "Go language", "error tracing", "stack recording", "stack deduplication", "Wrap method", "HasStack", "Stack", "Current", "Unwrap", "Cause", "IStack", "ICause", "ICurrent", "IUnwrap", "call chain"]
---

# Error Handling - Stack

## Error Stack

The standard library `error` implementation is minimal and does not support stack tracing, making it difficult for upstream callers to inspect the exact call chain where an error originated. `gerror` supports error stack recording: methods such as `New/Newf`, `NewSkip/NewSkipf`, `Wrap/Wrapf`, and `WrapSkip/WrapSkipf` automatically record the caller stack trace at the point the error is created or wrapped.

Example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/errors/gerror"
)

func OpenFile() error {
    return gerror.New("permission denied")
}

func OpenConfig() error {
    if err := OpenFile(); err != nil {
        return gerror.Wrap(err, "configuration file opening failed")
    }
    return nil
}

func ReadConfig() error {
    if err := OpenConfig(); err != nil {
        return gerror.Wrap(err, "reading configuration failed")
    }
    return nil
}

func main() {
    fmt.Printf("%+v", ReadConfig())
}
```

Execution output example:

```text
reading configuration failed: configuration file opening failed: permission denied
1. reading configuration failed
   1).  main.ReadConfig
        /path/to/main.go:22
2. configuration file opening failed
   1).  main.OpenConfig
        /path/to/main.go:15
3. permission denied
   1).  main.OpenFile
        /path/to/main.go:10
   2).  main.OpenConfig
        /path/to/main.go:14
   3).  main.ReadConfig
        /path/to/main.go:21
   4).  main.main
        /path/to/main.go:28
```

:::tip Automatic Stack-Frame Deduplication
1. The source paths shown in the output reflect the actual file paths at runtime.
2. When formatting multi-level wrapped errors, `gerror` automatically deduplicates repeated stack frames (`filterLinesOfStackInfos` in source): scanning bottom-up from the innermost error to outer wrappers, any caller frame (`file:line`) that already appears in a lower-level error stack is removed from upper-level stacks, keeping only the unique call sites introduced at each wrapping layer. In the example above, levels `1.` and `2.` only print their own `Wrap` call lines instead of repeating `main.main` and other shared frames already printed in level `3.`.
3. If an inner call and `gerror.Wrap` are placed on the exact same line (e.g., `return gerror.Wrap(OpenFile(), "...")`), all frames of that outer wrapper match `file:line` entries in the lower stack, so the upper level prints only its error message without repeating stack frames.
:::

As shown above, callers can layer contextual error messages with `Wrap` while retaining a concise, deduplicated call chain stack trace.

## `HasStack` Determine Whether an Error Includes a Stack

- Description: Checks whether the given `error` interface value implements (contains) stack information.
- Format:

    ```go
    // HasStack checks and reports whether `err` implemented interface `gerror.IStack`.
    func HasStack(err error) bool
    ```

- Example:

    ```go
    func ExampleHasStack() {
        err1 := errors.New("sql error")
        err2 := gerror.New("write error")
        fmt.Println(gerror.HasStack(err1))
        fmt.Println(gerror.HasStack(err2))

        // Output:
        // false
        // true
    }
    ```

:::warning
This function checks whether the error implements the `gerror.IStack` interface. If a custom error type does not implement `gerror.IStack`, `HasStack` cannot recognize its stack information and returns `false`.
:::

## `Stack` Get Stack Information

- Description: Obtains the complete stack trace of an `error` object as a formatted string.
- Format:

    ```go
    // Stack returns the stack callers as string.
    // It returns the error string directly if the `err` does not support stacks.
    func Stack(err error) string
    ```

- Example:

    ```go
    func ExampleStack() {
        var err error
        err = errors.New("sql error")
        err = gerror.Wrap(err, "adding failed")
        err = gerror.Wrap(err, "api calling failed")
        fmt.Println(gerror.Stack(err))
    }
    ```

    Execution output example:

    ```text
    1. api calling failed
       1).  main.main
            /path/to/main.go:15
    2. adding failed
       1).  main.main
            /path/to/main.go:14
    3. sql error
    ```

:::note Return Value Behavior
Per `errors/gerror/gerror_api_stack.go`, `gerror.Stack(err)` behaves as follows:
- When `err == nil`, it returns an empty string `""`;
- When `err` implements `gerror.IStack`, it returns `err.Stack()`;
- When `err != nil` and does not implement `gerror.IStack` (for example, an error created by stdlib `errors.New`), it **returns `err.Error()` directly** rather than an empty string.
:::

## `Current` Get the Current `error`

- Description: Returns an `error` representing only the current level (stripping wrapped inner errors). Returns `nil` if `err == nil`, or returns `err` itself if it does not implement `gerror.ICurrent`.
- Format:

    ```go
    // Current creates and returns the current level error.
    // It returns nil if current level error is nil.
    func Current(err error) error
    ```

- Example:

    ```go
    func ExampleCurrent() {
        var err error
        err = errors.New("sql error")
        err = gerror.Wrap(err, "adding failed")
        err = gerror.Wrap(err, "api calling failed")
        fmt.Println(err)
        fmt.Println(gerror.Current(err))

        // Output:
        // api calling failed: adding failed: sql error
        // api calling failed
    }
    ```

## `Unwrap` Get the Next Level `error`

- Description: Returns the next underlying `error` in a wrapped error chain. Returns `nil` if `err == nil`, if `err` does not implement `gerror.IUnwrap`, or if no next-level error exists.
- Format:

    ```go
    // Unwrap returns the next level error.
    // It returns nil if current level error or the next level error is nil.
    func Unwrap(err error) error
    ```

- Example 1: Simple error chain traversal.

    ```go
    func ExampleUnwrap() {
        var err error
        err = errors.New("sql error")
        err = gerror.Wrap(err, "adding failed")
        err = gerror.Wrap(err, "api calling failed")

        fmt.Println(err)

        err = gerror.Unwrap(err)
        fmt.Println(err)

        err = gerror.Unwrap(err)
        fmt.Println(err)

        // Output:
        // api calling failed: adding failed: sql error
        // adding failed: sql error
        // sql error
    }
    ```

- Example 2: Typical iteration pattern.

    ```go
    func IsGrpcErrorNotFound(err error) bool {
        if err != nil {
            for e := err; e != nil; e = gerror.Unwrap(e) {
                if s, ok := status.FromError(e); ok && s != nil && s.Code() == codes.NotFound {
                    return true
                }
            }
        }
        return false
    }
    ```

## `Cause` Get the Root Error `error`

- Description: Returns the root cause error (original innermost error) of `err`. If `err` implements `gerror.ICause`, it calls `e.Cause()`; otherwise if it implements `gerror.IUnwrap`, it recursively traverses the chain; otherwise it returns `err` itself (or `nil` when `err == nil`).
- Format:

    ```go
    // Cause returns the root cause error of `err`.
    func Cause(err error) error
    ```

- Example:

    ```go
    package main

    import (
        "fmt"

        "github.com/gogf/gf/v2/errors/gerror"
    )

    func OpenFile() error {
        return gerror.New("permission denied")
    }

    func OpenConfig() error {
        return gerror.Wrap(OpenFile(), "configuration file opening failed")
    }

    func ReadConfig() error {
        return gerror.Wrap(OpenConfig(), "reading configuration failed")
    }

    func main() {
        fmt.Println(gerror.Cause(ReadConfig()))
    }

    // Output:
    // permission denied
    ```

## Related Extension Interface Definitions

All stack and error-chain helpers above are decoupled via public interfaces defined in `errors/gerror/gerror.go`:

```go
// IStack is the interface for Stack feature.
type IStack interface {
    error
    Stack() string
}

// ICause is the interface for Cause feature.
type ICause interface {
    error
    Cause() error
}

// ICurrent is the interface for Current feature.
type ICurrent interface {
    error
    Current() error
}

// IUnwrap is the interface for Unwrap feature.
type IUnwrap interface {
    error
    Unwrap() error
}
```

Custom error types can implement whichever of these interfaces they need to interoperate transparently with `gerror.HasStack`, `gerror.Stack`, `gerror.Current`, `gerror.Unwrap`, `gerror.Cause`, as well as Go standard library `errors.Unwrap`, `errors.Is`, and `errors.As`. For all extension interfaces and a complete custom error example, see [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface).
