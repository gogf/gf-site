---
title: "Response - Exit"
url: "https://goframe.org/en/docs/web/response-exit-exitall-exithook"
markdown_url: "https://goframe.org/en/docs/web/response-exit-exitall-exithook.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to request flow exit control in GoFrame using Exit, ExitAll, ExitHook, and IsExited on ghttp.Request. Clarifies exact execution scopes across route handlers, global and group middlewares, and HOOK callbacks, with runnable examples covering early handler exit, middleware authorization interception, and checking exited state."
keywords: ["GoFrame", "GoFrame Framework", "Exit", "ExitAll", "ExitHook", "IsExited", "ghttp.Request", "Middleware Flow Control", "Handler", "HOOK Event", "Flow Control", "Response Output", "Authorization Control", "WriteExit", "CORS"]
---

# Response - Exit

## Related Methods

```go
func (r *Request) Exit()
func (r *Request) ExitAll()
func (r *Request) ExitHook()
func (r *Request) IsExited() bool
```

## `Exit`, `ExitAll`, `ExitHook`, and `IsExited`

| Method | Effective Scope | Behavior |
| --- | --- | --- |
| `r.Exit()` | Route handlers, global/group middlewares, individual `HOOK` callbacks, custom status handlers | Immediately exits **only the current** executing function without setting the request-wide exit flag (`r.IsExited()` remains `false`) and without interrupting subsequent scheduled steps. Commonly used as a convenient alternative to `return`. |
| `r.ExitAll()` | Route handlers, global/group middlewares, `HOOK` callbacks, custom status handlers | Marks the request as exited (`r.IsExited()` becomes `true`), exits the current function immediately, and **aborts all subsequent unexecuted middlewares, route handlers (including object `Init`/`Shut`), and subsequent `HOOK` phases** (`HookAfterServe`, `HookBeforeOutput`, `HookAfterOutput`). Commonly used for authentication/authorization interception and preflight short-circuiting. For example, GoFrame's built-in `r.Response.CORS()` handles `OPTIONS` preflight requests by calling `r.Request.ExitAll()`. |
| `r.ExitHook()` | `HOOK` event callbacks only | When multiple `HOOK` callbacks match a route for the same hook phase, they execute in priority order by default. Calling `ExitHook()` exits the current hook and skips remaining callbacks in that same hook phase (acting like hook overriding), without aborting the main serving pipeline. Do not call outside `HOOK` callbacks. |
| `r.IsExited()` | Anywhere in the request lifecycle | Returns whether `r.ExitAll()` has been called for the current request (the underlying `exitAll` state), commonly used in outer post-middlewares to detect early termination. |

:::tip
1. The `Exit*` flow control feature is implemented internally via `panic...recover...` (in `ghttp`, global middlewares, group middlewares, route handlers, and status handlers are all wrapped by `niceCallFunc`). The CPU overhead is only a few tens of nanoseconds (`ns`), enabling clean early exit even from nested helper functions.
2. When an inner middleware or route handler calls `r.ExitAll()`, any **outer middleware** that has already invoked `r.Middleware.Next()` still resumes executing its post-`Next()` code (because each middleware frame recovers the internal exit panic), and the server still flushes buffered headers, status, and body to the client. Outer middlewares can check `if r.IsExited()` to skip post-processing when needed.
:::

## Using `Exit`

First, consider an example without calling `Exit`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		if r.Get("type").Int() == 1 {
			r.Response.Writeln("john")
		}
		r.Response.Writeln("smith")
	})
	s.SetPort(8199)
	s.Run()
}
```

After running, visiting [http://127.0.0.1:8199/?type=1](http://127.0.0.1:8199/?type=1) outputs:

```text
john
smith
```

Now add `r.Exit()` to the code above:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		if r.Get("type").Int() == 1 {
			r.Response.Writeln("john")
			r.Exit()
		}
		r.Response.Writeln("smith")
	})
	s.SetPort(8199)
	s.Run()
}
```

After running, visiting [http://127.0.0.1:8199/?type=1](http://127.0.0.1:8199/?type=1) outputs only:

```text
john
```

In addition, `ghttp.Response` provides convenient `Write*Exit` methods (such as `WriteExit`, `WritelnExit`, `WriteJsonExit`, and `WriteStatusExit`) that write content and immediately call `r.Request.Exit()` to exit the current handler.

## Using `ExitAll` and `IsExited` in Middleware

In authentication, rate-limiting, or preflight middlewares, you can call `r.ExitAll()` to immediately halt all subsequent middlewares, route handlers, and hooks, while outer middlewares can inspect `r.IsExited()`:

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAudit(r *ghttp.Request) {
	r.Middleware.Next()
	if r.IsExited() {
		g.Log().Infof(r.Context(), "request %s was terminated early", r.URL.Path)
	}
}

func MiddlewareAuth(r *ghttp.Request) {
	if r.GetHeader("X-Token") == "" {
		r.Response.WriteStatus(http.StatusUnauthorized, "unauthorized")
		// Abort all subsequent middlewares, route handlers, and hooks
		r.ExitAll()
	}
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAudit, MiddlewareAuth)
		group.GET("/profile", func(r *ghttp.Request) {
			r.Response.WriteJson(g.Map{"user": "john"})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

When a request hits `/api/profile` without the `X-Token` header, `MiddlewareAuth` writes HTTP `401` and calls `r.ExitAll()`, preventing the `/api/profile` handler from running, while the outer `MiddlewareAudit` detects the early termination via `r.IsExited()`.
