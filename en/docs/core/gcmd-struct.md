---
title: "Command - Structure"
url: "https://goframe.org/en/docs/core/gcmd-struct"
markdown_url: "https://goframe.org/en/docs/core/gcmd-struct.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2026-12-18"
description: "In-depth guide to object-oriented and structured command-line parameter management in GoFrame gcmd, covering NewFromObject and AddObject subcommand registration, method signature and Input/Output naming validation, embedded struct expansion, complete predefined struct tags, automatic default value display in help text, type conversion, validation, and configuration loading."
keywords: ["GoFrame", "GoFrame Framework", "Command Line Management", "gcmd", "Structured Parameters", "NewFromObject", "AddObject", "Input Struct", "Output Struct", "Struct Tags", "Automatic Data Conversion", "Automatic Validation", "Configuration Loading", "Default Value Help", "Embedded Struct", "Strict Mode", "CaseSensitive", "CLI Tools"]
---

# Command - Structure

## Pain Points in Command-Line Management

In the previous chapters, command callbacks retrieved arguments and options manually from the `parser` object. In complex projects, this approach introduces several pain points:

- Requires passing hard-coded positional indices or option names to read values
- Difficult to maintain clear documentation for arguments and options in one place
- Difficult to declare strongly typed arguments and options
- Difficult to apply consistent, reusable data validation
- Becomes hard to maintain in projects with many commands and subcommands

## Object-Oriented Command Management

Let's start with a simple example of structured command management by rewriting the previous `Command` example in object-oriented style:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
)

type cMain struct {
	g.Meta `name:"main"`
}

type cMainHttpInput struct {
	g.Meta `name:"http" brief:"start http server"`
}
type cMainHttpOutput struct{}

type cMainGrpcInput struct {
	g.Meta `name:"grpc" brief:"start grpc server"`
}
type cMainGrpcOutput struct{}

func (c *cMain) Http(ctx context.Context, in cMainHttpInput) (out *cMainHttpOutput, err error) {
	fmt.Println("start http server")
	return
}

func (c *cMain) Grpc(ctx context.Context, in cMainGrpcInput) (out *cMainGrpcOutput, err error) {
	fmt.Println("start grpc server")
	return
}

func main() {
	cmd, err := gcmd.NewFromObject(cMain{})
	if err != nil {
		panic(err)
	}
	cmd.Run(gctx.New())
}
```

Here, a struct represents the parent command, its exported methods represent subcommands, and standardized `Input` structs define each subcommand's metadata, positional arguments, and options. In most cases you can ignore the `Output` return object, though it must remain part of the signature for consistency and extensibility (simply return `nil` when unused).

After building the code into a `main` binary, running it produces:

```bash
$ ./main
USAGE
    main COMMAND [OPTION]

COMMAND
    grpc    start grpc server
    http    start http server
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

### Mounting Struct Subcommands with `AddObject`

For deeper command hierarchies or modular CLI packages, you can create a parent command with `gcmd.NewFromObject` or `&gcmd.Command{}` and attach struct-based subcommand objects via `Command.AddObject(objects ...any) error`:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
)

type cServer struct {
	g.Meta `name:"server" brief:"server management commands"`
}

type cServerStartInput struct {
	g.Meta `name:"start" brief:"start service"`
	Port   int `short:"p" name:"port" d:"8080" brief:"listen port"`
}
type cServerStartOutput struct{}

func (c *cServer) Start(ctx context.Context, in cServerStartInput) (out *cServerStartOutput, err error) {
	fmt.Printf("server started on port %d\n", in.Port)
	return
}

