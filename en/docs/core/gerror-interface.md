---
title: "Error Handling - Interface Design"
url: "https://goframe.org/en/docs/core/gerror-interface"
markdown_url: "https://goframe.org/en/docs/core/gerror-interface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling"
published: "2026-12-18"
updated: "2026-12-18"
description: "A complete reference to all seven public error extension interfaces in GoFrame errors/gerror/gerror.go (IEqual, ICode, IStack, ICause, ICurrent, IUnwrap, ITextArgs) and how they interact with gerror package functions. Also clarifies that gerror.Is and gerror.As delegate directly to Go stdlib errors.Is and errors.As without separate IIs/IAs interfaces, accompanied by a full custom error example."
keywords: ["GoFrame", "GoFrame framework", "error handling", "gerror", "interface design", "custom error", "IEqual", "ICode", "IStack", "ICause", "ICurrent", "IUnwrap", "ITextArgs", "errors.Is", "errors.As", "extension interface"]
---

# Error Handling - Interface Design

## Overview

The `gerror` package is designed around decoupled interfaces. While `*gerror.Error` serves as the default built-in implementation, all package-level helpers (`gerror.Code`, `gerror.Stack`, `gerror.Cause`, `gerror.Equal`, etc.) operate against **public extension interfaces** rather than tying directly to `*gerror.Error`.

As a result, business code or third-party libraries can define their own custom error structs and opt into only the interfaces they need to integrate seamlessly with GoFrame's error code extraction, stack tracing, root-cause traversal, equality comparison, and internationalization features.

## Summary of All 7 Public Extension Interfaces

Source location: `errors/gerror/gerror.go`. All seven interfaces embed the standard `error` interface:

```go
// IEqual is the interface for Equal feature.
type IEqual interface {
	error
	Equal(target error) bool
}

// ICode is the interface for Code feature.
type ICode interface {
	error
	Code() gcode.Code
}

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

// ITextArgs is the interface for Text and Args features.
// This interface is mainly used for i18n features, that needs text and args separately.
type ITextArgs interface {
	error
	Text() string
	Args() []any
}
```

### Interface Collaboration with Package Functions

