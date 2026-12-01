---
title: "Installation"
url: "https://goframe.org/en/quick/install"
markdown_url: "https://goframe.org/en/quick/install.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Quick Start"
category: "Quick Start"
published: "2024-11-24"
updated: "2025-01-23"
description: "Quick start guide for the GoFrame framework. GoFrame is a modular, low coupling design development framework that includes common basic components and development tools. It's suitable for complete business project frameworks and independent component libraries. The content covers downloading and installing GoFrame, running basic operations, and introducing how to develop simple Web Server API applications."
keywords: ["GoFrame", "GoFrame Framework", "Install GoFrame", "Modular Framework", "Low Coupling Design", "Web Server API Development", "Go Language Environment", "Project Framework", "Basic Components", "HTTP Server"]
---

# Installation

Welcome to the `GoFrame` Quick Start Guide! `GoFrame` is a modern Go framework designed with modularity and loose coupling in mind. You can use it either as a full-featured application framework or cherry-pick individual components for your specific needs.

This guide will walk you through installing and setting up `GoFrame`, culminating in building your first web service.

:::info
New to Go? We recommend checking out our [Environment Setup Guide](https://goframe.org/en/docs/install-go) first to get your development environment ready.

Stuck or have questions? Feel free to leave a comment 💬. Our community is here to help, and we'll get back to you as quickly as possible 🌟🌟.
:::

## Go Version Requirements

To ensure stability and security, `GoFrame` maintains compatibility with recent Go versions. We typically support the latest release and three previous versions.

Minimum requirement:
```bash
golang version >= 1.20
```

## Getting Started

Install the latest version:
```bash
go get -u -v github.com/gogf/gf/v2
```

Or add this to your `go.mod`:
```bash
require github.com/gogf/gf/v2 latest
```

## Quick Test

Let's verify your installation with a simple program:
```go title="main.go"
package main

import (
    "fmt"

    "github.com/gogf/gf/v2"
)

func main() {
    fmt.Println("Hello GF:", gf.VERSION)
}
```

Run it:
```bash
go run main.go
```

You should see something like:
```bash
Hello GF: v2.7.4
```

Perfect! Now that `GoFrame` is set up, let's build your first HTTP server.
