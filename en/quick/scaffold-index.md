---
title: "Introduction"
url: "https://goframe.org/en/quick/scaffold-index"
markdown_url: "https://goframe.org/en/quick/scaffold-index.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold"
published: "2024-11-24"
updated: "2025-01-23"
description: "Master GoFrame's project scaffolding to quickly build robust business applications. Learn essential steps from installing the framework tools to creating and running your first project, complete with HTTP server setup and API documentation. This guide covers everything you need to kickstart your GoFrame development journey."
keywords: ["GoFrame", "project scaffolding", "CLI tools", "project setup", "web development", "API documentation", "Swagger integration", "development workflow", "framework installation", "version management"]
---

# Introduction

In this chapter, we'll walk you through building a complete API project using GoFrame's scaffolding tools.

:::warning
**Important Note:** GoFrame is a professional-grade, engineered development framework for Go that's thoughtfully designed, easy to use, and backed by comprehensive documentation and an active community. **Once you experience the productivity benefits of GoFrame, you'll never want to go back to manual development**.

If you encounter any challenges while following this quick start guide, feel free to drop a comment in the discussion section 💬. We're here to help and will provide solutions as quickly as possible 🌟🌟.
:::

## Installing the Framework Tools

GoFrame provides a suite of development tools that streamline your workflow with convenient commands for project scaffolding, code generation, and framework updates. You can download these tools from: [https://github.com/gogf/gf/releases](https://github.com/gogf/gf/releases)

### Pre-compiled Installation

We offer pre-compiled binaries hosted on GitHub for immediate use across different platforms.

#### macOS Installation

```bash
wget -O gf "https://github.com/gogf/gf/releases/latest/download/gf_$(go env GOOS)_$(go env GOARCH)" && chmod +x gf && ./gf install -y && rm ./gf
```

Common installation issues and solutions:

- If `wget` is missing, install it using `brew install wget`
- 🔥 For `zsh` users: There might be a conflict with the `gf` alias (git fetch). After installation, **restart your terminal** to resolve this
- Missing Go environment variables: Ensure your Go development environment is properly set up by following our [Environment Setup Guide](https://goframe.org/en/docs/install-go)
- For other issues, try the Source Code Installation method below

#### Linux Installation

```bash
wget -O gf "https://github.com/gogf/gf/releases/latest/download/gf_$(go env GOOS)_$(go env GOARCH)" && chmod +x gf && ./gf install -y && rm ./gf
```

If `wget` is not installed:
- `Ubuntu/Debian:` `apt-get install wget -y`
- `CentOS/RedHat:` `yum install wget -y`

#### Windows Installation

Download the appropriate binary file and run it. If the installation fails, use the Source Code Installation method instead.

### Source Code Installation

For a universal installation method, compile from source using `go install`:

```bash
go install github.com/gogf/gf/cmd/gf/v2@latest
```

### Verifying Your Installation

Run `gf -v` to verify the installation. A successful installation will show output similar to this:

```html
$ gf -v
v2.7.4
Welcome to GoFrame!
Env Detail:
  Go Version: go1.23.1 darwin/arm64
  GF Version(go.mod): cannot find go.mod
CLI Detail:
  Installed At: /Users/john/go/bin/gf
  Built Go Version: go1.23.1
  Built GF Version: v2.7.4
Others Detail:
  Docs: https://goframe.org
  Now : 2024-10-29T13:30:30+08:00
```

Note: The `Go/GF Version` shows the versions used to build the binary, while `GoFrame Version` indicates the framework version used in your current project (detected from `go.mod`).

:::info
Important Note: 🔥 If you're using `zsh`, remember to restart your terminal after installation to resolve any potential `gf` alias conflicts with `git fetch`.
:::

## Creating a Project

```bash
gf init demo -u
```

This command creates a project scaffold named `demo`. The `-u` flag updates the project's GoFrame dependencies to their latest versions. GoFrame uses a unique project structure optimized for various development scenarios. For detailed information about the project structure, see: [Project Structure Guide🔥](https://goframe.org/en/docs/design/project-structure).

The scaffold provides a versatile structure suitable for web applications, CLI tools, and microservices. By default, it generates an HTTP Web Server template. After understanding the directory structure, feel free to remove any unnecessary directories.

![](https://goframe.org/markdown/4590d75ced1c7976fb64103d7b543758.png)

## Running Your Project

Start your project with this command:

```bash
cd demo && gf run main.go
```

The `gf run` command enables hot-reloading during development. You can also use standard `go run` if preferred.

You'll see output similar to:

```text
$ cd demo && gf run main.go
build: main.go
go build -o ./main  main.go
./main
build running pid: 76159
2022-08-22 12:20:59.058 [INFO] swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2022-08-22 12:20:59.058 [INFO] openapi specification is serving at address: http://127.0.0.1:8000/api.json
2022-08-22 12:20:59.059 [INFO] pid[76159]: http server started listening on [:8000]

  ADDRESS | METHOD |   ROUTE    |                             HANDLER                             |           MIDDLEWARE
----------|--------|------------|-----------------------------------------------------------------|----------------------------------
  :8000   | ALL    | /*         | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
----------|--------|------------|-----------------------------------------------------------------|----------------------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec           |
----------|--------|------------|-----------------------------------------------------------------|----------------------------------
  :8000   | GET    | /hello     | demo/internal/controller.(*cHello).Hello                        | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-----------------------------------------------------------------|----------------------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI             | HOOK_BEFORE_SERVE
----------|--------|------------|-----------------------------------------------------------------|----------------------------------
```

By default, your application will:
- Run on port `8000`
- Enable `OpenAPI` documentation
- Provide a `Swagger UI` interface
- Display all route information in the terminal
- Include a sample `/hello` endpoint

Try accessing: [http://127.0.0.1:8000/hello](http://127.0.0.1:8000/hello)

![](https://goframe.org/markdown/b5926140d8b840d44e15996bd019677a.png)

Explore the `API documentation` through `Swagger UI`:

![](https://goframe.org/markdown/e59aa12576f6d575b2abf0fb8ebbf19d.png)

## Upgrading the Framework

To update to the latest framework version, run this command in your project's root directory (where `go.mod` is located):

```bash
gf up -a
```

## Chapter Summary

In this chapter, you've learned how to:
- Install the GoFrame CLI tools
- Create a new project using the scaffold
- Run and test your application

Next, we'll explore the project startup process in detail.
