---
title: "Error Handling - Comparison"
url: "https://goframe.org/en/docs/core/gerror-comparison"
markdown_url: "https://goframe.org/en/docs/core/gerror-comparison.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to error comparison and type matching in GoFrame gerror, covering Equal and its IEqual interface, Is for error chain matching (including deprecation notice for HasError), and As for typed error extraction, plus how gerror.Is and gerror.As directly interoperate with Go standard library Is(error) bool and As(any) bool methods."
keywords: ["GoFrame", "GoFrame Framework", "Error Handling", "Error Comparison", "gerror", "Equal", "Is", "As", "HasError", "IEqual", "errors.Is", "errors.As", "Error Chain", "Custom Error", "Interface Design", "Standard Library"]
---

# Error Handling - Comparison

## `Equal` Comparison Method

Error objects support comparison. The `Equal` method is used to determine whether two `error` values are considered identical:

```go
// Equal reports whether current error `err` equals to error `target`.
// Please note that, in default comparison logic for `Error`,
// the errors are considered the same if both the `code` and `text` of them are the same.
func Equal(err, target error) bool
```

### Interface Definition

If a custom error type needs to support comparison, it should implement the `gerror.IEqual` interface (which embeds the standard `error` interface; see [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface) for all public extension interfaces):

```go
// IEqual is the interface for Equal feature.
type IEqual interface {
    error
    Equal(target error) bool
}
```

Error objects created by `GoFrame`'s `gerror` component already implement this interface. By default, `gerror.Error.Equal` compares both the error code and the current-level error message.

:::info
Note that if neither error carries an error code (both are `gcode.CodeNil`) and their error messages are identical, they are considered equal.
:::

### Usage Example

```go
func ExampleEqual() {
    err1 := errors.New("permission denied")
    err2 := gerror.New("permission denied")
    err3 := gerror.NewCode(gcode.CodeNotAuthorized, "permission denied")
    fmt.Println(gerror.Equal(err1, err2))
    fmt.Println(gerror.Equal(err2, err3))

    // Output:
    // true
    // false
}
```

## `Is` Checking Whether an Error Chain Contains a Target Error

- Description: The `Is` method checks whether a specific target error exists anywhere in the error chain. It is a direct wrapper around Go's standard library `errors.Is`, guaranteeing identical semantics and performance.
- Format:

    ```go
    // Is reports whether current error `err` has error `target` in its chaining errors.
    // There's similar function HasError which is designed and implemented early before errors.Is of go stdlib.
    // It is now alias of errors.Is of go stdlib, to guarantee the same performance as go stdlib.
    func Is(err, target error) bool
    ```

- Example:

    ```go
    func ExampleIs() {
        // Create a specific target error
        targetErr := gerror.New("target error")

        // Wrap the error
        err1 := gerror.Wrap(targetErr, "wrap error 1")
        err2 := gerror.Wrap(err1, "wrap error 2")

        // Check whether err2 contains targetErr in its chain
        fmt.Println(gerror.Is(err2, targetErr))

        // Check against an unrelated error
        otherErr := gerror.New("other error")
        fmt.Println(gerror.Is(err2, otherErr))

        // Output:
        // true
        // false
    }
    ```

:::warning `HasError` Is Deprecated
The legacy function `gerror.HasError(err, target error) bool` was introduced before Go's standard library `errors.Is` and is now marked `Deprecated` (it simply delegates to `errors.Is`). Use `gerror.Is` for all new code and migrate existing callers to `gerror.Is`.
:::

:::info No Separate `IIs` Interface — Directly Compatible with Go Stdlib
The `gerror` package does not define a dedicated `IIs` interface. Because `gerror.Is` delegates directly to standard library `errors.Is`, custom error types only need to implement the standard `Is(error) bool` method (along with `Unwrap() error` for error chain traversal) to work seamlessly with both `gerror.Is` and `errors.Is`. See [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface).
:::

## `As` Converting an Error to a Specific Type

- Description: The `As` method finds the first error in the error chain that **matches the target type**; if found, it assigns that error to the target pointer and returns `true`. It directly wraps Go's standard library `errors.As`, providing identical semantics and performance.
- Format:

    ```go
    // As finds the first error in err's chain that matches target, and if so, sets
    // target to that error value and returns true.
    func As(err error, target any) bool
    ```

