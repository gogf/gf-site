---
title: "Command - Object"
url: "https://goframe.org/en/docs/core/gcmd-command"
markdown_url: "https://goframe.org/en/docs/core/gcmd-command.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to the Command object in GoFrame gcmd component, covering Command and Argument struct definitions, CaseSensitive option parsing, default value display in help output, Func and FuncWithValue callbacks, Run and RunWithSpecificArgs execution methods, Print/PrintTo help output, and hierarchical subcommand management via AddCommand and AddObject."
keywords: ["GoFrame", "GoFrame Framework", "Command Line Management", "gcmd", "Command Object", "Argument Struct", "AddCommand", "AddObject", "CommandFromCtx", "RunWithSpecificArgs", "RunWithError", "Func Callback", "FuncWithValue", "Help Generation", "PrintTo", "Hierarchical Commands", "Subcommands"]
---

# Command - Object

## Introduction

In most scenarios, you can manage single or multiple commands through the `Command` object using the default command-line parsing rules without explicitly creating a `Parser`.

For full API details, refer to the documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd#Command](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd#Command)

### `Command` Struct Definition

```go
// Command holds the info about an argument that can handle custom logic.
type Command struct {
	Name          string        // Command name(case-sensitive).
	Usage         string        // A brief line description about its usage, eg: gf build main.go [OPTION]
	Brief         string        // A brief info that describes what this command will do.
	Description   string        // A detailed description.
	Arguments     []Argument    // Argument array, configuring how this command act.
	Func          Function      // Custom function.
	FuncWithValue FuncWithValue // Custom function with output parameters that can interact with command caller.
	HelpFunc      Function      // Custom help function.
	Examples      string        // Usage examples.
	Additional    string        // Additional info about this command, which will be appended to the end of help info.
	Strict        bool          // Strict parsing options, which means it returns error if invalid option given.
	CaseSensitive bool          // CaseSensitive parsing options, which means it parses input options in case-sensitive way.
	Config        string        // Config node name, which also retrieves the values from config component along with command line.
	internalCommandAttributes
}

type internalCommandAttributes struct {
	parent   *Command   // Parent command for internal usage.
	commands []*Command // Sub commands of this command.
}
```

Here, `CaseSensitive` controls whether option name matching is case-sensitive for this command (`false` by default, meaning case-insensitive); `Strict` determines whether passing an undeclared option returns an error; and parent/subcommand pointers (`parent` and `commands`) are encapsulated in the embedded unexported struct `internalCommandAttributes`.

### `Argument` Struct Definition

When you need to explicitly declare positional arguments or options for a command (for accurate option re-parsing, valueless flag declarations, or automated help output), configure `Command.Arguments` with a slice of `Argument`:

```go
// Argument is the command value that are used by certain command.
type Argument struct {
	Name    string // Option name.
	Short   string // Option short.
	Default string // Option default value.
	Brief   string // Brief info about this Option, which is used in help info.
	IsArg   bool   // IsArg marks this argument taking value from command line argument instead of option.
	Orphan  bool   // Whether this Option having or having no value bound to it.
}
```

| Field | Type | Description |
| --- | --- | --- |
| `Name` | `string` | Option or positional argument name. When `IsArg` is `false`, corresponds to the long option `--<Name>`; when `true`, displayed as a positional argument name in the `ARGUMENT` section of help output |
| `Short` | `string` | Short option alias (e.g., `"p"` for `-p`), effective only for options (`IsArg: false`) |
| `Default` | `string` | Default option value. When an option has a non-empty `Default`, automatically generated help output appends `(default: "...")` after its `Brief` text in the `OPTION` section |
| `Brief` | `string` | Brief description of the option or argument, shown in automatically generated help output |
| `IsArg` | `bool` | Whether this item reads from positional arguments. `true` reads sequentially from positional arguments; `false` parses it as a named option |
| `Orphan` | `bool` | Whether this option takes no value (flag). `true` means a valueless flag (such as `-y`/`--yes`); `false` means the option expects a value |

