---
title: "Cookie"
url: "https://goframe.org/en/docs/web/cookie"
markdown_url: "https://goframe.org/en/docs/web/cookie.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server"
published: "2024-11-24"
updated: "2026-12-21"
description: "A complete guide to HTTP Cookie management using ghttp.Cookie in GoFrame. Covers accurate API signatures and examples for Get, Set, SetCookie, SetHttpCookie, Remove, and SessionId helpers, explains CookieOptions (SameSite, Secure, HttpOnly) and global ServerConfig Cookie settings, and demonstrates how to configure browser-session cookies."
keywords: ["Cookie", "GoFrame", "GoFrame Framework", "ghttp", "SessionId", "gfsessionid", "CookieOptions", "SameSite", "Secure", "HttpOnly", "SetCookie", "SetHttpCookie", "HTTP Server", "ServerConfig", "Session Management", "Web Development"]
---

# Cookie

## Introduction

API Documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Cookie](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Cookie)

Common methods and struct definitions:

```go
type Cookie
    func GetCookie(r *Request) *Cookie
    func (c *Cookie) Contains(key string) bool
    func (c *Cookie) Flush()
    func (c *Cookie) Get(key string, def ...string) *gvar.Var
    func (c *Cookie) GetSessionId() string
    func (c *Cookie) Map() map[string]string
    func (c *Cookie) Remove(key string)
    func (c *Cookie) RemoveCookie(key, domain, path string)
    func (c *Cookie) Set(key, value string)
    func (c *Cookie) SetCookie(key, value, domain, path string, maxAge time.Duration, options ...CookieOptions)
    func (c *Cookie) SetHttpCookie(httpCookie *http.Cookie)
    func (c *Cookie) SetSessionId(id string)

// CookieOptions provides security config for cookies
type CookieOptions struct {
    SameSite http.SameSite // Cookie SameSite property
    Secure   bool          // Cookie Secure property; enable it when the site is served over HTTPS
    HttpOnly bool          // Cookie HttpOnly property
}
```

You can obtain the `Cookie` object for the current request at any time through `*ghttp.Request`. Because both `Cookie` and `Session` are bound to the request lifecycle, they are exposed directly as public fields on `ghttp.Request` (`r.Cookie` / `r.Session`). In `GoFrame v2` strict routing controllers, you can also obtain it via `g.RequestFromCtx(ctx).Cookie`. You do not need to manually close the `Cookie` object—the `HTTP Server` automatically flushes (`Flush`) any written cookies into the response headers once request handling finishes.

Key notes:

- `Cookie.Get(key string, def ...string) *gvar.Var` returns a `*gvar.Var` generic wrapper, making type conversion convenient via `.String()`, `.Int()`, `.Bool()`, etc. If the key does not exist and no default `def` is provided, it returns `nil` (calling `.String()` or similar conversion methods on a `nil` `*gvar.Var` safely returns the zero value of that type).
- `Cookie.Set(key, value string)` applies the server's default domain (`cookieDomain`), path (`cookiePath`), expiration (`cookieMaxAge`, default `365d`), and security options (`cookieSameSite`, `cookieSecure`, `cookieHttpOnly`).

In addition, `Cookie` provides two convenience methods for `SessionId`:

1. `Cookie.GetSessionId()` retrieves the `SessionId` sent in the current request's cookies. Each session has a unique `SessionId`, or an empty string if the client did not send one.
2. `Cookie.SetSessionId(id string)` writes a custom `SessionId` into the response `Cookie` for the client (typically a browser) to store. Its TTL uses `ServerConfig.SessionCookieMaxAge` (default `24h`), and it inherits the server's global `Cookie` domain, path, and security options.

:::tip
The default cookie name for storing `SessionId` is `gfsessionid` (customizable via `ServerConfig.SessionIdName` or `s.SetSessionIdName(...)`).
:::

