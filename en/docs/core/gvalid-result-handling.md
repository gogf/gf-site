---
title: "Data Validation - Result"
url: "https://goframe.org/en/docs/core/gvalid-result-handling"
markdown_url: "https://goframe.org/en/docs/core/gvalid-result-handling.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Data Validation"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to validation result handling in GoFrame gvalid, covering every method of the gvalid.Error interface (Code, Current, Error, FirstItem, FirstRule, FirstError, Items, Map, Maps, String, Strings). Clarifies Code() behavior between normal validation failures (gcode.CodeValidationFailed) and internal validator errors (gcode.CodeInternalError), and demonstrates retrieving the first validation error with gerror.Current."
keywords: ["GoFrame", "GoFrame framework", "gvalid", "data validation", "validation result", "Error interface", "gvalid.Error", "CodeValidationFailed", "CodeInternalError", "FirstError", "FirstItem", "FirstRule", "gerror.Current", "sequential validation", "error messages"]
---

# Data Validation - Result

## Introduction

The validation result is an `error` object implemented by the `gvalid.Error` interface. When validation succeeds, `Run` returns `nil`; when validation fails, the returned object wraps a structured hierarchical `map` recording the failed fields, rule names, and corresponding errors so callers can pinpoint each failure accurately. The interface is defined as follows: [https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)

```go
type Error interface {
	Code() gcode.Code
	Current() error
	Error() string
	FirstItem() (key string, messages map[string]error)
	FirstRule() (rule string, err error)
	FirstError() (err error)
	Items() (items []map[string]map[string]error)
	Map() map[string]error
	Maps() map[string]map[string]error
	String() string
	Strings() (errs []string)
}
```

You can retrieve the raw structured error map via `Maps()`, or use the convenience methods on `Error` to extract specific messages directly.

:::tip
In most cases where you do not need individual rule details, call `Error()` / `String()` to get all messages, or `FirstError()` / `Current()` to get the first error. Note that result ordering depends on whether sequential validation is used.
:::

**Method Reference:**

| Method | Description |
| --- | --- |
| `Code` | Common method implementing the `gerror` `Code` interface. Returns `gcode.CodeValidationFailed` for normal data validation failures; returns `gcode.CodeInternalError` when the validator encounters internal errors such as invalid rule names (`InvalidRules`), missing or invalid input data (`InvalidParams`), or struct reflection failures (`InvalidObject`) (returns `gcode.CodeNil` if the underlying error pointer is `nil`). |
| `Error` | Common method implementing the standard `error.Error` interface, returning all validation errors concatenated into a single string (same logic as `String`). |
| `Current` | Common method implementing the `gerror` `Current` interface; an alias of `FirstError` that returns the first validation error object. |
| `Items` | Returns a slice of validation error maps ordered by validation rules when sequential validation is used; otherwise the order is non-deterministic. |
| `Map` | Returns the failed sub-rule to error `map` from `FirstItem`. |
| `Maps` | Returns all failed field keys, failed rules, and error objects (`map[string]map[string]error`). |
| `String` | Returns all error messages joined into a single string separated by `; `. Deterministic only with sequential validation; otherwise non-deterministic. |
| `Strings` | Returns all error messages as a `[]string` slice. Deterministic only with sequential validation; otherwise non-deterministic. |
| `FirstItem` | When multiple fields/attributes fail validation, returns the first failed field name and its rule-to-error map. Deterministic only with sequential validation; otherwise non-deterministic. |
| `FirstRule` | Returns the first failed rule name and corresponding `error` from `FirstItem`. Deterministic only with sequential validation; otherwise non-deterministic. |
| `FirstError` | Returns the first rule `error` object from `FirstRule` (`Current()` is an alias of this method). Deterministic only with sequential validation; otherwise non-deterministic. |

## Support for `gerror.Current`

Because `gvalid.Error` implements `Current() error` (which delegates directly to `FirstError()`), you can call `gerror.Current(err)` to obtain the first validation error cleanly—especially convenient when returning a single user-facing validation error from an API handler. Example:

```go
package main

import (
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gvalid"
)

func main() {
	type User struct {
		Name string `v:"required#Please enter user name"`
		Type int    `v:"required|min:1#|Please select user type"`
	}
	var (
		err  error
		ctx  = gctx.New()
		user = User{}
	)
	if err = g.Validator().Data(user).Run(ctx); err != nil {
		g.Dump(err.(gvalid.Error).Maps())
		g.Dump(gerror.Current(err))
	}
}
```

Here `gerror.Current(err)` retrieves the first validation error message. After execution, the terminal outputs:

```text
{
    "Name": {
        "required": "Please enter user name",
    },
    "Type": {
        "min": "Please select user type",
    },
}
"Please enter user name"
```

:::warning
Keep in mind that **sequential validation** vs. **non-sequential validation** affects which error is returned first. For details on sequential and non-sequential validation, refer to subsequent chapters.
:::
