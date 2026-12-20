---
title: "Unit Testing"
url: "https://goframe.org/en/docs/components/test-gtest"
markdown_url: "https://goframe.org/en/docs/components/test-gtest.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Unit Testing"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to the GoFrame test/gtest unit testing module and its full API. Built on top of Go standard library testing, gtest provides isolated gtest.C case blocks, the gtest.T wrapper, equality/comparison/inclusion/nil assertions including map key checks, Error and Fatal failure helpers, and testdata path and content utilities."
keywords: ["GoFrame", "GoFrame framework", "unit testing", "gtest", "test assertions", "testing framework", "test cases", "Assert", "AssertEQ", "AssertNE", "AssertNQ", "AssertIN", "AssertNI", "AssertNil", "DataPath", "DataContent", "Error", "Fatal", "goconvey", "testify"]
---

# Unit Testing

## Introduction

The `gtest` module provides simplified, lightweight, and commonly used unit testing utilities. It wraps and extends the Go standard library `testing` package with the following features:

- Isolation of multiple test cases within a single test function (via `gtest.C`).
- A rich set of common assertion functions available both as package-level functions and as methods on `*gtest.T`.
- Support for comparing and checking inclusion across common Go data types for concise, readable tests.
- Unified error message formatting with automatically filtered stack traces upon assertion failure.

:::tip
`gtest` is designed to be lightweight and easy to use, covering the vast majority of unit testing scenarios. For complex BDD or mocking needs, you can also combine it with third-party frameworks such as `testify` or `goconvey`.
:::

**Usage**:

```go
import "github.com/gogf/gf/v2/test/gtest"
```

**API Documentation**:

