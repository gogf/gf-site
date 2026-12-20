---
title: "Status Code Handling"
url: "https://goframe.org/en/docs/web/senior-status-handler"
markdown_url: "https://goframe.org/en/docs/web/senior-status-handler.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to custom HTTP status code handling in GoFrame HTTP Server, covering Server and Domain-scoped BindStatusHandler and BindStatusHandlerByMap, custom 404/403/500 responses and r.Response.RedirectTo redirects, plus critical response buffer clearing (ClearBuffer / WriteOver) precautions when using ghttp.MiddlewareHandlerResponse."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "Status Code Handling", "BindStatusHandler", "BindStatusHandlerByMap", "Domain", "404", "403", "500", "Error Page", "RedirectTo", "ClearBuffer", "WriteOver", "MiddlewareHandlerResponse", "Response Buffer"]
---

# Status Code Handling

You can customize how `HTTP Server` handles specific non-`200` HTTP status codes—for example, rendering custom error pages, returning custom payloads, or redirecting users for `404`, `403`, or `500` responses.

Related methods:

```go
func (s *Server) BindStatusHandler(status int, handler HandlerFunc)
func (s *Server) BindStatusHandlerByMap(handlerMap map[int]HandlerFunc)

func (d *Domain) BindStatusHandler(status int, handler HandlerFunc)
func (d *Domain) BindStatusHandlerByMap(handlerMap map[int]HandlerFunc)
```

As shown above, you can register custom status callbacks using `BindStatusHandler` or `BindStatusHandlerByMap`, and also scope them to specific domains via `s.Domain(...)` (domain-specific status handlers take priority over default-domain server handlers; multiple handlers registered for the same status code run in registration order unless `r.Exit()` or `r.ExitAll()` is called).

## Basic Usage

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("halo world!")
	})
	s.BindStatusHandler(404, func(r *ghttp.Request) {
		r.Response.WriteOver("This is customized 404 page")
	})
	s.SetPort(8199)
	s.Run()
}
```

After starting the server, visit an unbound route such as [http://127.0.0.1:8199/test](http://127.0.0.1:8199/test) to see the expected output: `This is customized 404 page`.

Another common pattern for web error pages is redirecting users to a dedicated error route. Inside a status handler callback, use `r.Response.RedirectTo`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/status/:status", func(r *ghttp.Request) {
		r.Response.Write("woops, status ", r.Get("status"), " found")
	})
	s.BindStatusHandler(404, func(r *ghttp.Request) {
		r.Response.RedirectTo("/status/404")
	})
	s.SetPort(8199)
	s.Run()
}
```

Visiting a non-existent URL such as [http://127.0.0.1:8199/test](http://127.0.0.1:8199/test) redirects the browser to [http://127.0.0.1:8199/status/404](http://127.0.0.1:8199/status/404) and displays: `woops, status 404 found`.

## Batch Registration

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindStatusHandlerByMap(map[int]ghttp.HandlerFunc{
		403: func(r *ghttp.Request) { r.Response.WriteOver("403") },
		404: func(r *ghttp.Request) { r.Response.WriteOver("404") },
		500: func(r *ghttp.Request) { r.Response.WriteOver("500") },
	})
	s.SetPort(8199)
	s.Run()
}
```

`BindStatusHandlerByMap` registers multiple status code handlers in a single call. When the server responds with `403`, `404`, or `500`, the corresponding custom output is returned.

## Precautions

### 1. Clearing the Response Buffer with `MiddlewareHandlerResponse`

Custom status handlers execute during the final response stage (`handleResponse`) whenever the HTTP status code is not `200`. Prior to this stage, handlers, default error paths, or middlewares may have already written content into the response buffer.

:::warning
**Important**: If `GoFrame`'s default response middleware `ghttp.MiddlewareHandlerResponse` is registered globally (e.g., `s.Use(ghttp.MiddlewareHandlerResponse)`), for non-`200` status codes like `404` or `403` the middleware writes a default JSON payload (such as `{"code":65,"message":"Not Found","data":null}`) and sets `Content-Type: application/json` **before** your custom status handler runs.

Calling `r.Response.Write(...)` or `r.Response.Writeln(...)` directly will **append** your output after that JSON buffer, producing corrupted responses. Always call `r.Response.ClearBuffer()` first, or use `r.Response.WriteOver(...)` / `r.Response.WriteOverExit(...)` to replace the buffer cleanly—and update the `Content-Type` header if returning HTML or plain text.
:::

Example (overwriting output alongside `ghttp.MiddlewareHandlerResponse`):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.BindStatusHandler(404, func(r *ghttp.Request) {
		// Clear the default JSON written by MiddlewareHandlerResponse (or use WriteOver directly)
		r.Response.ClearBuffer()
		r.Response.Header().Set("Content-Type", "text/html; charset=utf-8")
		r.Response.Write("<h1>404 - Page Not Found</h1>")
	})
	s.SetPort(8199)
	s.Run()
}
```

For more on response buffer operations, see [Buffer Control](https://goframe.org/en/docs/web/response-buffering). For details on the built-in response middleware, see [Built-in Middlewares](https://goframe.org/en/docs/web/router-middleware-builtin).

### 2. Interaction with Authentication and Server Plugins

- If you bind custom handlers for `401` or `403` on endpoints protected with [BasicAuth Authentication](https://goframe.org/en/docs/web/senior-basic-auth) (`r.BasicAuth(...)`), preserve the `Www-Authenticate` response header so browser login dialogs continue to work properly.
- To bundle shared routes, middlewares, and custom status handlers into a reusable module across projects, register status handlers inside a plugin's `Install(s *ghttp.Server)` method; see [Server Plugin Development](https://goframe.org/en/docs/web/senior-plugin).
