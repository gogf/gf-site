---
title: "Registration - Group Routing"
url: "https://goframe.org/en/docs/web/router-registering-group"
markdown_url: "https://goframe.org/en/docs/web/router-registering-group.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to group routing with RouterGroup in GoFrame, covering Server.Group, Domain.Group, nested subgroups, and Clone, along with chainable methods including Bind, ALL/GET/PUT/POST/DELETE/PATCH/HEAD/CONNECT/OPTIONS/TRACE, REST, Hook, Middleware, and Map/ALLMap. Includes runnable examples for strict-route binding, hierarchical route management, built-in MiddlewareCORS usage, and batch registration."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "Group Routing", "RouterGroup", "Router Registration", "Group.Bind", "Domain.Group", "HTTP Method", "Middleware", "MiddlewareCORS", "Batch Registration", "Hierarchical Registration", "RESTful Style", "Hook", "Clone", "Strict Routing"]
---

# Registration - Group Routing

Group routing is the primary route registration method used in production business projects.

## Group Routing

The `GoFrame` framework supports group routing registration. You can specify a `prefix` for a route group (or pass `/` to register under the root path), and all routes registered within that group inherit the prefix. **Group routing registration is the recommended route registration approach**.

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#RouterGroup](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#RouterGroup)

```go
// Create a router group (on Server, Domain, or as a nested subgroup)
func (s *Server) Group(prefix string, groups ...func(group *RouterGroup)) *RouterGroup
func (d *Domain) Group(prefix string, groups ...func(group *RouterGroup)) *RouterGroup
func (g *RouterGroup) Group(prefix string, groups ...func(group *RouterGroup)) *RouterGroup

// Clone the current router group (preserving its prefix and middleware slice)
func (g *RouterGroup) Clone() *RouterGroup

// Batch-bind strict-route controller objects or handler functions (recommended in GoFrame v2)
func (g *RouterGroup) Bind(handlerOrObject ...any) *RouterGroup

// Register HTTP Method routes (all return *RouterGroup for method chaining)
func (g *RouterGroup) ALL(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) GET(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) PUT(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) POST(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) DELETE(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) PATCH(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) HEAD(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) CONNECT(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) OPTIONS(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) TRACE(pattern string, object any, params ...any) *RouterGroup

// Register RESTful controller object routes
func (g *RouterGroup) REST(pattern string, object any) *RouterGroup

// Register hook event callbacks
func (g *RouterGroup) Hook(pattern string, hook HookName, handler HandlerFunc) *RouterGroup

// Middleware binding
func (g *RouterGroup) Middleware(handlers ...HandlerFunc) *RouterGroup

// Batch registration
func (g *RouterGroup) Map(m map[string]any)
func (g *RouterGroup) ALLMap(m map[string]any)
```

**Brief Introduction:**

