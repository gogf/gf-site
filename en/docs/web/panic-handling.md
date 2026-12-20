---
title: "Exception Handling"
url: "https://goframe.org/en/docs/web/panic-handling"
markdown_url: "https://goframe.org/en/docs/web/panic-handling.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to HTTP exception recovery and unified error handling in GoFrame. Explains automatic panic recovery that prevents process crashes, demonstrates r.GetError and r.SetError in post-middleware for logging and friendly responses, highlights the recommended v2 strict routing pattern using gerror with MiddlewareHandlerResponse, and shows how to inspect full error stack traces."
keywords: ["Exception Handling", "GoFrame", "GoFrame Framework", "WebServer", "ghttp", "HTTP Request", "Panic Recovery", "GetError", "SetError", "MiddlewareHandlerResponse", "Strict Routing", "Error Handling", "Logging", "Middleware", "Stack Trace", "gerror", "gcode"]
---

# Exception Handling

As this topic is frequently asked, we have prepared this dedicated chapter.

## Introduction

Most third-party `WebServer` libraries for `Golang` do not recover exceptions occurring during `HTTP` request handling by default. At best, errors go unlogged and become hard to troubleshoot; at worst, an unhandled `panic` crashes the entire process and brings down the service.

With `GoFrame`, you are well protected. As an enterprise-grade development framework, any `panic` triggered during request execution is automatically recovered by the `Server` by default. When a `panic` occurs, the current request flow is immediately halted and responds with HTTP `500`, without ever crashing the server process.

## Recommended Practice: Unified Error Handling with v2 Strict Routing

In `GoFrame v2`, using `panic` to propagate normal business errors is **not recommended**. Instead, adopt the standard **Strict Routing + `gerror` error codes + `MiddlewareHandlerResponse`** pattern:

1. In a strict-route handler `func(ctx context.Context, req *Req) (res *Res, err error)`, simply return `err` (ideally created via `gerror.NewCode(...)` / `gerror.WrapCode(...)` with an error code and stack trace).
2. When invoking strict routes (including when automatic request parameter parsing or validation fails), the framework automatically stores the returned `err` onto the request (equivalent to `r.SetError(err)`), without needing any `panic`.
3. Pair this with the built-in `ghttp.MiddlewareHandlerResponse` post-middleware (or a custom response middleware) to format error codes, messages, and payloads consistently in one place, while unexpected runtime `panic`s remain safely recovered by the `Server` and exposed through `r.GetError()`.

Complete example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserInfoReq struct {
	g.Meta `path:"/user/info" method:"get"`
	Id     int `v:"required|min:1#Please enter a valid user ID"`
}

type UserInfoRes struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

type UserController struct{}

func (c *UserController) Info(ctx context.Context, req *UserInfoReq) (res *UserInfoRes, err error) {
	if req.Id == 999 {
		// Return a coded business error directly; automatically stored in r.error without panic
		return nil, gerror.NewCode(gcode.CodeBusinessValidationFailed, "user not found")
	}
	return &UserInfoRes{
		Id:   req.Id,
		Name: "john",
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(UserController))
	})
	s.SetPort(8199)
	s.Run()
}
```

Test the error case with `curl`:

```bash
$ curl "http://127.0.0.1:8199/api.v2/user/info?id=999"
{"code":300,"message":"user not found","data":null}
```

For more details on strict routing and built-in response formatting middleware, see [Strict Routing - Basic Example](https://goframe.org/en/docs/web/router-registering-strict-router-example) and [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin).

## Retrieving and Setting Request Errors

When a `panic` occurs or an error is attached during `HTTP` request execution, the `Server` records it in its error log by default. Developers can also inspect or customize error handling inside post-middleware.

### Relevant Methods

Use `GetError` and `SetError` on `*ghttp.Request` to retrieve or set the error for the current request:

```go
// GetError returns the error occurs in the procedure of the request.
// It returns nil if there's no error.
func (r *Request) GetError() error

