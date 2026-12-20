---
title: "Installation"
url: "https://goframe.org/en/docs/cli/install"
markdown_url: "https://goframe.org/en/docs/cli/install.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "Installation guide for the GoFrame gf CLI tool across macOS, Linux, and Windows, covering both precompiled binary downloads and building from source via go install. Explains how the install command copies the binary into your system PATH, the Go 1.26+ requirement for installing v2.10.6 via go install, using -tags dm to enable Dameng (dm) database support for gen dao, and automatic ~/.zshrc alias conflict resolution under zsh."
keywords: ["Tool Installation", "GoFrame", "GoFrame Framework", "gf Tool", "Command Line Tool", "Precompiled Binary", "System Environment Variable", "macOS", "Linux", "Windows Installation", "go install", "Go 1.26", "zshrc", "alias", "Dameng Database", "dm"]
---

# Installation

This command applies only to downloaded precompiled binaries. If you install the `gf` tool via the `go install` command, there is no need to run the `install` subcommand manually.

## Download and Install

### Download the Latest Version

#### `macOS` & `Linux` Quick Download Command

```bash
wget -O gf https://github.com/gogf/gf/releases/latest/download/gf_$(go env GOOS)_$(go env GOARCH) && chmod +x gf && ./gf install -y && rm ./gf
```

#### `Windows` Manual Download

Check the `GoFrame` dependency version of your project and verify your OS and architecture:

```bash
go env GOOS
go env GOARCH
```

Download link: [releases](https://github.com/gogf/gf/releases)

### Install via `go install`

:::note Requirements
1. Make sure `$GOPATH/bin` is added to your system `PATH` environment variable. You can check your `GOPATH` with `go env GOPATH`.
2. In `v2.10.6`, `cmd/gf/go.mod` requires `go 1.26.0`. Installing from source via `go install github.com/gogf/gf/cmd/gf/v2@latest` requires **`Go 1.26+`** (or `GOTOOLCHAIN=auto` enabled for automatic Go toolchain switching).
:::

#### Latest Version

```bash
go install github.com/gogf/gf/cmd/gf/v2@latest
```

#### Specific Version (requires `>= v2.5.5`)

```bash
go install github.com/gogf/gf/cmd/gf/v2@v2.10.6
```

#### Enable Dameng (`dm`) Database Support

By default, `gf gen dao` includes drivers for `mysql`, `pgsql`, `mssql`, `sqlite`, `oracle`, and `clickhouse`. If you need `gen dao` support for Dameng (`dm`) databases, build and install with the `-tags dm` build tag:

```bash
go install -tags dm github.com/gogf/gf/cmd/gf/v2@latest
```

### Download Other Versions

#### `v2` Version

- Precompiled binary download: [releases](https://github.com/gogf/gf/releases)
- Source code: [gf/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)

#### `v1` Version

- Precompiled binary download: [releases](https://github.com/gogf/gf-cli/releases)
- Source code: [gogf/gf-cli](https://github.com/gogf/gf-cli)

## Usage

Project repository: [https://github.com/gogf/gf/tree/master/cmd/gf](https://github.com/gogf/gf/tree/master/cmd/gf)

Usage:

```bash
./gf install
```

This command is typically executed after downloading a precompiled `gf` binary locally (make sure it has execute permission via `chmod +x` on `macOS`/`Linux`). It scans writable directories in `$GOPATH/bin` and `$PATH`, lets you select an installation target, and copies the `gf` binary there so you can run `gf` from anywhere.

- To skip the interactive path prompt and install directly to the default recommended destination, pass the global `-y` flag: `./gf install -y`.
- Running `./gf` directly without arguments when `gf` is not yet installed (or when invoking a binary from another location) also checks installation status and prompts whether to install it to your system.

:::note
1. Installing into system directories (such as `/usr/local/bin`) may require administrator privileges (`sudo`).
2. On non-`Windows` systems (such as `macOS` and `Linux`) using `zsh` (for example with `oh-my-zsh`, which defines `alias gf='git fetch'`), you may encounter an alias conflict. When `gf` runs, it automatically checks `~/.zshrc`: if the file exists and does not already contain `alias gf=gf`, `gf` appends `alias gf=gf` to `~/.zshrc`. Run `source ~/.zshrc` or reopen your terminal for the change to take effect.
:::

## Usage Example

```text
$ ./gf_darwin_amd64 install
I found some installable paths for you(from $PATH):
  Id | Writable | Installed | Path
   0 |     true |      true | /usr/local/bin
   1 |     true |     false | /Users/john/Workspace/Go/GOPATH/bin
   2 |     true |     false | /Users/john/.gvm/bin
   3 |     true |     false | /Users/john/.ft
please choose one installation destination [default 0]:
gf binary is successfully installed to: /usr/local/bin/gf
```