func main() {
	root := &gcmd.Command{
		Name:  "app",
		Brief: "application cli",
	}
	if err := root.AddObject(&cServer{}); err != nil {
		panic(err)
	}
	root.Run(gctx.New())
}
```

Once compiled, you can invoke `./app server start -p 9000`, and `./app`, `./app server`, and `./app server start -h` automatically generate contextual help output at every level.

### Method Signature and Struct Naming Rules

`gcmd.NewFromObject` (and `Command.AddObject`, which calls it internally) enforces strict runtime validation on **all exported methods** of the struct object and immediately returns an `error` if any constraint is violated:

1. **Struct input required**: The input object must be a struct or struct pointer (passing `Command` or `*Command` returns it directly).
2. **Exact method signature**: Every exported method must have the signature `func(context.Context, xxxInput) (xxxOutput, error)`—exactly 2 input parameters with the first implementing `context.Context`, and exactly 2 return values with the second implementing `error`.
3. **Mandatory naming suffixes**: The second input parameter type name must end with `Input` (e.g., `cMainHttpInput`), and the first return value type name must end with `Output` (e.g., `*cMainHttpOutput` or `cMainHttpOutput`).
4. **Unique names and reserved help names**: Resolved subcommand names within the same object must be unique; within a single `xxxInput`, field `name` and `short` values must be unique and cannot conflict with the built-in reserved help option `help` or short alias `h`.

:::tip
If you need internal helper methods on a command struct, make them unexported (starting with a lowercase letter) so `NewFromObject` does not treat them as subcommands.
:::

## Structured Parameter Management

Below is an example of starting an HTTP server using positional arguments, options, default values, and validation rules:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
)

type cMain struct {
	g.Meta `name:"main" brief:"start http server"`
}

type cMainHttpInput struct {
	g.Meta `name:"http" brief:"start http server"`
	Name   string `v:"required" name:"NAME" arg:"true" brief:"server name"`
	Port   int    `v:"required" short:"p" name:"port"  brief:"port of http server"`
	Host   string `short:"H" name:"host" d:"127.0.0.1" brief:"listen host"`
}
type cMainHttpOutput struct{}

func (c *cMain) Http(ctx context.Context, in cMainHttpInput) (out *cMainHttpOutput, err error) {
	s := g.Server(in.Name)
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello world")
	})
	s.SetAddr(in.Host + ":" + g.NewVar(in.Port).String())
	s.Run()
	return
}

func main() {
	cmd, err := gcmd.NewFromObject(cMain{})
	if err != nil {
		panic(err)
	}
	cmd.Run(gctx.New())
}
```

Here we defined three input fields for the `http` command:

- `NAME`: Server name, marked as a positional argument with `arg:"true"`. Uppercase makes it stand out in the generated help text.
- `port`: Server port, supplied via the `-p` / `--port` option.
- `host`: Listen host, supplied via `-H` / `--host` with default value `d:"127.0.0.1"`.