:::note
1. When an option (`IsArg: false`) defines `Default`, the automatically generated help text appends `(default: "...")` after its description in the `OPTION` section (positional arguments with `IsArg: true` do not display this suffix).
2. When building a `Command` manually, `Argument.Default` is primarily used for help text display; the underlying `Parser` does not automatically inject it into the parsed option map, so pass the fallback value via `parser.GetOpt("port", "8199")`. In structured parameter mode (`NewFromObject`), the `d`/`default` struct tag handles both default value injection and help text display.
:::

## Callback Methods

The `Command` object supports three callback methods:

- `Func`: Standard command execution callback implementing the command's business logic.
- `FuncWithValue`: Similar to `Func`, but returns an `any` value to the caller—useful when commands invoke one another or when callers need structured return values (used with `RunWithValue`, `RunWithValueError`, or `RunWithSpecificArgs`).
- `HelpFunc`: Custom help output callback. Usually unnecessary because `Command` generates well-formatted help information automatically.

Callback type definitions:

```go
// Function is a custom command callback function that is bound to a certain argument.
type Function func(ctx context.Context, parser *Parser) (err error)

// FuncWithValue is similar like Func but with output parameters that can interact with command caller.
type FuncWithValue func(ctx context.Context, parser *Parser) (out any, err error)
```

Inside a callback, you retrieve parsed arguments and options through `parser`, obtain the active `*Command` via `gcmd.CommandFromCtx(ctx)`, and return an `error` to signal execution status.

Usage example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
)

var (
	Main = &gcmd.Command{
		Name:        "main",
		Brief:       "start http server",
		Description: "this is the command entry for starting your http server",
		Arguments: []gcmd.Argument{
			{
				Name:    "port",
				Short:   "p",
				Default: "8199",
				Brief:   "http server listening port",
			},
		},
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			s := g.Server()
			s.BindHandler("/", func(r *ghttp.Request) {
				r.Response.Write("Hello world")
			})
			s.SetPort(parser.GetOpt("port", 8199).Int())
			s.Run()
			return
		},
	}
)

func main() {
	Main.Run(gctx.New())
}
```

This is the typical entry-point setup for most single-command applications.

## Public Methods

### Command Execution Methods

`Command` provides a family of run methods covering process exit on failure, explicit error handling, return values, and custom argument slices:

```go
func (c *Command) Run(ctx context.Context)
func (c *Command) RunWithValue(ctx context.Context) (value any)
func (c *Command) RunWithError(ctx context.Context) (err error)
func (c *Command) RunWithValueError(ctx context.Context) (value any, err error)
func (c *Command) RunWithSpecificArgs(ctx context.Context, args []string) (value any, err error)
```

| Method | Args Source | Return Value | Error Handling |
| --- | --- | --- | --- |
| `Run` | `os.Args` | None | Prints error (or help info) and exits the process with code `1` on error |
| `RunWithValue` | `os.Args` | `value any` | Returns result from `FuncWithValue`; prints error and exits with code `1` on error |
| `RunWithError` | `os.Args` | `err error` | Returns the error directly to the caller without exiting the process |
| `RunWithValueError` | `os.Args` | `value any, err error` | Returns both the value and error directly to the caller without exiting |
| `RunWithSpecificArgs` | Custom `args []string` | `value any, err error` | Executes using the explicitly provided `args` instead of `os.Args`, returning value and error |

:::tip
`RunWithSpecificArgs(ctx, args)` lets you execute commands with non-CLI argument slices without modifying global `os.Args`, making it ideal for unit tests, interactive shells, or programmatic invocation. Note that `args` must not be empty, and `args[0]` represents the root binary/command name (just like `os.Args[0]`), e.g., `[]string{"main", "http", "-p", "8199"}`.
:::

### Retrieving `Command` from Context

During command execution, `gcmd` automatically stores the matched `*Command` in `context.Context` under key `gcmd.CtxKeyCommand`, which can be retrieved using `CommandFromCtx`:

```go
func CommandFromCtx(ctx context.Context) *Command
```

### Printing Help Information

In addition to automatic help output triggered by `-h`/`--help`, `Command` exposes methods to output help information on demand:

```go
func (c *Command) Print()
func (c *Command) PrintTo(writer io.Writer)
```

- `Print()`: Writes the command's automatically generated help text to `os.Stdout`.
- `PrintTo(writer io.Writer)`: Writes the help text to a custom `io.Writer` (such as `*bytes.Buffer`, a file, or a custom stream), making it easy to capture or inspect help output.

## Help Information Generation

Although you can override help output with `HelpFunc`, `Command` automatically generates clean help output in most cases. Built-in `-h`/`--help` options are supported out of the box.

After building the HTTP server example above with `go build -o main main.go`, running `./main -h` outputs:

```bash
$ ./main -h
USAGE
    main [OPTION]

