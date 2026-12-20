---
title: "Command - Concepts"
url: "https://goframe.org/en/docs/core/gcmd-intro"
markdown_url: "https://goframe.org/en/docs/core/gcmd-intro.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2026-12-18"
description: "Systematic introduction to command-line Arguments and Options in GoFrame gcmd component, explaining argument ordering, option naming and shorthand aliases, space and equal-sign syntax, default parsing rules, and placement constraints for valueless options alongside Orphan declarations."
keywords: ["GoFrame", "GoFrame Framework", "Command Management", "gcmd Component", "Command Line Arguments", "Command Line Options", "Argument", "Option", "Valueless Options", "Option Positioning", "Equal Sign Syntax", "Default Parsing Rules", "Orphan Option", "Command Line Parsing", "gf Command", "CLI Development"]
---

# Command - Concepts

## Basic Concepts

### Argument

Data passed sequentially on the command line without a name identifier is called an `Argument`. Arguments are order-sensitive.

### Option

Additional input that controls program logic and has a name identifier is called an `Option`. Option names are prefixed with `-` or `--`. Options are unordered and can be placed flexibly on the command line. An option may carry an associated value or be valueless. In other third-party CLI libraries, options are commonly referred to as **Flags**.

Following traditional command-line conventions, options can also define shorthand aliases (`Short`)—typically a single letter—to simplify input.

## Option Positioning and the `=` Sign

The `gcmd` component allows flexible placement of options on the command line. The following commands produce the same parsed result:

```bash
gf build main.go -a amd64 -o linux -n app -yes
gf -a amd64 -o linux build main.go -yes -n app
gf -yes -n app build -o linux -a amd64 main.go
```

In these commands:

- `gf`, `build`, and `main.go` are positional arguments at indices `0`, `1`, and `2`. Because arguments are ordered, their relative sequence must stay unchanged regardless of where options are placed.
- `a`, `o`, and `n` are options with values; since they are looked up by name, they are order-independent and can be placed freely.
- `yes` is a valueless option. In all three examples above, `-yes` appears either at the end of the command or directly before another option starting with `-` (`-n`), so it is correctly parsed as a valueless option.

:::warning
Under the **default parsing algorithm**, the parser has no prior schema indicating which options take no value. If a valueless option without `=` is placed immediately before a positional argument (for example, `gf -yes build main.go`), the following token `build` (which does not start with `-`) will be consumed as the value of `yes` (`yes="build"`) rather than as a positional argument.

A valueless option will avoid consuming a subsequent positional argument only in these four cases:
1. It is immediately followed by another option starting with `-` (e.g., `-yes -n app`).
2. It is placed at the very end of the command line (e.g., `gf build main.go -yes`).
3. It explicitly uses `=` with an empty value (e.g., `gf -yes= build main.go`).
4. It is explicitly declared as valueless via `Parser` (`supportedOptions[name] = false`) or `Command` / structured input (`Orphan: true` or tag `orphan:"true"`).
:::

Options and their values can be separated by either a space or an `=` sign, for example:

```bash
gf build main.go -a=amd64 -o=linux -n=app -yes
```

## Default Parsing Rules

Package-level functions in `gcmd` (as well as `Parse(nil)` / `ParseArgs(args, nil)`) rely on the default parsing algorithm (`ParseUsingDefaultAlgorithm`), which automatically recognizes arguments and options without predefined option metadata using the following rules:

- `-key=value` or `--key=value`: Parsed as option `key` with value `value` (`-key=` yields `""`).
- `-key` or `--key` (without `=`):
  - If followed by another token that does **not** start with `-`, that next token is consumed as the value of `key`.
  - If at the end of the command line or followed by a token starting with `-`, parsed as a valueless option with value `""`.
- Any other token not starting with `-`: Appended sequentially to positional arguments (`Argument`).

### Using the `=` Sign

```bash
gf build main.go -a=amd64 -o=linux -n=app -yes
```

Under the default rules:

- `gf`, `build`, and `main.go` are arguments at indices `0`, `1`, and `2`.
- `a`, `o`, `n`, and `yes` are parsed as options with values `"amd64"`, `"linux"`, `"app"`, and `""` (`yes` is a valueless option).

### Without Using the `=` Sign

```bash
gf build main.go -a amd64 -o linux -n app -yes
```

Under the default rules:

- `gf`, `build`, and `main.go` are arguments at indices `0`, `1`, and `2`.
- `a`, `o`, `n`, and `yes` are parsed as options; because `-yes` is at the end of the command line, it takes no following argument and is parsed as a valueless option (`""`).

If you need to freely place a valueless option without `=` directly before positional arguments (such as `gf -yes build main.go`), declare it explicitly with `Parser` ([Command - Args Parsing](https://goframe.org/en/docs/core/gcmd-parser)) or mark it with `Orphan: true` in `Command` / structured parameters ([Command - Object](https://goframe.org/en/docs/core/gcmd-command), [Command - Structure](https://goframe.org/en/docs/core/gcmd-struct)).
