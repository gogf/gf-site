---
title: "BasicAuth Authentication"
url: "https://goframe.org/en/docs/web/senior-basic-auth"
markdown_url: "https://goframe.org/en/docs/web/senior-basic-auth.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2026-12-18"
updated: "2026-12-18"
description: "A complete guide to HTTP Basic Authentication using GoFrame's built-in ghttp.Request.BasicAuth(user, pass, tips...) method. Covers Authorization header parsing and 401/403 response rules, complete usage examples in group middleware, HookBeforeServe (protecting OpenAPI/Swagger or PProf), and single handlers, testing via curl and GoFrame HTTPClient, plus security best practices with HTTPS/TLS and multi-user constant-time verification."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "BasicAuth", "HTTP Basic Authentication", "Authorization", "WWW-Authenticate", "401 Unauthorized", "403 Forbidden", "Endpoint Auth", "Middleware Auth", "Hook Auth", "Protect Swagger", "Protect PProf", "HTTPClient BasicAuth", "Web Security"]
---

# BasicAuth Authentication

## Introduction

`HTTP Basic Authentication` (RFC 7617) is a lightweight authentication scheme built into HTTP: clients send credentials in the `Authorization` header formatted as `Basic <Base64(username:password)>`, and the server validates them before serving the resource. When credentials are missing or invalid, the server responds with `401 Unauthorized` and a `WWW-Authenticate` header, prompting browsers to display a native login dialog.

`GoFrame`'s `ghttp.Request` provides a built-in `BasicAuth` method, ideal for quickly protecting internal admin consoles, `Swagger/OpenAPI` specs, `PProf` profiling endpoints, operational probes, or staging pages.

### Method Signature & Header Constants

```go
// Validate HTTP Basic Auth credentials; returns true on success, or writes a 401/403 response and returns false
func (r *Request) BasicAuth(user, pass string, tips ...string) bool
```

`net/ghttp` also exports the corresponding canonical HTTP header constants:

```go
const (
	HeaderAuthorization   = "Authorization"
	HeaderWwwAuthenticate = "Www-Authenticate"
)
```

Parameters:

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `user` | `string` | Yes | Expected username |
| `pass` | `string` | Yes | Expected password |
| `tips` | `...string` | No | Optional authentication realm string written to `Www-Authenticate: Basic realm="..."`; defaults to `"Need Login"` if omitted or empty |

## Authentication Flow & Status Codes

When `r.BasicAuth(user, pass, tips...)` is called, it evaluates the `Authorization` header as follows:

| Request Condition | HTTP Status Code | Response Header / Body | Return Value |
| --- | --- | --- | --- |
| Missing `Authorization` header | `401 Unauthorized` | Sets `Www-Authenticate: Basic realm="<tips or Need Login>"` | `false` |
| Malformed `Authorization` header (no space separator, scheme is not `Basic`, invalid Base64, or decoded payload lacks `:`) | `403 Forbidden` | Writes decode error message to body if Base64 decoding fails | `false` |
| Username or password does not match `user`/`pass` | `401 Unauthorized` | Sets `Www-Authenticate: Basic realm="<tips or Need Login>"` | `false` |
| Username and password match | Unchanged (proceeds normally) | None | `true` |

:::warning
`r.BasicAuth(...)` only sets the `401`/`403` status/header and returns `bool`—it does **NOT** automatically abort downstream execution!

- In a **middleware** or **route handler**, you MUST explicitly `return` (without calling `r.Middleware.Next()`) when `r.BasicAuth(...)` returns `false`;
- In a **`HookBeforeServe` hook**, you MUST call `r.ExitAll()` to stop the subsequent route handler from running.
:::

## Usage Examples

### 1. Protecting a Route Group with Middleware (Recommended)

