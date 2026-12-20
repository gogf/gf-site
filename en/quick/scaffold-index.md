---
title: "Introduction"
url: "https://goframe.org/en/quick/scaffold-index"
markdown_url: "https://goframe.org/en/quick/scaffold-index.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to build standardized Go applications with the GoFrame project scaffold. This guide covers installing and verifying the gf CLI (including the Go 1.26.0 requirement for source builds), creating single-repo, mono-repo, interactive, or remote-template projects with gf init, exploring the project layout, running with gf run hot reload, viewing Swagger UI, and upgrading GoFrame."
keywords: ["GoFrame", "project scaffolding", "gf CLI", "CLI installation", "go install", "gf init", "gf run", "gf up", "single-repo", "mono-repo", "project structure", "OpenAPI", "Swagger", "hot reload", "Go 1.26"]
---

# Introduction

Starting from this chapter, we will walk through building a complete, real-world API project using the official `GoFrame` project scaffold.

:::warning
**Important Note:** `GoFrame` is an enterprise-grade, engineering-oriented development framework for `Go`—thoughtfully designed, easy to use, well documented, and backed by an active community. **Once you master GoFrame's workflow, you will never want to go back to manual boilerplate development.**

If you encounter any issues while following this quick start guide, feel free to leave a comment in the discussion section 💬. We will do our best to respond promptly 🌟🌟.
:::

## Installing the Framework Tools

The `gf` CLI tool streamlines daily development with convenient commands for project scaffolding, code generation, hot-reload execution, and framework/tool upgrades.

### Method 1: Source Code Installation

You can compile and install the binary from source using `go install`, which works universally across operating systems and architectures:

```bash
go install github.com/gogf/gf/cmd/gf/v2@latest
```

:::note Go Version Requirement
- Building the `v2.10.6` `gf` CLI from source requires **`Go 1.26.0` or higher** (`cmd/gf/go.mod` specifies `go 1.26.0`, which is newer than the `go 1.25.0` requirement in the core framework `go.mod`).
- If your local environment runs `Go 1.25.x` or earlier and disables automatic toolchain downloads via `GOTOOLCHAIN=local`, `go install` will fail to compile. Upgrade your local `Go` toolchain to `1.26.0+`, keep the default `GOTOOLCHAIN=auto`, or use the Pre-compiled Installation method below.
- Make sure `$(go env GOPATH)/bin` is added to your system `PATH` so you can invoke `gf` from any directory.
:::

### Method 2: Pre-compiled Installation