This page may not always list every detail; for the complete API reference, please visit:
[https://pkg.go.dev/github.com/gogf/gf/v2/test/gtest](https://pkg.go.dev/github.com/gogf/gf/v2/test/gtest)

### Package Functions & `T` Methods

```go
// Package-level functions
func C(t *testing.T, f func(t *T))
func Assert(value, expect any)
func AssertEQ(value, expect any)
func AssertNE(value, expect any)
func AssertNQ(value, expect any)
func AssertGT(value, expect any)
func AssertGE(value, expect any)
func AssertLT(value, expect any)
func AssertLE(value, expect any)
func AssertIN(value, expect any)
func AssertNI(value, expect any)
func AssertNil(value any)
func DataPath(names ...string) string
func DataContent(names ...string) string
func Error(message ...any)
func Fatal(message ...any)

// Unit test case object (embeds *testing.T)
type T struct {
    *testing.T
}
func (t *T) Assert(value, expect any)
func (t *T) AssertEQ(value, expect any)
func (t *T) AssertNE(value, expect any)
func (t *T) AssertNQ(value, expect any)
func (t *T) AssertGT(value, expect any)
func (t *T) AssertGE(value, expect any)
func (t *T) AssertLT(value, expect any)
func (t *T) AssertLE(value, expect any)
func (t *T) AssertIN(value, expect any)
func (t *T) AssertNI(value, expect any)
func (t *T) AssertNil(value any)
func (t *T) Error(message ...any)
func (t *T) Fatal(message ...any)
```

**Brief Explanation**:

1. Use `C` to create a `Case` representing an isolated unit test block. A single `Test*` function can contain multiple `C` blocks; each `C` isolates failures via an internal `recover`, so a failing assertion only aborts the current `C` block and calls `t.Fail()`, leaving subsequent `C` blocks and other test functions unaffected.
2. `Assert` supports comparing values of any type (via string conversion or map key-value comparison). `AssertEQ` performs strict equality checking both value and type (`reflect.TypeOf`). `AssertNQ` requires **both type and value to be unequal**.
3. Comparison assertions (`AssertGT`/`AssertGE`/`AssertLT`/`AssertLE`) support `string`, signed integers (`int`–`int64`), unsigned integers (`uint`–`uint64`), and floating-point numbers (`float32`/`float64`). The comparison type is determined by the `reflect.Kind` of the second parameter `expect`, and string comparison is case-sensitive lexicographical order.
4. Inclusion assertions `AssertIN` and `AssertNI` support `slice`, `array`, `string`, and `map` types (`map` key existence checks were added in `v2.9`).

Unit test files may declare either `package_name_test` (black-box testing) or `package_name` (white-box testing, same package as the code under test). Both conventions are widely used, including in the Go standard library. Note that testing unexported functions or variables requires using `package_name`, and any test-only helper functions (non-`Test*` functions) in that package should generally remain unexported.

## Basic Assertion Methods

### `Assert`

`Assert` checks whether `value` and `expect` are equal. When `expect` is a `map`, it compares key-value pairs; otherwise it converts both values to strings via `gconv.String` and panics if they differ.

```go
func Assert(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	t.Assert(1, 1)                                                                // Pass
	t.Assert("hello", "hello")                                                    // Pass
	t.Assert(1, "1")                                                              // Pass, equal after converting to string
	t.Assert(map[string]string{"name": "john"}, map[string]string{"name": "john"}) // Pass
})
```

### `AssertEQ`

`AssertEQ` checks whether `value` and `expect` are strictly equal, verifying both value equality and exact type match (`reflect.TypeOf(value) == reflect.TypeOf(expect)`).

```go
func AssertEQ(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertEQ(1, 1)                       // Pass
	t.AssertEQ("hello", "hello")           // Pass
	t.AssertEQ(float32(1.0), float32(1.0)) // Pass
	// The following calls fail due to mismatched types:
	// t.AssertEQ(1, "1")
	// t.AssertEQ(float32(1.0), float64(1.0))
})
```

### `AssertNE`

`AssertNE` checks whether `value` and `expect` are not equal (non-map values are compared after string conversion; maps are compared by length and key-value pairs).

```go
func AssertNE(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertNE(1, 0)             // Pass
	t.AssertNE("hello", "world") // Pass
	t.AssertNE(1, "0")           // Pass
})
```

### `AssertNQ`

`AssertNQ` checks whether `value` and `expect` are unequal in **both type and value**. Internally, it first verifies `reflect.TypeOf(value) != reflect.TypeOf(expect)`, and then invokes `AssertNE(value, expect)` to verify that the stringified values are also unequal. Both checks must pass.

```go
func AssertNQ(value, expect any)
```

:::warning
`AssertNQ` does **not** pass merely because types differ: even when `value` and `expect` have different types, if their stringified values match (such as `1` and `"1"`, or `1.0` and `1`), `AssertNQ` will panic with `[ASSERT] EXPECT 1 != 1`. Conversely, if their values differ but their types match (such as `1` and `2`), it will panic because the types are equal.
:::

Example:

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertNQ(1, "0")                               // Pass: different types (int vs string) and different values (1 != 0)
	t.AssertNQ(float32(123.456), float64(123.4567))  // Pass: different types (float32 vs float64) and different values
	// All of the following calls fail:
	// t.AssertNQ(1, "1") // Fail: [ASSERT] EXPECT 1 != 1 (stringified values are equal)
	// t.AssertNQ(1.0, 1) // Fail: [ASSERT] EXPECT 1 != 1 (stringified values are equal)
	// t.AssertNQ(1, 2)   // Fail: [ASSERT] EXPECT TYPE 1[int] != 2[int] (types are equal)
})
```

## Comparison Assertion Methods

The four ordering assertions (`AssertGT`, `AssertGE`, `AssertLT`, and `AssertLE`) support four categories of types:

- `string` (case-sensitive lexicographical comparison)
- Signed integers: `int`, `int8`, `int16`, `int32`, `int64` (compared as `int64`)
- Unsigned integers: `uint`, `uint8`, `uint16`, `uint32`, `uint64` (compared as `uint64`)
- Floating-point numbers: `float32`, `float64` (compared as `float64`)

:::note
The comparison conversion rule is determined by the **`reflect.Kind` of the second parameter `expect`**. If `expect` is not one of the supported kinds above, the assertion fails immediately and panics.
:::

### `AssertGT`

`AssertGT` checks whether `value` is strictly greater than `expect`.

```go
func AssertGT(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertGT(2, 1)             // Pass (signed integer)
	t.AssertGT(uint(2), uint(1)) // Pass (unsigned integer)
	t.AssertGT("b", "a")         // Pass (string, case-sensitive)
	t.AssertGT(2.1, 2.0)         // Pass (float)
})
```

### `AssertGE`

`AssertGE` checks whether `value` is greater than or equal to `expect`.

```go
func AssertGE(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertGE(2, 1)             // Pass
	t.AssertGE(1, 1)             // Pass
	t.AssertGE(uint(1), uint(1)) // Pass
	t.AssertGE("b", "a")         // Pass
	t.AssertGE("a", "a")         // Pass
})
```

### `AssertLT`

`AssertLT` checks whether `value` is strictly less than `expect`.

```go
func AssertLT(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertLT(1, 2)             // Pass
	t.AssertLT(uint(1), uint(2)) // Pass
	t.AssertLT("a", "b")         // Pass
	t.AssertLT(2.0, 2.1)         // Pass
})
```

### `AssertLE`

`AssertLE` checks whether `value` is less than or equal to `expect`.

```go
func AssertLE(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	t.AssertLE(1, 2)             // Pass
	t.AssertLE(1, 1)             // Pass
	t.AssertLE(uint(1), uint(1)) // Pass
	t.AssertLE("a", "b")         // Pass
	t.AssertLE("a", "a")         // Pass
})
```

## Inclusion Assertion Methods

### `AssertIN`

`AssertIN` checks whether `value` is contained in `expect`. `expect` can be a `slice`, `array`, `string`, or `map`. When `value` is a slice, every element in `value` must be contained in `expect`.

```go
func AssertIN(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	// Slice and array types
	t.AssertIN("a", []string{"a", "b", "c"}) // Pass
	t.AssertIN(1, []int{1, 2, 3})            // Pass
	t.AssertIN(1, [3]int{1, 2, 3})           // Pass

	// Checking multiple values at once
	t.AssertIN([]string{"a", "b"}, []string{"a", "b", "c"}) // Pass

	// String substring check
	t.AssertIN("a", "abc") // Pass

	// Map key existence check (supported since v2.9)
	t.AssertIN("k1", map[string]string{"k1": "v1", "k2": "v2"})                  // Pass
	t.AssertIN(1, map[int]string{1: "v1", 2: "v2"})                              // Pass
	t.AssertIN([]string{"k1", "k2"}, map[string]string{"k1": "v1", "k2": "v2"}) // Pass
})
```

### `AssertNI`

`AssertNI` checks whether `value` is not contained in `expect`. `expect` can be a `slice`, `array`, `string`, or `map`. When `value` is a slice, none of the elements in `value` may exist in `expect`.

```go
func AssertNI(value, expect any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	// Slice and array types
	t.AssertNI("d", []string{"a", "b", "c"}) // Pass
	t.AssertNI(4, []int{1, 2, 3})            // Pass
	t.AssertNI(4, [3]int{1, 2, 3})           // Pass

	// Checking multiple values at once
	t.AssertNI([]string{"d", "e"}, []string{"a", "b", "c"}) // Pass

	// String substring check
	t.AssertNI("d", "abc") // Pass

	// Map key non-existence check (supported since v2.9)
	t.AssertNI("k3", map[string]string{"k1": "v1", "k2": "v2"})                  // Pass
	t.AssertNI(3, map[int]string{1: "v1", 2: "v2"})                              // Pass
	t.AssertNI([]string{"k3", "k4"}, map[string]string{"k1": "v1", "k2": "v2"}) // Pass
})
```

### `Map` Inclusion Assertion Support

When `expect` is a `map`, both `AssertIN` and `AssertNI` convert `expect` via `gconv.Map` into `map[string]any` and verify whether the key(s) converted from `value` exist (or do not exist) in the map.

#### `AssertIN` Support for `Map`

```go
package main

