---
title: "Registration - Function"
url: "https://goframe.org/en/docs/web/router-registering-callback"
markdown_url: "https://goframe.org/en/docs/web/router-registering-callback.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to function-based route registration via BindHandler in GoFrame. Covers dual support for standard request handlers and strict-route functions with runnable examples for Hello World, package functions, object methods using concurrent-safe gtype.Int, and strict-route handlers, plus adapting standard net/http handlers with ghttp.WrapF and ghttp.WrapH."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "Route Registration", "Function Registration", "BindHandler", "Object Methods", "Package Methods", "Strict Routing", "ghttp.WrapF", "ghttp.WrapH", "http.Handler", "http.HandlerFunc", "Standard Library Adapter", "Concurrent Safety", "Domain"]
---

# Registration - Function

## Function Registration

**Function Registration** is the simplest and most flexible way to register routes. The registered route `handler` can be an anonymous function, a **package function**, or an instantiated **object method**. Relevant method:

```go
func (s *Server) BindHandler(pattern string, handler any)
```

In `GoFrame v2`, the `handler` parameter of `BindHandler` supports two function signatures:

1. **Standard request handler** (`ghttp.HandlerFunc`):

```go
func(r *ghttp.Request)
```

2. **Strict-route handler function**:

```go
func(ctx context.Context, req *BizReq) (res *BizRes, err error)
```

If `handler` does not match either signature, the framework logs a fatal error via `s.Logger().Fatalf` at registration time and exits.

:::tip
`*ghttp.Domain` also provides `BindHandler(pattern string, handler any)` for domain-scoped function registration; see [Registration - Domain Routing](https://goframe.org/en/docs/web/router-registering-domain).
:::

## Examples

### `Hello World`

Let's look at a simple example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello World!")
	})
	s.SetPort(8199)
	s.Run()
}
```

After execution, visiting [http://127.0.0.1:8199](http://127.0.0.1:8199) displays the expected greeting.

### Package Method Registration

The `handler` parameter of the registered route function can be a package-level function, for example:

```go
package main

import (
	"github.com/gogf/gf/v2/container/gtype"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

var (
	total = gtype.NewInt()
)

func Total(r *ghttp.Request) {
	r.Response.Write("total:", total.Add(1))
}

func main() {
	s := g.Server()
	s.BindHandler("/total", Total)
	s.SetPort(8199)
	s.Run()
}
```

In this example, we register the route using a package function that returns the total visit count. Because HTTP handlers run concurrently, `total` uses the concurrent-safe type `gtype.Int`. Repeatedly visiting [http://127.0.0.1:8199/total](http://127.0.0.1:8199/total) increments the returned counter safely.

### Object Method Registration

The `handler` parameter can also be a method bound to an object instance, for example:

```go
package main

import (
	"github.com/gogf/gf/v2/container/gtype"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct {
	total *gtype.Int
}

func (c *Controller) Total(r *ghttp.Request) {
	r.Response.Write("total:", c.total.Add(1))
}

func main() {
	s := g.Server()
	c := &Controller{
		total: gtype.NewInt(),
	}
	s.BindHandler("/total", c.Total)
	s.SetPort(8199)
	s.Run()
}
```

This example achieves the same behavior as package method registration, while encapsulating state inside a controller struct and registering its method flexibly via `BindHandler`.

### Strict-Route Function Registration

`BindHandler` also accepts strict-route handler functions directly, enabling automatic request binding, validation, and standardized response formatting (see [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router)):

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
	g.Meta `method:"get"`
	Name   string `v:"required" d:"world"`
}

type HelloRes struct {
	Message string `json:"message"`
}

func Hello(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	return &HelloRes{
		Message: "Hello " + req.Name,
	}, nil
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.BindHandler("/hello", Hello)
	s.SetPort(8199)
	s.Run()
}
```

:::note
If `path`, `method`, or `domain` tags are specified on `g.Meta` in the request struct, they override the corresponding parts of the `pattern` passed to `BindHandler`; otherwise, the values from `pattern` are used.
:::

## Standard Library Handler Adapters: `WrapF` and `WrapH`

When migrating existing `net/http` handlers or integrating third-party libraries compatible with standard `net/http` interfaces (such as `promhttp.Handler()` or `http.FileServer`) into a `GoFrame` server, use the two helper adapters provided by `ghttp`:

```go
// Wrap a standard http.HandlerFunc into a ghttp.HandlerFunc
func WrapF(f http.HandlerFunc) HandlerFunc

// Wrap a standard http.Handler implementation into a ghttp.HandlerFunc
func WrapH(h http.Handler) HandlerFunc
```

Both helpers are lightweight wrappers that pass `r.Response.Writer` and `r.Request` directly to the standard library handler:

| Helper Function | Parameter Type | Use Case |
| --- | --- | --- |
| `ghttp.WrapF` | `http.HandlerFunc` (`func(http.ResponseWriter, *http.Request)`) | Adapting standard function-style HTTP handlers |
| `ghttp.WrapH` | `http.Handler` (types implementing `ServeHTTP(http.ResponseWriter, *http.Request)`) | Adapting standard handler structs or third-party components (e.g., Prometheus metrics, custom `http.Handler`) |

The returned `ghttp.HandlerFunc` works seamlessly with `s.BindHandler`, router groups (`group.GET`, `group.POST`, etc.), and domain routing (`s.Domain(...).BindHandler`).

Example usage:

```go
package main

import (
	"fmt"
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type CustomStdHandler struct {
	Prefix string
}

func (h *CustomStdHandler) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	w.WriteHeader(http.StatusOK)
	fmt.Fprintf(w, "%s: %s %s", h.Prefix, req.Method, req.URL.Path)
}

func main() {
	s := g.Server()

	// Adapt a standard http.HandlerFunc using ghttp.WrapF
	s.BindHandler("GET:/std-func", ghttp.WrapF(func(w http.ResponseWriter, req *http.Request) {
		w.WriteHeader(http.StatusOK)
		fmt.Fprint(w, "handled by std http.HandlerFunc")
	}))

	// Adapt a standard http.Handler inside a router group using ghttp.WrapH
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.POST("/std-handler", ghttp.WrapH(&CustomStdHandler{
			Prefix: "std-handler",
		}))
	})

	s.SetPort(8199)
	s.Run()
}
```
