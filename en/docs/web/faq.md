---
title: "FAQ"
url: "https://goframe.org/en/docs/web/faq"
markdown_url: "https://goframe.org/en/docs/web/faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server"
published: "2024-11-24"
updated: "2026-12-18"
description: "Explains why GoFrame HTTP servers frequently encounter context canceled errors and how to handle them properly. Covers Go net/http request cancellation semantics, demonstrates scoped usage of r.GetNeverDoneCtx or gctx.NeverDone for async tasks and registering the built-in ghttp.MiddlewareNeverDoneCtx middleware, and warns about resource exhaustion risks when ignoring cancellations globally."
keywords: ["GoFrame", "GoFrame Framework", "FAQ", "Common Questions", "context canceled", "context cancel", "ghttp", "HTTP Server", "Client Cancellation", "MiddlewareNeverDoneCtx", "GetNeverDoneCtx", "gctx.NeverDone", "Async Task", "Middleware", "Resource Exhaustion"]
---

# FAQ

## Frequent `context canceled` Errors on the Server Side

When a **client actively cancels a request** (for example, closing a browser tab, aborting a frontend request, or hitting a client-side timeout), downstream server operations bound to the request `Context` (such as database queries or RPC calls) may return a `context canceled` error. This is expected behavior by design in Go's standard `net/http` `Server`: once the client no longer needs the response, propagating cancellation stops unnecessary server work and frees resources promptly.

If specific business logic must continue executing even after the client disconnects, choose one of the two recommended approaches below based on scope.

### Option 1: Scoped Usage for Async/Background Work (Recommended)

When only a background or asynchronous task needs to outlive the HTTP request, call `r.GetNeverDoneCtx()` (or `gctx.NeverDone(ctx)` in strict-route handlers) locally. This shields only the background work while preserving normal cancellation behavior for the synchronous request flow:

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/async", func(r *ghttp.Request) {
		// Create a context that ignores cancellation while preserving tracing and custom values
		asyncCtx := r.GetNeverDoneCtx()
		go func(ctx context.Context) {
			time.Sleep(3 * time.Second)
			g.Log().Info(ctx, "background task completed")
		}(asyncCtx)
		r.Response.Writeln("accepted")
	})
	s.SetPort(8000)
	s.Run()
}
```

In strict-route controllers (`func(ctx context.Context, req *Req) (res *Res, err error)`), use `gctx.NeverDone(ctx)` directly:

```go
asyncCtx := gctx.NeverDone(ctx)
go func(ctx context.Context) {
	// This ctx will not be canceled even after the HTTP request finishes or disconnects
	g.Log().Info(ctx, "async job done")
}(asyncCtx)
```

### Option 2: Register Built-in `ghttp.MiddlewareNeverDoneCtx`

If specific routes (or an entire service) truly need to ignore client cancellation throughout handler execution, register the built-in `ghttp.MiddlewareNeverDoneCtx` middleware directly rather than copying its internal source code:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// Prefer scoping to a specific route group rather than applying globally
	s.Group("/task", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareNeverDoneCtx)
		group.POST("/submit", func(r *ghttp.Request) {
			// r.Context() inside this group is replaced with NeverDoneCtx
			r.Response.Writeln("ok")
		})
	})
	// If genuinely needed globally, you can use: s.Use(ghttp.MiddlewareNeverDoneCtx)
	s.SetPort(8000)
	s.Run()
}
```

Internally, `ghttp.MiddlewareNeverDoneCtx` calls `r.SetCtx(r.GetNeverDoneCtx())` before `r.Middleware.Next()`. For a complete overview of built-in middlewares, see [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin).

:::warning
**Use global `s.Use(ghttp.MiddlewareNeverDoneCtx)` with caution**: Ignoring client disconnects globally allows slow SQL queries, downstream RPC calls, and heavy computations to keep running after clients time out or retry. Under high concurrency or slow-request pileups, this can continuously consume CPU, memory, and database connection pool capacity and lead to cascading overload. Prefer scoped `r.GetNeverDoneCtx()` / `gctx.NeverDone(ctx)` for async work or limit `ghttp.MiddlewareNeverDoneCtx` to targeted route groups.
:::
