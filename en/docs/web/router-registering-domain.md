---
title: "Registration - Domain Routing"
url: "https://goframe.org/en/docs/web/router-registering-domain"
markdown_url: "https://goframe.org/en/docs/web/router-registering-domain.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive guide to multi-domain route registration and management via Server.Domain in GoFrame. Covers Domain group routing (Domain.Group), domain-scoped middleware (Use/BindMiddleware/BindMiddlewareDefault), handler and object binding, hooks, custom status handlers, domain-scoped PProf, and binding domains via g.Meta's domain tag in strict routing. Also explains exact matching priorities between default and specific domains as well as the no-wildcard-domain constraint."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "Domain Routing", "Multi-Domain", "Server.Domain", "Domain", "Domain.Group", "Domain.Use", "BindMiddleware", "BindHookHandler", "BindStatusHandler", "EnablePProf", "g.Meta domain", "Route Priority", "Wildcard Domain"]
---

# Registration - Domain Routing

## Introduction

When a single HTTP server process serves multiple domains (for example, `www.example.com` for the main site, `api.example.com` for APIs, and `admin.example.com` for an internal admin console), `ghttp.Server` provides the `Domain` object to isolate routes, middlewares, hooks, custom status handlers, and `PProf` endpoints by request host.

### Creating a `Domain` Object

```go
// Create a Domain manager bound to one or more comma-separated domain names
func (s *Server) Domain(domains string) *Domain
```

- **Single domain**: `s.Domain("api.example.com")`
- **Multiple domains**: `s.Domain("api.example.com, api2.example.com")` (automatically split by `,` and trimmed; all routes, middlewares, hooks, and status handlers registered on this `Domain` apply to every listed domain)
- **Inline `@domain` syntax**: Individual route patterns also support appending `@domain`, e.g., `s.BindHandler("GET:/user@api.example.com", handler)`. For organizing multiple routes, `s.Domain(...)` is recommended.

## Complete `*ghttp.Domain` API Reference

`*ghttp.Domain` mirrors `*ghttp.Server`'s registration methods scoped to its bound domains:

| Category | Method Signature | Description |
| --- | --- | --- |
| **Group Routing (Recommended)** | `Group(prefix string, groups ...func(group *RouterGroup)) *RouterGroup` | Create a domain-scoped router group supporting nested groups, strict-route `Bind`, and group middleware |
| **Function Registration** | `BindHandler(pattern string, handler any)` | Bind a single handler function |
| **Object Registration** | `BindObject(pattern string, obj any, methods ...string)` | Bind all or selected exported methods of an object |
| **Object Method Registration** | `BindObjectMethod(pattern string, obj any, method string)` | Bind a specific method of an object |
| **RESTful Registration** | `BindObjectRest(pattern string, obj any)` | Bind a RESTful controller object |
| **Domain Middleware** | `Use(handlers ...HandlerFunc)` | Register default middleware for all dynamic routes on this domain (alias of `BindMiddlewareDefault`) |
| **Default Domain Middleware** | `BindMiddlewareDefault(handlers ...HandlerFunc)` | Register middleware on `/*` for this domain |
| **Pattern Middleware** | `BindMiddleware(pattern string, handlers ...HandlerFunc)` | Register middleware matching `pattern` on this domain |
| **Hook Callback** | `BindHookHandler(pattern string, hook HookName, handler HandlerFunc)` | Register a hook handler for this domain |
| **Batch Hook Callbacks** | `BindHookHandlerByMap(pattern string, hookMap map[HookName]HandlerFunc)` | Register multiple hooks by map for this domain |
| **Custom Status Handler** | `BindStatusHandler(status int, handler HandlerFunc)` | Register a custom HTTP status code handler for this domain |
| **Batch Status Handlers** | `BindStatusHandlerByMap(handlerMap map[int]HandlerFunc)` | Register multiple status handlers by map for this domain |
| **Profiling** | `EnablePProf(pattern ...string)` | Enable PProf endpoints exclusively on this domain (default `/debug/pprof`) |

## Group Routing & Domain-Scoped Middleware (Recommended)

