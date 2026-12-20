---
title: "Help Info"
url: "https://goframe.org/en/docs/cli/help"
markdown_url: "https://goframe.org/en/docs/cli/help.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to using the help command and global options in the GoFrame gf CLI tool. Includes the complete gf -h output for gf cli v2.10.6 covering all 14 top-level subcommands, detailed descriptions of the global options (-y/--yes, -v/--version, -d/--debug, -h/--help), and examples of inspecting multi-level subcommand help such as gf gen -h, gf gen dao -h, and gf tpl parse -h."
keywords: ["GoFrame", "GoFrame Framework", "CLI Tool", "gf Command", "Help Info", "Help Documentation", "gf -h", "Global Options", "Nested Subcommands", "Debug Mode", "Skip Prompt", "Version Check", "Command Line Tool", "Development Tools", "gf gen", "gf tpl"]
---

# Help Info

## Usage

- View all top-level subcommands and global options: `gf -h` or `gf --help`
- View help for a specific subcommand: `gf [COMMAND] -h` or `gf [COMMAND] --help`
- View help for nested subcommands: `gf [COMMAND] [SUBCOMMAND] -h`

:::tip
Once `gf` is installed in your system `PATH`, running `gf` with no arguments also prints the top-level help output. Similarly, invoking a parent grouping command without a subcommand (such as `gf gen` or `gf tpl`) prints its help message. Whenever you are unsure about any flag or usage, check the built-in help with `-h` first.
:::

## Top-Level Help Output

Below is the complete `gf -h` output in `gf cli v2.10.6`, covering all `14` top-level subcommands and global options:

```text
$ gf -h
USAGE
    gf COMMAND [OPTION]

COMMAND
    up         upgrade GoFrame version/tool to latest one in current project
    env        show current Golang environment variables
    fix        auto fixing codes after upgrading to new GoFrame version
    run        running go codes with hot-compiled-like feature
    gen        automatically generate go files for dao/do/entity/pb/pbentity
    tpl        template parsing and building commands
    init       create and initialize an empty GoFrame project
    pack       packing any file/directory to a resource file, or a go file
    build      cross-building go project for lots of platforms
    docker     build docker image for current GoFrame project
    install    install gf binary to system (might need root/admin permission)
    version    show version information of current binary
    doc        download https://pages.goframe.org/ to run locally
    agents     link local AI coding-agent paths to .agents and AGENTS.md

OPTION
    -y, --yes        all yes for all command without prompt ask
    -v, --version    show version information of current binary
    -d, --debug      show internal detailed debugging information
    -h, --help       more information about this command

ADDITIONAL
    Use "gf COMMAND -h" for details about a command.
```

## Global Options

The following options are defined on the root `gf` command to control global CLI behavior:

| Option | Short | Description |
| --- | --- | --- |
| `--yes` | `-y` | Skip interactive confirmation prompts and automatically proceed with default/affirmative answers (for example, `gf install -y`, `gf pack -y`, `gf init -y`). When passing this to subcommands, prefer the short flag `-y` (or set the environment variable `GF_CLI_ALL_YES=1`). |
| `--version` | `-v` | Display version information for the current `gf` binary and project environment, equivalent to running [Version Check](https://goframe.org/en/docs/cli/version) (`gf version`). |
| `--debug` | `-d` | Enable detailed internal debugging output to troubleshoot command execution. When enabling `CLI` debug logging on subcommands, pass `--debug` (or `--gf.debug`) explicitly. See [Debug Mode](https://goframe.org/en/docs/core/debugging) for details. |
| `--help` | `-h` | Display detailed help information for the current command or subcommand, including `USAGE`, `COMMAND`, `ARGUMENT`, `OPTION`, and `EXAMPLE`. |

## Multi-Level Subcommand Help

Commands with nested subcommands (such as `gen` and `tpl`) support appending `-h` or `--help` at any level to inspect help step by step:

```bash
# List all code-generation subcommands under gen
gf gen -h

# Inspect all options, configuration keys, and examples for gen dao
gf gen dao -h

# Inspect all options and examples for tpl parse
gf tpl parse -h
```

For example, running `gf gen -h` produces:

```text
$ gf gen -h
USAGE
    gf gen COMMAND [OPTION]

COMMAND
    dao         automatically generate go files for dao/do/entity
    enums       parse go files in current project and generate enums go file
    ctrl        parse api definitions to generate controller/sdk go files
    pb          parse proto files and generate protobuf go files
    pbentity    generate entity message files in protobuf3 format
    service     parse struct and associated functions from packages to generate service go file

OPTION
    -h, --help  more information about this command

DESCRIPTION
    The "gen" command is designed for multiple generating purposes.
    It's currently supporting generating go files for ORM models, protobuf and protobuf entity files.
    Please use "gf gen dao -h" for specified type help.
```
