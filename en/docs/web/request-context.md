---
title: "Request - Context"
url: "https://goframe.org/en/docs/web/request-context"
markdown_url: "https://goframe.org/en/docs/web/request-context.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to use the Context object on ghttp.Request in GoFrame, covering Context, GetCtx, SetCtx, GetCtxVar, SetCtxVar, GetNeverDoneCtx and ghttp.MiddlewareNeverDoneCtx for safely propagating context into async goroutines, and ghttp.RequestFromCtx / g.RequestFromCtx for retrieving *ghttp.Request in strict routing controllers or business logic."
keywords: ["GoFrame", "GoFrame framework", "request context", "Context object", "context variable", "GetCtx", "SetCtx", "GetCtxVar", "SetCtxVar", "GetNeverDoneCtx", "MiddlewareNeverDoneCtx", "RequestFromCtx", "g.RequestFromCtx", "async goroutine", "middleware", "context.Context"]
---

# Request - Context

## Introduction

During an `HTTP` request lifecycle, middleware, controllers, and downstream business modules frequently need to share contextual data (such as trace IDs, authenticated user info, or request metadata). In `GoFrame`, we recommend using the standard library `context.Context` interface to propagate shared context variables across request handlers and dependent modules, which is also the official `Go` best practice.

`ghttp` provides a complete set of methods for reading, setting, preserving, and reverse-looking up the request context:

```go
func RequestFromCtx(ctx context.Context) *Request
func (r *Request) Context() context.Context
func (r *Request) GetCtx() context.Context
func (r *Request) GetNeverDoneCtx() context.Context
func (r *Request) SetCtx(ctx context.Context)
func (r *Request) GetCtxVar(key any, def ...any) *gvar.Var
func (r *Request) SetCtxVar(key any, value any)
```

The framework also provides a shortcut function and a built-in middleware:

```go
// Shortcut provided by package frame/g, internally calling ghttp.RequestFromCtx(ctx)
func RequestFromCtx(ctx context.Context) *ghttp.Request

// Built-in middleware in package net/ghttp that replaces the request context with a never-done context
func MiddlewareNeverDoneCtx(r *Request)
```

### Method Descriptions

| Method / Function | Description |
| --- | --- |
| `r.Context()` / `r.GetCtx()` | Returns the current request's `context.Context` (`GetCtx` is an alias for `Context`). It overrides `http.Request.Context()` and automatically injects the current `*ghttp.Request` into the context on first access. |
| `r.SetCtx(ctx)` | Replaces the current request's `context.Context`, commonly used in middleware to integrate third-party tracing or custom context wrappers. |
| `r.GetCtxVar(key, def...)` | Retrieves a context value wrapped as `*gvar.Var`. If the key does not exist or its value is `nil`, returns `gvar.New(def[0])` when `def` is provided. |
| `r.SetCtxVar(key, value)` | Stores a key-value pair in the current request context via `context.WithValue` and updates the underlying `Request`. |
| `r.GetNeverDoneCtx()` | Creates and returns a never-done `context.Context` derived from the request context (via `gctx.NeverDone(r.Context())`). It preserves all context values (such as trace IDs and custom variables) while ignoring cancellation signals when the `HTTP` request completes or the client disconnects—ideal for spawning async goroutines. |
| `ghttp.MiddlewareNeverDoneCtx` | Built-in middleware that executes `r.SetCtx(r.GetNeverDoneCtx())` before calling `r.Middleware.Next()`, ensuring the entire route chain runs with a never-done context. |
| `ghttp.RequestFromCtx(ctx)` / `g.RequestFromCtx(ctx)` | Retrieves the `*ghttp.Request` associated with `ctx`. Returns `nil` if `ctx` did not originate from a `ghttp` request (e.g., cron jobs or unit tests). |

## Usage Examples

### Example 1, `SetCtxVar` and `GetCtxVar`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

