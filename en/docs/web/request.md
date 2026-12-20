---
title: "Request 🔥"
url: "https://goframe.org/en/docs/web/request"
markdown_url: "https://goframe.org/en/docs/web/request.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-18"
description: "This document introduces HTTP request input processing in GoFrame through the ghttp.Request object, covering common parameter retrieval methods including Get, GetQuery, GetForm, GetRequest, GetBody, and GetJson, submission types, automatic type conversion via generic variables, parameter priority overriding rules, and how case sensitivity affects API struct binding with complete examples."
keywords: ["GoFrame", "GoFrame framework", "ghttp.Request", "request input", "parameter retrieval", "GetRequest", "GetQuery", "GetForm", "GetJson", "route parameters", "Query parameters", "Form parameters", "Body parameters", "parameter priority", "case sensitivity", "type conversion"]
---

# Request 🔥

Request input relies on the `ghttp.Request` object, which embeds the underlying `http.Request` object. `ghttp.Request` also contains a corresponding `Response` object for writing response data for the current request.

Related methods: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Request](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Request)

## Brief Introduction

The `Request` object provides a rich set of **parameter retrieval methods**, with the most common ones listed below:

| Common Methods | Description |
| --- | --- |
| `Get` | A common method for simplified parameter retrieval, alias for `GetRequest`. |
| `GetQuery` | Retrieves `Query String` parameters. When the `HTTP Method` is `GET`, `GetQuery` / `GetQueryMap` also actively triggers `Body` parameter parsing (with priority `Query > Body` for same-name parameters). |
| `GetForm` | Retrieves parameters passed via form submission. The `Content-Type` for form submissions is typically `application/x-www-form-urlencoded`, `application/form-data`, `multipart/form-data`, `multipart/mixed`, etc. |
| `GetRequest` | Retrieves all parameters submitted by the client, overriding same-name parameters according to priority regardless of submission method. |
| `Get*Struct` | Binds all request parameters of a specified submission type to a given `struct` object pointer. In most scenarios, `Parse` or standard routing is used to bind request data into request structs, as detailed in subsequent chapters. |
| `GetBody/GetBodyString` | Retrieves the raw bytes/string written into the request `body` by the client regardless of `HTTP Method` (for example, when reading raw `JSON/XML` payloads). |
| `GetJson` | Automatically parses the raw request body into a `gjson.Json` object and returns it with signature `GetJson() (*gjson.Json, error)`. For details on `gjson.Json`, see [General Codec](https://goframe.org/en/docs/components/encoding-gjson). |
| `Exit*` | Used for request flow exit control, as detailed in subsequent chapters. |

## Submission Method

In the `GoFrame` framework, parameter retrieval is not distinguished by `HTTP Method` but by parameter submission type. For example, when form parameters are submitted via `HTTP Method: POST, PUT, DELETE`, the server does not retrieve them through `GetPost`/`GetPut`/`GetDelete`, but uniformly through the `GetForm` method. The same applies to other `HTTP Methods`.

Under `GoFrame`, there are five parameter submission types:

| Submission Type | Description |
| --- | --- |
| `Router` | **Route Parameters**. Derived from route rule matching. |
| `Query` | **`Query` Parameters**. Parsed from `Query String` in the `URL`, such as `id=1&name=john` in `http://127.0.0.1/index?id=1&name=john`. |
| `Form` | **Form Parameters**. The most common submission type, typically using `Content-Type` such as `application/x-www-form-urlencoded`, `multipart/form-data`, or `multipart/mixed`. |
| `Body` | **Content Parameters**. Parameters parsed from the request `Body`, commonly used by `JSON`/`XML` requests. |
| `Custom` | **Custom Parameters**, typically managed in server middleware or handlers via `SetParam/GetParam`. |

## Parameter Type

The parameter retrieval methods support **automatic type conversion** for retrieved values. For example, given `http://127.0.0.1:8199/?amount=19.66`, `Get(xxx).String()` returns the string `"19.66"`, and `Get(xxx).Float32()`/`Get(xxx).Float64()` return `float32` and `float64` values of `19.66`. Meanwhile, `Get(xxx).Int()`/`Get(xxx).Uint()` return `19` (a floating-point string is converted to an integer by **truncating / rounding down**).

:::tip
As you may have noticed, all retrieved parameters are returned as **generic variables** (`*gvar.Var`), on which you can call conversion methods to obtain the desired data type.
:::

Usage example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("amount").String())
		r.Response.Writeln(r.Get("amount").Int())
		r.Response.Writeln(r.Get("amount").Float32())
	})
	s.SetPort(8199)
	s.Run()
}
```

After running the server, visiting [http://127.0.0.1:8199/?amount=19.66](http://127.0.0.1:8199/?amount=19.66) outputs:

```text
19.66
19
19.66
```

## Parameter Priority

What happens when parameters with the same name appear in different submission types? In `GoFrame`, different retrieval methods follow specific priority orders, where higher-priority sources override lower-priority ones:

1. `Get` and `GetRequest` methods: `Router < Query < Body < Form < Custom`. Custom parameters have the highest priority, followed by `Form`, then `Body`, and so on. For example, if both `Query` and `Form` submit a parameter named `id` with values `1` and `2` respectively, `Get("id")`/`GetForm("id")` returns `2`, while `GetQuery("id")` returns `1`.
2. `GetQuery` / `GetQueryMap` methods: `Query > Body`, meaning `Query String` parameters override same-name parameters in `Body`. Note that `GetQuery` and `GetQueryMap` actively trigger `parseBody()` **only when `r.Method == "GET"`** (non-`GET` requests such as `POST` do not actively trigger `parseBody()`). For example, in a `GET` request where `Query` and `Body` both supply `id` with values `1` and `2` respectively, `Get("id")` returns `2` while `GetQuery("id")` returns `1`.
3. `GetForm` method: Since this method only retrieves `Form` parameters, there is no cross-source priority difference.

Usage example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/input", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("amount"))
	})
	s.BindHandler("/query", func(r *ghttp.Request) {
		r.Response.Writeln(r.GetQuery("amount"))
	})
	s.SetPort(8199)
	s.Run()
}
```