In production applications, combine `Domain.Group` with strict routing (see [Registration - Group Routing](https://goframe.org/en/docs/web/router-registering-group)) and domain-scoped middleware:

```go
package main

import (
	"context"
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type ApiPingReq struct {
	g.Meta `path:"/ping" method:"get"`
}
type ApiPingRes struct {
	Service string `json:"service"`
}

type ApiCtrl struct{}

func (ApiCtrl) Ping(ctx context.Context, req *ApiPingReq) (res *ApiPingRes, err error) {
	return &ApiPingRes{Service: "api"}, nil
}

func main() {
	s := g.Server()

	// 1. API domains: CORS + standardized JSON response middleware with strict-route controller
	apiDomain := s.Domain("api.example.com, api2.example.com")
	apiDomain.Use(ghttp.MiddlewareCORS)
	apiDomain.Group("/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(ApiCtrl))
	})

	// 2. Admin domain: isolated auth middleware, custom 404 handler, and domain-scoped PProf
	adminDomain := s.Domain("admin.example.com")
	adminDomain.BindMiddleware("/admin/*", func(r *ghttp.Request) {
		if !r.BasicAuth("admin", "secret", "Admin Console") {
			return
		}
		r.Middleware.Next()
	})
	adminDomain.Group("/admin", func(group *ghttp.RouterGroup) {
		group.GET("/dashboard", func(r *ghttp.Request) {
			r.Response.Write("Admin Dashboard")
		})
	})
	adminDomain.BindStatusHandler(http.StatusNotFound, func(r *ghttp.Request) {
		r.Response.Write("Admin page not found")
	})
	// Expose PProf only on admin.example.com rather than public domains
	adminDomain.EnablePProf("/debug/pprof")

	s.SetPort(8199)
	s.Run()
}
```

Test locally by passing the `Host` header:

```bash
curl -H "Host: api.example.com" http://127.0.0.1:8199/v1/ping
curl -H "Host: api2.example.com" http://127.0.0.1:8199/v1/ping
curl -H "Host: admin.example.com" -u admin:secret http://127.0.0.1:8199/admin/dashboard
```

## Object Binding & Domain Hooks

`Domain` also directly supports object binding and domain-level hook registration:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserObject struct{}

func (UserObject) Info(r *ghttp.Request) {
	r.Response.Write("user info")
}

type RestOrder struct{}

func (RestOrder) Get(r *ghttp.Request) {
	r.Response.Write("GET order")
}

func main() {
	s := g.Server()
	d := s.Domain("api.example.com")

	// Object, single method, and RESTful object registration
	d.BindObject("/user", new(UserObject))
	d.BindObjectMethod("/profile", new(UserObject), "Info")
	d.BindObjectRest("/order", new(RestOrder))

	// Domain-level hook callback
	d.BindHookHandler("/*", ghttp.HookBeforeServe, func(r *ghttp.Request) {
		r.Response.Header().Set("X-Domain", r.GetHost())
	})

	s.SetPort(8199)
	s.Run()
}
```

For more details on these features, refer to [Registration - Object](https://goframe.org/en/docs/web/router-registering-struct), [HOOK Callbacks](https://goframe.org/en/docs/web/senior-hook), [Status Code Handling](https://goframe.org/en/docs/web/senior-status-handler), and [PProf Performance Analysis](https://goframe.org/en/docs/web/senior-pprof).

## Binding Domains via `g.Meta` in Strict Routing

In strict routing, you can bind a request directly to a specific domain using the `domain:"..."` tag on `g.Meta`:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
	g.Meta `path:"/hello" method:"get" domain:"api.example.com"`
	Name   string `v:"required"`
}

type HelloRes struct {
	Message string `json:"message"`
}

type HelloCtrl struct{}

func (HelloCtrl) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	return &HelloRes{Message: "hello " + req.Name}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(HelloCtrl))
	})
	s.SetPort(8199)
	s.Run()
}
```

:::note
In `setHandler`, a non-empty `domain` tag on `g.Meta` overrides the domain derived from the pattern/group and supports **only a single domain name** (it does not split on commas). To bind the same controller to multiple domains, omit `domain` from `g.Meta` and register it under `s.Domain("a.example.com,b.example.com").Group(...)` instead.
:::

## Matching Priority & Important Constraints

Be aware of the following implementation-level matching rules and constraints in production:

### 1. Matching Priority: `default` Domain vs. Specific Domain

Routes registered directly on `Server` (e.g., `s.Group(...)`, `s.BindHandler(...)`) belong to `ghttp.DefaultDomainName` (`"default"`). Lookup priority differs by handler type:

| Handler Type | Internal Lookup Order | Effective Priority & Behavior |
| --- | --- | --- |
| **Serving Routes (Handler / Object)** | `"default"` first, then request host `r.GetHost()` | **`default` domain takes precedence**: Once a serving handler matches under `default`, a route with the same path and method under a specific domain is skipped |
| **Middlewares & Hooks** | Collects from `"default"`, then `r.GetHost()` | **Both execute**: Global middlewares/hooks registered on `default` (e.g., `s.Use(...)`) run before domain-specific middlewares/hooks |
| **Custom Status Handlers** | Request host `r.GetHost()` first, then `"default"` | **Specific domain takes precedence**: A domain-specific status handler overrides the `default` handler for that status code |

:::warning
Because `searchHandlers` searches the `default` domain first, if you register `/hello` on both `s.BindHandler("/hello", ...)` (`default`) and `s.Domain("api.example.com").BindHandler("/hello", ...)`, requests to `api.example.com/hello` will match the `default` handler!

**Best practice**: When isolating traffic by domain, register all domain-specific business routes under explicit `s.Domain(...)` objects, and reserve `default` only for shared global middlewares/hooks or non-conflicting probe routes (such as `/healthz`).
:::

### 2. Port Numbers Are Stripped Automatically

Domain matching uses `r.GetHost()`, which strips the port automatically (e.g., `Host: api.example.com:8199` resolves to `api.example.com`; IPv6 `[::1]:8199` resolves to `[::1]`). Do **not** include port numbers in `s.Domain(...)` or `g.Meta`'s `domain` tag.

### 3. Wildcard Domains (`*.example.com`) Are Not Supported

`ghttp`'s router tree indexes domains by exact map key (`serveTree[domain]`), and `parsePattern` matches domains with `([\w\.\-]+)` (excluding `*`). Therefore, **wildcard domains such as `*.example.com` are NOT supported**.

For multi-subdomain or multi-tenant architectures (e.g., `<tenant>.example.com`), use one of these patterns:

1. **Fixed set of subdomains**: List them explicitly with commas: `s.Domain("a.example.com,b.example.com,c.example.com")`;
2. **Dynamic subdomains**: Register routes on the `default` domain and inspect `r.GetHost()` in a middleware or handler to extract the tenant/subdomain:

```go
s.Use(func(r *ghttp.Request) {
	host := r.GetHost()
	if strings.HasSuffix(host, ".example.com") {
		tenant := strings.TrimSuffix(host, ".example.com")
		r.SetCtxVar("tenant", tenant)
	}
	r.Middleware.Next()
})
```
