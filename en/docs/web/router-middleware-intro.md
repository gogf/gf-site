---
title: "Middleware - Intro"
url: "https://goframe.org/en/docs/web/router-middleware-intro"
markdown_url: "https://goframe.org/en/docs/web/router-middleware-intro.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-中间件拦截器"
published: "2024-11-24"
updated: "2026-12-18"
description: "An in-depth introduction to HTTP middleware and interceptors in GoFrame's net/ghttp package, covering the onion execution model, pre/post middleware definitions, global middleware registration on Server and Domain (BindMiddleware, BindMiddlewareDefault, Use), group routing middleware, the 5 exported built-in middlewares, reading route metadata via GetMetaTag, execution priority, and request flow interruption."
keywords: ["GoFrame", "GoFrame Framework", "Middleware", "Interceptor", "HTTP", "HandlerFunc", "Onion Model", "Global Middleware", "Group Routing Middleware", "BindMiddleware", "Use", "Domain", "Built-in Middleware", "GetMetaTag", "Execution Priority", "Execution Interruption"]
---

# Middleware - Intro

`GoFrame` provides an elegant middleware mechanism for HTTP request flow control—the mainstream plugin architecture used by modern web servers. The classic middleware onion model is illustrated below:

![](https://goframe.org/markdown/7ca77c5d5552b0e56a9a142d5c01148b.png)

## Middleware Definition

A middleware has the exact same signature as a regular `HTTP` handler `HandlerFunc`, and controls execution flow via the `Middleware` field on `*ghttp.Request`.

Here is an example of a CORS middleware definition:

```go
func MiddlewareCORS(r *ghttp.Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}
```

After setting the CORS headers, the middleware calls `r.Middleware.Next()` to proceed to the next middleware or handler. Returning directly without calling `r.Middleware.Next()` aborts the remaining chain (which is commonly used for authentication or access control).

## Middleware Types

Middleware falls into two categories: pre-middleware (runs before the route handler) and post-middleware (runs after the route handler).

### Pre-Middleware

```go
func Middleware(r *ghttp.Request) {
	// Middleware processing logic
	r.Middleware.Next()
}
```

### Post-Middleware

```go
func Middleware(r *ghttp.Request) {
	r.Middleware.Next()
	// Middleware processing logic
}
```

## Middleware Registration

Multiple registration methods are provided; refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

### Global Middleware

Both `Server` and `Domain` provide methods to register global middleware:

```go
// Bind global middleware with a custom route pattern (e.g., "/api/*", "/:name")
func (s *Server) BindMiddleware(pattern string, handlers ...HandlerFunc)
// Bind global middleware using the default pattern "/*"
func (s *Server) BindMiddlewareDefault(handlers ...HandlerFunc)
// Alias for BindMiddlewareDefault, always bound to the default pattern "/*"
func (s *Server) Use(handlers ...HandlerFunc)

// Bind global middleware scoped to specific domain(s)
func (d *Domain) BindMiddleware(pattern string, handlers ...HandlerFunc)
func (d *Domain) BindMiddlewareDefault(handlers ...HandlerFunc)
func (d *Domain) Use(handlers ...HandlerFunc)
```

Global middleware can be **used standalone** directly on a `Server` or `Domain`, without requiring any bound service handler:

- To intercept all dynamic requests, use `s.Use(...)` (or `s.BindMiddlewareDefault(...)`), which always binds to the `"/*"` pattern.
- To intercept only requests matching specific route rules, use `s.BindMiddleware(pattern, ...)`, typically with fuzzy or named route patterns (such as `"/api/*"` or `"/user/:id"`).
- In multi-domain setups, register domain-specific global middleware via `s.Domain("api.example.com").Use(...)` or `s.Domain("api.example.com").BindMiddleware(pattern, ...)`.

:::tip
Global middleware only intercepts dynamic requests and does not intercept static file requests.
:::

### Group Routing Middleware

```go
func (g *RouterGroup) Middleware(handlers ...HandlerFunc) *RouterGroup
```

Middleware registered on a route group is attached to all service handlers within that group and runs before those handlers are invoked. `RouterGroup` exposes a single `Middleware` registration method. Unlike global middleware, **group routing middleware cannot be used standalone**—it must be registered inside a route group and becomes part of every route bound to that group.

## Built-in Middlewares

The `net/ghttp` package includes `5` exported built-in middlewares ready for immediate use, eliminating boilerplate for common HTTP concerns:

| Built-in Middleware | Type | Purpose |
| --- | --- | --- |
| `ghttp.MiddlewareHandlerResponse` | Post-middleware | Standardized `JSON` response envelope and error handling for strict routes (`DefaultHandlerResponse`) |
| `ghttp.MiddlewareCORS` | Pre-middleware | Default `CORS` response headers (calls `r.Response.CORSDefault()`) |
| `ghttp.MiddlewareGzip` | Pre + Post middleware | `GZIP` compression for eligible buffered responses (added in `v2.8.2`) |
| `ghttp.MiddlewareJsonBody` | Pre-middleware | Validates that non-empty request bodies contain valid `JSON` |
| `ghttp.MiddlewareNeverDoneCtx` | Pre-middleware | Replaces request context with `NeverDoneCtx` to ignore client disconnect cancellation |

In addition, `ghttp.Server` automatically registers an internal `OpenTelemetry` tracing middleware upon creation. For full details, skip conditions, and recommended onion-model ordering, see [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin).

## Reading Route Metadata in Middleware (`GetMetaTag`)

:::tip
`HandlerItemParsed.GetMetaTag` and `HandlerItem.GetMetaTag` were introduced in `v2.9`, making it easy to read custom tags declared on `g.Meta` in strict-route request structs inside middleware or route inspection code.
:::

With strict routing, you can attach custom metadata tags (such as authentication bypass flags, permission codes, or audit names) to `g.Meta` in request structs and read them dynamically in middleware via `r.GetServeHandler().GetMetaTag(key)`:

```go
package main

import (
	"context"
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type PublicPingReq struct {
	g.Meta `path:"/ping" method:"get" auth:"false" summary:"Health check"`
}
type PublicPingRes struct {
	Message string `json:"message"`
}

type DeleteUserReq struct {
	g.Meta `path:"/user/{id}" method:"delete" perm:"user:delete" summary:"Delete user"`
	Id     int64 `json:"id" in:"path" v:"min:1"`
}
type DeleteUserRes struct{}

type UserCtrl struct{}

func (UserCtrl) Ping(ctx context.Context, req *PublicPingReq) (res *PublicPingRes, err error) {
	return &PublicPingRes{Message: "pong"}, nil
}

func (UserCtrl) Delete(ctx context.Context, req *DeleteUserReq) (res *DeleteUserRes, err error) {
	return &DeleteUserRes{}, nil
}

func MiddlewareAuth(r *ghttp.Request) {
	// Read custom tags from the strict-route request struct's g.Meta
	if r.GetServeHandler().GetMetaTag("auth") == "false" {
		r.Middleware.Next()
		return
	}
	if r.Header.Get("Authorization") == "" {
		r.Response.WriteStatus(http.StatusUnauthorized)
		return
	}
	// Optionally check fine-grained permission tags
	if perm := r.GetServeHandler().GetMetaTag("perm"); perm != "" {
		g.Log().Infof(r.Context(), "check permission: %s", perm)
	}
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse, MiddlewareAuth)
		group.Bind(new(UserCtrl))
	})
	s.SetPort(8199)
	s.Run()
}
```

If the current request does not match a strict route (for example, a plain `HandlerFunc` or a `404` request), `GetMetaTag` safely handles `nil` receivers and returns `""`.

## Execution Priority

### Global Middleware

Because global middleware matches via routing patterns, execution priority follows these rules:

1. First, because global middleware uses fuzzy route matching, **when a request matches multiple global middlewares, they execute according to route depth-first priority** (see the routing chapter for details);
2. Second, **under the same route pattern, middlewares execute in registration order**, and registration methods accept multiple middlewares in order;
3. Finally, to avoid priority ambiguity and simplify long-term maintenance, register all global middlewares in one place in explicit sequential order.

:::tip
This recommendation follows the design philosophy of `gRPC` interceptors—minimal route-level branching, centralized registration in a single place. Simpler setups are easier to reason about and maintain.
:::

### Group Routing Middleware

Group routing middleware is bound directly to handlers in the group without pattern matching, so it always executes strictly in registration order. Consider the following example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/glog"
)