We also attach mandatory validation rules to `Name` and `Port` via `v:"required"`. In `GoFrame`, all validation shares the unified validation component; see [Data Validation](https://goframe.org/en/docs/core/gvalid) for details.

### Generated Help Output and Automatic Default Value Display

When an option field defines a `d` or `default` tag, running `-h` / `--help` automatically appends `(default: "...")` to its description in the `OPTION` section:

```bash
$ ./main http -h
USAGE
    main http ARGUMENT [OPTION]

ARGUMENT
    NAME    server name

OPTION
    -p, --port   port of http server
    -H, --host   listen host (default: "127.0.0.1")
    -h, --help   more information about this command
```

:::note
The `(default: "...")` suffix is automatically displayed only in the `OPTION` section. Positional arguments marked with `arg:"true"` appear under `ARGUMENT` and do not append this suffix.
:::

### Validation Error and Normal Execution

Running `./main http` without the required arguments triggers a validation error:

```bash
$ ./main http
arguments validation failed for command "http": The Name field is required
1. arguments validation failed for command "http"
   1).  github.com/gogf/gf/v2/os/gcmd.newCommandFromMethod.func1
        .../os/gcmd/gcmd_command_object.go:330
   2).  github.com/gogf/gf/v2/os/gcmd.(*Command).doRun
        .../os/gcmd/gcmd_command_run.go:164
   ...
2. The Name field is required
```

:::tip
A full stack trace is printed because `GoFrame` adopts a full error-stack design for quick root-cause tracing. If you prefer custom error handling without printing stack traces, use `cmd.RunWithError(ctx)` to inspect the returned error directly.
:::

Providing the required arguments starts the server normally:

```bash
$ ./main http my-http-server -p 8199
```

The HTTP server starts with server name `my-http-server`, default host `127.0.0.1`, and port `8199`.

### Sharing Common Fields via Embedded Structs

`xxxInput` supports anonymous embedded structs without struct tags (`gstructs.RecursiveOptionEmbeddedNoTag`), automatically flattening their fields so common options (such as debug mode or config file path) can be shared cleanly across commands:

```go
type CommonInput struct {
	Debug  bool   `short:"d" name:"debug"  orphan:"true" brief:"enable debug mode"`
	Config string `short:"c" name:"config" d:"config.yaml" brief:"config file path"`
}

type cMainBuildInput struct {
	g.Meta `name:"build" brief:"build project"`
	CommonInput
	Output string `short:"o" name:"output" brief:"output binary path"`
}
```

## Complete Usage Example

The official `GoFrame` CLI tool (`gf`) extensively uses object-oriented, structured command management. You can inspect its source code for real-world best practices: [https://github.com/gogf/gf/tree/master/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)

![](https://goframe.org/markdown/fa0dce21882f5ac6fb8014b287122e73.png)

## Predefined Tags

In structured command design, tags can be configured on command `g.Meta` and `xxxInput` fields, mostly mapping directly to `Command` and `Argument` attributes:

| Tag | Short / Fallback Tags | Scope | Description | Notes |
| --- | --- | --- | --- | --- |
| `name` | - | `g.Meta` / Field | Command name or argument/option name | Required on root command `g.Meta`; optional on `xxxInput` `g.Meta` (defaults to the **method name**); optional on fields (defaults to the **field name**); field `name` cannot use reserved built-in name `help` |
| `short` | - | Field | Short option alias | Only for `xxxInput` fields (`Command` has no short name); cannot use reserved built-in alias `h` |
| `usage` | - | `g.Meta` | Command usage line | Automatically generated from command hierarchy, arguments, and options if omitted |
| `brief` | Command: `summary`/`sm`/`sum`/`dc`; Field: `description`/`dc`/`des` | `g.Meta` / Field | Brief description of the command or argument/option | On command `g.Meta`, empty `brief` falls back to `summary`/`sm`/`sum`, and if still empty promotes `description`/`dc`; on fields, empty `brief` falls back to `description`/`dc`/`des` |
| `description` | `dc` | `g.Meta` (for fields see `brief`) | Detailed command description | Displayed in the `DESCRIPTION` section; if `brief` is empty on a command, `description`/`dc` is promoted to `brief` |
| `examples` | `eg` | `g.Meta` | Command usage examples | Displayed in the `EXAMPLE` section |
| `additional` | `ad` | `g.Meta` | Additional command notes | Appended to the end of help output |
| `arg` | - | Field | Marks the field as a positional argument instead of an option | Boolean (e.g., `arg:"true"`), matched sequentially by declaration order |
| `orphan` | - | Field | Marks the option as valueless (boolean flag) | Boolean (e.g., `orphan:"true"`), typically on `bool` fields; supports `-f` (`true`) as well as `-f=0`/`-f=1` |
| `default` | `d` | Field | Default value when omitted on the command line | For options (not `arg:"true"`), automatically appends `(default: "...")` in the `OPTION` help section |
| `root` | - | Root `g.Meta` | Specifies the method command name merged as the root command handler | Only for the root command struct `g.Meta`; the matching method runs as the root command while other methods become subcommands |
| `strict` | - | `g.Meta` | Enables strict option parsing, returning an error on unknown options | Supported on both root struct and `xxxInput` `g.Meta`; **not inherited by subcommands**—subcommands must declare `strict:"true"` on their own `xxxInput` `g.Meta` |
| `caseSensitive` | - | `g.Meta` | Enables case-sensitive option matching (`Command.CaseSensitive`) | Defaults to `false` (case-insensitive); supported on both root struct and `xxxInput` `g.Meta`, **not inherited by subcommands** |
| `config` | - | `g.Meta` | Config node name for fallback option loading from the default global config | Supported on both root struct and `xxxInput` `g.Meta`; subcommands must declare `config` on their own `xxxInput` `g.Meta` |
| `valid` | `v` | Field | Validation rule tag | Validated automatically by the unified `gvalid` component |

## Advanced Features

### Automatic Data Conversion

Structured inputs automatically convert command-line strings into target Go field types (primitives, slices, maps, structs, etc.) using the framework's type conversion component. See [Type Conversion](https://goframe.org/en/docs/core/gconv) for details.

:::tip
Structured parameter conversion matches field names in a **case-insensitive manner while ignoring special characters**. For example, a `Name` field on the input struct will match command-line input such as `name`, `NAME`, or its configured `name`/`short` tag.
:::

### Automatic Data Validation

After parsing and type conversion, `gcmd` automatically validates the input struct using the unified validation component. For rules and custom validators, see [Data Validation](https://goframe.org/en/docs/core/gvalid).

### Reading Data from Configuration

When an option is omitted on the command line, `gcmd` can automatically load its value from the default global singleton configuration (`gcfg.Instance()`) simply by setting the `config` tag in `g.Meta` (command-line inputs always take precedence over configuration values). Refer to the `GoFrame` CLI source code for complete examples: [https://github.com/gogf/gf/tree/master/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)
