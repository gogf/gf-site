---
title: "Debugging"
url: "https://goframe.org/en/docs/components/debug-gdebug"
markdown_url: "https://goframe.org/en/docs/components/debug-gdebug.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Debugging"
published: "2024-11-24"
updated: "2026-12-18"
description: "The GoFrame framework provides rich runtime debugging capabilities through the debug/gdebug component, including retrieving caller package, function, file path, and line number, collecting and printing call stacks with custom path filters, parsing the current goroutine ID, reflecting function names and paths, and computing binary version fingerprints for development troubleshooting."
keywords: ["GoFrame", "GoFrame framework", "debugging", "gdebug", "GoFrame debugging", "gdebug component", "stack trace", "call stack", "GoroutineID", "CallerWithFilter", "StackWithFilter", "StackWithFilters", "FuncName", "FuncPath", "BinVersion", "BinVersionMd5"]
---

# Debugging

## Introduction

The `GoFrame` framework provides rich runtime debugging features implemented by the `gdebug` component.

:::warning
Most "debugging" methods are intended for development and runtime stack/reflection analysis (for example, `GoroutineID`, `Stack`, and `Caller` invoke Go `runtime` internals under the hood). They generally have non-trivial performance overhead and are not recommended on hot business-logic paths.
:::

**Usage**:

```go
import "github.com/gogf/gf/v2/debug/gdebug"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/debug/gdebug](https://pkg.go.dev/github.com/gogf/gf/v2/debug/gdebug)

## Method List

```go
func BinVersion() string
func BinVersionMd5() string
func Caller(skip ...int) (function string, path string, line int)
func CallerDirectory() string
func CallerFileLine() string
func CallerFileLineShort() string
func CallerFilePath() string
func CallerFunction() string
func CallerPackage() string
func CallerWithFilter(filters []string, skip ...int) (function string, path string, line int)
func FuncName(f any) string
func FuncPath(f any) string
func GoroutineID() int
func PrintStack(skip ...int)
func Stack(skip ...int) string
func StackWithFilter(filters []string, skip ...int) string
func StackWithFilters(filters []string, skip ...int) string
```

:::tip
1. `gdebug.TestDataPath` from `v1` has been removed in `v2` and migrated to the unit testing package. Use `gtest.DataPath(names ...string) string` instead; see [Unit Testing - gtest](https://goframe.org/en/docs/components/test-gtest).
2. Developers familiar with `PHP` may recognize similarities to PHP's [magic constants](https://www.php.net/manual/en/language.constants.predefined.php): `CallerDirectory` corresponds to `__DIR__`, `CallerFilePath` corresponds to `__FILE__`, and `CallerFunction` corresponds to `__FUNCTION__`.
:::

## Method Reference

### Caller Information

| Signature | Description |
| --- | --- |
| `Caller(skip ...int) (function string, path string, line int)` | Returns the caller's full function name, absolute file path, and line number; the optional `skip` parameter skips additional stack frames |
| `CallerWithFilter(filters []string, skip ...int) (function string, path string, line int)` | Similar to `Caller`, but filters out stack frames whose file paths contain any substring in `filters`; frames from `gdebug` itself and `GOROOT` are filtered automatically |
| `CallerPackage() string` | Returns the package path of the caller |
| `CallerFunction() string` | Returns the function name of the caller (without package path prefix) |
| `CallerFilePath() string` | Returns the absolute file path of the caller |
| `CallerDirectory() string` | Returns the directory path of the caller's source file |
| `CallerFileLine() string` | Returns the caller's absolute file path and line number in `path:line` format |
| `CallerFileLineShort() string` | Returns the caller's base file name and line number in `filename:line` format |

### Call Stack & Goroutine

| Signature | Description |
| --- | --- |
| `PrintStack(skip ...int)` | Prints the formatted call stack of the current goroutine |
| `Stack(skip ...int) string` | Returns the formatted call stack string of the current goroutine, automatically filtering `gdebug` and `GOROOT` frames |
| `StackWithFilter(filters []string, skip ...int) string` | Returns the formatted call stack string excluding frames matching `filters` (delegates directly to `StackWithFilters`) |
| `StackWithFilters(filters []string, skip ...int) string` | Same as `StackWithFilter`, filtering out stack frames whose paths match any element in `filters` |
| `GoroutineID() int` | Retrieves the current goroutine ID by parsing `runtime.Stack`; intended for debugging only |

### Function Reflection & Binary Version

| Signature | Description |
| --- | --- |
| `FuncPath(f any) string` | Returns the full package path and function name of `f` (e.g., `github.com/gogf/gf/v2/debug/gdebug.Caller`) |
| `FuncName(f any) string` | Returns the short name of `f` (the part after the last path separator, e.g., `gdebug.Caller`) |
| `BinVersion() string` | Computes and caches a unique version identifier for the currently running binary using `ghash.BKDR` encoded in base-36 |
| `BinVersionMd5() string` | Computes and caches the hexadecimal `MD5` digest of the currently running binary |

## Usage Example

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/debug/gdebug"
)

func demoFunc() {
	fmt.Println("CallerPackage:      ", gdebug.CallerPackage())
	fmt.Println("CallerFunction:     ", gdebug.CallerFunction())
	fmt.Println("CallerFilePath:     ", gdebug.CallerFilePath())
	fmt.Println("CallerDirectory:    ", gdebug.CallerDirectory())
	fmt.Println("CallerFileLine:     ", gdebug.CallerFileLine())
	fmt.Println("CallerFileLineShort:", gdebug.CallerFileLineShort())
	fmt.Println("GoroutineID:        ", gdebug.GoroutineID())
	fmt.Println("FuncPath:           ", gdebug.FuncPath(demoFunc))
	fmt.Println("FuncName:           ", gdebug.FuncName(demoFunc))
	fmt.Println("BinVersion:         ", gdebug.BinVersion())
	fmt.Println("BinVersionMd5:      ", gdebug.BinVersionMd5())

	// Collect call stack while filtering specified path substrings
	stack := gdebug.StackWithFilter([]string{"runtime/"})
	fmt.Println("Stack:\n" + stack)
}

func main() {
	demoFunc()
}
```
