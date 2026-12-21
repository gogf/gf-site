---
title: "CLI Tool"
url: "https://goframe.org/en/docs/cli"
markdown_url: "https://goframe.org/en/docs/cli.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-21"
description: "Overview of the powerful gf command-line development tool provided by the GoFrame framework. Covering 14 core subcommands—project scaffolding, code generation, auto compiling, cross-compiling, resource packing, Docker image building, template parsing, offline documentation serving, AI coding-agent linking, Golang environment inspection, framework upgrades, and compatibility fixing—gf supports both CLI flags and hack/config.yaml configuration along with debug mode to streamline engineering workflows."
keywords: ["GoFrame", "GoFrame framework", "gf command line tool", "development tools", "CLI tool", "framework design conventions", "command line options", "configuration file", "debug mode", "code generation", "cross-compiling", "auto compiling", "template parsing", "offline docs", "coding agents", "environment variables"]
---

# CLI Tool

The `GoFrame` framework provides a powerful `gf` command-line development tool that is an essential part of the framework ecosystem. Source repository:

- [https://github.com/gogf/gf/tree/master/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)

Please refer to [Installation](https://goframe.org/en/docs/cli/install) or the repository page for installation instructions. Once installed, you can view all supported commands using `gf` or `gf -h`, and inspect detailed help for any subcommand via `gf COMMAND -h` (for example, `gf gen -h`).

## Tool Responsibilities

1. Simplify project engineering and improve development efficiency.
2. Support the consistent adoption of framework project design conventions.

## Considerations

1. Some commands require a working `Golang` development environment. Refer to [Installation](https://goframe.org/en/docs/install-go/index) for environment setup details.
2. The latest `CLI` tool releases stay synchronized with the latest framework versions.

## Configuration Support

**All commands support configuring parameters via both command-line flags and configuration files for convenience. Command-line flags take precedence; when an option is omitted on the command line, the tool automatically reads the corresponding value from the configuration file.**

The tool searches the `hack` directory under the current working directory first (`hack/config.yaml`), and then falls back to the framework's default configuration search paths. For details on default configuration file lookup, refer to [Configuration - File](https://goframe.org/en/docs/core/gcfg-file).

Example configuration file format:

```yaml
# GoFrame CLI tool configuration.
gfcli:
  gen:
    dao:
    - link:            "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
      tables:          "user"
      removePrefix:    "gf_"
      descriptionTag:  true
      noModelComment:  true

  docker:
    build: "-a amd64 -s linux -p temp"
    tagPrefixes:
    - ccr.ccs.tencentyun.com/xxx
    - hkccr.ccs.tencentyun.com/xxx
    - sgccr.ccs.tencentyun.com/xxx
```

Note that the configuration above is only an example; refer to each subcommand's documentation and help output for exact configuration keys.

## Tool Debugging

When troubleshooting issues with the CLI, enable debug mode via the `-d`/`--debug` option to output detailed execution logs, for example:

```bash
gf build main.go --debug
```

Because `gf` itself is built with `GoFrame`, debug mode behaves identically to the framework. For further details, refer to [Debug Mode](https://goframe.org/en/docs/core/debugging).

## Command Overview

This overview is based on `gf cli v2.10.7`. For the latest options and details, always check the local command-line help output.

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
    doc        download https://pages.goframe.org/ documentation with an interactive wizard
    agents     link local AI coding-agent paths to .agents and AGENTS.md

OPTION
    -y, --yes        all yes for all command without prompt ask
    -v, --version    show version information of current binary
    -d, --debug      show internal detailed debugging information
    -h, --help       more information about this command

ADDITIONAL
    Use "gf COMMAND -h" for details about a command.
```

### Command Reference

| Command | Guide | Summary |
| --- | --- | --- |
| `gf install` | [Installation](https://goframe.org/en/docs/cli/install) | Install the `gf` binary to system paths (may require root/admin permission) |
| `gf version` | [Version Check](https://goframe.org/en/docs/cli/version) | Display version and environment details of the current `gf` binary |
| `gf up` | [Version Upgrade](https://goframe.org/en/docs/cli/up) | Upgrade `GoFrame` dependencies and the `CLI` tool in the current project |
| `gf init` | [Project Scaffold](https://goframe.org/en/docs/cli/init) | Create and initialize an empty single-repo or monorepo `GoFrame` project |
| `gf build` | [Cross-Compiling](https://goframe.org/en/docs/cli/build) | Cross-compile projects across platforms/architectures with built-in variables |
| `gf gen` | [Code Generating](https://goframe.org/en/docs/cli/gen) | Generate `dao`/`do`/`entity`/`ctrl`/`service`/`pb`/`pbentity`/`enums` code |
| `gf run` | [Auto Compiling](https://goframe.org/en/docs/cli/run) | Watch `.go` file changes to automatically rebuild and restart your app |
| `gf pack` | [Resource Packing](https://goframe.org/en/docs/cli/pack) | Pack files or directories into binary resource files or `Go` source files |
| `gf docker` | [Image Building](https://goframe.org/en/docs/cli/docker) | Build and push `Docker` images for the current `GoFrame` project |
| `gf fix` | [Compatibility Fix](https://goframe.org/en/docs/cli/fix) | Automatically fix incompatible code changes after upgrading `GoFrame` |
| `gf -h` | [Help Info](https://goframe.org/en/docs/cli/help) | View detailed help information for `gf` and its subcommands |
| `gf tpl` | [Template Parsing](https://goframe.org/en/docs/cli/tpl) | Parse and render template files or folders via the `gview` template engine |
| `gf doc` | [Docs Download](https://goframe.org/en/docs/cli/doc) | Interactively download Chinese/English/bilingual official `GoFrame` docs and serve them locally over `HTTP` |
| `gf agents` | [Coding Agents](https://goframe.org/en/docs/cli/agents) | Symlink local `AI` coding-agent paths to `.agents` and `AGENTS.md` |
| `gf env` | [Environment Variables](https://goframe.org/en/docs/cli/env) | Display current `Golang` environment variables in a formatted table |

## Documentation

## Directory Index

- [Installation](https://goframe.org/en/docs/cli/install.md): Installation guide for the GoFrame gf CLI tool across macOS, Linux, and Windows, covering both precompiled binary…
- [Version Check](https://goframe.org/en/docs/cli/version.md): Check detailed environment and binary version information with gf -v or gf version in the GoFrame CLI tool. Displays…
- [Version Upgrade](https://goframe.org/en/docs/cli/up.md): Available since GoFrame v2.3, the gf up CLI command upgrades the GoFrame main framework and community contrib…
- [Project Scaffold](https://goframe.org/en/docs/cli/init.md): Guide to the gf init CLI command in GoFrame for scaffolding standardized GoFrame projects. Starting from v2, built-in…
- [Cross-Compiling](https://goframe.org/en/docs/cli/build.md): The gf build command in the GoFrame CLI is a powerful wrapper around go build designed for multi-platform,…
- **[Code Generating](https://goframe.org/en/docs/cli/gen.md)** (7 docs): Core code generation module of the GoFrame CLI tool starting from v2, offering automated code generation for…
- [Auto Compiling](https://goframe.org/en/docs/cli/run.md): The gf run command provided by the GoFrame CLI offers a hot-compiled-like experience for running Go applications. It…
- [Resource Packing](https://goframe.org/en/docs/cli/pack.md): Guide to the gf pack CLI command in GoFrame for packing any files or directories (such as static assets, templates, and…
- [Image Building](https://goframe.org/en/docs/cli/docker.md): The gf docker command in the GoFrame CLI packages a GoFrame project into a Docker image and optionally pushes it to one…
- [Compatibility Fix](https://goframe.org/en/docs/cli/fix.md): The gf fix command provided by the GoFrame CLI automatically fixes backward-compatibility breaking changes when…
- [Docs Download](https://goframe.org/en/docs/cli/doc.md): Download the official GoFrame documentation from pages.goframe.org with gf doc and serve it locally for offline reading…
- [Help Info](https://goframe.org/en/docs/cli/help.md): Guide to using the help command and global options in the GoFrame gf CLI tool. Includes the complete gf -h output for…
- [Template Parsing](https://goframe.org/en/docs/cli/tpl.md): The gf tpl command provided by the GoFrame CLI is powered by the built-in gview template engine, enabling multi-format…
- [Coding Agents](https://goframe.org/en/docs/cli/agents.md): Introduced in GoFrame v2.10.4, the gf agents CLI command links tool-specific configuration paths for 67 registered…
- [Environment Variables](https://goframe.org/en/docs/cli/env.md): The gf env command in the GoFrame CLI wraps the native go env command and formats current Golang environment variables…