// SetError sets custom error for current request.
func (r *Request) SetError(err error)
```

- `r.GetError()` is commonly called in flow-control components such as post-middleware or `HOOK` handlers to inspect errors returned by strict routes, errors set via `r.SetError`, or `panic`s recovered by the `Server`.
- `r.SetError(err)` is useful in traditional function handlers (`func(r *ghttp.Request)`) or custom middleware to attach a business error to the request so outer error-handling middleware and server error logging process it uniformly.

:::tip
Developers cannot use standard `recover()` in outer middleware to catch a `panic` from inner handlers, because `GoFrame`'s `Server` already recovers panics inside every `r.Middleware.Next()` step via `gutil.TryCatch` and stores the result in `r.error` without re-panicking, ensuring the process never crashes.
:::

### Usage Example

The following example registers a global post-middleware to catch exceptions, log them to a custom log file via `g.Log("exception").Error(r.Context(), err)`, clear the raw response buffer, and return a friendly message so sensitive internals (such as SQL statements) are not exposed to callers.

:::tip
Please note:

- Even when you log the error yourself in middleware, as long as `r.GetError()` is non-nil and `errorLogEnabled` is `true`, the `Server` still writes it to its own server error log. Logs written via `g.Log(...)` are application/business logs, whereas logs managed by the `Server` are server error logs (similar to `nginx`'s `error.log`).
- Most internal errors in `GoFrame` carry full stack traces. To inspect the call chain, file paths, and line numbers, use `gerror` as described in [Error Handling - Stack](https://goframe.org/en/docs/core/gerror-stack). When `errorStack` is enabled (default `true`), stack traces are also written to the `Server` error log.
:::

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if err := r.GetError(); err != nil {
		// Log to a custom error log file (v2 Logger methods require ctx as the first argument)
		g.Log("exception").Error(r.Context(), err)
		// Clear original buffer and return a friendly message
		r.Response.ClearBuffer()
		r.Response.Writeln("The server is having a hiccup. Please try again later!")
	}
}

func main() {
	s := g.Server()
	s.Use(MiddlewareErrorHandler)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.ALL("/user/list", func(r *ghttp.Request) {
			panic("db error: sql is xxxxxxx")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

Test it with `curl`:

```bash
$ curl -v "http://127.0.0.1:8199/api.v2/user/list"
> GET /api.v2/user/list HTTP/1.1
> Host: 127.0.0.1:8199
> User-Agent: curl/8.7.1
> Accept: */*
>
< HTTP/1.1 500 Internal Server Error
< Server: GoFrame HTTP Server
< Date: Tue, 17 Feb 2026 08:00:00 GMT
< Content-Length: 59
< Content-Type: text/plain; charset=utf-8
<
The server is having a hiccup. Please try again later!
```

## Retrieving Exception Stacks

### Exception Stack Information

When the `WebServer` recovers a `panic` whose value does not already contain a stack trace, it automatically captures the stack trace at the `panic` site and creates a new error object carrying that stack (defaulting to error code `gcode.CodeInternalError`). Example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if err := r.GetError(); err != nil {
		r.Response.ClearBuffer()
		r.Response.Writef("%+v", err)
	}
}

func main() {
	s := g.Server()
	s.Use(MiddlewareErrorHandler)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.ALL("/user/list", func(r *ghttp.Request) {
			panic("db error: sql is xxxxxxx")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

Formatting with `%+v` prints the full stack trace attached to the error (see [Error Handling - Stack](https://goframe.org/en/docs/core/gerror-stack)). Testing with `curl`:

```bash
$ curl "http://127.0.0.1:8199/api.v2/user/list"
db error: sql is xxxxxxx
1. db error: sql is xxxxxxx
   1).  main.main.func1.1
        /app/demo/main.go:21
   2).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc.func1
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:126
   3).  github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_func.go:47
   4).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:125
   5).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1.6
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:88
   6).  github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_func.go:47
   7).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:87
   8).  github.com/gogf/gf/v2/util/gutil.TryCatch
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/util/gutil/gutil_try_catch.go:34
   9).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:49
   10). main.MiddlewareErrorHandler
        /app/demo/main.go:9
   11). github.com/gogf/gf/v2/net/ghttp.(*Server).ServeHTTP
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_server_handler.go:142
```

### Error Stack Information

If the panicked value is already a `gerror` error or implements the stack-trace interface, the `WebServer` preserves that error object directly without wrapping it in a duplicate stack trace. Example:

```go
package main

import (
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if err := r.GetError(); err != nil {
		r.Response.ClearBuffer()
		r.Response.Writef("%+v", err)
	}
}

func DbOperation() error {
	// ...
	return gerror.New("DbOperation error: sql is xxxxxxx")
}

func UpdateData() {
	err := DbOperation()
	if err != nil {
		panic(gerror.Wrap(err, "UpdateData error"))
	}
}

func main() {
	s := g.Server()
	s.Use(MiddlewareErrorHandler)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.ALL("/user/list", func(r *ghttp.Request) {
			UpdateData()
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

Testing with `curl`:

```bash
$ curl "http://127.0.0.1:8199/api.v2/user/list"
UpdateData error: DbOperation error: sql is xxxxxxx
1. UpdateData error
   1).  main.UpdateData
        /app/demo/main.go:25
   2).  main.main.func1.1
        /app/demo/main.go:34
   3).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc.func1
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:126
   4).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:49
   5).  main.MiddlewareErrorHandler
        /app/demo/main.go:10
   6).  github.com/gogf/gf/v2/net/ghttp.(*Server).ServeHTTP
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_server_handler.go:142
2. DbOperation error: sql is xxxxxxx
   1).  main.DbOperation
        /app/demo/main.go:19
   2).  main.UpdateData
        /app/demo/main.go:23
   3).  main.main.func1.1
        /app/demo/main.go:34
   4).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc.func1
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:126
   5).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:49
   6).  main.MiddlewareErrorHandler
        /app/demo/main.go:10
   7).  github.com/gogf/gf/v2/net/ghttp.(*Server).ServeHTTP
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_server_handler.go:142
```

:::note
Never output `%+v` stack traces directly to external clients in production. Log the full stack trace on the server side and return sanitized error codes and messages to callers.
:::
