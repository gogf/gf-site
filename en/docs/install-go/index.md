---
title: "Installation"
url: "https://goframe.org/en/docs/install-go/index"
markdown_url: "https://goframe.org/en/docs/install-go/index.md"
locale: "en"
version: "2.10.x(Latest)"
section: "References"
category: "References / 准备开发环境"
published: "2024-11-24"
updated: "2026-12-18"
description: "Step-by-step guide to installing the Golang SDK and configuring an IDE for GoFrame development. Covers minimum Go version requirements (Go 1.25.0+ for GoFrame v2.10.5+ and Go 1.26.0+ for building the gf CLI from source), GoLand and VSCode setup, and AI IDEs such as Cursor, Trae, and Windsurf with GoFrame Skills and gf agents."
keywords: ["GoFrame", "GoFrame framework", "Go development", "Golang installation", "Go environment setup", "Go 1.25", "Go 1.26", "GoLand", "VSCode", "Cursor", "Trae", "Windsurf", "AI IDE", "GoFrame Skills", "gf agents", "Hello World"]
---

# Installation

This chapter is a hands-on guide to installing the `Golang` development environment and setting up an `IDE`, aimed primarily at newcomers to `Go`. Experienced developers with an existing setup may skip ahead.

## `Go` Development Environment Installation

:::tip Minimum `Go` Version Requirements
- **`GoFrame` core library (`v2.10.5+`, latest `v2.10.6`)**: Requires **`Go >= 1.25.0`** (matching `go 1.25.0` in the repository root `go.mod`).
- **Building the `gf` CLI from source**: Installing `v2.10.6` via `go install github.com/gogf/gf/cmd/gf/v2@latest` requires **`Go >= 1.26.0`** (matching `go 1.26.0` in `cmd/gf/go.mod`). If you are on `Go 1.25.x`, download the official precompiled binary instead—see [CLI Installation](https://goframe.org/en/docs/cli/install).
:::

### Step 1 - Download the `Go` Distribution

Visit the official `Go` download page at [https://go.dev/dl/](https://go.dev/dl/) (or the mainland China mirror at [https://golang.google.cn/dl/](https://golang.google.cn/dl/)), and choose the latest stable release that meets the version requirement (for example `Go 1.26.x` or `Go 1.25.x`) matching your operating system and CPU architecture (`amd64` / `arm64`):

![Go Official Download Page](https://goframe.org/markdown/d3ce7f0e43ebf678adea8db4c46662d5.png)

### Step 2 - Installation Guide

Follow the official installation instructions at [https://go.dev/doc/install](https://go.dev/doc/install) (mirror: [https://golang.google.cn/doc/install](https://golang.google.cn/doc/install)) for your operating system.

For `Windows` (`.msi`) and `macOS` (`.pkg`), the official graphical installers are recommended. The `macOS` `.pkg` installation steps look as follows:

![macOS Installer Step 1](https://goframe.org/markdown/80729ac6360ac646a39b696d32778d66.png)

![macOS Installer Step 2](https://goframe.org/markdown/afc21d8598a0bef86c1a53c8e6784bb6.png)

![macOS Installer Step 3](https://goframe.org/markdown/f3f59daf118e34e16a920bcdcf6391de.png)

After installation finishes, open a terminal and verify the installed version:

```bash
go version
```

Upgrading the `Go` toolchain follows the exact same process.

## `IDE` Development Environment Installation

Developers working with `Go` and `GoFrame` commonly choose between dedicated traditional `IDE`s and modern `AI IDE`s:

- **Dedicated `Go` IDEs**: `JetBrains GoLand` (commercial, offering rich refactoring and debugging; `JetBrains` is also a sponsor of `GoFrame`—visit [https://www.jetbrains.com](https://www.jetbrains.com/?from=GoFrame)) and `VSCode + Go extension` (free, open-source, with a vast extension ecosystem).
- **Mainstream `AI IDE`s and coding assistants**: Tools such as `Cursor`, `Trae`, `Windsurf`, `Antigravity`, and `Claude Code` support `Go` natively or via the `VSCode` `Go` extension, significantly accelerating `GoFrame` engineering workflows.

### `AI IDE`s and `GoFrame Skills`

If you use `Cursor`, `Trae`, `Windsurf`, `Antigravity`, `Claude Code`, `GitHub Copilot`, or other `AI` coding tools to build `GoFrame` applications, we strongly recommend setting up the official `GoFrame` AI developer toolchain:

1. **Install [GoFrame Skills](https://goframe.org/en/ai/goframe-skills)**: Run `npx skills add github.com/gogf/skills` to install the official `goframe-v2` skill set, helping AI editors deeply understand `GoFrame` project layout, interface-driven design, ORM, and component best practices.
2. **Unify team setup with [Local Agent Setup (gf agents)](https://goframe.org/en/ai/local-agents)**: Use `gf agents` to symlink tool-specific configuration directories to your repository's canonical `AGENTS.md` and `.agents/` source of truth for seamless multi-editor collaboration.

For more AI-assisted development resources (including `llms.txt` and machine-readable docs), see [AI Vibe Coding](https://goframe.org/en/ai/vibe-coding).

### Using `GoLand`

For downloading and installing `GoLand`, refer to online setup guides ([Google](https://www.google.com/search?q=goland+install)). Let's create your first `Go` program—the classic `hello world`.

#### Step 1. Open the `IDE`

![Open GoLand](https://goframe.org/markdown/53e952d14b92225b865b2bca6aab7cd2.png)

#### Step 2. Create a Project

Pay attention to the `Go` installation path (`SDK`), which is documented in the [official installation guide](https://go.dev/doc/install). Make sure the selected `Go SDK` is at least `1.25.0`.

You can choose any local directory for `Location`.

![Create Project in GoLand](https://goframe.org/markdown/0520c06f4ba6cb8411ffe09eb0713a26.png)

#### Step 3. Create the Program

Create or edit `main.go` and enter the following code:

```go
package main

import "fmt"

func main() {
    fmt.Println("hello world!")
}
```

![Write main.go](https://goframe.org/markdown/c3c0ce22f357637b39e7656733d91983.png)

#### Step 4. Run the Program

Select `Run` -> `Run` -> `go build main.go` from the menu bar (or click the green run icon next to `func main()`):

![Run Menu](https://goframe.org/markdown/a4dc00babf5b34dcc081b916b83713b8.png)

![Select Run Configuration](https://goframe.org/markdown/80d5fbefe18582fcbbf6f7c34cdff35a.png)

![Program Output](https://goframe.org/markdown/ecb56b2f0bb37809e2fd11f89e667566.png)

Congratulations—your first `Go` program is up and running!

### Using `VSCode`

1. [Step 1 - Download and Install VSCode](https://code.visualstudio.com/)
2. [Step 2 - Install the Go Extension (Microsoft Learn)](https://learn.microsoft.com/en-us/training/modules/go-get-started/4-install-visual-studio-code)
3. [Step 3 - Write and Run Hello World (Microsoft Learn)](https://learn.microsoft.com/en-us/training/modules/go-get-started/5-hello-world)
