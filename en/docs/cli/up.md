---
title: "Version Upgrade"
url: "https://goframe.org/en/docs/cli/up"
markdown_url: "https://goframe.org/en/docs/cli/up.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "Available since GoFrame v2.3, the gf up CLI command upgrades the GoFrame main framework and community contrib dependencies in your project to the latest versions, with optional CLI tool self-update and automatic compatibility fixing. It supports switching CLI upgrade methods via -m/--cli-download-method between precompiled HTTP downloads (http) and source installation via go install (install), custom module paths via -p/--cli-module-path, and persistent configuration under the gfcli.up node in hack/config.yaml."
keywords: ["GoFrame", "GoFrame framework", "gf up", "CLI tool", "framework upgrade", "version update", "auto fix", "gf fix", "cli-download-method", "cli-module-path", "go install", "HTTP download", "hack/config.yaml", "gfcli.up", "community packages"]
---

# Version Upgrade

:::tip
This command has been available since framework version `v2.3`.
:::

## Usage

```text
$ gf up -h
USAGE
    gf up [OPTION]

OPTION
    -a, --all                   upgrade both version and cli, auto fix codes
    -c, --cli                   also upgrade CLI tool
    -f, --fix                   auto fix codes(it only make sense if cli is to be upgraded)
    -m, --cli-download-method   cli upgrade method: http=download binary via HTTP GET, install=upgrade via go install
    -p, --cli-module-path       custom cli module path for upgrade CLI tool with go install method
    -h, --help                  more information about this command

EXAMPLE
    gf up
    gf up -a
    gf up -c
    gf up -cf
    gf up -a -m=install
    gf up -a -m=install -p=github.com/gogf/gf/cmd/gf/v2@latest
```

`gf up` walks upward from the current working directory to locate the nearest `go.mod`, finds all dependencies starting with `github.com/gogf/gf/` (both the main framework and `contrib` packages), and runs `go get <pkg>@latest` followed by `go mod tidy` for each. Depending on the options provided, it can also upgrade the `gf` CLI binary and invoke compatibility auto-fixing.

### Options

| Name | Short | Default | Description |
| --- | --- | --- | --- |
| `all` | `-a` | `false` | Upgrade both `GoFrame` project dependencies and the `CLI` tool, and automatically fix incompatible code changes (equivalent to enabling both `-c` and `-f`). |
| `cli` | `-c` | `false` | Also upgrade the local `gf` `CLI` binary while upgrading dependencies. |
| `fix` | `-f` | `false` | Automatically run `gf fix` to fix incompatible code changes after upgrading. **Note: this option only takes effect when `-c`/`--cli` (or `-a`/`--all`) is also enabled** (`in.Cli && in.Fix` in source); running `gf up -f` alone will not trigger fixing. |
| `cli-download-method` | `-m` | `http` | Method used to upgrade the `CLI` binary. Supported values:<br />- `http` (default): download the latest precompiled binary from `GitHub Releases` via `HTTP GET` and replace the current `gf` executable in place;<br />- `install`: compile and install via `go install <cli-module-path>` and replace the current `gf` executable in place (ideal when direct access to `GitHub Releases` is restricted or a custom version/module path is needed). |
| `cli-module-path` | `-p` | `github.com/gogf/gf/cmd/gf/v2@latest` | Custom module path passed to `go install` when `cli-download-method` is set to `install`. |

## Configuration File Support

`gf up` supports configuring default upgrade options under the `gfcli.up` node in `hack/config.yaml`:

```yaml
gfcli:
  up:
    all: false
    cli: true
    fix: true
    cli-download-method: "install"
    cli-module-path: "github.com/gogf/gf/cmd/gf/v2@latest"
```

## Usage Examples

### Upgrade Framework, CLI, and Auto-Fix Code

```text
$ gf up -a
start upgrading version...
upgrading "github.com/gogf/gf/contrib/drivers/mysql/v2" from "v2.9.0" to "latest"
running command: go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest
go: upgraded github.com/gogf/gf/contrib/drivers/mysql/v2 v2.9.0 => v2.10.6
go: upgraded github.com/gogf/gf/v2 v2.9.0 => v2.10.6
...
start upgrading cli...
 cli upgrade method: http
start upgrading cli with http get download...
...
auto fixing directory path "/path/to/my-app" from version "v2.9.0" ...
done!

👏congratulations! you've upgraded to the latest version of GoFrame! enjoy it!👏
```

### Upgrading the CLI via `go install`

If access to `GitHub Releases` is slow or unavailable, pair `-m=install` with your `GOPROXY` to build and install the updated CLI via `go install`:

```bash
# Upgrade framework, upgrade CLI via go install using the default module path, and auto-fix code
gf up -a -m=install

# Install a specific CLI version tag via go install
gf up -a -m=install -p=github.com/gogf/gf/cmd/gf/v2@v2.10.6
```

## Precautions

1. **Back up your code**: Commit local modifications with `git` or back up your directory before running `gf up`.
2. **`-f`/`--fix` trigger condition**: Automatic code fixing only runs when upgrading the `CLI` as well (`-c`/`--cli` or `-a`/`--all`). If you only upgraded framework dependencies, run [Compatibility Fix](https://goframe.org/en/docs/cli/fix) manually as needed.
3. **`GOPATH` requirement for `install` mode**: When using `-m=install`, the `GOPATH` environment variable must be set (the tool reads the compiled binary from `$GOPATH/bin/gf`, or `$GOPATH/bin/gf.exe` on `Windows`, and applies an in-place self-update).