Apply Basic Auth to an entire route prefix via group middleware:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareBasicAuth(r *ghttp.Request) {
	if !r.BasicAuth("admin", "123456", "Admin Area") {
		return
	}
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/admin", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareBasicAuth)
		group.GET("/dashboard", func(r *ghttp.Request) {
			r.Response.Write("Welcome to Admin Dashboard!")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

:::tip
If the same route group also uses `ghttp.MiddlewareHandlerResponse`, register `MiddlewareBasicAuth` **before (outside)** `MiddlewareHandlerResponse` so unauthorized requests return a clean `401`/`403` response without being rewritten into a JSON wrapper.
:::

### 2. Protecting OpenAPI / Swagger and PProf via `HookBeforeServe`

`OpenAPI`, `Swagger` (including static assets), and `PProf` routes can be protected cleanly via `HookBeforeServe`—remember to call `r.ExitAll()` on failure:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func hookBasicAuth(r *ghttp.Request) {
	if !r.BasicAuth("ops", "s3cr3t!", "Restricted Area") {
		r.ExitAll()
		return
	}
}

func main() {
	s := g.Server()
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.EnablePProf("/debug/pprof")

	// Protect OpenAPI, Swagger, and PProf endpoints with Basic Auth hook
	s.BindHookHandler("/api.json", ghttp.HookBeforeServe, hookBasicAuth)
	s.BindHookHandler("/swagger/*", ghttp.HookBeforeServe, hookBasicAuth)
	s.BindHookHandler("/debug/pprof/*", ghttp.HookBeforeServe, hookBasicAuth)

	s.SetPort(8199)
	s.Run()
}
```

### 3. Inline Usage in a Single Handler

```go
s.BindHandler("/internal/metrics", func(r *ghttp.Request) {
	if !r.BasicAuth("monitor", "pass123", "Metrics") {
		return
	}
	r.Response.Write("metrics ok")
})
```

## Client Requests & Testing

### Testing with `curl`

```bash
# Without credentials: returns 401 Unauthorized and Www-Authenticate header
curl -i http://127.0.0.1:8199/admin/dashboard

# With valid credentials: returns 200 OK
curl -i -u admin:123456 http://127.0.0.1:8199/admin/dashboard
```

### Calling with `GoFrame HTTPClient`

`gclient.Client` provides both `SetBasicAuth` and chainable `BasicAuth` methods, automatically encoding credentials in Base64 and setting the `Authorization` header:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// Option 1: Chainable per-request Basic Auth
	resp1, err := g.Client().BasicAuth("admin", "123456").Get(ctx, "http://127.0.0.1:8199/admin/dashboard")
	if err != nil {
		panic(err)
	}
	defer resp1.Close()
	fmt.Println("status:", resp1.StatusCode, "body:", resp1.ReadAllString())

	// Option 2: Client-level Basic Auth
	client := g.Client().SetBasicAuth("admin", "123456")
	fmt.Println("content:", client.GetContent(ctx, "http://127.0.0.1:8199/admin/dashboard"))
}
```

## Security Best Practices & Multi-User Extension

### 1. Always Combine with `HTTPS / TLS` in Production

:::caution
HTTP Basic Auth **encodes** `username:password` with Base64—it does **NOT encrypt** credentials. Over plain HTTP, credentials can be trivially decoded if intercepted. In production, always serve Basic Auth endpoints over `HTTPS` (see [HTTPS & TLS](https://goframe.org/en/docs/web/senior-https)) or restrict them to private networks/VPNs, and inject credentials via configuration or environment variables rather than hardcoding them in source code.
:::

### 2. Multi-User or Dynamic Credential Verification

The built-in `r.BasicAuth(user, pass, tips...)` is designed for a single static credential pair. For **multiple users**, **database/config-backed lookup**, or timing-attack-resistant password comparison, combine Go's standard `r.Request.BasicAuth()` with `crypto/subtle.ConstantTimeCompare`:

```go
package main

import (
	"crypto/subtle"
	"net/http"

	"github.com/gogf/gf/v2/net/ghttp"
)

var allowedUsers = map[string]string{
	"alice": "alice-secret",
	"bob":   "bob-secret",
}

func MiddlewareMultiBasicAuth(r *ghttp.Request) {
	username, password, ok := r.Request.BasicAuth()
	expectedPass, exists := allowedUsers[username]
	if !ok || !exists || subtle.ConstantTimeCompare([]byte(password), []byte(expectedPass)) != 1 {
		r.Response.Header().Set(ghttp.HeaderWwwAuthenticate, `Basic realm="Multi-User Area"`)
		r.Response.WriteHeader(http.StatusUnauthorized)
		return
	}
	r.SetCtxVar("auth_user", username)
	r.Middleware.Next()
}
```