| Interface | Method(s) | Collaborating `gerror` APIs / Usage | Default Behavior / Fallback Mechanism |
| --- | --- | --- | --- |
| `IEqual` | `Equal(target error) bool` | `gerror.Equal(err, target)` | Checks `err == target` first, then `err.(IEqual)`, then `target.(IEqual)`; returns `false` if neither implements `IEqual` |
| `ICode` | `Code() gcode.Code` | `gerror.Code(err)`, `gerror.HasCode(err, code)` | If `ICode` is not implemented (or does not match in `HasCode`), recursively checks `e.Unwrap()` if `IUnwrap` is implemented; otherwise `Code` returns `gcode.CodeNil` and `HasCode` returns `false` |
| `IStack` | `Stack() string` | `gerror.Stack(err)`, `gerror.HasStack(err)` | `gerror.Stack` falls back to `err.Error()`; `gerror.HasStack` returns `false` |
| `ICause` | `Cause() error` | `gerror.Cause(err)` | Calls `e.Cause()` if `ICause` is implemented; otherwise recursively calls `gerror.Cause(e.Unwrap())` if `IUnwrap` is implemented; otherwise returns `err` itself |
| `ICurrent` | `Current() error` | `gerror.Current(err)` | Calls `e.Current()` (stripping wrapped inner errors) if implemented; otherwise returns `err` itself |
| `IUnwrap` | `Unwrap() error` | `gerror.Unwrap(err)`, plus chain traversal in `Cause`, `Code`, `HasCode` | `gerror.Unwrap` returns `nil` if not implemented; signature is also directly compatible with Go stdlib `errors.Unwrap`, `errors.Is`, and `errors.As` |
| `ITextArgs` | `Text() string`, `Args() []any` | Type assertion `err.(gerror.ITextArgs)` or `gerror.As` to read message template and format args (`v2.10.0+`) | Designed for i18n message translation, structured logging, and error aggregation (see [Error Handling - i18n Support](https://goframe.org/en/docs/core/gerror-i18n)) |

:::tip `IUnwrap` as the Core Chain Hub
Implementing `Unwrap() error` on a custom error type gives you two benefits at once:
1. `gerror.Unwrap`, `gerror.Cause`, `gerror.Code`, and `gerror.HasCode` can automatically traverse your error chain;
2. Standard library `errors.Unwrap`, `errors.Is`, and `errors.As` (as well as `gerror.Is` and `gerror.As`) work out of the box.
:::

## Notes on `gerror.Is` and `gerror.As`

:::info No Separate `IIs` / `IAs` Interfaces
The `gerror` package intentionally does **not** define `IIs` or `IAs` interfaces. In `errors/gerror/gerror_api_stack.go`, `gerror.Is` and `gerror.As` delegate directly to the Go standard library to guarantee identical semantics and performance:

```go
func Is(err, target error) bool {
	return errors.Is(err, target)
}

func As(err error, target any) bool {
	return errors.As(err, target)
}
```

To customize error matching or type conversion for your custom error type, simply follow the Go standard library `errors` conventions directly:

- Custom matching: implement `Is(target error) bool`;
- Custom type conversion: implement `As(target any) bool`;
- Error chain traversal: implement `Unwrap() error` (i.e., `gerror.IUnwrap`).
:::

## Complete Example: Custom Error Implementing Extension Interfaces

The following example defines a custom business error `BizError` implementing all seven `gerror` extension interfaces plus the standard `Is(error) bool` method, demonstrating full interoperability with `gerror` helpers:

```go
package main

import (
	"errors"
	"fmt"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
)

// Compile-time interface assertions (implement only the subset your project needs)
var (
	_ gerror.IEqual    = (*BizError)(nil)
	_ gerror.ICode     = (*BizError)(nil)
	_ gerror.IStack    = (*BizError)(nil)
	_ gerror.ICause    = (*BizError)(nil)
	_ gerror.ICurrent  = (*BizError)(nil)
	_ gerror.IUnwrap   = (*BizError)(nil)
	_ gerror.ITextArgs = (*BizError)(nil)
)

type BizError struct {
	code  gcode.Code
	text  string
	args  []any
	cause error
	stack string
}

func (e *BizError) Error() string {
	msg := fmt.Sprintf(e.text, e.args...)
	if e.cause != nil {
		return fmt.Sprintf("%s: %s", msg, e.cause.Error())
	}
	return msg
}

func (e *BizError) Code() gcode.Code { return e.code }
func (e *BizError) Stack() string    { return e.stack }
func (e *BizError) Unwrap() error    { return e.cause }
func (e *BizError) Text() string     { return e.text }
func (e *BizError) Args() []any      { return e.args }

func (e *BizError) Current() error {
	return &BizError{code: e.code, text: e.text, args: e.args, stack: e.stack}
}

func (e *BizError) Cause() error {
	if e.cause != nil {
		return gerror.Cause(e.cause)
	}
	return e
}

func (e *BizError) Equal(target error) bool {
	if target == nil {
		return false
	}
	return e.code == gerror.Code(target) && fmt.Sprintf(e.text, e.args...) == target.Error()
}

// Implement Go stdlib Is; recognized automatically by gerror.Is and errors.Is
func (e *BizError) Is(target error) bool {
	t, ok := target.(*BizError)
	if !ok {
		return false
	}
	return e.code == t.code
}

func main() {
	rootErr := errors.New("connection refused")
	bizCode := gcode.New(10001, "db error", nil)

	err := &BizError{
		code:  bizCode,
		text:  "query user %d failed",
		args:  []any{42},
		cause: rootErr,
		stack: "1. query user 42 failed\n   1). main.main\n        main.go:80",
	}

	// 1. Use package-level gerror helpers seamlessly with custom errors
	fmt.Println("Code:", gerror.Code(err).Code())
	fmt.Println("HasCode:", gerror.HasCode(err, bizCode))
	fmt.Println("Current:", gerror.Current(err))
	fmt.Println("Cause:", gerror.Cause(err))
	fmt.Println("Unwrap:", gerror.Unwrap(err))
	fmt.Println("HasStack:", gerror.HasStack(err))
	fmt.Println("Stack:\n" + gerror.Stack(err))

	// 2. Inspect template and args via ITextArgs
	if ta, ok := any(err).(gerror.ITextArgs); ok {
		fmt.Printf("Text=%q Args=%v\n", ta.Text(), ta.Args())
	}

	// 3. Full interoperability with stdlib Is/As via gerror.Is and gerror.As
	fmt.Println("Is rootErr:", gerror.Is(err, rootErr))
	fmt.Println("Is same BizError code:", gerror.Is(err, &BizError{code: bizCode}))

	var target *BizError
	if gerror.As(err, &target) {
		fmt.Println("As matched BizError code:", target.Code().Code())
	}
}
```

## Related Documentation

- [Error Handling - Methods](https://goframe.org/en/docs/core/gerror-funcs)
- [Error Handling - Stack](https://goframe.org/en/docs/core/gerror-stack)
- [Error Handling - Comparison](https://goframe.org/en/docs/core/gerror-comparison)
- [Error Handling - Error Code](https://goframe.org/en/docs/core/gerror-code)
- [Error Handling - i18n Support](https://goframe.org/en/docs/core/gerror-i18n)
