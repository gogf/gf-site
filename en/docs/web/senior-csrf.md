---
title: "CSRF"
url: "https://goframe.org/en/docs/web/senior-csrf"
markdown_url: "https://goframe.org/en/docs/web/senior-csrf.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to protecting GoFrame v2 web applications against CSRF attacks using the community middleware package github.com/gogf/csrf/v2. Covers installing and importing the v2 package, csrf.Config options and default values, token validation behavior for safe vs. state-changing HTTP methods, front-end Cookie/Header integration, and runnable examples with both default and custom Cookie/SameSite configurations."
keywords: ["GoFrame", "GoFrame Framework", "CSRF Defense", "Cross-Site Request Forgery", "CSRF Attack", "XSRF", "github.com/gogf/csrf/v2", "Token Verification", "CSRF Middleware", "SameSite", "Cookie Security", "X-CSRF-Token", "RouterGroup", "ghttp", "Web Security"]
---

# CSRF

## Introduction

**Cross-Site Request Forgery** (abbreviated as **CSRF** or **XSRF**), also known as **one-click attack** or **session riding**, is an attack that coerces an authenticated user's browser into performing unintended actions on a trusted web application. Compared to Cross-Site Scripting (`XSS`), **XSS** exploits a user's trust in a particular site, whereas **`CSRF`** exploits a site's trust in the user's browser.

## How to Defend

In `GoFrame`, you can use the community-maintained `CSRF` middleware package [github.com/gogf/csrf/v2](https://github.com/gogf/csrf) to enforce `Token`-based validation on routes:

- For safe read-only HTTP methods (`GET`, `HEAD`, `OPTIONS`, `TRACE`), the middleware allows the request through; if the request `Cookie` does not yet contain a `Token`, it generates a random `Token` and sets it in the response `Cookie`.
- For state-changing HTTP methods (`POST`, `PUT`, `DELETE`, `PATCH`, etc.), the middleware reads the incoming `Token` from the HTTP `Header` named `TokenRequestKey` first, falling back to request parameters (`r.GetRequest`, covering `Form`/`Body`/`Query`, etc.), and compares it against the `Token` stored in the `Cookie`. On mismatch or missing token, it immediately returns `403 Forbidden` (`invalid CSRF token`).

## Usage

### Install and Import the Package

For GoFrame v2 projects, you must install and import the **`v2` version** of the `csrf` package:

```bash
go get -u github.com/gogf/csrf/v2
```

Import it in your Go code:

```go
import "github.com/gogf/csrf/v2"
```

:::warning
GoFrame v2 MUST import `"github.com/gogf/csrf/v2"` rather than the v1 package `"github.com/gogf/csrf"`. The v1 package returns a middleware typed as `func(*github.com/gogf/gf/net/ghttp.Request)`, which is incompatible with GoFrame v2's `group.Middleware(...)` (expecting `func(*github.com/gogf/gf/v2/net/ghttp.Request)`) and will fail to compile.
:::

### Configuration Options

`csrf.New()` uses `csrf.DefaultCSRFConfig`, or you can customize behavior with `csrf.NewWithCfg(csrf.Config{...})`:

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `Cookie` | `*http.Cookie` | `&http.Cookie{Name: "_csrf"}` | `Cookie` settings written to the client; `Cookie.Name` specifies the cookie key storing the `Token` |
| `ExpireTime` | `time.Duration` | `time.Hour * 24` | Expiration duration for the `Token` and its `Cookie` |
| `TokenLength` | `int` | `32` | Length of the randomly generated `Token` |
| `TokenRequestKey` | `string` | `"X-CSRF-Token"` | HTTP `Header` or request parameter key used to send the `Token` in subsequent requests |

### Configure Route Group Middleware

```go
s := g.Server()
s.Group("/api.v2", func(group *ghttp.RouterGroup) {
	group.Middleware(csrf.NewWithCfg(csrf.Config{
		Cookie: &http.Cookie{
			Name: "_csrf", // Token name stored in Cookie
		},
		ExpireTime:      time.Hour * 24,
		TokenLength:     32,
		TokenRequestKey: "X-Token", // Header or request param key used to read the token
	}))
	group.ALL("/csrf", func(r *ghttp.Request) {
		r.Response.Writeln(r.Method + ": " + r.RequestURI)
	})
})
```

### Front-end Integration

Once configured, before sending a state-changing request (`POST`, `PUT`, `DELETE`, etc.), the front-end reads the `_csrf` (configured via `Cookie.Name`) value from the browser `Cookie` and attaches it to the outgoing request under the `TokenRequestKey` name (e.g., `X-Token`, or `X-CSRF-Token` with default settings) in either an HTTP `Header` or form parameter to pass verification.

## Code Examples

### Using Default Configuration

```go
package main

import (
	"github.com/gogf/csrf/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(csrf.New())
		group.ALL("/csrf", func(r *ghttp.Request) {
			r.Response.Writeln(r.Method + ": " + r.RequestURI)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

### Using Custom Configuration

```go
package main

import (
	"net/http"
	"time"

	"github.com/gogf/csrf/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(csrf.NewWithCfg(csrf.Config{
			Cookie: &http.Cookie{
				Name:     "_csrf",               // Token name stored in Cookie
				Secure:   true,                  // Transmit Cookie only over HTTPS
				SameSite: http.SameSiteNoneMode, // Custom SameSite mode (None requires Secure: true)
			},
			ExpireTime:      time.Hour * 24,
			TokenLength:     32,
			TokenRequestKey: "X-Token", // Header or request param key used to read the token
		}))
		group.ALL("/csrf", func(r *ghttp.Request) {
			r.Response.Writeln(r.Method + ": " + r.RequestURI)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

:::tip
When testing the custom configuration locally over plain `HTTP` (without `HTTPS`), set `Cookie.Secure` to `false` and change `SameSite` to `http.SameSiteLaxMode` (or leave it unset); otherwise browsers will not store or send back a `Secure: true` cookie over `HTTP`.
:::

## Try It Out

Start the server and send a `GET` request to [http://localhost:8199/api.v2/csrf](http://localhost:8199/api.v2/csrf) to receive the `_csrf` cookie, then send `POST` requests with and without the matching token header to observe the protection (`403 Forbidden` is returned when the token is missing or invalid).
