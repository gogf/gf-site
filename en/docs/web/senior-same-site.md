---
title: "SameSite"
url: "https://goframe.org/en/docs/web/senior-same-site"
markdown_url: "https://goframe.org/en/docs/web/senior-same-site.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to configuring the Cookie SameSite attribute in GoFrame HTTP Server using three approaches: global ServerConfig options (cookieSameSite, cookieSecure, cookieHttpOnly affecting both regular and Session cookies), per-cookie r.Cookie.SetCookie with ghttp.CookieOptions, and low-level r.Cookie.SetHttpCookie, along with the HTTPS requirement for SameSite=None."
keywords: ["SameSite Settings", "GoFrame", "GoFrame Framework", "ghttp", "Cookie", "CookieOptions", "ServerConfig", "cookieSameSite", "cookieSecure", "cookieHttpOnly", "SetCookie", "SetHttpCookie", "HTTPS", "Secure", "HttpOnly", "Cross-Site Request", "Chrome89", "CSRF Protection"]
---

# SameSite

## Introduction to `SameSite`

The `Cookie` `SameSite` attribute controls whether browsers automatically include cookies on cross-site requests. It is a key defense against `CSRF` (Cross-Site Request Forgery) attacks and cross-site data leaks.

The mapping between `ServerConfig.CookieSameSite` and Go standard library `net/http` constants is as follows:

| `ServerConfig.CookieSameSite` | Go Standard Library Constant | Behavior |
| --- | --- | --- |
| `""` / `"default"` | `http.SameSiteDefaultMode` | Does not emit an explicit `SameSite` attribute; uses the browser default (typically `Lax` in modern browsers). |
| `"lax"` | `http.SameSiteLaxMode` | Sends cookies on safe top-level cross-site navigations (e.g., `GET` link clicks), while blocking cross-site subrequests (e.g., `POST` forms, images, `AJAX`). |
| `"strict"` | `http.SameSiteStrictMode` | Strictest mode: cookies are only sent on strictly same-site requests and never on cross-site requests. |
| `"none"` | `http.SameSiteNoneMode` | Sends cookies on all cross-site requests; **requires `Secure: true` and `HTTPS`**. |

:::note
`Server.GetCookieSameSite()` matches **lowercase** values (`"lax"`, `"none"`, `"strict"`). Any other value or an empty string falls back to `http.SameSiteDefaultMode`.
:::

### Reference Documents

- [https://web.dev/samesite-cookies-explained/](https://web.dev/samesite-cookies-explained/)
- [https://web.dev/samesite-cookie-recipes/](https://web.dev/samesite-cookie-recipes/)
- [https://web.dev/schemeful-samesite/](https://web.dev/schemeful-samesite/)

### Different Schemes Are Cross-Site Since Chrome 89

Starting with `Chrome 89`, browsers enforce Schemeful Same-Site: requests between different schemes on the same domain (e.g., `http://example.com` and `https://example.com`) are treated as cross-site:

- [https://www.chromestatus.com/feature/5096179480133632](https://www.chromestatus.com/feature/5096179480133632)

## How to Configure

`GoFrame` supports three ways to configure `SameSite`, from server-wide defaults to per-cookie overrides.

### Approach 1: Global `ServerConfig` Options (Recommended)

`ghttp.ServerConfig` natively provides `cookieSameSite`, `cookieSecure`, and `cookieHttpOnly`. Once configured, they automatically apply to:

1. All application cookies written via `r.Cookie.Set(key, value)`;
2. The default `Session Cookie` written via `r.Cookie.SetSessionId(id)` (default key: `gfsessionid`).

#### Via Configuration File

Configure under the `server` node in `config.yaml`:

```yaml
server:
  address:        ":8080"
  cookieSameSite: "lax"    # Options: "lax", "none", "strict" (lowercase)
  cookieSecure:   true     # Transmit cookie only over HTTPS
  cookieHttpOnly: true     # Prevent client-side JavaScript access to cookie
```

#### Via Go Code

`Server` provides getter methods (`GetCookieSameSite()`, `GetCookieSecure()`, `GetCookieHttpOnly()`), without standalone `Set*` methods. In Go code, configure them via `s.SetConfig(...)` or `s.SetConfigWithMap(...)`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	_ = s.SetConfigWithMap(g.Map{
		"cookieSameSite": "lax",
		"cookieSecure":   false, // Can be false for local HTTP testing; set true for production HTTPS
		"cookieHttpOnly": true,
	})
	s.BindHandler("/", func(r *ghttp.Request) {
		// Automatically inherits cookieSameSite, cookieSecure, and cookieHttpOnly from ServerConfig
		r.Cookie.Set("test", "1234")
		r.Response.Write("ok")
	})
	s.SetAddr("127.0.0.1:8080")
	s.Run()
}
```

### Approach 2: Per-Cookie `r.Cookie.SetCookie` with `ghttp.CookieOptions`

To set `SameSite`, `Secure`, and `HttpOnly` for an individual cookie, pass `ghttp.CookieOptions` as the optional argument to `r.Cookie.SetCookie`:

```go
type CookieOptions struct {
	SameSite http.SameSite // Cookie SameSite property
	Secure   bool          // Cookie Secure property
	HttpOnly bool          // Cookie HttpOnly property
}
```

Complete example:

```go
package main

import (
	"net/http"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Cookie.SetCookie(
			"token",
			"1234",
			"",
			"/",
			24*time.Hour,
			ghttp.CookieOptions{
				SameSite: http.SameSiteNoneMode,
				Secure:   true,
				HttpOnly: true,
			},
		)
		r.Response.Write("ok")
	})
	// SameSite=None with Secure=true requires HTTPS
	s.EnableHTTPS("certs/server.crt", "certs/server.key")
	s.SetHTTPSAddr("127.0.0.1:8443")
	s.Run()
}
```

### Approach 3: Low-Level `r.Cookie.SetHttpCookie`

If you need full control over all standard library `*http.Cookie` fields (such as `MaxAge`, `RawExpires`, `Partitioned`, etc.), call `r.Cookie.SetHttpCookie` directly:

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Cookie.SetHttpCookie(&http.Cookie{
			Name:     "test",
			Value:    "1234",
			Path:     "/",
			HttpOnly: true,
			Secure:   true,
			SameSite: http.SameSiteNoneMode, // Custom SameSite=None; must be paired with Secure: true over HTTPS
		})
		r.Response.Write("ok")
	})
	s.EnableHTTPS("certs/server.crt", "certs/server.key")
	s.SetHTTPSAddr("127.0.0.1:8443")
	s.Run()
}
```

:::warning
**HTTPS Prerequisite**: Modern browsers (Chrome 80+, Firefox, Safari, Edge, etc.) strictly require `SameSite=None` to be paired with `Secure: true` and served over **`HTTPS`** (either directly by `ghttp.Server` or behind a TLS-terminating reverse proxy/gateway).

If you send a `SameSite=None; Secure` cookie over plain `HTTP` (such as `http://127.0.0.1:8080`), browsers will refuse to store it or refuse to send it back on subsequent requests.
:::

## Related Documentation

- [Cookie](https://goframe.org/en/docs/web/cookie)
- [HTTPS & TLS](https://goframe.org/en/docs/web/senior-https)
- [CSRF Protection](https://goframe.org/en/docs/web/senior-csrf)