import (
	"testing"

	"github.com/gogf/gf/v2/test/gtest"
)

func TestAssertIN_Map(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// Check whether a single key exists in the map
		t.AssertIN("k1", map[string]string{"k1": "v1", "k2": "v2"})

		// Supports different key types
		t.AssertIN(1, map[int]string{1: "v1", 2: "v2"})

		// Check whether multiple keys all exist in the map
		t.AssertIN([]string{"k1", "k2"}, map[string]string{"k1": "v1", "k2": "v2"})
	})
}
```

#### `AssertNI` Support for `Map`

```go
package main

import (
	"testing"

	"github.com/gogf/gf/v2/test/gtest"
)

func TestAssertNI_Map(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// Check whether a single key does not exist in the map
		t.AssertNI("k3", map[string]string{"k1": "v1", "k2": "v2"})

		// Supports different key types
		t.AssertNI(3, map[int]string{1: "v1", 2: "v2"})

		// Check whether none of the multiple keys exist in the map
		t.AssertNI([]string{"k3", "k4"}, map[string]string{"k1": "v1", "k2": "v2"})
	})
}
```

## Other Assertion Methods

### `AssertNil`

`AssertNil` checks whether `value` is `nil` (internally using `empty.IsNil`, so typed-nil pointers, slices, maps, etc. also pass). If `value` is non-nil and implements `error`, it panics with `fmt.Sprintf("%+v", err)` so full stack traces from `gerror` are preserved.

```go
func AssertNil(value any)
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	var p *int = nil
	t.AssertNil(nil) // Pass
	t.AssertNil(p)   // Pass
})
```

## Error Handling Methods

`gtest` provides two explicit failure methods, `Error` and `Fatal`, both callable at the package level or via `*gtest.T`, with an important difference in termination scope:

| Method | Implementation | Termination Scope |
| --- | --- | --- |
| `Error(message ...any)` | Formats `[ERROR] ...` and triggers `panic` | Caught by `recover` inside `gtest.C`, prints the error and filtered stack trace to `os.Stderr`, calls `t.Fail()`, and **terminates only the current `gtest.C` block** without affecting subsequent cases or test functions |
| `Fatal(message ...any)` | Writes `[FATAL] ...` and the filtered stack trace to `os.Stderr`, then calls `os.Exit(1)` | **Immediately exits the entire test process**; remaining `gtest.C` blocks, other `Test*` functions, and `defer` cleanups will not execute |

### `Error`

`Error` explicitly fails and aborts only the current `gtest.C` case block.

```go
func Error(message ...any)
```

Example:

```go
func Test_Error(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// Explicitly abort the current case block when an unexpected condition occurs
		if false {
			t.Error("unexpected condition occurred")
		}
	})
	gtest.C(t, func(t *gtest.T) {
		// Even if the previous gtest.C called t.Error, this block still runs
		t.Assert(1, 1)
	})
}
```

### `Fatal`

`Fatal` prints the error message and filtered stack trace to `os.Stderr` and terminates the entire test process immediately, suitable for unrecoverable test environment failures.

```go
func Fatal(message ...any)
```

:::warning
Because `Fatal` calls `os.Exit(1)` directly, `defer` cleanups will not run and all remaining tests in the package will be skipped. Prefer `Error` or assertion methods for normal test failures.
:::

Example:

```go
func Test_Fatal(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		// Use only when the test suite cannot continue at all
		if false {
			t.Fatal("critical test environment missing, aborting test process")
		}
	})
}
```

## Helper Methods

### `DataPath`

`DataPath` returns the file path inside the current package's `testdata` directory, intended for unit tests only. Optional `names` arguments are joined as sub-directories/files using the OS-native path separator.

```go
func DataPath(names ...string) string
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	path := gtest.DataPath("test.txt") // Returns the absolute path to testdata/test.txt in the current package
	t.AssertNE(path, "")
})
```

### `DataContent`

`DataContent` reads and returns the content of the specified file inside the current package's `testdata` directory as a string (returns `""` if the file cannot be read).

```go
func DataContent(names ...string) string
```

Example:

```go
gtest.C(t, func(t *gtest.T) {
	content := gtest.DataContent("test.txt") // Reads content of testdata/test.txt in the current package
	t.AssertNE(content, "")
})
```

## Usage Examples

For example, one of the unit test cases for the `gstr` module:

```go
package gstr_test

