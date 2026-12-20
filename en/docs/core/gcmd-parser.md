---
title: "Command - Args Parsing"
url: "https://goframe.org/en/docs/core/gcmd-parser"
markdown_url: "https://goframe.org/en/docs/core/gcmd-parser.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to the Parser in GoFrame gcmd component, covering Parse, ParseArgs, ParserFromCtx, and MarshalJSON methods, along with ParserOption case-sensitivity and strict mode settings, default parsing fallback when supportedOptions is nil, combined valueless short options parsing, and runnable Go examples."
keywords: ["GoFrame", "GoFrame Framework", "Command Line Parsing", "gcmd", "Parser", "Parse", "ParseArgs", "ParserOption", "ParserFromCtx", "GetOpt", "GetArg", "MarshalJSON", "Combined Short Options", "Strict Mode", "Command Line Options", "Go Development"]
---

# Command - Args Parsing

## Introduction

Command-line parsing primarily focuses on parsing options. The `gcmd` component provides `Parse` and `ParseArgs` for custom option parsing, allowing you to declare supported option names and specify whether each option expects a value. Based on this configuration, all positional arguments and options are accurately parsed and categorized.

:::tip
In most scenarios, you do not need to create a `Parser` object explicitly, as `gcmd` offers hierarchical `Command` objects and structured object-based command management. Because both rely on `Parser` under the hood, understanding its mechanics in this chapter is sufficient.
:::

## Related Methods

For more `Parser` methods, please refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd#Parser](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcmd#Parser)

```go
func Parse(supportedOptions map[string]bool, option ...ParserOption) (*Parser, error)
func ParseArgs(args []string, supportedOptions map[string]bool, option ...ParserOption) (*Parser, error)
func ParserFromCtx(ctx context.Context) *Parser

func (p *Parser) GetArg(index int, def ...string) *gvar.Var
func (p *Parser) GetArgAll() []string
func (p *Parser) GetOpt(name string, def ...any) *gvar.Var
func (p *Parser) GetOptAll() map[string]string
func (p *Parser) MarshalJSON() ([]byte, error)
```

Where `ParserOption` is defined as:

```go
// ParserOption manages the parsing options.
type ParserOption struct {
    CaseSensitive bool // Marks options parsing in case-sensitive way.
    Strict        bool // Whether stops parsing and returns error if invalid option passed.
}
```

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `CaseSensitive` | `bool` | `false` | Whether option name matching is case-sensitive. Case-insensitive by default |
| `Strict` | `bool` | `false` | Whether strict parsing mode is enabled. When `true`, parsing stops and returns an error if an option not declared in `supportedOptions` is passed |

Method overview:

- `Parse`: Parses `os.Args` of the current process directly.
- `ParseArgs`: Parses a custom `args []string` slice, ideal for unit tests or non-standard command-line inputs.
- `ParserFromCtx`: Retrieves the `*Parser` instance injected by `gcmd` from `context.Context` (via context key `gcmd.CtxKeyParser`).
- `GetArg` / `GetArgAll`: Retrieves parsed positional arguments; `GetArg` returns `nil` if the index is out of bounds and no default value is supplied.
- `GetOpt` / `GetOptAll`: Retrieves parsed option values; `GetOpt` returns `nil` if the option is absent and no default value is supplied. To check whether a valueless option was provided, use `p.GetOpt(name) != nil`.
- `MarshalJSON`: `Parser` implements `json.Marshaler`, serializing its internal state (`parsedArgs`, `parsedOptions`, `passedOptions`, `supportedOptions`) to `JSON` for convenient debugging and logging.

## Option Configuration and Parsing Features

### Option Aliases and Value Flags

`supportedOptions` accepts a `map[string]bool`:

```go
parser, err := gcmd.Parse(g.MapStrBool{
    "n,name":    true,
    "v,version": true,
    "a,arch":    true,
    "o,os":      true,
    "p,path":    true,
    "y,yes":     false,
})
```

- **Key (Option Name)**: Multiple names for the same option (such as short and long names) can be separated by `,` (whitespace is trimmed automatically). For example, `"n,name"` binds `n` and `name` to the same option: when the user passes `-n john`, both `parser.GetOpt("n")` and `parser.GetOpt("name")` return `"john"`.
- **Value (Whether an Argument Is Needed)**: The boolean value indicates whether the option consumes a following value. This distinction is critical for flag-style options that take no value. For example, given `-f force`:
  - If `"f": true` (requires a value), option `f` receives `"force"`.
  - If `"f": false` (valueless flag), option `f` is set to `""` (present), and `force` is parsed as a positional argument rather than an option value.

