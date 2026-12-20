---
title: "Installation"
url: "https://goframe.org/en/quick/install"
markdown_url: "https://goframe.org/en/quick/install.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2026-12-18"
description: "Quick start and installation guide for the GoFrame framework. GoFrame is a modular, loosely coupled Go development framework with rich core components and CLI tooling suitable for both full applications and standalone libraries. This guide covers the Go 1.25+ version requirement, installing the latest v2.10.6 release via go get, and running your first verification program."
keywords: ["GoFrame", "GoFrame Framework", "Install GoFrame", "Download GoFrame", "Go 1.25", "v2.10.6", "go get", "go.mod", "gf CLI", "Modular Framework", "Low Coupling Design", "Web Server API Development", "Go Environment", "Project Framework", "Basic Components", "HTTP Server"]
---

# Installation

Welcome to the `GoFrame` Quick Start Guide! `GoFrame` is a modern Go framework designed with modularity and loose coupling in mind. You can use it either as a full-featured application framework or cherry-pick individual components for your specific needs.

This guide will walk you through installing and setting up `GoFrame`, culminating in building your first `Web Server` API service.

:::info
New to Go? We recommend checking out our [Environment Setup Guide](https://goframe.org/en/docs/install-go) first to get your development environment ready.

Stuck or have questions? Feel free to leave a comment 💬. Our community is here to help, and we'll get back to you as quickly as possible 🌟🌟.
:::

## Go Version Requirements

To ensure stability and security, `GoFrame` maintains compatibility with recent Go versions—typically supporting the latest release and one to three previous versions.

Minimum Go version required by the latest `GoFrame` releases (`v2.10.5+` / `v2.10.6`):

```bash
Go >= 1.25.0
```

:::tip Tip
If your local Go version is older than `1.25.0`, pulling `GoFrame v2.10.5+` may fail or trigger an automatic Go toolchain download. Upgrading to `Go 1.25` or newer is recommended.
:::

## Installation

Initialize `go.mod`:

```bash
go mod init hello
```

Install the latest release of `GoFrame`:

```bash
go get -v github.com/gogf/gf/v2@latest
```

:::tip Tip
- Prefer `github.com/gogf/gf/v2@latest` without `-u` so you do not inadvertently upgrade unrelated indirect dependencies in existing projects.
- To scaffold projects and generate code, you can also install the `gf` CLI tool with `go install github.com/gogf/gf/cmd/gf/v2@latest`.
:::

## Quick Test

Let's verify your installation with a simple program:

```go title="main.go"
package main

import (
    "fmt"

    "github.com/gogf/gf/v2"
)

func main() {
    fmt.Println("Hello GoFrame:", gf.VERSION)
}
```

This snippet prints the imported `GoFrame` framework version. Run it with:

```bash
go run main.go
```

You should see output like:

```bash
Hello GoFrame: v2.10.6
```

Congratulations! `GoFrame` is now installed and ready in your project.

Next, let's build a simple `HTTP Server` with `GoFrame`.