import (
	"testing"

	"github.com/gogf/gf/v2/test/gtest"
	"github.com/gogf/gf/v2/text/gstr"
)

func Test_Trim(t *testing.T) {
	gtest.C(t, func(t *gtest.T) {
		t.Assert(gstr.Trim(" 123456\n "), "123456")
		t.Assert(gstr.Trim("#123456#;", "#;"), "123456")
	})
}
```

You can also use a dot import to invoke the package-level functions directly:

```go
package gstr_test

import (
	"testing"

	. "github.com/gogf/gf/v2/test/gtest"
	"github.com/gogf/gf/v2/text/gstr"
)

func Test_Trim(t *testing.T) {
	C(t, func(t *T) {
		Assert(gstr.Trim(" 123456\n "), "123456")
		Assert(gstr.Trim("#123456#;", "#;"), "123456")
	})
}
```

A single unit test function can contain multiple `C` blocks, and each `C` block can execute multiple assertions. When all assertions pass, the test succeeds (`PASS`); if an assertion fails, an error message and stack trace similar to the following are printed, terminating only the current `C` block without stopping subsequent `C` blocks or other unit test functions:

```text
=== RUN   Test_Trim
[ASSERT] EXPECT 123456#; == 123456
1. /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf/v2/text/gstr/gstr_z_unit_trim_test.go:20
2. /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf/v2/text/gstr/gstr_z_unit_trim_test.go:18
--- FAIL: Test_Trim (0.00s)
FAIL
```