## Basic Usage Example

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	s := g.Server()
	s.BindHandler("/cookie", func(r *ghttp.Request) {
		datetime := r.Cookie.Get("datetime")
		r.Cookie.Set("datetime", gtime.Datetime())
		r.Response.Write("datetime:", datetime)
	})
	s.SetPort(8199)
	s.Run()
}
```

Run the program and refresh [http://127.0.0.1:8199/cookie](http://127.0.0.1:8199/cookie) multiple times to see the previously saved timestamp update on each request.

In `GoFrame v2` strict routing (`func(ctx context.Context, req *Req) (res *Res, err error)`), retrieve `*ghttp.Request` via `g.RequestFromCtx(ctx)` to read or write cookies:

```go
r := g.RequestFromCtx(ctx)
token := r.Cookie.Get("token").String()
r.Cookie.Set("token", "example-token")
```

## `Cookie` Security Options and Global Configuration

### Setting Security Attributes on a Single Cookie

Pass the optional `options ...CookieOptions` argument to `SetCookie` to control `SameSite`, `Secure`, and `HttpOnly` per cookie:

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
	s.BindHandler("/set", func(r *ghttp.Request) {
		r.Cookie.SetCookie(
			"token",
			"abcdef123456",
			"",
			"/",
			24*time.Hour,
			ghttp.CookieOptions{
				SameSite: http.SameSiteLaxMode,
				Secure:   true,
				HttpOnly: true,
			},
		)
		r.Response.Write("ok")
	})
	s.SetPort(8199)
	s.Run()
}
```

If you need fine-grained control over all standard library `*http.Cookie` fields (such as `RawExpires`, `MaxAge`, or `Partitioned`), call `r.Cookie.SetHttpCookie(&http.Cookie{...})` directly. For more details on cross-site `SameSite` behavior, see [SameSite Configuration](https://goframe.org/en/docs/web/senior-same-site).

### Global `ServerConfig` Cookie Settings

To apply consistent defaults across all cookies written with `r.Cookie.Set(...)` and `r.Cookie.SetSessionId(...)`, configure the global `Cookie` fields in your server configuration file or via `SetConfigWithMap`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `cookieMaxAge` | `time.Duration` | `365d` | Default `Cookie` expiration duration |
| `cookiePath` | `string` | `"/"` | Default `Cookie` valid path (also applies to the `SessionId` cookie) |
| `cookieDomain` | `string` | `""` | Default `Cookie` valid domain; defaults to the current request domain when empty (also applies to the `SessionId` cookie) |
| `cookieSameSite` | `string` | `""` | Global `SameSite` policy: `"lax"`, `"none"`, or `"strict"` (lowercase); empty uses default mode (also applies to the `SessionId` cookie) |
| `cookieSecure` | `bool` | `false` | Whether cookies are only sent over `HTTPS` connections (also applies to the `SessionId` cookie; defaults to `false` for plain `HTTP` compatibility, and is recommended to enable in production `HTTPS` deployments) |
| `cookieHttpOnly` | `bool` | `false` | Whether to prevent client-side `JavaScript` access to cookies (also applies to the `SessionId` cookie) |

YAML configuration example:

```yaml
server:
  address:        ":8199"
  cookieMaxAge:   "7d"
  cookiePath:     "/"
  cookieDomain:   ""
  cookieSameSite: "lax"
  cookieSecure:   true
  cookieHttpOnly: true
```

Go code example (`cookieSameSite`, `cookieSecure`, and `cookieHttpOnly` do not have dedicated `Set*` methods and must be set through `SetConfig`, `SetConfigWithMap`, or a configuration file):

```go
s := g.Server()
_ = s.SetConfigWithMap(g.Map{
	"cookieSameSite": "lax",
	"cookieSecure":   true,
	"cookieHttpOnly": true,
})
```

For full server configuration details, see [Configuration](https://goframe.org/en/docs/web/server-config).

## `Cookie` Session Expiry

By default, a `Cookie` expires after `1` year (`365d`). If you want a cookie to expire automatically when the user's browser session ends, like this:

![](https://goframe.org/markdown/6aca8ffefa9db267e2a4ecf1423ba6be.png)

Simply write it with `SetCookie` and pass `0` for `maxAge`:

```go
r.Cookie.SetCookie("MyCookieKey", "MyCookieValue", "", "/", 0)
```

Similarly, to make the `SessionId` cookie expire with the browser session, set `sessionCookieMaxAge` to `"0"` in configuration (or call `s.SetSessionCookieMaxAge(0)`).
