---
title: "Implicit and Explicit Init"
url: "https://goframe.org/en/docs/design/initialization"
markdown_url: "https://goframe.org/en/docs/design/initialization.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2026-12-18"
description: "Understand implicit vs explicit initialization during application startup and the standard GoFrame v2 initialization paradigm. Covers init() ordering caveats in Go 1.21+, appropriate lightweight blank-import registrations in main.go (packed resources, logic services, database/Redis drivers), and consolidating ordered, fallible business startup logic with proper error returns and defer cleanup inside internal/cmd Main.Func."
keywords: ["GoFrame", "GoFrame Framework", "Implicit Initialization", "Explicit Initialization", "init Function", "gcmd.Command", "gctx.GetInitCtx", "Blank Import", "internal/cmd", "internal/packed", "internal/logic", "Database Driver Registration", "Golang v1.21", "Startup Lifecycle", "Error Handling", "Engineering Conventions"]
---

# Implicit and Explicit Init

When an application starts up, it typically needs to run initialization steps such as registering database and cache drivers, loading configuration, setting up tracing exporters, verifying external dependencies, and launching `HTTP`/`gRPC` servers. In Go projects, startup logic generally falls into two patterns: **implicit initialization** and **explicit initialization**.

## 1. Implicit Initialization

:::warning
Important Note: Starting in `Go 1.21`, the language specification refined package initialization ordering rules. Complex logic that relies on implicit cross-package `init()` execution order can easily break. Therefore, **never run complex business initialization or external I/O inside `init()`**—always invoke complex startup routines explicitly.
:::

Implicit initialization executes inside a package's `init()` function automatically when the package is imported. Because `init()` accepts no arguments and returns no `error`, failures cannot be returned cleanly to callers and typically force a `panic` or immediate process exit. Hiding initialization behind `init()` also makes unit testing and root-cause debugging harder.

The package `init()` execution flow works as follows:

![Go package init execution flow](https://goframe.org/markdown/40b3b7c2b75dcb36be348c840ca0eb3e.png)

### Appropriate Uses of Implicit Initialization in `GoFrame v2`

In `GoFrame v2`, implicit initialization is intentionally scoped to **lightweight, side-effect-minimal registration tasks** with no external I/O—letting callers wire plugins cleanly through blank imports (`_ "pkg"`):

1. **Database driver registration** (e.g., `contrib/drivers/mysql/v2` calling `gdb.Register` inside `init()`):

```go
func init() {
	var (
		err         error
		driverObj   = New()
		driverNames = g.SliceStr{"mysql", "mariadb", "tidb"}
	)
	for _, driverName := range driverNames {
		if err = gdb.Register(driverName, driverObj); err != nil {
			panic(err)
		}
	}
}
```

2. **`Redis` adapter registration** (e.g., `contrib/nosql/redis/v2` calling `gredis.RegisterAdapterFunc` inside `init()`):

```go
func init() {
	gredis.RegisterAdapterFunc(func(config *gredis.Config) gredis.Adapter {
		return New(config)
	})
}
```

3. **Packed static assets and enum metadata registration** (`init()` functions generated under `internal/packed` by `gf pack` and `gf gen enums`, calling `gres.Add` and `gtag.SetGlobalEnums`).
4. **Binding `logic` implementations to `service` interfaces** (`init()` functions under `internal/logic/*` calling `service.RegisterXxx(New())`).

## 2. Explicit Initialization (Standard `GoFrame v2` Paradigm)

Explicit initialization invokes startup steps in a clear, deterministic sequence from the program entry point, propagating `context.Context` and returning standard Go `error` values on failure.

Standard `GoFrame v2` projects follow the **`main.go` thin entrypoint + `internal/cmd` explicit lifecycle** pattern:

### 1. `main.go`: Blank Imports for Registration + Launching the Main Command

`main.go` performs only lightweight blank imports (packed resources, `logic` implementations, database and `Redis` drivers) and starts the command lifecycle with `cmd.Main.Run(gctx.GetInitCtx())`:

```go title="main.go"
package main

import (
	_ "myproject/internal/packed"
	_ "myproject/internal/logic"

	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"
	_ "github.com/gogf/gf/contrib/nosql/redis/v2"

	"github.com/gogf/gf/v2/os/gctx"

	"myproject/internal/cmd"
)

func main() {
	cmd.Main.Run(gctx.GetInitCtx())
}
```

:::tip
`gctx.GetInitCtx()` (from `os/gctx`) extracts any `OpenTelemetry` trace context present in process environment variables as the root startup context. Whenever `cmd.Main.Func` returns a non-nil `error`, `gcmd.Command.Run` logs the error with its full stack trace and exits cleanly.
:::

### 2. `internal/cmd/cmd.go`: Deterministic Explicit Startup Sequence

All startup work involving ordering constraints, configuration loading, external network I/O, health checks, error propagation, or graceful cleanup (`defer shutdown`) is consolidated explicitly inside `Main.Func` in `internal/cmd`:

```go title="internal/cmd/cmd.go"
package cmd

import (
	"context"

	"github.com/gogf/gf/contrib/trace/otlpgrpc/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcmd"

	"myproject/internal/controller/hello"
)

var (
	Main = gcmd.Command{
		Name:  "main",
		Usage: "main",
		Brief: "start http server",
		Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
			// 1. Explicitly initialize OpenTelemetry OTLP exporter with graceful shutdown
			shutdown, err := otlpgrpc.Init("myproject", "127.0.0.1:4317", "")
			if err != nil {
				return err
			}
			defer shutdown(ctx)

			// 2. Explicitly verify critical external dependencies and return errors cleanly
			if err = g.DB().PingMaster(); err != nil {
				return err
			}

			// 3. Configure and start the HTTP server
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

Compared to burying startup logic in `init()` functions or ad-hoc global boot packages, consolidating explicit initialization in `internal/cmd` offers clear advantages:

- **Deterministic ordering**: Every initialization step runs top-to-bottom in explicit, readable order.
- **Standard error handling**: Every step returns `error` idiomatically instead of forcing `panic` or `os.Exit` inside `init()`.
- **Clean resource teardown**: Supports `defer` right inside `Main.Func` to flush telemetry exporters and close pools on exit.
- **Composable subcommands & testability**: Easily scales to cron workers or migration commands via `gcmd.Command.AddCommand`, reusing only the initialization steps each subcommand requires.

## 3. How to Choose

| Dimension | Implicit Init (`init()` + Blank Import) | Explicit Init (`internal/cmd` `Main.Func`) |
| --- | --- | --- |
| **Best Fit** | Driver/adapter registration, packed assets, enum metadata registration, `service` interface binding | Config loading, tracing/metric exporters, DB/MQ connectivity checks, workers & server startup |
| **Execution Order** | Determined by Go compiler import graph; must not rely on cross-package ordering | Explicitly orchestrated in code; 100% deterministic |
| **Error Handling** | Cannot return `error`; failures must `panic` | Idiomatic `return err` with full stack trace reporting |
| **Graceful Shutdown** | Cannot bind `defer` cleanup to process exit | Native `defer shutdown(ctx)` support |

In business applications, **aside from the framework's lightweight registration hooks, always prefer explicit initialization** centralized inside `internal/cmd` to keep startup transparent, maintainable, and easy to test.

## 4. Further Reading

- Standard project layout: [Project Directory Design](https://goframe.org/en/docs/design/project-structure)
- Command lifecycle and subcommands: [Command Management](https://goframe.org/en/docs/core/gcmd)