1. The `Group` method creates a router group object on either `*ghttp.Server` or `*ghttp.Domain` for domain-scoped routing (see [Registration - Domain Routing](https://goframe.org/en/docs/web/router-registering-domain)), and supports arbitrarily deep nested subgroups via `group.Group(...)`.
2. `Bind` is the core engineering method in `GoFrame v2` for batch-binding one or more strict-route controller objects or handler functions; route paths and HTTP methods are declared via `g.Meta` tags on request structs and automatically inherit the group prefix and middlewares (see [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router)).
3. Methods named after an `HTTP Method` (`GET`/`PUT`/`POST`/`DELETE`/`PATCH`/`HEAD`/`CONNECT`/`OPTIONS`/`TRACE`) bind routes for that specific HTTP method; `ALL` registers all HTTP methods; `REST` registers `RESTful` controller object routes. All of these return `*RouterGroup` to support chaining.
4. `Hook` registers event callbacks (such as `ghttp.HookBeforeServe`, `ghttp.HookAfterServe`, etc.) under the current group prefix. `Clone` returns a copy of the current group (cloning its prefix and middleware slice) so chained or branched registrations do not mutate each other's middlewares.
5. `Middleware` binds one or more middlewares to the routes in the current group; see [Router - Middleware](https://goframe.org/en/docs/web/router-middleware) for details.

## Simple Example

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.ALL("/all", func(r *ghttp.Request) {
			r.Response.Write("all")
		})
		group.GET("/get", func(r *ghttp.Request) {
			r.Response.Write("get")
		})
		group.POST("/post", func(r *ghttp.Request) {
			r.Response.Write("post")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After execution, the terminal prints out the routing table as follows:

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |   ROUTE   |     HANDLER     | MIDDLEWARE
----------|---------|---------|--------|-----------|-----------------|------------
  default | default | :8199   | ALL    | /api/all  | main.main.func1 |
----------|---------|---------|--------|-----------|-----------------|------------
  default | default | :8199   | GET    | /api/get  | main.main.func2 |
----------|---------|---------|--------|-----------|-----------------|------------
  default | default | :8199   | POST   | /api/post | main.main.func3 |
----------|---------|---------|--------|-----------|-----------------|------------
```

Among them, `/api/get` only allows `GET` requests, `/api/post` only allows `POST` requests, and `/api/all` allows all HTTP methods.

Let's test with `curl`:

1. `/api/get`

```bash
$ curl http://127.0.0.1:8199/api/get
get
$ curl -X POST http://127.0.0.1:8199/api/get
Not Found
```

2. `/api/post`

```bash
$ curl http://127.0.0.1:8199/api/post
Not Found
$ curl -X POST http://127.0.0.1:8199/api/post
post
```

3. `/api/all`

```bash
$ curl http://127.0.0.1:8199/api/all
all
$ curl -X POST http://127.0.0.1:8199/api/all
all
$ curl -X DELETE http://127.0.0.1:8199/api/all
all
$ curl -X OPTIONS http://127.0.0.1:8199/api/all
all
```

## Strict-Route Binding - `Bind`

In `GoFrame v2` projects, the recommended approach is to bind strict-route controllers (struct pointers or values) or strict-route handler functions via `group.Bind`, paired with the standardized response middleware `ghttp.MiddlewareHandlerResponse`:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserInfoReq struct {
	g.Meta `path:"/user/info" method:"get"`
	Id     int `v:"required|min:1"`
}

type UserInfoRes struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

type UserCtrl struct{}

func (c *UserCtrl) Info(ctx context.Context, req *UserInfoReq) (res *UserInfoRes, err error) {
	return &UserInfoRes{
		Id:   req.Id,
		Name: "john",
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/api/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(
			new(UserCtrl),
		)
	})
	s.SetPort(8199)
	s.Run()
}
```

After startup, `/user/info` is automatically combined with the group prefix `/api/v1` and registered as `GET /api/v1/user/info`. See [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router) for more details.

## Hierarchical Registration

:::tip
The hierarchical routing registration style of the `GoFrame` framework is inspired by the `PHP Laravel` framework. ![(wink)](https://goframe.org/markdown/22d2651e9bfb79cd3fa730d451630ae9.svg)
:::

Hierarchical route registration is strongly recommended as it keeps route definitions clean and intuitive. Let's look at a comprehensive example using middlewares, `HOOK` callbacks, and routes bound to different `HTTP Methods`:

```go
package main

import (
	"fmt"
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	if r.Get("token").String() != "123456" {
		r.Response.WriteStatus(http.StatusForbidden)
		return
	}
	r.Middleware.Next()
}

// Demonstrates a custom CORS middleware; in real projects you can use the built-in ghttp.MiddlewareCORS directly
func MiddlewareCORS(r *ghttp.Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}

func MiddlewareLog(r *ghttp.Request) {
	r.Middleware.Next()
	fmt.Println(r.Response.Status, r.URL.Path)
}

func main() {
	s := g.Server()
	s.Use(MiddlewareLog)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAuth, MiddlewareCORS)
		group.GET("/test", func(r *ghttp.Request) {
			r.Response.Write("test")
		})
		group.Group("/order", func(group *ghttp.RouterGroup) {
			group.GET("/list", func(r *ghttp.Request) {
				r.Response.Write("list")
			})
			group.PUT("/update", func(r *ghttp.Request) {
				r.Response.Write("update")
			})
		})
		group.Group("/user", func(group *ghttp.RouterGroup) {
			group.GET("/info", func(r *ghttp.Request) {
				r.Response.Write("info")
			})
			group.POST("/edit", func(r *ghttp.Request) {
				r.Response.Write("edit")
			})
			group.DELETE("/drop", func(r *ghttp.Request) {
				r.Response.Write("drop")
			})
		})
		group.Group("/hook", func(group *ghttp.RouterGroup) {
			group.Hook("/*", ghttp.HookBeforeServe, func(r *ghttp.Request) {
				r.Response.Write("hook any")
			})
			group.Hook("/:name", ghttp.HookBeforeServe, func(r *ghttp.Request) {
				r.Response.Write("hook name")
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

:::tip
`ghttp` includes a built-in default CORS middleware `ghttp.MiddlewareCORS` whose implementation is identical to `MiddlewareCORS` above (`r.Response.CORSDefault()` followed by `r.Middleware.Next()`). In production code you do not need to write it manually—pass `group.Middleware(MiddlewareAuth, ghttp.MiddlewareCORS)` directly. See [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin) for all built-in middlewares.
:::

After execution, the registered route list looks like this:

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |        ROUTE         |       HANDLER       |               MIDDLEWARE
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | ALL    | /*                   | main.MiddlewareLog  | GLOBAL MIDDLEWARE
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | ALL    | /api.v2/hook/*       | main.main.func1.4.1 | HOOK_BEFORE_SERVE
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | ALL    | /api.v2/hook/:name   | main.main.func1.4.2 | HOOK_BEFORE_SERVE
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | GET    | /api.v2/order/list   | main.main.func1.2.1 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | PUT    | /api.v2/order/update | main.main.func1.2.2 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | GET    | /api.v2/test         | main.main.func1.1   | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | DELETE | /api.v2/user/drop    | main.main.func1.3.3 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | POST   | /api.v2/user/edit    | main.main.func1.3.2 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | GET    | /api.v2/user/info    | main.main.func1.3.1 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
```

## Batch Registration

### `Map`

The `Map` method can be used for batch group route registration. For the same `URI` with different `HTTP Methods`, specify the `HTTP Method` prefix according to the route pattern syntax. Example usage:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func UserGet(r *ghttp.Request) {
	r.Response.Write("get")
}

func UserDelete(r *ghttp.Request) {
	r.Response.Write("delete")
}

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Map(g.Map{
			"GET:    /user": UserGet,
			"DELETE: /user": UserDelete,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

### `ALLMap`

You can also use `ALLMap` for batch group route registration. Routes registered through this method bind the route handler/object to all `HTTP Methods`. Example usage:

```go
s := g.Server()
// Routing registration for the front-end system
s.Group("/", func(group *ghttp.RouterGroup) {
	group.Middleware(service.Middleware.Ctx)
	group.ALLMap(g.Map{
		"/":            api.Index,          // Home
		"/login":       api.Login,          // Login
		"/register":    api.Register,       // Register
		"/category":    api.Category,       // Category
		"/topic":       api.Topic,          // Topic
		"/topic/:id":   api.Topic.Detail,   // Topic - Detail
		"/ask":         api.Ask,            // Q&A
		"/ask/:id":     api.Ask.Detail,     // Q&A - Detail
		"/article":     api.Article,        // Article
		"/article/:id": api.Article.Detail, // Article - Detail
		"/reply":       api.Reply,          // Reply
		"/search":      api.Search,         // Search
		"/captcha":     api.Captcha,        // Captcha
		"/user/:id":    api.User.Index,     // User - Home
	})
	// Permission-controlled routes
	group.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(service.Middleware.Auth)
		group.ALLMap(g.Map{
			"/user":     api.User,     // User
			"/content":  api.Content,  // Content
			"/interact": api.Interact, // Interact
			"/file":     api.File,     // File
		})
	})
})
```