type HelloReq struct {
	g.Meta `path:"/hello" method:"get"`
}
type HelloRes struct{}

type Hello struct{}

func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	glog.Debug(ctx, "Inside")
	return
}

func RequestHandle1(r *ghttp.Request) {
	glog.Debug(r.GetCtx(), "Pre1")
	r.Middleware.Next()
}

func RequestHandle2(r *ghttp.Request) {
	glog.Debug(r.GetCtx(), "Pre2")
	r.Middleware.Next()
}

func RequestHandle3(r *ghttp.Request) {
	glog.Debug(r.GetCtx(), "Pre3")
	r.Middleware.Next()
}

func RequestHandle4(r *ghttp.Request) {
	glog.Debug(r.GetCtx(), "Pre4")
	r.Middleware.Next()
}

func ResponseHandle1(r *ghttp.Request) {
	r.Middleware.Next()
	glog.Debug(r.GetCtx(), "Post1")
}

func ResponseHandle2(r *ghttp.Request) {
	r.Middleware.Next()
	glog.Debug(r.GetCtx(), "Post2")
}

func ResponseHandle3(r *ghttp.Request) {
	r.Middleware.Next()
	glog.Debug(r.GetCtx(), "Post3")
}

func ResponseHandle4(r *ghttp.Request) {
	r.Middleware.Next()
	glog.Debug(r.GetCtx(), "Post4")
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		// Pre-Middleware
		group.Middleware(RequestHandle1)
		group.Middleware(RequestHandle2)

		// Post-Middleware
		group.Middleware(ResponseHandle1)
		group.Middleware(ResponseHandle2)

		group.Group("/sub", func(group *ghttp.RouterGroup) {
			// Pre-Middleware
			group.Middleware(RequestHandle3)
			group.Middleware(RequestHandle4)

			// Post-Middleware
			group.Middleware(ResponseHandle3)
			group.Middleware(ResponseHandle4)

			group.Bind(new(Hello))
		})
	})
	s.Run()
}
```

The execution output is as follows:

![](https://goframe.org/markdown/4da7a2b4e8ee0b66e4b21d409e5960a5.png)

## Execution Interruption

In **group routing middleware**, returning before calling `Next()` in a **pre-middleware** interrupts the current request. Once interrupted, **all subsequent pre-middlewares**, **post-middlewares at the same level and sub-levels**, and the **request handler** will not execute.

In the priority demonstration above:

- Interrupting before `Next()` in `RequestHandle1` executes only `RequestHandle1`
- Interrupting before `Next()` in `RequestHandle2` executes only `RequestHandle1` and `RequestHandle2`
- Interrupting before `Next()` in `RequestHandle3` executes `RequestHandle1`, `RequestHandle2`, `RequestHandle3`, and then `ResponseHandle2` and `ResponseHandle1`
- Interrupting before `Next()` in `RequestHandle4` executes `RequestHandle1`, `RequestHandle2`, `RequestHandle3`, `RequestHandle4`, and then `ResponseHandle2` and `ResponseHandle1`

None of these interruption cases invoke the **request handler**.

Apart from using `return` in middleware to stop subsequent execution, the framework also provides `Exit`-related methods to forcibly terminate the request flow at the exact point of execution. For details, refer to [Response - Exit](https://goframe.org/en/docs/web/response-exit-exitall-exithook).
