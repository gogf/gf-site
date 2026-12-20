---
title: "1.4 Environment Preparation"
url: "https://goframe.org/en/course/starbook/about-environment"
markdown_url: "https://goframe.org/en/course/starbook/about-environment.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Tutorials"
category: "Tutorials / starbook / 第一章-基础信息"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to environment preparation for the StarBook project using GoFrame v2.10.6, which requires Go 1.25.0 or higher. Covers officially supported databases including MySQL, MariaDB, TiDB, GaussDB, and OceanBase, API testing tools, GF CLI installation and upgrades, interactive wizard and remote template initialization with gf init, project directory structure, and how this tutorial simplifies the service interface injection layer."
keywords: ["GoFrame", "GoFrame Framework", "Go 1.25", "Go Language", "MySQL", "MariaDB", "TiDB", "GaussDB", "OceanBase", "Database", "API Testing", "Postman", "Project Initialization", "gf init", "Remote Template", "Project Directory", "GF CLI", "gf up", "Service Layer", "IDEA Plugin"]
---

# 1.4 Environment Preparation

## Basic Environment
---
### Go Environment
`GoFrame` is a web backend framework based on the `Go` language. First, we need a `Go` development environment to proceed with further learning. `GoFrame v2.10.6` (which declares `go 1.25.0` in `go.mod`) requires **`Go 1.25.0`** or higher. Running `go install github.com/gogf/gf/cmd/gf/v2@latest` or `gf up` on `Go 1.20`–`1.24` will fail directly because the minimum Go version requirement is not met.

```bash
$ go version
go version go1.25.0 windows/amd64
```

### Database
During software usage, significant amounts of data are generated and eventually need to be stored in a database. You need to prepare a database; this book uses `MySQL` as an example, with the sample project database named `star`.

Besides `MySQL`, `GoFrame` officially supports `MariaDB`, `TiDB`, `GaussDB`, `OceanBase`, `PostgreSQL`, `SQL Server`, `SQLite`, `Oracle`, `ClickHouse`, and `DM`. Simply adjusting the configuration and importing the corresponding official database driver is sufficient, which will be explained in detail when used.

### API Testing Tools
After developing APIs, I use the `curl` command to verify whether the endpoints behave as expected. However, command-line testing can be inconvenient, so it is recommended to prepare an API testing tool to convert `curl` commands into tests within the tool. Popular testing tools like `Postman`, `Apifox`, and `Apipost` offer similar functionality, allowing you to choose based on personal preference.

## Install GF CLI Tool
---
The `GoFrame` framework offers powerful development assistance tools, which are an essential part of the framework. These tools help with project creation, code generation, running projects, and more. You can install the latest version of `GF CLI` with the following command:

```bash
$ go install github.com/gogf/gf/cmd/gf/v2@latest
```

After installation, run the following command to verify it succeeded:

```bash
$ gf version
v2.10.6
Welcome to GoFrame!
Env Detail:
  Go Version: go1.25.0 windows/amd64
  GF Version(go.mod): cannot find go.mod
...
```

:::tip
The recommended development environment for this book is `Go 1.25.0+` and `GoFrame v2.10.6`. Both `Go` and `GoFrame` maintain strong backward compatibility, but make sure your local `Go` toolchain is at least `1.25.0`; otherwise, installing the latest `GF CLI` or running `gf up` to upgrade framework dependencies will fail with a Go version mismatch error.
:::

### Unable to Access GitHub
Due to network conditions in some regions, accessing `GitHub` might fail. You can configure a usable `GitHub` mirror or proxy tool to resolve this issue.

## Project Initialization
---
Once the environment is ready, we can officially initialize the project. Navigate to the directory where you want to store your program and run the following command:

```bash
$ gf init star
initializing...
initialization done!
you can now run "cd star && gf run main.go" to start your journey, enjoy!
```

`star` is the project name, representing StarBook, though you can choose any name you prefer.

:::tip
Since `GoFrame v2.9.7+`, `gf init` supports an interactive wizard and remote template initialization. Useful advanced flags include:

- **Interactive Wizard (`-i`)**: Run `gf init -i` (or simply `gf init` without a project name) to interactively select between built-in templates (`template-single`, `template-mono`) or a custom remote template.
- **Remote Templates (`-r` / `-s`)**: Specify a remote template repository URL with `-r` (for example, `gf init -r github.com/gogf/template-single star`), and combine with `-s` to interactively choose a version tag.
- **Custom Module & Auto-Upgrade (`-g` / `-u`)**: Specify a custom `go.mod` module path with `-g` (for example, `gf init star -g "github.com/myorg/star"`), and add `-u` to automatically upgrade to the latest `GoFrame` version after initialization.
:::

Next, enter the directory and run the project:

```bash
$ cd star && gf run main.go
build: .\main.go
go build -o .\main.exe  .\main.go
.\main.exe 
build running pid: 13628
2024-11-06 16:45:46.015 [INFO] pid[13628]: http server started listening on [:8000]
2024-11-06 16:45:46.015 [INFO] {4c9b7c33a654051860769a5fdef82a84} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2024-11-06 16:45:46.015 [INFO] {4c9b7c33a654051860769a5fdef82a84} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |   ROUTE    |                        HANDLER                        |           MIDDLEWARE
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec |
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | GET    | /hello     | star/internal/controller/hello.(*ControllerV1).Hello  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI   | HOOK_BEFORE_SERVE
----------|--------|------------|-------------------------------------------------------|----------------------------------
```

