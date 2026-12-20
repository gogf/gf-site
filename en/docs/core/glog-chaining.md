---
title: "Logging - Chaining Operations"
url: "https://goframe.org/en/docs/core/glog-chaining"
markdown_url: "https://goframe.org/en/docs/core/glog-chaining.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to chaining operations in the GoFrame glog component, listing full signatures and usage for Expose, To, Path, Cat, File, Level, LevelStr, Skip, Stack, StackWithFilter, Stdout, Header, Line, and Async. Demonstrates category subdirectories, caller line number output, and stack frame skipping (Skip) when wrapping glog."
keywords: ["GoFrame", "GoFrame framework", "logging component", "chaining operations", "glog", "Expose", "To", "Path", "Cat", "File", "Level", "LevelStr", "Skip", "Stack", "StackWithFilter", "Stdout", "Header", "Line", "Async"]
---

# Logging - Chaining Operations

## Chaining Methods

For a complete method list, refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/glog](https://pkg.go.dev/github.com/gogf/gf/v2/os/glog)

The `glog` module supports convenient chaining operations. The first chained call automatically clones the underlying `Logger` (`l.Clone()`), so chained settings only affect the current logging call without mutating the original logger's configuration.

The package-level chaining functions are listed below (except `Expose`, which is a package-level entry point, all other methods are also available directly on `*glog.Logger`):

```go
// Returns the package-level default logger as a chaining entry point
func Expose() *Logger
// Redirects log output to the specified writer
func To(writer io.Writer) *Logger
// Sets the output directory path
func Path(path string) *Logger
// Sets the log category (subdirectory, supports nested paths like "module/user")
func Cat(category string) *Logger
// Sets the log filename pattern
func File(pattern string) *Logger
// Sets the log level bitmask
func Level(level int) *Logger
// Sets the log level by level string
func LevelStr(levelStr string) *Logger
// Sets the stack frame skip count
func Skip(skip int) *Logger
// Enables or disables stack printing, with an optional stack skip count
func Stack(enabled bool, skip ...int) *Logger
// Enables stack printing and sets a stack path filter string
func StackWithFilter(filter string) *Logger
// Enables or disables terminal (stdout) output
func Stdout(enabled ...bool) *Logger
// Enables or disables log header output
func Header(enabled ...bool) *Logger
// Prints caller file and line number (full path if long is true, short filename by default)
func Line(long ...bool) *Logger
// Enables or disables asynchronous log output
func Async(enabled ...bool) *Logger
```

## Example 1: Basic Usage

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	ctx := context.TODO()
	path := "/tmp/glog-cat"
	if err := g.Log().SetPath(path); err != nil {
		panic(err)
	}
	g.Log().Stdout(false).Cat("cat1").Cat("cat2").Print(ctx, "test")
	list, err := gfile.ScanDir(path, "*", true)
	g.Dump(err)
	g.Dump(list)
}
```

After execution, the output is:

```text
<nil>
[
    "/tmp/glog-cat/cat1",
    "/tmp/glog-cat/cat1/cat2",
    "/tmp/glog-cat/cat1/cat2/2026-01-05.log",
]
```

## Example 2: Print Call Line Number

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().Line().Print(ctx, "this is the short file name with its line number")
	g.Log().Line(true).Print(ctx, "long file name with line number")
}
```

After execution, the terminal output is:

```text
2026-01-05T09:22:58.141+08:00 main.go:11: this is the short file name with its line number
2026-01-05T09:22:58.142+08:00 /path/to/project/main.go:12: long file name with line number
```

## Example 3: File Backtrack `Skip`

Sometimes we wrap the `glog` module inside a helper package (for example, `logger.Print`). In that case, the printed caller file and line number will always point to the wrapper function itself because `logger.Print` is the direct caller of `glog`. You can skip wrapper frames using `SetStackSkip` or the chaining method `Skip`.

:::note
Setting the skip count also affects the starting stack frame printed by `Stack`.
:::

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func PrintLog(ctx context.Context, content string) {
	g.Log().Skip(1).Line().Print(ctx, "line number with skip:", content)
	g.Log().Line().Print(ctx, "line number without skip:", content)
}

func main() {
	ctx := context.TODO()
	PrintLog(ctx, "just test")
}
```

After execution, the terminal output is:

```text
2026-01-05T19:30:10.984+08:00 main.go:16: line number with skip: just test
2026-01-05T19:30:10.984+08:00 main.go:11: line number without skip: just test
```