After running the server, test with `curl`:

```bash
$ curl -d "amount=1" -X POST "http://127.0.0.1:8199/input?amount=100"
1
$ curl -d "amount=1" -X POST "http://127.0.0.1:8199/query?amount=100"
100
```

When accessing `/input`, the handler calls `Get("amount")`, which follows the priority rule and returns `1` from the form (`Body`). When accessing `/query`, the handler calls `GetQuery("amount")`, retrieving `100` from the `Query String`.

## Case Sensitivity

Note that **parameter names are case-sensitive**—for example, `name` and `Name` submitted by the client are two distinct parameters. When retrieving parameters directly by string key, case sensitivity rarely causes surprises, but when binding parameters into an `API` struct object, you should pay special attention. Consider the following example.

Server-side:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct{}

type PathReq struct {
	g.Meta `path:"/api/v1/*path" method:"post"`
	Path   string
}

type PathRes struct {
	Path string
}

func (c *Controller) Path(ctx context.Context, req *PathReq) (res *PathRes, err error) {
	return &PathRes{Path: req.Path}, nil
}

func main() {
	s := g.Server()
	s.SetPort(8199)
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(&Controller{})
	})
	s.Run()
}
```

The intended API design defines a route parameter `path` and binds it to the `Path` field of the `API` struct.

Client-side:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx    = gctx.New()
		client = g.Client()
	)
	client.SetPrefix("http://127.0.0.1:8199")
	for i := 0; i < 10; i++ {
		fmt.Println(client.PostContent(ctx, "/api/v1/user/info", `{"Path":"user/profile"}`))
	}
}
```

Intuitively, we might expect the server to receive the route parameter `path` as `user/info`. However, due to a client `BUG`, the request `Body` also sends a `JSON` field named `Path` with the value `user/profile`. Which value will `req.Path` hold on the server?

Running the client repeatedly produces the following output every time:

```json
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
```

Every response uses the value from `Body` rather than the route parameter. Because **parameter names are case-sensitive**, the server receives two separate parameters: the route parameter `path` and the `Body JSON` parameter `Path`. During struct conversion, `Path` in `Body JSON` is an exact-case match for the struct field `Path`, so it takes precedence over `path`.

## Documentation

## Directory Index

- [Request - Parameters](https://goframe.org/en/docs/web/request-parameters.md): Learn how ghttp.Request parses complex Query and Form parameters in GoFrame, including repeated query parameter…
- [Request - Parameter Binding](https://goframe.org/en/docs/web/request-struct-converting.md): This document details how to bind HTTP request parameters to structs and struct slices in GoFrame, covering default and…
- [Request - Validation](https://goframe.org/en/docs/web/request-validation.md): This document explains how to implement automatic HTTP request parameter validation in GoFrame using the v struct tag…
- [Request - JSON/XML](https://goframe.org/en/docs/web/request-json-xml-parameter.md): Learn how GoFrame natively parses, binds, and validates client-submitted JSON and XML request bodies, including the v2.…
- [Request - Default Value](https://goframe.org/en/docs/web/request-default-value.md): Learn how to bind default values to request input struct fields using the d or default struct tag in GoFrame. Includes…
- [Request - Custom Parameters](https://goframe.org/en/docs/web/request-custom-parameters.md): Learn how to set and retrieve custom request parameters on ghttp.Request in GoFrame, including exact signatures and…
- [Request - Context](https://goframe.org/en/docs/web/request-context.md): Learn how to use the Context object on ghttp.Request in GoFrame, covering Context, GetCtx, SetCtx, GetCtxVar, SetCtxVar…
- [Request - File Uploading](https://goframe.org/en/docs/web/request-file-uploading.md): This document provides a server-side guide to handling multipart file uploads in GoFrame, covering r.GetUploadFile and…