OPTION
    -p, --port   http server listening port (default: "8199")
    -h, --help   more information about this command

DESCRIPTION
    this is the command entry for starting your http server
```

Notice that the `port` option with `Default: "8199"` automatically displays `(default: "8199")` in the `OPTION` section, alongside the built-in `-h, --help` option.

## Hierarchical Command Management

### Parent Commands and Subcommands

A `Command` can register subcommands to become a parent command, and subcommands can recursively add their own subcommands to build multi-level command trees. Typically, once a `Command` acts as a parent command, defining `Func` on it is unnecessary (invoking it without a subcommand prints its help text automatically).

`Command` provides two methods for registering subcommands:

```go
// AddCommand adds one or more sub-commands to current command.
func (c *Command) AddCommand(commands ...*Command) error

// AddObject adds one or more sub-commands to current command using struct object.
func (c *Command) AddObject(objects ...any) error
```

- `AddCommand`: Adds one or more `*Command` subcommands, validating that each name is non-empty and unique among siblings.
- `AddObject`: Converts one or more struct command objects (see [Command - Structure](https://goframe.org/en/docs/core/gcmd-struct)) via `NewFromObject` and attaches them as subcommands to the current `Command` (also accepts `Command` / `*Command` directly).

### Hierarchical Command Example

The following example registers `http` and `grpc` subcommands and demonstrates `PrintTo`, `CommandFromCtx`, and `RunWithSpecificArgs`:

```go
package main

import (
	"bytes"
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
)

var (
	Main = &gcmd.Command{
		Name:        "main",
		Brief:       "start server",
		Description: "this is the command entry for starting your process",
	}
	Http = &gcmd.Command{
		Name:        "http",
		Brief:       "start http server",
		Description: "this is the command entry for starting your http server",
		FuncWithValue: func(ctx context.Context, parser *gcmd.Parser) (out any, err error) {
			cmd := gcmd.CommandFromCtx(ctx)
			msg := fmt.Sprintf("start %s server", cmd.Name)
			fmt.Println(msg)
			return msg, nil
		},
	}
	Grpc = &gcmd.Command{
		Name:        "grpc",
		Brief:       "start grpc server",
		Description: "this is the command entry for starting your grpc server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			fmt.Println("start grpc server")
			return
		},
	}
)

func main() {
	if err := Main.AddCommand(Http, Grpc); err != nil {
		panic(err)
	}

	// Example 1: Write help output to a custom buffer via PrintTo
	var buf bytes.Buffer
	Main.PrintTo(&buf)
	fmt.Print(buf.String())

	// Example 2: Execute a subcommand with specific arguments and get its return value
	val, err := Main.RunWithSpecificArgs(gctx.New(), []string{"main", "http"})
	if err != nil {
		panic(err)
	}
	fmt.Println("returned value:", val)

	// In real CLI applications, simply call Main.Run(gctx.New())
}
```

When `main()` calls `Main.Run(gctx.New())` directly and is compiled into a `main` binary, running it produces:

```bash
$ ./main
USAGE
    main COMMAND [OPTION]

COMMAND
    http    start http server
    grpc    start grpc server

DESCRIPTION
    this is the command entry for starting your process
```

Running the `http` subcommand:

```bash
$ ./main http
start http server
```

Running the `grpc` subcommand:

```bash
$ ./main grpc
start grpc server
```
