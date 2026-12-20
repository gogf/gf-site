---
title: "Step6 - Configuration and Routing"
url: "https://goframe.org/en/quick/scaffold-api-config-and-route"
markdown_url: "https://goframe.org/en/quick/scaffold-api-config-and-route.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Project Scaffold"
category: "Project Scaffold / 接口开发"
published: "2024-11-24"
updated: "2026-12-18"
description: "Import the MySQL database driver in main.go, configure hack/config.yaml and manifest/config/config.yaml, and register the new user controller via group.Bind in internal/cmd/cmd.go. Also explains that modern GoFrame scaffolds omit internal/packed by default and only require importing it on demand after using gf pack or gf build."
keywords: ["GoFrame", "GoFrame framework", "database driver", "MySQL driver", "main.go", "route registration", "group.Bind", "manifest/config/config.yaml", "hack/config.yaml", "resource packing", "gf pack", "server config", "logger config", "ORM config", "CRUD"]
---

# Step6 - Configuration and Routing

## Import the Database Driver

`GoFrame`'s database component follows an interface-driven design that decouples the ORM interface from driver implementations for better abstraction and extensibility. Since this tutorial uses `MySQL`, add a blank import for `_ "github.com/gogf/gf/contrib/drivers/mysql/v2"` in `main.go`:

Sample source code: [https://github.com/gogf/quick-demo/blob/main/main.go](https://github.com/gogf/quick-demo/blob/main/main.go)

```go title="main.go"
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"github.com/gogf/gf/v2/os/gctx"

	"demo/internal/cmd"
)

func main() {
	cmd.Main.Run(gctx.GetInitCtx())
}
```

After adding the import, run `go mod tidy` in the project root to download the driver module. You only need to import the database driver once in your project. For all supported database drivers and details, see [Database ORM🔥](https://goframe.org/en/docs/core/gdb).

If you attempt database operations without importing the driver, the ORM component will report the following error:

```text
cannot find database driver for specified database type "mysql", did you misspell type name "mysql" or forget importing the database driver? possible reference: https://github.com/gogf/gf/tree/master/contrib/drivers
```

:::tip About the `internal/packed` Resource Directory
Recent `GoFrame` project scaffolds no longer create the `internal/packed` directory or include `_ "demo/internal/packed"` in `main.go` by default (copying that legacy import line into a newly initialized project will cause a compilation error because the package does not exist).

If you later use `GoFrame`'s resource management feature—running `gf pack` or `gf build` with resource packing enabled to embed static assets, templates, or configuration files as Go code under `internal/packed/`—simply add `_ "demo/internal/packed"` to `main.go` on demand so the packed resources register at startup. See [Resource Management](https://goframe.org/en/docs/core/gres) and [Resource Packing - pack](https://goframe.org/en/docs/cli/pack) for details.
:::

## Add Database Configuration

The scaffold project template includes two primary configuration files:

### CLI Tool Configuration `hack/config.yaml`

Introduced in earlier steps, this file is used solely during local development and is automatically read by `gf` CLI commands (such as `gf gen dao`).

Sample source code: [https://github.com/gogf/quick-demo/blob/main/hack/config.yaml](https://github.com/gogf/quick-demo/blob/main/hack/config.yaml)

### Business Configuration `manifest/config/config.yaml`

This file holds runtime component settings and business configuration maintained by developers and loaded automatically at application startup. The default scaffold provides the following configuration:

```yaml title="manifest/config/config.yaml"
# https://goframe.org/docs/web/server-config-file-template
server:
  address:     ":8000"
  openapiPath: "/api.json"
  swaggerPath: "/swagger"

# https://goframe.org/docs/core/glog-config
logger:
  level : "all"
  stdout: true

# https://goframe.org/docs/core/gdb-config-file
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
```

Three core component sections are configured out of the box:

- `server`: `Web Server` configuration, listening on `:8000` with `OpenAPI` and `Swagger UI` enabled.
- `logger`: Default logging configuration, printing all log levels to standard output.
- `database`: Database connection template that should be updated to match your actual database environment.

Comments above each section link directly to the corresponding reference docs. Update `database.default.link` to your working database DSN; for all database configuration options, see [ORM Configuration - File](https://goframe.org/en/docs/core/gdb-config-file) (in a Mono-Repo, each sub-application maintains its own `hack/config.yaml` and `manifest/config/config.yaml`—see [Mono-Repo Scaffold](https://goframe.org/en/quick/scaffold-mono)).

Sample source code: [https://github.com/gogf/quick-demo/blob/main/manifest/config/config.yaml](https://github.com/gogf/quick-demo/blob/main/manifest/config/config.yaml)

## Add Route Registration

Registering our new `user` controller takes just two lines in `internal/cmd/cmd.go`: import `demo/internal/controller/user` and add `user.NewV1()` inside `group.Bind`:

```go title="internal/cmd/cmd.go"
package cmd

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"

	"demo/internal/controller/hello"
	"demo/internal/controller/user"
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
					user.NewV1(),
				)
			})
			s.Run()
			return nil
		},
	}
)
```

Sample source code: [https://github.com/gogf/quick-demo/blob/main/internal/cmd/cmd.go](https://github.com/gogf/quick-demo/blob/main/internal/cmd/cmd.go)

Our API implementation is now complete. Next, we will launch the server and test every endpoint.

## Learning Summary

When working with databases, import the matching community driver package once in `main.go` and configure the runtime connection string in `manifest/config/config.yaml`.

Route registration is equally straightforward: pass your controller instance into `group.Bind`.

You have now built a complete `CRUD` API 👏👏 by following four clean steps:

- Designing the database table
- Defining the `api` contract
- Implementing controller business logic
- Wiring the driver, configuration, and routes

In the final step, let's start the server and test all endpoints.
