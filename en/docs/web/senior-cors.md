---
title: "CORS"
url: "https://goframe.org/en/docs/web/senior-cors"
markdown_url: "https://goframe.org/en/docs/web/senior-cors.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to handling CORS cross-origin requests in the GoFrame framework. Covers the built-in ghttp.MiddlewareCORS middleware, Response CORS and DefaultCORSOptions methods, automatic Referer scheme+host fallback when the Origin header is absent, restricting trusted domains via AllowDomain, automatic OPTIONS preflight handling, and compilable examples for domain allowlists and 403 early rejection."
keywords: ["GoFrame", "GoFrame Framework", "CORS", "Cross-Origin Requests", "MiddlewareCORS", "CORSOptions", "CORSDefault", "DefaultCORSOptions", "CORSAllowedOrigin", "AllowDomain", "OPTIONS Preflight", "Origin", "Referer", "Middleware", "WebSocket CORS", "ghttp"]
---

# CORS

## Introduction

Allowing cross-origin access to APIs is typically combined with [Middleware - Intro](https://goframe.org/en/docs/web/router-middleware-intro) to uniformly configure cross-origin policies for routes under specific rules. The same approach also applies to allowing cross-origin `WebSocket` connections.

`net/ghttp` provides both a complete set of `CORS` methods on `Response` and a ready-to-use built-in middleware `ghttp.MiddlewareCORS`.

Related methods: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

```go
// Built-in default CORS middleware (calls r.Response.CORSDefault() and proceeds to the next middleware)
func MiddlewareCORS(r *Request)

// CORS control methods on Response
func (r *Response) CORS(options CORSOptions)
func (r *Response) CORSAllowedOrigin(options CORSOptions) bool
func (r *Response) CORSDefault()
func (r *Response) DefaultCORSOptions() CORSOptions
```

## `CORS` Object

`CORS` (Cross-Origin Resource Sharing) is the `W3C` standard for cross-origin HTTP requests. In the `ghttp` module, cross-origin options are configured via the `CORSOptions` struct:

```go
// See https://www.w3.org/TR/cors/ .
// CORSOptions is the options for CORS feature.
type CORSOptions struct {
	AllowDomain      []string // Used for allowing requests from custom domains
	AllowOrigin      string   // Access-Control-Allow-Origin
	AllowCredentials string   // Access-Control-Allow-Credentials
	ExposeHeaders    string   // Access-Control-Expose-Headers
	MaxAge           int      // Access-Control-Max-Age
	AllowMethods     string   // Access-Control-Allow-Methods
	AllowHeaders     string   // Access-Control-Allow-Headers
}
```

Field reference:

| Field | Header / Role | Description |
| --- | --- | --- |
| `AllowDomain` | Custom domain allowlist | List of trusted domains allowed for cross-origin requests; matches both root domains and subdomains (via `gstr.IsSubDomain`) |
| `AllowOrigin` | `Access-Control-Allow-Origin` | Origin allowed to access the resource |
| `AllowCredentials` | `Access-Control-Allow-Credentials` | Whether credentials (such as `Cookie` or `Authorization`) are allowed |
| `ExposeHeaders` | `Access-Control-Expose-Headers` | Extra response headers exposed to browser scripts |
| `MaxAge` | `Access-Control-Max-Age` | Cache duration (in seconds) for `OPTIONS` preflight responses |
| `AllowMethods` | `Access-Control-Allow-Methods` | Allowed HTTP methods |
| `AllowHeaders` | `Access-Control-Allow-Headers` | Allowed request headers |

For specification details, please refer to the `W3C` [CORS specification](https://www.w3.org/TR/cors/).

## `CORS` Configuration

### Built-in `ghttp.MiddlewareCORS` Middleware

When default CORS behavior (allowing any cross-origin request) is sufficient, you do not need to write your own middleware—simply register the built-in `ghttp.MiddlewareCORS`:

```go
group.Middleware(ghttp.MiddlewareCORS)
```

Under the hood, `ghttp.MiddlewareCORS` is implemented as:

```go
func MiddlewareCORS(r *Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}
```

### Default `CORSOptions`

For convenience, `ghttp` provides `DefaultCORSOptions()` to generate default cross-origin options, and `CORSDefault()` simply calls `r.CORS(r.DefaultCORSOptions())`.

`DefaultCORSOptions()` configures the following defaults:

- `AllowOrigin`: initialized to `"*"`;
  - If the request carries an `Origin` header, `AllowOrigin` is set to that `Origin` value;
  - If the request does not carry an `Origin` header but includes a `Referer` header, `DefaultCORSOptions()` automatically parses the `Referer` URL and uses its `scheme://host` as `AllowOrigin` (falling back to the raw `Referer` string if URL parsing fails);
- `AllowMethods`: `"GET,PUT,POST,DELETE,PATCH,HEAD,CONNECT,OPTIONS,TRACE"`;
- `AllowCredentials`: `"true"`;
- `AllowHeaders`: defaults to `Origin,Content-Type,Accept,User-Agent,Cookie,Authorization,X-Auth-Token,X-Requested-With`, and automatically appends any custom headers requested via `Access-Control-Request-Headers`;
- `MaxAge`: `3628800`.

### Restricting `Origin` Sources

In most production scenarios, you should restrict cross-origin requests to a trusted list of domains by configuring `AllowDomain` on top of `DefaultCORSOptions()`:

```go
// Custom middleware allowing cross-origin requests from specific domains
func MiddlewareCORS(r *ghttp.Request) {
	corsOptions := r.Response.DefaultCORSOptions()
	corsOptions.AllowDomain = []string{"goframe.org", "johng.cn"}
	r.Response.CORS(corsOptions)
	r.Middleware.Next()
}
```

## `OPTIONS` Preflight Request

Browsers and certain HTTP clients send an `OPTIONS` preflight request before sending non-simple `AJAX` requests to verify whether the actual request is permitted. `GoFrame`'s `Server` strictly follows the `W3C` specification for `OPTIONS`: when `r.Response.CORS(...)` or `r.Response.CORSDefault()` (including `ghttp.MiddlewareCORS`) handles an `OPTIONS` request, it automatically writes the `CORS` response headers and a `200 OK` status (if no status has been set yet) and calls `r.Request.ExitAll()` to terminate early without executing downstream business handlers.

## Usage Examples

### Example 1: Basic Usage

Let's start with a simple endpoint without CORS enabled:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

The API URL is [http://localhost:8199/api.v1/order](http://localhost:8199/api.v1/order), which does not allow cross-origin access by default. Open a page on a different origin (for example, a site that loads `jQuery` for quick debugging), press `F12` to open DevTools, and run the following `AJAX` request in the `Console`:

```javascript
$.get("http://localhost:8199/api.v1/order", function(result){
    console.log(result)
});
```

The result is as follows:

![](https://goframe.org/markdown/06b316cb2a487071cf4be67a3481dac3.png)

The browser rejects the request with a CORS error. Now update the server code to register the built-in `ghttp.MiddlewareCORS` middleware directly:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareCORS)
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

Here, `group.Middleware(ghttp.MiddlewareCORS)` attaches the built-in default CORS middleware to the `/api.v1` route group, invoking `r.Response.CORSDefault()` before every handler in the group so all endpoints under `/api.v1` allow cross-origin access.

Return to the browser console and execute the `AJAX` request again—it now succeeds:

![](https://goframe.org/markdown/46045bd28217115525ef3db08eec309b.png)

For finer-grained control over cross-origin policies, configure a `CORSOptions` struct and pass it to `r.Response.CORS(corsOptions)`.

### Example 2: Authorizing Specific Cross-Origin Domains

In most applications, you only want to allow cross-origin requests from trusted domains. The following example restricts cross-origin access to `goframe.org` and `baidu.com` (and their subdomains):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareCORS(r *ghttp.Request) {
	corsOptions := r.Response.DefaultCORSOptions()
	corsOptions.AllowDomain = []string{"goframe.org", "baidu.com"}
	r.Response.CORS(corsOptions)
	r.Middleware.Next()
}

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareCORS)
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

### Example 3: Custom Origin Verification and Early Rejection

Notice an important detail in Example 2: when the request's `Origin` is not in `AllowDomain`, `r.Response.CORS(corsOptions)` omits the `Access-Control-Allow-Origin` response header (causing the browser to block the response), yet the server still calls `r.Middleware.Next()` and executes the full endpoint business logic.

To reject unauthorized cross-origin requests on the server side before executing any business logic, check `r.Response.CORSAllowedOrigin(corsOptions)` in your middleware first: proceed only if it returns `true`, and otherwise return `403 Forbidden` immediately.

:::note
`CORSAllowedOrigin` returns `true` when `corsOptions.AllowDomain` is `nil` or when the request does not include an `Origin` header (such as same-origin or non-browser server-to-server requests).
:::

In the following example, only cross-origin requests from `goframe.org` (and its subdomains) are permitted; cross-origin requests from any other domain are rejected immediately with `403`:

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareCORS(r *ghttp.Request) {
	corsOptions := r.Response.DefaultCORSOptions()
	corsOptions.AllowDomain = []string{"goframe.org"}
	if !r.Response.CORSAllowedOrigin(corsOptions) {
		r.Response.WriteStatus(http.StatusForbidden)
		return
	}
	r.Response.CORS(corsOptions)
	r.Middleware.Next()
}

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareCORS)
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```
