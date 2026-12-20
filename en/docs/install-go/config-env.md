---
title: "Configuration"
url: "https://goframe.org/en/docs/install-go/config-env"
markdown_url: "https://goframe.org/en/docs/install-go/config-env.md"
locale: "en"
version: "2.10.x(Latest)"
section: "References"
category: "References / 准备开发环境"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete guide to configuring a modern Go 1.25+ Modules development environment for GoFrame, covering minimal PATH and GOPATH/bin setup across macOS zsh, Linux bash, and Windows, cross-compilation with GOOS and GOARCH, and integrating go fmt, goimports, and golangci-lint in GoLand."
keywords: ["GoFrame", "GoFrame framework", "development environment configuration", "Go environment variables", "PATH", "GOPATH", "go env", "cross-compilation", "GOOS", "GOARCH", "GoLand", "IDE tool configuration", "go fmt", "goimports", "golangci-lint", "File Watchers", "code style"]
---

# Configuration

## `Go` Environment Variables

In modern `Go` versions (`Go 1.25+`, operating in `Go Modules` mode by default), environment variable setup is minimal:

1. **`PATH` (important)**: Ensure both the `Go` toolchain `bin` directory and `$(go env GOPATH)/bin` are on your `PATH`. CLI tools installed via `go install` (such as `gf`, `golangci-lint`, and `goimports`) are placed in `$(go env GOPATH)/bin` by default; adding this directory to `PATH` lets you run them from anywhere.
2. **`GOPATH` (no longer per-project)**: Under `Go Modules`, your projects can live anywhere on disk—there is no need to set a different `GOPATH` per project. Today, `GOPATH` is primarily used for the module download cache (`$GOPATH/pkg/mod`) and binaries installed by `go install` (`$GOPATH/bin`). Its default location is `$HOME/go` (`%USERPROFILE%\go` on `Windows`) and rarely needs to be changed.
3. **`GOROOT` (auto-detected, usually unnecessary)**: The `Go` toolchain automatically detects its own installation directory. When installed using the official installer (`pkg` / `msi`), you do not need to manually export `GOROOT`.

