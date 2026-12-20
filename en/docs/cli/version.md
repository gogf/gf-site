---
title: "Version Check"
url: "https://goframe.org/en/docs/cli/version"
markdown_url: "https://goframe.org/en/docs/cli/version.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Development Tools"
category: "Development Tools"
published: "2024-11-24"
updated: "2026-12-18"
description: "Check detailed environment and binary version information with gf -v or gf version in the GoFrame CLI tool. Displays Env Detail (local Go version and GF Version(go.mod) listing the main GoFrame module and all contrib packages), CLI Detail (Installed At, Built Go Version, Built GF Version, Git Commit, and Built Time), and Others Detail, helping developers distinguish project dependencies from the CLI build version."
keywords: ["GoFrame", "GoFrame framework", "gf command line", "version check", "gf version", "gf -v", "CLI tool", "Env Detail", "CLI Detail", "GF Version(go.mod)", "Built GF Version", "Built Go Version", "go.mod", "contrib", "Golang version", "environment configuration"]
---

# Version Check

## Usage

- `gf -v`
- `gf version`

Used to view the local environment, the project's `GoFrame` dependency versions, and the build version information of the current `gf` CLI binary.

## Usage Example

### `>= v2.5.7`

```text
$ gf version
v2.7.2
Welcome to GoFrame!
Env Detail:
  Go Version: go1.22.2 linux/amd64
  GF Version(go.mod):
    github.com/gogf/gf/contrib/drivers/mysql/v2@v2.7.2
    github.com/gogf/gf/v2@v2.7.2
CLI Detail:
  Installed At: /data/home/v_hlaghuang/go/bin/gf
  Built Go Version: go1.20.8
  Built GF Version: v2.7.2
  Git Commit: 2024-06-26 10:08:04 b11caba5b03ed54fbb1415151f7d62b6d913179d
  Built Time: 2024-06-26 10:09:50
Others Detail:
  Docs: https://goframe.org
  Now : 2024-07-17T15:48:57+08:00
```

### `< v2.5.6`

```text
$ gf version
GoFrame CLI Tool v2.0.0, https://goframe.org
GoFrame Version: v2.0.0-beta.0.20211214160159-19c9f0a48845 in current go.mod
CLI Installed At: /Users/john/Workspace/Go/GOPATH/src/github.com/gogf/gf-cli/main
CLI Built Detail:
  Go Version:  go1.16.3
  GF Version:  v2.0.0-beta
  Git Commit:  2021-12-15 22:43:12 7884058b5df346d34ebab035224e415afb556c19
  Build Time:  2021-12-15 23:00:43
```

## Notes

In `>= v2.5.7`, version output is organized into three sections:

- **`Env Detail` (Environment and Project Dependencies)**: Displays the local `Go` version (`Go Version`) and automatically inspects the current project's `go.mod` via `go list -m all`. Under `GF Version(go.mod)`, it lists both the main framework (`github.com/gogf/gf/v2`) and all `contrib` packages along with their versions; if the current directory is not inside a `Go` module, it reports `cannot find go.mod`.
- **`CLI Detail` (Current `gf` Binary Build Information)**: Displays the executable path (`Installed At`), the `Go` version (`Built Go Version`) and `GoFrame` version (`Built GF Version`) used to compile the binary, as well as the `Git` commit (`Git Commit`) and build timestamp (`Built Time`) embedded when built with `gf build`. (When compiled directly via `go install` without embedded build metadata, only `Installed At`, `Built Go Version`, and `Built GF Version` are shown.)
- **`Others Detail` (Additional Info)**: Displays the official documentation URL (`Docs`) and current timestamp in `RFC3339` format (`Now`).

:::warning
Please do not confuse `GF Version(go.mod)` under `Env Detail` (the `GoFrame` main module and `contrib` versions actually used by your project) with `Built GF Version` under `CLI Detail` (the `GoFrame` version used when compiling the `gf` CLI binary). In older `< v2.5.6` output, these corresponded to `GoFrame Version` and `GF Version` under `CLI Built Detail`.
:::
