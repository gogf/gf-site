---
title: "Project Initialization"
url: "https://goframe.org/en/quick/scaffold-boost"
markdown_url: "https://goframe.org/en/quick/scaffold-boost.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold"
published: "2024-11-24"
updated: "2026-12-18"
description: "Walk through the startup lifecycle of a GoFrame project using the latest single-repo scaffold source code. Learn how main.go delegates to internal/cmd, how group routing and standardized routes bind API contracts to controller implementations, and how the HTTP server runs, serves Swagger UI, and shuts down gracefully."
keywords: ["GoFrame", "project initialization", "application startup", "main.go", "internal/cmd", "bootstrap", "route registration", "HTTP Server", "group routing", "standardized routing", "route object", "ControllerV1", "OpenAPI", "Swagger UI", "graceful shutdown"]
---

# Project Initialization

If you are starting your first project and feel overwhelmed by the directory tree, do not worry—you can review our [Project Structure Guide🔥](https://goframe.org/en/docs/design/project-structure) to learn what each directory does. Next, using the default single-repo scaffold (`template-single`) as our example, we will walk through the actual source code to see how a project boots up and how the directories connect together (if you are building a multi-service repository, see [Mono-Repo Scaffold](https://goframe.org/en/quick/scaffold-mono)).

## `main.go`

Every `GoFrame` application starts from `main.go`, which delegates to the command defined in `internal/cmd` to bootstrap the service. In the default scaffold template, `main.go` invokes the `Run` method of the `Main` command object in `internal/cmd`.

All core business logic resides under `internal/`, a native `Go` package visibility feature that prevents external modules from importing internal packages—improving both encapsulation and architectural clarity.

:::tip
Core framework components require a `context.Context` parameter. Calling `gctx.GetInitCtx()` inherits distributed tracing context from a parent process if present; otherwise, it creates a new initialized tracing context for downstream calls.
:::

```go title="main.go"
package main

import (
	"github.com/gogf/gf/v2/os/gctx"

	"demo/internal/cmd"
)

func main() {
	cmd.Main.Run(gctx.GetInitCtx())
}
```

## Bootstrap Process

The `Main` command's `Run` method orchestrates application startup, providing a central place in `Func` for dynamic initialization. By default, the project template creates an `HTTP Server`, binds routes via a route group, and starts serving requests. Once started, the `HTTP Server` blocks to serve traffic while listening for OS signals asynchronously, performing a graceful shutdown before exiting when a termination signal arrives.

:::tip
`GoFrame`'s command-line manager uses a structured command design. For more details, see [Command Management](https://goframe.org/en/docs/core/gcmd).
:::

```go title="internal/cmd/cmd.go"
package cmd

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"

	"demo/internal/controller/hello"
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
				group.Bind(
					hello.NewV1(),
				)
			})
			s.Run()
			return nil
		},
	}
)
```

## Route Registration

The template registers routes using `Group` (group routing). `GoFrame`'s `HTTP Server` **supports multiple route registration styles**, with group routing being the most common and readable:

```go
s := g.Server()
s.Group("/", func(group *ghttp.RouterGroup) {
	group.Middleware(ghttp.MiddlewareHandlerResponse)
	group.Bind(
		hello.NewV1(),
	)
})
```

- Inside the route group callback, `Middleware` attaches the built-in `ghttp.MiddlewareHandlerResponse` middleware to standardize JSON response wrapping and error handling.
- Next, `Bind` binds the controller returned by `hello.NewV1()`, automatically registering all exported handler methods on that object. The scaffold supports API versioning out of the box, organizing controllers under `v1` by default and instantiating them via `NewV1()`.

:::tip
For comprehensive HTTP routing documentation, see [Router Guide🔥](https://goframe.org/en/docs/web/router).
:::

## Route Objects

### Creating Route Objects

The route object is returned by `hello.NewV1()`, defined in `internal/controller/hello/hello_new.go`:

```go title="internal/controller/hello/hello_new.go"
// =================================================================================
// Code generated and maintained by GoFrame CLI tool. DO NOT EDIT.
// =================================================================================

package hello

import (
	"demo/api/hello"
)

type ControllerV1 struct{}

func NewV1() hello.IHelloV1 {
	return &ControllerV1{}
}
```

Notice that `NewV1` returns the `hello.IHelloV1` interface rather than the concrete `*ControllerV1` struct. That interface is defined in `api/hello/hello.go`:

```go title="api/hello/hello.go"
// =================================================================================
// Code generated and maintained by GoFrame CLI tool. DO NOT EDIT.
// =================================================================================

package hello

import (
	"context"

	"demo/api/hello/v1"
)

type IHelloV1 interface {
	Hello(ctx context.Context, req *v1.HelloReq) (res *v1.HelloRes, err error)
}
```

Why return the `hello.IHelloV1` interface instead of `*ControllerV1` directly?

Imagine defining dozens of endpoints under `api/` while accidentally forgetting to implement one or two in the controller. Without an interface contract, those missing handlers might only surface at runtime. By returning `hello.IHelloV1`, any missing or mismatched method is caught immediately at **compile time** and highlighted by modern IDEs.

:::tip
- Using an interface contract is optional rather than mandatory, but it is recommended by the scaffold for stricter maintainability.
- Most of these contract and constructor files (`api/hello/hello.go`, `hello_new.go`, etc.) are generated automatically from `api/` definitions via `gf gen ctrl`.
:::

### Handler Definitions

The handler implementation is located in `internal/controller/hello/hello_v1_hello.go`:

```go title="internal/controller/hello/hello_v1_hello.go"
package hello

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"

	"demo/api/hello/v1"
)

func (c *ControllerV1) Hello(ctx context.Context, req *v1.HelloReq) (res *v1.HelloRes, err error) {
	g.RequestFromCtx(ctx).Response.Writeln("Hello World!")
	return
}
```

The route path, HTTP method, and API metadata for `Hello` are declared on the `HelloReq` input struct in `api/hello/v1/hello.go`:

```go title="api/hello/v1/hello.go"
package v1

import (
	"github.com/gogf/gf/v2/frame/g"
)

type HelloReq struct {
	g.Meta `path:"/hello" tags:"Hello" method:"get" summary:"You first hello api"`
}
type HelloRes struct {
	g.Meta `mime:"text/html" example:"string"`
}
```

:::tip
Combining response middleware with typed `Req/Res` structs carrying route metadata is known in `GoFrame` as **Standardized Routing**.
Learn more in [Standard Router Guide](https://goframe.org/en/docs/web/router-registering-strict-router).
:::

## Running the Service

### Blocking Execution

Calling `s.Run()` starts the `HTTP Server`, which then blocks to handle incoming client requests while listening for OS signals for graceful reloads or shutdowns.

Running `gf run main.go` (or `go run main.go`) produces terminal output similar to:

```text
$ gf run main.go
build: main.go
go build -o ./main  main.go
./main
build running pid: 27058
2026-04-15 10:30:00.884 [INFO] pid[27058]: http server started listening on [:8000]
2026-04-15 10:30:00.884 [INFO] {a01c3191691508185404e6627370bd00} swagger ui is serving at address: http://127.0.0.1:8000/swagger/
2026-04-15 10:30:00.884 [INFO] {a01c3191691508185404e6627370bd00} openapi specification is serving at address: http://127.0.0.1:8000/api.json

  ADDRESS | METHOD |   ROUTE    |                        HANDLER                        |           MIDDLEWARE
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /api.json  | github.com/gogf/gf/v2/net/ghttp.(*Server).openapiSpec |
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | GET    | /hello     | demo/internal/controller/hello.(*ControllerV1).Hello  | ghttp.MiddlewareHandlerResponse
----------|--------|------------|-------------------------------------------------------|----------------------------------
  :8000   | ALL    | /swagger/* | github.com/gogf/gf/v2/net/ghttp.(*Server).swaggerUI   | HOOK_BEFORE_SERVE
----------|--------|------------|-------------------------------------------------------|----------------------------------
```

As shown above, both the `OpenAPI` specification (`/api.json`) and `Swagger UI` (`/swagger/`) are enabled out of the box.

### Viewing the Result

Visit [http://127.0.0.1:8000/hello](http://127.0.0.1:8000/hello) in your browser to see the endpoint response:

![demo hello world](https://goframe.org/en/assets/images/QQ_1731657717720-15765c9e41d8b5341b12c1a4e2712140.png)

Visit [http://127.0.0.1:8000/swagger/](http://127.0.0.1:8000/swagger/) to explore the auto-generated `Swagger UI`:

![demo swagger ui](https://goframe.org/en/assets/images/QQ_1731657799765-cc1bb004c10359cf16bdb5898621f8f4.png)

## Chapter Summary

In this chapter, you walked through the latest scaffold source code to understand application bootstrapping, standardized route registration, and interface-backed controller contracts. Many additional details are available in the dedicated component manuals.

In the next chapter, we will build a complete `CRUD` API on top of this scaffold to create, read, update, and delete database records.