You can inspect all current `Go` environment variables with `go env`, and persist Go-specific settings (such as `GOPROXY`, `GOPRIVATE`, and `GOBIN`) via `go env -w`. For full details, refer to the official documentation: [https://go.dev/cmd/go/#hdr-Environment_variables](https://go.dev/cmd/go/#hdr-Environment_variables).

:::tip
The `GOOS` and `GOARCH` environment variables are very useful for cross-platform compilation, one of `Go`'s core strengths. Simply specify them before `go build` to produce an executable for the target platform. For example, to statically compile a `Linux amd64` binary from `macOS` or `Linux`:

```bash
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -o main main.go
```

Or compile a `Windows amd64` executable:

```bash
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -o hello.exe hello.go
```

Because cross-compilation does not support `cgo` by default without a cross C toolchain, set `CGO_ENABLED=0`.
:::

### Environment Variable Settings

Aside from adding `$(go env GOPATH)/bin` (and the `Go` `bin` directory if installed manually from an archive) to your user-level `PATH`, all other `Go` environment variables are optional. Additionally, the built-in `Terminal` in `GoLand` automatically inherits your shell environment.

![GoLand Terminal Environment](https://goframe.org/markdown/ba5f3276cff792caf62056ba0ee5987d.png)

### Setting Environment Variables on `*nix` (`macOS` / `Linux`)

On modern `*nix` systems, edit your **user-level shell profile** rather than modifying the system-wide `/etc/profile`:

- **`macOS` (defaults to `zsh`)**: Edit `~/.zshrc`
- **`Linux` (typically `bash` or `zsh`)**: Edit `~/.bashrc` (or `~/.zshrc`)

Append the following lines:

```bash
# Add binaries installed via `go install` to PATH
export PATH="$(go env GOPATH)/bin:$PATH"

# Uncomment only if you manually extracted Go to /usr/local/go:
# export PATH="/usr/local/go/bin:$PATH"
```

Reload the configuration (or open a new terminal):

```bash
# macOS / zsh
source ~/.zshrc

# Linux bash
source ~/.bashrc
```

Verify the setup by running `go version` and `echo $PATH`.

### Setting Environment Variables on `Windows`

When installing `Go` via the official `.msi` installer on `Windows`, the installer automatically adds `Go`'s `bin` directory to the system `Path`.

To run CLI tools installed via `go install` (such as `gf` and `golangci-lint`) globally, check `go env GOPATH` in your terminal (default `%USERPROFILE%\go`) and add `%USERPROFILE%\go\bin` to your user `Path` environment variable. For step-by-step GUI instructions, refer to online guides ([Google](https://www.google.com/search?q=Windows+edit+environment+variables+PATH)).

## `IDE` Tool Configuration

Using `GoLand` as an example, this section covers configuring common code formatting and static analysis tools.

Recommended tools include:

1. **`go fmt`**: Official uniform code formatter (mandatory).
2. **`golangci-lint`**: Industry-standard meta-linter bundling a wide suite of static analyzers (recommended; consistent with `GoFrame`'s own `CI` workflow in `.github/workflows/golangci-lint.yml`).
3. **`goimports`**: Formats code while automatically adding, removing, and sorting `import` statements (optional).

:::note
The legacy `golint` (`golang.org/x/lint`) tool was officially archived and deprecated by the `Go` team in 2021. Do not install or use `golint`; standardize on `golangci-lint` instead.
:::

### `go fmt` and `goimports`

In `GoLand`, `go fmt` and `goimports` can be enabled quickly via `Tools` -> `File Watchers` (or `Tools` -> `Actions on Save` in newer `GoLand` versions):

1. Open `GoLand` settings, go to `Tools` -> `File Watchers`, and click `+` to add a watcher:

   ![Add File Watcher in GoLand](https://goframe.org/markdown/beffdaf59725b7091d27c05db1cbef06.jpg)

2. Add `go fmt` and `goimports` using their default configurations:

   ![File Watchers Templates](https://goframe.org/markdown/23d9056527febe75f82dcc8117f086fd.jpg)

3. Once saved, saving any `.go` file automatically formats your code and organizes imports.

### Installing and Configuring `golangci-lint` (Recommended)

The `GoFrame` repository itself runs `golangci-lint` v2 in `CI` (`.github/workflows/golangci-lint.yml`) together with the repository's `.golangci.yml` configuration.

#### 1. Installing `golangci-lint`

Install via the official binary distribution or package manager (see full installation instructions at [https://golangci-lint.run/docs/welcome/install/](https://golangci-lint.run/docs/welcome/install/)):

```bash
# macOS (Homebrew)
brew install golangci-lint

# Or install the latest v2 release via go install (ensure $(go env GOPATH)/bin is in PATH)
go install github.com/golangci/golangci-lint/v2/cmd/golangci-lint@latest
```

Verify the installation with `golangci-lint --version`. You can lint an entire project from its root directory by running `golangci-lint run ./...`.

#### 2. Configuring `golangci-lint` in `GoLand`

You can integrate `golangci-lint` into `GoLand` via `File Watchers` or the `Go Linter` plugin:

1. Under `Tools` -> `File Watchers` in `GoLand`, duplicate the existing `go fmt` configuration as a template:

   ![Duplicate File Watcher Configuration](https://goframe.org/markdown/267c777a8db90758dd8bad6013f60d7e.png)

2. Update `Name`, `Program`, and `Arguments`: point `Program` to your local `golangci-lint` binary and set `Arguments` to `run $FileDir$`. Note: on slower machines, you may uncheck automatic save triggers under `Advanced Options`:

   ![Configure golangci-lint File Watcher](https://goframe.org/markdown/5bf774ae9e6d123efa9010dd223a618a.png)

3. Save the configuration so `golangci-lint` automatically inspects files when saved.

4. Alternatively, install the `Go Linter` plugin from the `GoLand` marketplace to manage `golangci-lint` rules and inline diagnostics directly inside the editor:

   ![Install Go Linter Plugin](https://goframe.org/markdown/0f0fbd2a3a937573cdc317bbe005a6cf.png)

   ![Configure Go Linter Plugin](https://goframe.org/markdown/1c10390d9bfca56c0528f43f122b9ebd.png)

## `IDE` Code Style Configuration

![GoLand Code Style Settings 1](https://goframe.org/markdown/b63649f6d3ac9d3a9eaadb2c94d00cb8.png)![GoLand Code Style Settings 2](https://goframe.org/markdown/1f470b73547b12cd36ff1d4c7328f847.png)