const (
	TraceIdName = "trace-id"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(func(r *ghttp.Request) {
			r.SetCtxVar(TraceIdName, "HBm876TFCde435Tgf")
			r.Middleware.Next()
		})
		group.ALL("/", func(r *ghttp.Request) {
			r.Response.Write(r.GetCtxVar(TraceIdName))
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

As shown above, `SetCtxVar` and `GetCtxVar` store and retrieve custom context variables scoped to the current request without polluting business request parameters.

After running the server, visit `http://127.0.0.1:8199/`, and the page outputs:

```text
HBm876TFCde435Tgf
```

### Example 2, `SetCtx`

`SetCtx` is commonly used in middleware to integrate third-party libraries such as distributed tracing components or custom `context.Context` wrappers.

For simplicity, here is the previous example rewritten with `SetCtx`:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

const (
	TraceIdName = "trace-id"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(func(r *ghttp.Request) {
			ctx := context.WithValue(r.Context(), TraceIdName, "HBm876TFCde435Tgf")
			r.SetCtx(ctx)
			r.Middleware.Next()
		})
		group.ALL("/", func(r *ghttp.Request) {
			r.Response.Write(r.Context().Value(TraceIdName))
			// Alternatively, you can use:
			// r.Response.Write(r.GetCtxVar(TraceIdName))
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After running the server, visit `http://127.0.0.1:8199/`, and the page outputs:

```text
HBm876TFCde435Tgf
```

### Example 3, `GetNeverDoneCtx` and `MiddlewareNeverDoneCtx`

When spawning an asynchronous goroutine inside an `HTTP` handler for background tasks (such as async logging, notifications, or deferred database writes), passing `r.Context()` directly causes the goroutine's context to be cancelled as soon as the `HTTP` response finishes, leading to `context canceled` failures in downstream DB or `HTTP` calls.

Use `r.GetNeverDoneCtx()` (or attach `ghttp.MiddlewareNeverDoneCtx` to a router group) to obtain a context that is not cancelled when the `HTTP` request finishes:

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()

	// Approach 1: obtain NeverDoneCtx on demand in a single handler for an async goroutine
	s.BindHandler("/async", func(r *ghttp.Request) {
		neverDoneCtx := r.GetNeverDoneCtx()
		go func() {
			time.Sleep(2 * time.Second)
			// Even after the HTTP response returns, neverDoneCtx is not cancelled and retains trace IDs and context values
			g.Log().Info(neverDoneCtx, "async task finished, err:", neverDoneCtx.Err())
		}()
		r.Response.Write("accepted")
	})

	// Approach 2: enable NeverDoneCtx for an entire router group via built-in middleware
	s.Group("/never-done", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareNeverDoneCtx)
		group.GET("/task", func(r *ghttp.Request) {
			ctx := r.Context()
			go func() {
				time.Sleep(2 * time.Second)
				g.Log().Info(ctx, "middleware never-done task finished, err:", ctx.Err())
			}()
			r.Response.Write("accepted")
		})
	})

	s.SetPort(8199)
	s.Run()
}
```

:::warning
Using `GetNeverDoneCtx()` or `MiddlewareNeverDoneCtx` ignores client disconnect and request completion cancellation signals. For background tasks that might block for a long time, wrap `neverDoneCtx` with `context.WithTimeout` to set an explicit timeout and prevent goroutine leaks.
:::

### Example 4, Retrieving `Request` with `RequestFromCtx`

In strict-routing controller methods (`func(ctx context.Context, req *Req) (res *Res, err error)`) or downstream service layers, only `ctx context.Context` is passed as a parameter. Whenever you need access to the current `*ghttp.Request` (for example, to read the client IP, headers, `Cookie`, `Session`, or manipulate `Response`), call `g.RequestFromCtx(ctx)` or `ghttp.RequestFromCtx(ctx)`:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
	g.Meta `path:"/hello" method:"get"`
	Name   string `d:"GoFrame"`
}

type HelloRes struct {
	Message  string `json:"message"`
	ClientIp string `json:"clientIp"`
}

type Controller struct{}

func (Controller) Hello(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	var clientIp string
	// Equivalent to ghttp.RequestFromCtx(ctx)
	if r := g.RequestFromCtx(ctx); r != nil {
		clientIp = r.GetClientIp()
	}
	return &HelloRes{
		Message:  "Hello, " + req.Name,
		ClientIp: clientIp,
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(&Controller{})
	})
	s.SetPort(8199)
	s.Run()
}
```

:::tip
In non-`HTTP` contexts (such as CLI commands, scheduled jobs, or direct service unit tests), `g.RequestFromCtx(ctx)` may return `nil`. Always guard with `if r != nil` in reusable service code.
:::