Pre-compiled binaries are published by the community on `GitHub Releases` for immediate use. Download page: [https://github.com/gogf/gf/releases](https://github.com/gogf/gf/releases)

#### `macOS`

```bash
wget -O gf "https://github.com/gogf/gf/releases/latest/download/gf_$(go env GOOS)_$(go env GOARCH)" && chmod +x gf && ./gf install -y && rm ./gf
```

Common issues and solutions:

- If `wget` is not installed, install it first with `brew install wget`.
- 🔥 If you use `zsh`, there may be a conflict with the default `gf` alias (`git fetch`). After installation (and running `gf` at least once), **restart your terminal** to apply the updated shell configuration.
- If your `Go` environment is not ready and lacks `GOOS` or `GOARCH`, please check our [Environment Setup Guide](https://goframe.org/en/docs/install-go).
- For any other installation issues, use **Method 1: Source Code Installation** above.

#### `Linux`

```bash
wget -O gf "https://github.com/gogf/gf/releases/latest/download/gf_$(go env GOOS)_$(go env GOARCH)" && chmod +x gf && ./gf install -y && rm ./gf
```

If `wget` is not installed:

- On `Ubuntu/Debian`: `apt-get install wget -y`
- On `CentOS/RedHat`: `yum install wget -y`

#### `Windows`

Download the matching binary from `GitHub Releases`, double-click it, and follow the terminal prompts to complete installation. If that fails, use **Method 1: Source Code Installation** above.

### Verifying the Installation

Run `gf -v`. If you see output similar to the following, the `gf` CLI is installed and ready to use 👍

```text
$ gf -v
v2.10.6
Welcome to GoFrame!
Env Detail:
  Go Version: go1.26.0 darwin/arm64
  GF Version(go.mod): cannot find go.mod
CLI Detail:
  Installed At: /Users/john/go/bin/gf
  Built Go Version: go1.26.0
  Built GF Version: v2.10.6
Others Detail:
  Docs: https://goframe.org
  Now : 2026-04-15T10:30:00+08:00
```

Under `CLI Detail`, `Built Go Version` and `Built GF Version` indicate the `Go` and `GoFrame` versions used to build the `gf` binary itself. Under `Env Detail`, `GF Version(go.mod)` automatically detects the `GoFrame` version declared in the current directory's `go.mod`.

:::info
Common Tip: 🔥 If you are using `zsh`, remember to **restart your terminal** after installation to avoid conflicts with the default `gf` (`git fetch`) alias.
:::

## Creating a Project Scaffold

Run the following command to create a new project named `demo` using the default single-repo scaffold (`template-single`):

```bash
gf init demo -u
```

This creates a `demo` folder in the current directory, and the `-u` flag automatically updates the project's `GoFrame` dependency to the latest release. `GoFrame` adopts a clean layered directory structure; for detailed explanations of every directory, see [Project Structure Guide](https://goframe.org/en/docs/design/project-structure).

The generated single-repo scaffold includes a ready-to-run `HTTP Web Server` template with the following layout:

```text
demo/
├── Makefile                    # Common development & build shortcut targets
├── README.MD
├── go.mod                      # Go Module and dependency declarations
├── go.sum
├── main.go                     # Application entry point
├── api/                        # External API definitions (request/response structs & contracts)
│   └── hello/
│       ├── hello.go
│       └── v1/
│           └── hello.go
├── hack/                       # Local CLI tool configuration & build scripts
│   ├── config.yaml
│   ├── hack-cli.mk
│   └── hack.mk
├── internal/                   # Private core application code (not importable externally)
│   ├── cmd/                    # CLI command bootstrap and server startup
│   │   └── cmd.go
│   ├── consts/                 # Project constants
│   ├── controller/             # API controller implementations
│   │   └── hello/
│   ├── dao/                    # Data Access Objects (generated by gf gen dao)
│   ├── model/                  # Data models (do / entity)
│   │   ├── do/
│   │   └── entity/
│   └── service/                # Business service interface definitions
├── manifest/                   # Configuration, deployment, Docker, i18n, and protobuf files
│   ├── config/
│   │   └── config.yaml
│   ├── deploy/                 # Kubernetes Kustomize deployment manifests
│   ├── docker/                 # Dockerfile and image build scripts
│   ├── i18n/                   # Internationalization resource files
│   └── protobuf/               # Protobuf schema definitions
├── resource/                   # Static assets and view templates
│   ├── public/
│   └── template/
└── utility/                    # Shared utility packages
```

The scaffold directory layout is designed for versatility across web services, CLI tools, and microservices. Once you understand the purpose of each directory, feel free to trim any folders your project does not need.

### More Initialization Options & Mono-Repo Mode

Beyond the basic `gf init demo -u` command, `gf init` supports an interactive wizard, Mono-Repo (`template-mono`) scaffolding, custom `Go Module` paths, and remote repository templates:

| Flag | Short | Description |
| --- | --- | --- |
| `--mono` | `-m` | Initialize a Mono-Repo project (`template-mono`) for multi-service / microservice architectures |
| `--monoApp` | `-a` | Initialize a new sub-application (`template-mono-app`) inside an existing Mono-Repo |
| `--update` | `-u` | Automatically upgrade `GoFrame` dependencies to the latest version after initialization |
| `--module` | `-g` | Specify a custom `Go Module` path in `go.mod` (defaults to the project name) |
| `--repo` | `-r` | Download a project template from a remote repository URL (supports subdirectories and `@version`) |
| `--select` | `-s` | Enable interactive version selection when using `-r` |
| `--interactive` | `-i` | Launch interactive remote template selection (running `gf init` with no arguments also starts an interactive wizard) |

Common examples:

```bash
# Run with no arguments to enter the interactive wizard (built-in/remote, single/mono, module path, upgrade)
gf init

# Create a single-repo project with a custom Go Module path
gf init demo -g "github.com/myorg/demo" -u

# Initialize a Mono-Repo project and add a sub-application
gf init my-mono -m
gf init app/my-svc -a

# Initialize from a remote repository or subdirectory, optionally selecting a version interactively
gf init -r github.com/gogf/examples/httpserver/jwt my-jwt
gf init -r github.com/gogf/template-single my-project -s
gf init -i
```

:::tip Mono-Repo Scaffold & Full CLI Reference
- If you want to manage multiple `HTTP API` services, backend microservices, and background jobs in a single repository, check out the [Mono-Repo Scaffold](https://goframe.org/en/quick/scaffold-mono) guide for `template-mono` and `template-mono-app`.
- For all flags and remote template capabilities, see [Project Initialization - init](https://goframe.org/en/docs/cli/init).
:::

## Running the Project Template

Switch into the project directory and start the server:

```bash
cd demo && gf run main.go
```

`gf run` provides hot-reloading during development (automatically recompiling and restarting on file changes). You can also use standard `go run main.go` if preferred.

You will see terminal output similar to the following:

```text
$ cd demo && gf run main.go
build: main.go
go build -o ./main  main.go
./main
build running pid: 76159
2026-04-15 10:35:12.058 [INFO] pid[76159]: http server started listening on [:8000]
2026-04-15 10:35:12.058 [INFO] {a01c3191691508185404e6627370bd00} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2026-04-15 10:35:12.058 [INFO] {a01c3191691508185404e6627370bd00} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |   ROUTE    |                        HANDLER                        |           MIDDLEWARE
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec |
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | GET    | /hello     | demo/internal/controller/hello.(*ControllerV1).Hello  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI   | HOOK_BEFORE_SERVE
----------|--------|------------|-------------------------------------------------------|----------------------------------
```

By default, the server listens on port `8000`, exposes the `OpenAPI` specification (`/api.json`) and `Swagger UI` (`/swagger/`), and dumps the complete registered route table to the terminal. The starter template includes a sample `GET /hello` endpoint.

Try accessing the sample endpoint: [http://127.0.0.1:8000/hello](http://127.0.0.1:8000/hello)

![](https://goframe.org/markdown/b5926140d8b840d44e15996bd019677a.png)

Explore the `Swagger UI` API documentation page: [http://127.0.0.1:8000/swagger/](http://127.0.0.1:8000/swagger/)

![](https://goframe.org/markdown/e59aa12576f6d575b2abf0fb8ebbf19d.png)

## Upgrading the Framework

At any time, you can upgrade both your project's `GoFrame` dependency and the `gf` CLI tool to the latest version by running the following command in the project root directory (where `go.mod` is located):

```bash
gf up -a
```

## Chapter Summary

In this chapter, you learned how to install and verify the `GoFrame CLI` tool, initialize single-repo or mono-repo scaffolds with `gf init`, and run your starter application with `gf run`.

In the next chapter, [Project Initialization](https://goframe.org/en/quick/scaffold-boost), we will walk through the scaffold source code to see how startup and route registration work. If you are building a multi-service repository, you can also jump to [Mono-Repo Scaffold](https://goframe.org/en/quick/scaffold-mono).
