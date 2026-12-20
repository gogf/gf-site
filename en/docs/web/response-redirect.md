---
title: "Response - Redirect"
url: "https://goframe.org/en/docs/web/response-redirect"
markdown_url: "https://goframe.org/en/docs/web/response-redirect.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2026-12-18"
description: "A practical guide to HTTP redirection in GoFrame using ghttp.Response's RedirectTo and RedirectBack methods. Explains how the Location and Referer headers work, the optional status code parameter (defaulting to 302 / http.StatusFound), and the automatic r.Request.Exit() behavior that immediately stops handler execution, with runnable examples."
keywords: ["GoFrame", "GoFrame Framework", "Response Output", "Page Redirect", "RedirectTo", "RedirectBack", "Location Header", "HTTP Redirection", "Status 302", "Status 301", "Referer Header", "ghttp.Response", "Exit", "HTTP URL", "StatusFound"]
---

# Response - Redirect

## Related Methods

You can redirect clients between pages using `RedirectTo` and `RedirectBack`, which work via the `Location` response header (`ghttp.HeaderLocation`). Related methods:

```go
func (r *Response) RedirectTo(location string, code ...int)
func (r *Response) RedirectBack(code ...int)
```

Parameters and behavior:

1. **Optional `code` parameter**: Specifies the HTTP redirect status code, defaulting to `302` (`http.StatusFound`, temporary redirect). You may explicitly pass `301` (`http.StatusMovedPermanently`), `303` (`http.StatusSeeOther`), `307` (`http.StatusTemporaryRedirect`), or `308` (`http.StatusPermanentRedirect`) as needed.
2. **Automatic handler exit**: After setting the `Location` header and status code, both `RedirectTo` and `RedirectBack` internally call `r.Request.Exit()` to terminate the current route handler immediately, so subsequent statements in the handler will not execute.

## `RedirectTo`

`RedirectTo` guides the client to a target address, which can be a relative path on the local server or a full `HTTP`/`HTTPS` URL. Example:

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
		// Uses 302 by default and calls r.Exit() automatically
		r.Response.RedirectTo("/login")
	})
	s.BindHandler("/permanent", func(r *ghttp.Request) {
		// Specify a 301 permanent redirect status code
		r.Response.RedirectTo("https://goframe.org", http.StatusMovedPermanently)
	})
	s.BindHandler("/login", func(r *ghttp.Request) {
		r.Response.Writeln("Login First")
	})
	s.SetPort(8199)
	s.Run()
}
```

After running, visit [http://127.0.0.1:8199/](http://127.0.0.1:8199/) in a browser and it will immediately redirect to [http://127.0.0.1:8199/login](http://127.0.0.1:8199/login).

## `RedirectBack`

`RedirectBack` redirects the client back to the previous page, implemented internally as `r.Response.RedirectTo(r.Request.GetReferer(), code...)`. The previous page URL is read from the `Referer` request header (normally sent by browsers when navigating from a link). Example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/page", func(r *ghttp.Request) {
		r.Response.Writeln(`<a href="/back">back</a>`)
	})
	s.BindHandler("/back", func(r *ghttp.Request) {
		r.Response.RedirectBack()
	})
	s.SetPort(8199)
	s.Run()
}
```

After running, visit [http://127.0.0.1:8199/page](http://127.0.0.1:8199/page) in a browser and click the `back` link—the browser immediately redirects back to `/page`.

:::tip
If a client visits `/back` directly or a privacy policy strips the `Referer` header, `r.GetReferer()` returns an empty string. In production, consider checking `r.GetReferer()` and falling back to `r.Response.RedirectTo("/")` when it is empty.
:::