Because this demonstration runs on `Windows`, a `main.exe` binary is generated. If you are on `macOS/Linux`, a `main` binary is generated instead.

Then open [http://127.0.0.1:8000/hello](http://127.0.0.1:8000/hello) in your browser or access it using an API testing tool. Seeing `Hello, GoFrame!` indicates that you have successfully launched a `GoFrame` project. Congratulations on taking the first step!

> If you use `IntelliJ IDEA` or `GoLand`, you can install the [GoFrame Helper](https://plugins.jetbrains.com/plugin/23324-goframe-helper) plugin for enhanced code suggestions and auto-completion.

### Upgrade Project
The default initialized `GoFrame` version may not be the latest; you can upgrade inside the project directory using the `up` command (upgrading to `v2.10.6` requires `Go >= 1.25.0`):

```bash
$ gf up
```

## Project Directory Structure
---
After initializing the project, let's review the project's directory structure:

| Directory/File Name                                       | Type       | Description                                                                   |
| -------------------------------------------------------- | --------- | ---------------------------------------------------------------------------- |
| `api`                                                    | API       | Definition of input/output data structures for providing external services. For version management, it is typically organized as `api/xxx/v1...`. |
| `hack`                                                   | Tools     | Directory for project development tools and scripts, such as CLI tool configurations and shell/bat scripts. |
| `internal`                                               | Logic     | Directory for internal business logic, hidden from external packages using Go's `internal` package convention. |
| &nbsp;&nbsp;&nbsp;&nbsp;`cmd`                            | Commands  | Command-line management directory capable of managing multiple CLI entry points. |
| &nbsp;&nbsp;&nbsp;&nbsp;`consts`                         | Constants | Directory for all project constants. |
| &nbsp;&nbsp;&nbsp;&nbsp;`controller`                     | Controller | Layer for receiving and parsing user input parameters; the entry/interface layer. |
| &nbsp;&nbsp;&nbsp;&nbsp;`dao`                            | Data Access | Data Access Objects, an abstraction layer for interacting with the underlying database containing basic CRUD methods. |
| &nbsp;&nbsp;&nbsp;&nbsp;`logic`                          | Logic     | Management and encapsulation of business logic, typically the core part of the project. |
| &nbsp;&nbsp;&nbsp;&nbsp;`model`                          | Model     | Data structure management module for data entities and input/output data structure definitions. |
| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`do`     | Domain Objects | Models for converting between business models and table records in DAO operations. Maintained by CLI tools; do not edit manually. |
| &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`entity` | Entity    | Data models with a one-to-one mapping to database tables. Maintained by CLI tools; do not edit manually. |
| &nbsp;&nbsp;&nbsp;&nbsp;`service`                        | Service   | Interface definition layer for business module decoupling. Concrete implementations are injected from `logic`. |
| `manifest`                                               | Manifest  | Includes files for compiling, deploying, running, and configuring the application: |
| &nbsp;&nbsp;&nbsp;&nbsp;`config`                         | Config    | Directory for storing configuration files. |
| &nbsp;&nbsp;&nbsp;&nbsp;`docker`                         | Docker    | Files related to Docker images, such as Dockerfiles and build scripts. |
| &nbsp;&nbsp;&nbsp;&nbsp;`deploy`                         | Deploy    | Deployment-related files, including default Kubernetes YAML templates managed by kustomize. |
| &nbsp;&nbsp;&nbsp;&nbsp;`protobuf`                       | Protobuf  | Protobuf protocol definition files used for gRPC, compiled into Go files under the `api` directory. |
| `resource`                                               | Resource  | Static resource files, which can be embedded into release binaries via resource packing or image builds. |
| `go.mod`                                                 | Dependency Management | Dependency descriptor file managed by Go Modules. |
| `main.go`                                                | Entry File | Program entry file. |

It may seem overwhelming at first, but don't worry—the key directories will be introduced step by step.

:::note About Omitting the `service` Interface Injection Layer in This Book
In the official `GoFrame` standard scaffolding and medium-to-large engineering conventions, it is recommended to run `gf gen service` to generate the `internal/service` interface layer, register concrete implementations inside `internal/logic` via `init()` (triggered by blank-importing `_ "star/internal/logic"` in `main.go`), and have `Controller` invoke `service` interfaces for full module decoupling. See [Module Specification - gen service](https://goframe.org/en/docs/cli/gen-service) for details.

To keep the learning curve gentle and make the call chain more direct for beginners, **this tutorial intentionally omits `gf gen service` and the `internal/service` injection layer**, instantiating and calling `Logic` structs directly from `Controller`. Once you are comfortable with this tutorial, you can adopt the standard `service` interface injection pattern in production projects.
:::

Now let's delete all initial sample files to start from a clean slate. Press `CTRL+C` to stop the running project and delete all files in the following directories:

```text
api/*
internal/controller/*
```

Edit the `cmd` file to remove unnecessary code:

*internal/cmd/cmd.go*
```go
package cmd

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"
)

var (
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "start http server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			s := g.Server()
			s.Group("/", func(group *ghttp.RouterGroup) {
				group.Middleware(ghttp.MiddlewareHandlerResponse)
			})
			s.Run()
			return nil
		},
	}
)
```
