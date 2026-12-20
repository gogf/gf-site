---
title: "Command - Methods"
url: "https://goframe.org/en/docs/core/gcmd-funcs"
markdown_url: "https://goframe.org/en/docs/core/gcmd-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive overview of package-level basic functions and context key constants in GoFrame gcmd, covering Init for custom command-line arguments, GetArg/GetArgAll for positional arguments, GetOpt/GetOptAll for options, GetOptWithEnv for CLI and environment variable fallback, BuildOptions for formatting option strings, and CtxKey context constants."
keywords: ["GoFrame", "GoFrame Framework", "Command Management", "gcmd Component", "Basic Methods", "Init", "GetArg", "GetArgAll", "GetOpt", "GetOptAll", "GetOptWithEnv", "BuildOptions", "CtxKeyParser", "CtxKeyCommand", "CtxKeyArgumentsIndex", "Environment Variables", "CLI Parsing"]
---

# Command - Methods

The `gcmd` component provides commonly used package-level helper functions to directly retrieve command-line arguments and options using the default parsing rules, along with an option-string builder and exported context key constants.

## Common Methods

For full package documentation, please refer to: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd)

```go
func Init(args ...string)

func GetArg(index int, def ...string) *gvar.Var
func GetArgAll() []string

func GetOpt(name string, def ...string) *gvar.Var
func GetOptAll() map[string]string
func GetOptWithEnv(key string, def ...any) *gvar.Var

func BuildOptions(m map[string]string, prefix ...string) string
```

## Exported Context Key Constants

`gcmd` exports the following `gctx.StrKey` constants used to pass the parser, active command, and argument offset through `context.Context` during command execution:

```go
const (
	CtxKeyParser         gctx.StrKey = `CtxKeyParser`
	CtxKeyCommand        gctx.StrKey = `CtxKeyCommand`
	CtxKeyArgumentsIndex gctx.StrKey = `CtxKeyArgumentsIndex`
)
```

| Constant | Type | Description |
| --- | --- | --- |
| `CtxKeyParser` | `gctx.StrKey` | Stores the `*gcmd.Parser` instance in the execution context; retrieve via `gcmd.ParserFromCtx(ctx)` |
| `CtxKeyCommand` | `gctx.StrKey` | Stores the active `*gcmd.Command` instance, injected automatically when running a command; retrieve via `gcmd.CommandFromCtx(ctx)` |
| `CtxKeyArgumentsIndex` | `gctx.StrKey` | Stores the starting positional argument index (`int`) after subcommand resolution, used to map `arg:"true"` fields in structured commands |

## `Init` Custom Command Line

By default, `gcmd` automatically parses arguments and options from `os.Args`. You can override the default command-line inputs with `Init` (commonly used in unit tests or simulated CLI calls):

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	gcmd.Init("gf", "build", "main.go", "-o=gf.exe", "-y")
	fmt.Printf("%#v\n", gcmd.GetArgAll())
}
```

Output:

```text
[]string{"gf", "build", "main.go"}
```

## `GetArg` Argument Retrieval

Positional arguments can be retrieved using two functions:

1. `GetArg`: Retrieves the positional argument at the given zero-based index under the default parser. Index `0` is typically the program name, so application arguments usually start at index `1`. Returns `nil` when the index does not exist and no default value is provided.
2. `GetArgAll`: Returns the slice of all parsed positional arguments.

Usage example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	gcmd.Init("gf", "build", "main.go", "-o=gf.exe", "-y")
	fmt.Printf(
		`Arg[0]: "%v", Arg[1]: "%v", Arg[2]: "%v", Arg[3]: "%v"`+"\n",
		gcmd.GetArg(0), gcmd.GetArg(1), gcmd.GetArg(2), gcmd.GetArg(3),
	)
	fmt.Printf("Arg[3] with default: %v\n", gcmd.GetArg(3, "default"))
	fmt.Printf("%#v\n", gcmd.GetArgAll())
}
```

Output:

```text
Arg[0]: "gf", Arg[1]: "build", Arg[2]: "main.go", Arg[3]: ""
Arg[3] with default: default
[]string{"gf", "build", "main.go"}
```

## `GetOpt` Option Retrieval

Options can be retrieved using two functions:

1. `GetOpt`: Retrieves the option value by name under the default parser, regardless of its position on the command line. Returns `nil` if the option is absent and no default value is specified. To check whether a valueless option was provided, use `gcmd.GetOpt(name) != nil`.
2. `GetOptAll`: Returns all parsed options as a `map[string]string`.

Usage example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	gcmd.Init("gf", "build", "main.go", "-o=gf.exe", "-y")
	fmt.Printf(
		`Opt["o"]: "%v", Opt["y"]: "%v", Opt["d"]: "%v"`+"\n",
		gcmd.GetOpt("o"), gcmd.GetOpt("y"), gcmd.GetOpt("d", "default value"),
	)
	fmt.Println("Opt y exists:", gcmd.GetOpt("y") != nil)
	fmt.Printf("%#v\n", gcmd.GetOptAll())
}
```

Output (map key order may vary):

```text
Opt["o"]: "gf.exe", Opt["y"]: "", Opt["d"]: "default value"
Opt y exists: true
map[string]string{"o":"gf.exe", "y":""}
```

## `GetOptWithEnv` Feature

```go
func GetOptWithEnv(key string, def ...any) *gvar.Var
```

This function first looks up the specified option on the command line; if absent, it automatically falls back to the corresponding environment variable, and finally returns `def` if provided (or `nil` otherwise). For example, `gcmd.GetOptWithEnv("gf.debug")` checks command-line option `gf.debug` first and falls back to environment variable `GF_DEBUG`.

Key formatting rules:

- **Command-line option**: Converted to lowercase with `_` replaced by `.` (e.g., `gf.debug`).
- **Environment variable**: Converted to uppercase with `.` replaced by `_` (e.g., `GF_DEBUG`).

Usage example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/genv"
)

func main() {
	fmt.Printf("Opt[gf.test]:%s\n", gcmd.GetOptWithEnv("gf.test"))
	_ = genv.Set("GF_TEST", "YES")
	fmt.Printf("Opt[gf.test]:%s\n", gcmd.GetOptWithEnv("gf.test"))
}
```

Output:

```text
Opt[gf.test]:
Opt[gf.test]:YES
```

## `BuildOptions` Formatting Option Strings

```go
func BuildOptions(m map[string]string, prefix ...string) string
```

`BuildOptions` formats a `map[string]string` of options into a space-separated command-line options string, useful when building child-process arguments dynamically:

- `prefix` is an optional option prefix that defaults to `"-"` (you can pass `"--"` or any custom prefix).
- Entries with non-empty values are formatted as `<prefix><key>=<value>`; entries with an empty string value are formatted as `<prefix><key>`.

Usage example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	// Default prefix "-"
	fmt.Println(gcmd.BuildOptions(g.MapStrStr{
		"n": "john",
	}))
	// Custom prefix "--"
	fmt.Println(gcmd.BuildOptions(g.MapStrStr{
		"name": "john",
	}, "--"))
	// Empty value (valueless flag)
	fmt.Println(gcmd.BuildOptions(g.MapStrStr{
		"yes": "",
	}, "--"))
}
```

Output:

```text
-n=john
--name=john
--yes
```
