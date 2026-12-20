---
title: "Middleware - FAQ"
url: "https://goframe.org/en/docs/web/router-middleware-faq"
markdown_url: "https://goframe.org/en/docs/web/router-middleware-faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-中间件拦截器"
published: "2024-11-24"
updated: "2026-12-18"
description: "Common questions and best practices for modifying HTTP request parameters and request bodies in GoFrame middleware, covering custom parameter overriding (SetParam), source-specific setters (SetQuery and SetForm), ReloadParam cache-reset caveats after editing RawQuery or Body, and repeatable body reads via MakeBodyRepeatableRead."
keywords: ["GoFrame", "GoFrame Framework", "Middleware", "FAQ", "Request Parameters", "Parameter Overriding", "SetParam", "SetQuery", "SetForm", "ReloadParam", "Request Body", "MakeBodyRepeatableRead", "GetBody", "Custom Parameters", "ghttp.Request", "HTTP Request"]
---

# Middleware - FAQ

## How to Modify Request Parameters in Middleware

Before modifying request parameters, make sure you are familiar with how GoFrame parses request inputs: [Request 🔥](https://goframe.org/en/docs/web/request).

### Custom Parameter Overriding (Recommended)

The simplest way to modify request parameters is to set **custom parameters** via `r.SetParam(key, value)` or `r.SetParamMap(data)` to override client-submitted values. Because custom parameters have the highest parsing priority (`router < query < body < form < custom`), any **unified parameter retrieval** (not restricted to a single input source) uses the custom values to override values from other sources. This approach is widely used—especially with strict routing, where binding into a request `struct` relies on unified parameter retrieval under the hood.

Note that if downstream code fetches parameters using source-specific getters such as `r.GetQuery` or `r.GetForm`, custom parameter overriding will not apply; whereas `r.Get`, `r.GetRequest`, and strict-route struct binding all respect custom parameters.

### Modifying Parameters for Specific Input Sources

If you need to modify parameters for a specific input source, there are two common options:

1. **Write directly into the parsed `Query`/`Form` maps**:
   - `r.SetQuery(key string, value any)`: sets or overrides a key in the parsed query map (internally triggers `r.parseQuery()` first and records the custom query key), taking effect for both `r.GetQuery` and unified retrieval.
   - `r.SetForm(key string, value any)`: sets or overrides a key in the parsed form map (internally triggers `r.parseForm()` first), taking effect for both `r.GetForm` and unified retrieval.
2. **Modify raw `r.URL.RawQuery` or `r.Body` and reload**:
   - You can also alter `r.URL.RawQuery` or replace `r.Body` directly in middleware, then call `r.ReloadParam()` to signal that parameters should be re-parsed on the next access.

:::warning
Calling `r.ReloadParam()` resets the internal `parsedQuery`, `parsedForm`, and `parsedBody` flags to `false` and clears the `bodyContent` cache. When `parseQuery()` runs again (if `r.URL.RawQuery != ""`), it rebuilds `queryMap` from `r.URL.RawQuery` and clears custom keys previously set via `r.SetQuery`; similarly, `parseForm()` re-parses form data from the body.

Therefore, when combining raw `RawQuery`/`Body` edits with `SetQuery`/`SetForm`, **always modify the raw data and call `r.ReloadParam()` FIRST, and call `r.SetQuery` / `r.SetForm` AFTER** (custom parameters set via `r.SetParam` live in a separate map and are not cleared by `r.ReloadParam()`).
:::

Example:

```go
func MiddlewareModifyParam(r *ghttp.Request) {
	// 1. If editing raw query string, update it and call ReloadParam first
	q := r.URL.Query()
	q.Set("source", "gateway")
	r.URL.RawQuery = q.Encode()
	r.ReloadParam()

	// 2. Call SetQuery / SetForm after ReloadParam so custom keys are not wiped
	r.SetQuery("tenantId", "1001")
	r.SetForm("operator", "system")

	// 3. Or set highest-priority custom parameters directly (read by strict routes and r.Get)
	r.SetParam("traceUser", "alice")

	r.Middleware.Next()
}
```

## Precautions for Modifying Request `Body` in Middleware

A common pitfall when reading or modifying `r.Body` in middleware is that the standard library's `http.Request.Body` can only be read once—subsequent reads return empty bytes or `io.EOF`. GoFrame's `ghttp.Request` provides the following mechanisms to handle this cleanly:

1. **Repeatable non-destructive reads**: Calling `r.GetBody()` or `r.GetBodyString()` allows reading the same body content multiple times. On first access, GoFrame reads `r.Body` and automatically calls `r.MakeBodyRepeatableRead(true)` to wrap `r.Body` with a repeatable `io.ReadCloser` (for example, the built-in `ghttp.MiddlewareJsonBody` uses this mechanism; see [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin)).
2. **Explicitly enabling repeatable reads**: If downstream handlers or third-party libraries read `r.Body` directly via the standard library (`io.ReadAll(r.Body)`), call `r.MakeBodyRepeatableRead(true)` in a pre-middleware so `r.Body` can be read repeatedly throughout the request lifecycle.
3. **Rewriting or decrypting `r.Body`**: When replacing the request body in middleware (for instance, decrypting an encrypted payload or transforming JSON fields), perform these steps in order:
   - Reassign `r.Body` using `io.NopCloser(bytes.NewReader(newBody))`;
   - Update `r.ContentLength = int64(len(newBody))` (because GoFrame's body/form parser returns early when `r.ContentLength == 0`);
   - Call `r.ReloadParam()` to clear stale parameter caches (and optionally call `r.MakeBodyRepeatableRead(true)` if downstream code also reads `r.Body` directly).

Complete example:

```go
package main

import (
	"bytes"
	"io"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareRewriteBody(r *ghttp.Request) {
	// Read the original body non-destructively (calls MakeBodyRepeatableRead(true) internally)
	rawBody := r.GetBody()
	if len(rawBody) > 0 {
		// Example: transform or decrypt rawBody into newBody
		newBody := bytes.TrimSpace(rawBody)

		// Reassign r.Body and r.ContentLength, then reset cached parsed parameters
		r.Body = io.NopCloser(bytes.NewReader(newBody))
		r.ContentLength = int64(len(newBody))
		r.ReloadParam()

		// Enable repeatable reads if downstream code reads standard r.Body directly
		r.MakeBodyRepeatableRead(true)
	}
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareRewriteBody)
		group.POST("/echo", func(r *ghttp.Request) {
			r.Response.Write(r.GetBodyString())
		})
	})
	s.SetPort(8199)
	s.Run()
}
```
