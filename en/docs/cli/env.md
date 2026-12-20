---
title: "Environment Variables"
url: "https://goframe.org/en/docs/cli/env"
markdown_url: "https://goframe.org/en/docs/cli/env.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2026-12-18"
updated: "2026-12-18"
description: "The gf env command in the GoFrame CLI wraps the native go env command and formats current Golang environment variables into a cleanly aligned ASCII table using tablewriter. Enhanced in GoFrame v2.10.0 (#4635), it strips the Windows set prefix and gracefully tolerates non-zero exit codes or mixed warning lines by skipping non-KEY=VALUE lines whenever output is non-empty, and integrates directly with gf build -de/--dumpEnv for inspecting build environments."
keywords: ["GoFrame", "GoFrame framework", "gf env", "go env", "Golang environment variables", "CLI tool", "tablewriter", "ASCII table", "cross compilation", "gf build", "dumpEnv", "Windows compatibility", "fault-tolerant parsing", "debug mode", "build environment"]
---

# Environment Variables

## Overview

The `gf env` command displays your current `Golang` environment variables in a clean, readable format. Internally, it runs `go env` and renders every key-value pair into a left-aligned `ASCII` table using `tablewriter` (with column separators enabled, auto-wrapping disabled, and a maximum column width of `84` characters). This makes it easy to inspect settings such as `GOPATH`, `GOROOT`, `GOPROXY`, `GOOS`, `GOARCH`, and `CGO_ENABLED` directly in your terminal or `CI` logs.

## Usage

```text
$ gf env -h
USAGE
    gf env [OPTION]

OPTION
    -h, --help   more information about this command
```

Run `gf env` directly to print the current `Golang` environment variable table:

```bash
gf env
```

Sample output:

```text
+---------------+--------------------------------------------------+
| GO111MODULE   | 'on'                                             |
| GOARCH        | 'arm64'                                          |
| GOBIN         | ''                                               |
| GOCACHE       | '/Users/john/Library/Caches/go-build'            |
| GOMODCACHE    | '/Users/john/go/pkg/mod'                         |
| GOOS          | 'darwin'                                         |
| GOPATH        | '/Users/john/go'                                 |
| GOPROXY       | 'https://proxy.golang.org,direct'                |
| GOROOT        | '/usr/local/go'                                  |
| GOVERSION     | 'go1.23.0'                                       |
+---------------+--------------------------------------------------+
```

:::note Prerequisite
`gf env` requires a working `Go` toolchain with the `go` binary available on your system `PATH`. If `go env` produces completely empty output, the command exits fatally and prompts you to verify your `Golang` installation.
:::

## Cross-Platform Parsing and Fault Tolerance

In `GoFrame v2.10.0` ([#4635](https://github.com/gogf/gf/pull/4635)), `gf env` introduced improved cross-platform parsing and fault tolerance:

1. **Windows `set ` prefix stripping**: On `Windows`, native `go env` output lines are prefixed with `set ` (for example `set GOPATH=C:\Users\test\go`). `gf env` automatically strips any leading `set ` prefix so variable names are consistent across all platforms.
2. **Tolerating non-zero exit codes and warning lines**: When an individual environment variable contains invalid or unprintable characters, `go env` may emit warning lines (such as `go: stripping unprintable or unescapable characters from ...`) and exit with a non-zero status code while still printing valid variables. `gf env` handles this gracefully:
   - As long as the `go env` output is **non-empty**, `gf env` does not fail solely on a non-zero exit code;
   - Each line is matched against `(.+?)=(.*)` for `KEY=VALUE` pairs, automatically skipping empty lines, comments, and warning text while rendering all valid variables normally;
   - Skipped non-`KEY=VALUE` lines are recorded in debug logs, which you can inspect using the global debug flag:

```bash
gf env --debug
```

## Integration with `gf build` (`-de` / `--dumpEnv`)

When cross-compiling or troubleshooting `CI/CD` build environments, `gf build` provides the `-de` / `--dumpEnv` flag. Right after applying `CGO_ENABLED` (based on `--cgo`, defaulting to `0`) and before invoking `go build`, `gf build` calls `gf env` to print the active Go build environment table.

### Command Line

```bash
# Dump the current Go build environment before compiling
gf build main.go -de
# Or using the full flag name
gf build main.go --dumpEnv
```

### Configuration File

You can also enable `dumpEnv` persistently under `gfcli.build` in `hack/config.yaml`:

```yaml
gfcli:
  build:
    name:    "myapp"
    arch:    "amd64"
    system:  "linux"
    cgo:     false
    dumpEnv: true
```

For all build options, refer to the [Cross-Compiling](https://goframe.org/en/docs/cli/build) guide.

## Related Documentation

- [Cross-Compiling](https://goframe.org/en/docs/cli/build)
- [CLI Tool](https://goframe.org/en/docs/cli)