:::info No Separate `IAs` Interface — Directly Compatible with Go Stdlib
Just like `gerror.Is`, the `gerror` package does not define a dedicated `IAs` interface. Because `gerror.As` delegates directly to standard library `errors.As`, custom error types can customize type-matching behavior directly by implementing the standard `As(any) bool` method (and `Unwrap() error`). See [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface).
:::

- Example:

    ```go
    // Custom error type
    type MyError struct {
        Message string
        Code    int
    }

    // Implement the error interface
    func (e *MyError) Error() string {
        return fmt.Sprintf("code: %d, message: %s", e.Code, e.Message)
    }

    // Another error type
    type OtherError struct{}

    func (e *OtherError) Error() string {
        return "other error"
    }

    func ExampleAs() {
        // Create a custom error
        originalErr := &MyError{Message: "database connection failed", Code: 500}

        // Wrap the error
        err := gerror.Wrap(originalErr, "operation failed")

        // Try converting the error to *MyError
        var myErr *MyError
        if gerror.As(err, &myErr) {
            fmt.Println("Error code:", myErr.Code)
            fmt.Println("Error message:", myErr.Message)
        }

        // Try converting to a non-matching type
        var otherErr *OtherError
        fmt.Println(gerror.As(err, &otherErr))

        // Output:
        // Error code: 500
        // Error message: database connection failed
        // false
    }
    ```

The `As` method is especially useful in the following scenarios:

1. **Type Extraction**: Extracting a specific structured error type from a wrapped error chain.
2. **Error Dispatch**: Executing different handling logic depending on the concrete error type.
3. **Custom Recovery**: Reading structured fields from a matched error to implement retry or recovery logic.

Below is a practical example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/errors/gerror"
)

// Database error
type DBError struct {
	Table   string
	Message string
}

func (e *DBError) Error() string {
	return fmt.Sprintf("database error on table '%s': %s", e.Table, e.Message)
}

// Authentication error
type AuthError struct {
	Username string
	Message  string
}

func (e *AuthError) Error() string {
	return fmt.Sprintf("authentication error for user '%s': %s", e.Username, e.Message)
}

// Simulate a database query
func queryDatabase() error {
	return gerror.Wrap(&DBError{
		Table:   "users",
		Message: "connection timeout",
	}, "database query failed")
}

// Simulate user authentication
func authenticateUser() error {
	return gerror.Wrap(&AuthError{
		Username: "john_doe",
		Message:  "invalid password",
	}, "authentication failed")
}

// Handle different error types
func handleError(err error) {
	// Try matching a database error
	var dbErr *DBError
	if gerror.As(err, &dbErr) {
		fmt.Println("Database error detected:")
		fmt.Println("  Table:", dbErr.Table)
		fmt.Println("  Message:", dbErr.Message)
		fmt.Println("  Recommended action: Check database connection and retry")
		return
	}

	// Try matching an authentication error
	var authErr *AuthError
	if gerror.As(err, &authErr) {
		fmt.Println("Authentication error detected:")
		fmt.Println("  Username:", authErr.Username)
		fmt.Println("  Message:", authErr.Message)
		fmt.Println("  Recommended action: Verify credentials and try again")
		return
	}

	// Other error types
	fmt.Println("Unknown error:", err.Error())
}

func main() {
	// Simulate a database error
	err1 := queryDatabase()
	handleError(err1)

	fmt.Println()

	// Simulate an authentication error
	err2 := authenticateUser()
	handleError(err2)
}
```

Output:

```text
Database error detected:
  Table: users
  Message: connection timeout
  Recommended action: Check database connection and retry

Authentication error detected:
  Username: john_doe
  Message: invalid password
  Recommended action: Verify credentials and try again
```

## Related Documentation

- [Error Handling - Interface Design](https://goframe.org/en/docs/core/gerror-interface)
- [Error Handling - Stack](https://goframe.org/en/docs/core/gerror-stack)
- [Error Handling - Methods](https://goframe.org/en/docs/core/gerror-funcs)
- [Error Code - Example](https://goframe.org/en/docs/core/gerror-code-example)
