---
title: "Response - JSON/XML"
url: "https://goframe.org/en/docs/web/response-json-xml"
markdown_url: "https://goframe.org/en/docs/web/response-json-xml.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to returning JSON, JSONP, and XML responses using ghttp.Response in GoFrame. Covers exact no-return-value method signatures for WriteJson, WriteJsonExit, WriteJsonP, WriteJsonPExit, WriteXml, and WriteXmlExit, accurate Content-Type headers (application/json, application/javascript, text/xml), and JSONP callback parameter handling with runnable examples."
keywords: ["GoFrame", "GoFrame Framework", "JSON", "XML", "JSONP", "Response Output", "ghttp.Response", "WriteJson", "WriteJsonExit", "WriteJsonP", "WriteJsonPExit", "WriteXml", "WriteXmlExit", "Content-Type", "HTTP Server"]
---

# Response - JSON/XML

## Related Methods

```go
func (r *Response) WriteJson(content any)
func (r *Response) WriteJsonExit(content any)
func (r *Response) WriteJsonP(content any)
func (r *Response) WriteJsonPExit(content any)
func (r *Response) WriteXml(content any, rootTag ...string)
func (r *Response) WriteXmlExit(content any, rootTag ...string)
```

`Response` provides native support for outputting `JSON`, `JSONP`, and `XML` formats:

1. `WriteJson*` outputs `JSON` data from any type (`string`, `[]byte`, `map`, `struct`, etc.) and automatically sets the response header `Content-Type: application/json`.
2. `WriteJsonP*` outputs `JSONP` data and automatically sets the response header `Content-Type: application/javascript`.
3. `WriteXml*` outputs `XML` data from any type, supports customizing the root element name via the optional `rootTag` parameter (defaults to `doc`), and automatically sets the response header `Content-Type: text/xml`.
4. All 6 methods have **no return value**: when `content` is a `string` or `[]byte`, it is written directly to the response buffer as-is; for other types, serialization is performed automatically, and any encoding error triggers an internal `panic` that the framework catches and turns into an HTTP `500` error response.

:::tip
The `Write*Exit` variants immediately call `r.Exit()` after writing content to terminate the current handler, serving as a convenient alternative to `return`.
:::

## `JSON`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/json", func(r *ghttp.Request) {
			r.Response.WriteJson(g.Map{
				"id":   1,
				"name": "john",
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After starting the server, test it with `curl`:

```bash
$ curl -i http://127.0.0.1:8199/json
HTTP/1.1 200 OK
Content-Type: application/json
Server: GoFrame HTTP Server
Date: Sun, 05 Jan 2020 02:49:31 GMT
Content-Length: 22

{"id":1,"name":"john"}
```

## `JSONP`

`WriteJsonP` retrieves the callback function name via `r.Request.Get("callback")` (regardless of submission method—`Query`, `Form`, `Body`, etc., although browser `JSONP` requests typically pass `callback` in the `Query` string). If a non-empty `callback` parameter is present, the JSON payload is wrapped as `callback(jsonData)`; otherwise, the raw `JSON` payload is written directly.

:::note
If the `content` passed to `WriteJsonP` is already a `string` or `[]byte`, it is written directly to the response without performing `JSON` marshaling or `callback` wrapping.
:::

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/jsonp", func(r *ghttp.Request) {
			r.Response.WriteJsonP(g.Map{
				"id":   1,
				"name": "john",
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After starting the server, test it with `curl`:

```bash
$ curl -i "http://127.0.0.1:8199/jsonp?callback=MyCallback"
HTTP/1.1 200 OK
Content-Type: application/javascript
Server: GoFrame HTTP Server
Date: Sun, 05 Jan 2020 02:50:42 GMT
Content-Length: 34

MyCallback({"id":1,"name":"john"})
```

## `XML`

`WriteXml` uses `doc` as the default root element name, and you can customize it via the optional second argument `rootTag` (for example, `r.Response.WriteXml(data, "user")`).

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/xml", func(r *ghttp.Request) {
			r.Response.Write(`<?xml version="1.0" encoding="UTF-8"?>`)
			r.Response.WriteXml(g.Map{
				"id":   1,
				"name": "john",
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After starting the server, test it with `curl`:

```bash
$ curl -i http://127.0.0.1:8199/xml
HTTP/1.1 200 OK
Content-Type: text/xml
Server: GoFrame HTTP Server
Date: Sun, 05 Jan 2020 03:00:55 GMT
Content-Length: 76

<?xml version="1.0" encoding="UTF-8"?><doc><id>1</id><name>john</name></doc>
```
