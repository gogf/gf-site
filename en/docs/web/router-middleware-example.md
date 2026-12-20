---
title: "Middleware - Examples"
url: "https://goframe.org/en/docs/web/router-middleware-example"
markdown_url: "https://goframe.org/en/docs/web/router-middleware-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-中间件拦截器"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete runnable GoFrame v2 examples demonstrating practical HTTP middleware and interceptor patterns, including cross-origin requests with built-in ghttp.MiddlewareCORS, group authentication and authentication exceptions, unified post-middleware error handling, and custom global request logging."
keywords: ["GoFrame", "GoFrame Framework", "Middleware", "Interceptor", "CORS", "MiddlewareCORS", "Built-in Middleware", "Request Authentication", "Auth Exceptions", "Unified Error Handling", "Custom Logging", "Global Middleware", "Group Routing Middleware", "Route Table", "ghttp", "HandlerFunc"]
---

# Middleware - Examples

## Allowing Cross-Origin Requests

The first example covers a common functional requirement.

We need to add response `Header` fields allowing cross-origin requests before all `API` requests. This can be achieved through middleware:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareCORS(r *ghttp.Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareCORS)
		group.ALL("/user/list", func(r *ghttp.Request) {
			r.Response.Writeln("list")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal prints the routing table information as follows:

```text
----------|--------|-------------------|-------------------|----------------------
| ADDRESS | METHOD |       ROUTE       |      HANDLER      |     MIDDLEWARE      |
----------|--------|-------------------|-------------------|----------------------
| :8199   | ALL    | /api.v2/user/list | main.main.func1.1 | main.MiddlewareCORS |
----------|--------|-------------------|-------------------|----------------------
```

Here, we use `group.Middleware(MiddlewareCORS)` to register the cross-origin middleware to all service functions under the `/api.v2` route via group routing. We can then request [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list) to verify that the CORS response headers are returned.

![](https://goframe.org/markdown/e53264a11dd2824843ca58165b3aa5f6.png)

:::tip
The `MiddlewareCORS` function above is written manually to illustrate how middleware works. If default CORS configuration (`r.Response.CORSDefault()`) is all you need, `net/ghttp` already provides the built-in middleware `ghttp.MiddlewareCORS` out of the box—you can register it directly via `group.Middleware(ghttp.MiddlewareCORS)` or `s.Use(ghttp.MiddlewareCORS)` without writing boilerplate. For more ready-to-use built-in middlewares, see [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin).
:::

## Request Authentication Handling

Next, we add an authentication middleware on top of the cross-origin middleware.

To simplify the example, requests carrying a `token` parameter with value `123456` pass authentication and proceed to the handler with CORS headers enabled; otherwise, a `403 Forbidden` status code is returned.

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	token := r.Get("token")
	if token.String() == "123456" {
		r.Response.Writeln("auth")
		r.Middleware.Next()
	} else {
		r.Response.WriteStatus(http.StatusForbidden)
	}
}

func MiddlewareCORS(r *ghttp.Request) {
	r.Response.Writeln("cors")
	r.Response.CORSDefault()
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareCORS, MiddlewareAuth)
		group.ALL("/user/list", func(r *ghttp.Request) {
			r.Response.Writeln("list")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal prints the routing table information as follows:

```text
----------|--------|-------------------|-------------------|----------------------
| ADDRESS | METHOD |       ROUTE       |      HANDLER      |     MIDDLEWARE      |
----------|--------|-------------------|-------------------|----------------------
| :8199   | ALL    | /api.v2/user/list | main.main.func1.1 | main.MiddlewareCORS |
|         |        |                   |                   | main.MiddlewareAuth |
----------|--------|-------------------|-------------------|----------------------
```

As you can see, our service method is bound with two group middlewares via `group.Middleware(MiddlewareCORS, MiddlewareAuth)`: a cross-origin middleware and an authentication middleware. Requests execute the `MiddlewareCORS` group middleware first, followed by the `MiddlewareAuth` group middleware, in their registered order. We can then request [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list) and [http://127.0.0.1:8199/api.v2/user/list?token=123456](http://127.0.0.1:8199/api.v2/user/list?token=123456) to compare the results.

![](https://goframe.org/markdown/00c0b75461f935577e10442bb62099eb.png)

![](https://goframe.org/markdown/23adc202964c3f977e53699794534b34.png)

## Handling Authentication Exceptions

Group routing middleware makes it convenient to configure authentication exceptions, because only service methods registered inside the corresponding sub-group bind and execute the authentication middleware.

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	token := r.Get("token")
	if token.String() == "123456" {
		r.Middleware.Next()
	} else {
		r.Response.WriteStatus(http.StatusForbidden)
	}
}

func main() {
	s := g.Server()
	s.Group("/admin", func(group *ghttp.RouterGroup) {
		group.ALL("/login", func(r *ghttp.Request) {
			r.Response.Writeln("login")
		})
		group.Group("/", func(group *ghttp.RouterGroup) {
			group.Middleware(MiddlewareAuth)
			group.ALL("/dashboard", func(r *ghttp.Request) {
				r.Response.Writeln("dashboard")
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal prints the routing table information as follows:

```text
----------|--------|------------------|---------------------|----------------------
| ADDRESS | METHOD |      ROUTE       |       HANDLER       |     MIDDLEWARE      |
----------|--------|------------------|---------------------|----------------------
| :8199   | ALL    | /admin/dashboard | main.main.func1.2.1 | main.MiddlewareAuth |
----------|--------|------------------|---------------------|----------------------
| :8199   | ALL    | /admin/login     | main.main.func1.1   |                     |
----------|--------|------------------|---------------------|----------------------
```

Only the `/admin/dashboard` route is bound with the authentication middleware `main.MiddlewareAuth`, whereas `/admin/login` skips authentication. Visit the following `URL`s to verify the behavior:

1. [http://127.0.0.1:8199/admin/login](http://127.0.0.1:8199/admin/login)
2. [http://127.0.0.1:8199/admin/dashboard](http://127.0.0.1:8199/admin/dashboard)
3. [http://127.0.0.1:8199/admin/dashboard?token=123456](http://127.0.0.1:8199/admin/dashboard?token=123456)

![](https://goframe.org/markdown/c4bfa5bcd20456cb5051b17454cc8797.png)

![](https://goframe.org/markdown/8d4acf43a15d00ce0f121dc432f8dc58.png)

![](https://goframe.org/markdown/cc948d41ee2152eb2ea909b2108365ed.png)

## Unified Error Handling

With middleware, we can perform post-processing checks after a service handler finishes executing—especially for unified response formatting, result processing, and error handling. Such requirements are implemented using post-middleware. Below is a simple example demonstrating unified post-processing error interception across API endpoints.

Here we register the framework's built-in `ghttp.MiddlewareCORS` directly as global CORS middleware:

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	token := r.Get("token")
	if token.String() == "123456" {
		r.Middleware.Next()
	} else {
		r.Response.WriteStatus(http.StatusForbidden)
	}
}

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if r.Response.Status >= http.StatusInternalServerError {
		r.Response.ClearBuffer()
		r.Response.Writeln("Oops, the server is taking a break, please try again later!")
	}
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareCORS)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAuth, MiddlewareErrorHandler)
		group.ALL("/user/list", func(r *ghttp.Request) {
			panic("db error: sql is xxxxxxx")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal prints the routing table information as follows:

```text
----------|--------|-------------------|------------------------------------------------|------------------------------
| ADDRESS | METHOD |       ROUTE       |                    HANDLER                     |         MIDDLEWARE          |
----------|--------|-------------------|------------------------------------------------|------------------------------
| :8199   | ALL    | /*                | github.com/gogf/gf/v2/net/ghttp.MiddlewareCORS | GLOBAL MIDDLEWARE           |
----------|--------|-------------------|------------------------------------------------|------------------------------
| :8199   | ALL    | /api.v2/user/list | main.main.func1.1                              | main.MiddlewareAuth         |
|         |        |                   |                                                | main.MiddlewareErrorHandler |
----------|--------|-------------------|------------------------------------------------|------------------------------
```

In this example, the post-middleware checks whether an internal server error occurred and returns a friendly fallback message instead of exposing sensitive internal error details to clients. In real-world projects, you may also inspect the response buffer (such as `JSON` payloads) or combine strict routing with `ghttp.MiddlewareHandlerResponse` to return a standardized response envelope; see [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin).

After running this example, visit [http://127.0.0.1:8199/api.v2/user/list?token=123456](http://127.0.0.1:8199/api.v2/user/list?token=123456) to observe the result.

![](https://goframe.org/markdown/929f899c7b52e210c7cf4d302ff484ff.png)

## Custom Log Handling

Let's extend the previous example to print request logs—including status code, request path, and error message—to the terminal. Here we use "global middleware" so that all dynamic requests are intercepted, including `404` requests.

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	token := r.Get("token")
	if token.String() == "123456" {
		r.Middleware.Next()
	} else {
		r.Response.WriteStatus(http.StatusForbidden)
	}
}

func MiddlewareLog(r *ghttp.Request) {
	r.Middleware.Next()
	errStr := ""
	if err := r.GetError(); err != nil {
		errStr = err.Error()
	}
	g.Log().Print(r.Context(), r.Response.Status, r.URL.Path, errStr)
}

func main() {
	s := g.Server()
	s.SetConfigWithMap(g.Map{
		"AccessLogEnabled": false,
		"ErrorLogEnabled":  false,
	})
	s.Use(MiddlewareLog, ghttp.MiddlewareCORS)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAuth)
		group.ALL("/user/list", func(r *ghttp.Request) {
			panic("Oops, I made a mistake!")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

![](https://goframe.org/markdown/d743fcfd45b71ebdfa2b7522ac31a1a2.png)

Here we registered the global logging middleware `MiddlewareLog` and built-in CORS middleware `ghttp.MiddlewareCORS`, while the authentication middleware `MiddlewareAuth` is bound only to the `/api.v2` route group.

After running the server, request [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list) and [http://127.0.0.1:8199/api.v2/user/list?token=123456](http://127.0.0.1:8199/api.v2/user/list?token=123456) to compare the responses; the terminal outputs logs similar to:

```text
2026-12-18T14:04:00.823+08:00 403 /api.v2/user/list
2026-12-18T14:04:05.128+08:00 500 /api.v2/user/list Oops, I made a mistake!
```