### Default Parsing Algorithm Fallback (`supportedOptions == nil`)

When `supportedOptions` is `nil`, both `Parse` and `ParseArgs` fall back to the default parsing algorithm of `gcmd` (internally calling `command.Init`), automatically recognizing arguments and options and returning a `*Parser`:

```go
p, err := gcmd.ParseArgs([]string{
    "gf", "--force", "remove", "-fq", "-p=www", "path", "-n", "root",
}, nil)
```

:::note
When `supportedOptions == nil`, the fallback default parsing algorithm does not apply `ParserOption` (`CaseSensitive`/`Strict`) and updates the package-level default parsed state. To accurately distinguish valueless options or enable strict mode, explicitly pass `supportedOptions`.
:::

### Combined Valueless Short Options

When multiple options are configured in `supportedOptions` as valueless (`false`), `Parser` supports combining them into a single option token such as `-dav` or `-fq`. The parser automatically splits the token into individual valueless options (e.g., `d`/`a`/`v` or `f`/`q`) and populates all of their configured aliases:

```go
p, err := gcmd.ParseArgs(
    []string{"gf", "-dav"},
    map[string]bool{
        "d,debug":   false,
        "a,all":     false,
        "v,verbose": false,
    },
)
// p.GetOpt("d") != nil && p.GetOpt("debug") != nil   => true
// p.GetOpt("a") != nil && p.GetOpt("all") != nil     => true
// p.GetOpt("v") != nil && p.GetOpt("verbose") != nil => true
```

## Usage Examples

### Parsing `os.Args` with `Parse`

```go
package main

import (
	"fmt"
	"os"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	os.Args = []string{"gf", "build", "main.go", "-o=gf.exe", "-y"}
	p, err := gcmd.Parse(g.MapStrBool{
		"o,output": true,
		"y,yes":    false,
	})
	if err != nil {
		panic(err)
	}
	fmt.Println(p.GetOpt("o"))
	fmt.Println(p.GetOpt("output"))
	fmt.Println(p.GetOpt("y") != nil)
	fmt.Println(p.GetOpt("yes") != nil)
	fmt.Println(p.GetOpt("none") != nil)
	fmt.Println(p.GetOpt("none", "default"))
}
```

Output:

```text
gf.exe
gf.exe
true
true
false
default
```

### Using `ParseArgs`, Combined Options, and `MarshalJSON`

```go
package main

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/os/gcmd"
)

func main() {
	p, err := gcmd.ParseArgs(
		[]string{"gf", "--force", "remove", "-fq", "-p=www", "path", "-n", "root"},
		map[string]bool{
			"n,name":   true,
			"p,prefix": true,
			"f,force":  false,
			"q,quiet":  false,
		},
		gcmd.ParserOption{
			Strict: true,
		},
	)
	if err != nil {
		panic(err)
	}
	fmt.Println("Args:", p.GetArgAll())
	fmt.Println("n/name:", p.GetOpt("n"), p.GetOpt("name"))
	fmt.Println("p/prefix:", p.GetOpt("p"), p.GetOpt("prefix"))
	fmt.Println("f/force:", p.GetOpt("f") != nil, p.GetOpt("force") != nil)
	fmt.Println("q/quiet:", p.GetOpt("q") != nil, p.GetOpt("quiet") != nil)

	data, err := json.Marshal(p)
	if err != nil {
		panic(err)
	}
	fmt.Println("JSON:", string(data))
}
```

Output:

```text
Args: [gf remove path]
n/name: root root
p/prefix: www www
f/force: true true
q/quiet: true true
JSON: {"parsedArgs":["gf","remove","path"],"parsedOptions":{"f":"","force":"","n":"root","name":"root","p":"www","prefix":"www","q":"","quiet":""},"passedOptions":{"f,force":false,"n,name":true,"p,prefix":true,"q,quiet":false},"supportedOptions":{"f":false,"force":false,"n":true,"name":true,"p":true,"prefix":true,"q":false,"quiet":false}}
```
