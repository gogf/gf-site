---
title: "Standard Router - Usage"
url: "https://goframe.org/en/docs/web/router-registering-strict-router-usage"
markdown_url: "https://goframe.org/en/docs/web/router-registering-strict-router-usage.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册 / 路由注册-规范路由"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive usage guide for GoFrame v2 strict routing, covering handler signatures and return types (removal of mandatory Req/Res suffix checks since v2.8.0 with generic and non-pointer support), unified registration via Group.Bind and BindHandler, standardized structs and v2.10.4 body:\"*\" top-level JSON array request bodies, automatic validation, MiddlewareHandlerResponse skip rules, and v2.9 GetMetaTag route metadata access."
keywords: ["GoFrame", "GoFrame Framework", "Strict Routing", "Standard Router", "Handler Signature", "Request Struct", "Response Struct", "Generic Response", "body Tag", "JSON Array Body", "Group.Bind", "BindHandler", "Data Validation", "MiddlewareHandlerResponse", "GetMetaTag", "OpenAPIv3", "RequestFromCtx"]
---

# Standard Router - Usage

## Router Method Definition

As shown in the basic example, a strict-route handler follows a fixed two-input, two-output signature:

```go
func Handler(ctx context.Context, req *Request) (res *Response, err error)
```

Both input parameters and both output parameters are required:

| Parameter | Description | Notes |
| --- | --- | --- |
| `ctx context.Context` | Context | Must implement `context.Context`. `Server` automatically extracts it from the incoming request and passes it to the handler. |
| `req *Request` | Request Object | Must be a **pointer to a struct**. Even if no request parameters are needed, define an empty struct because it also carries `g.Meta` route metadata. |
| `res` | Response Object | **Not restricted to a struct pointer.** While `*XxxRes` is recommended, generic response structs (e.g., `*PageRes[T]`), slices (e.g., `[]Item`), primitive types, or `any` are all supported. |
| `err error` | Error Object | Must implement `error`. `Server` uses it to determine whether handler execution succeeded or failed. |

## Unified Router Registration

### `Group.Bind` Method

We recommend organizing route handlers as controller objects and registering them together via the `Bind` method on a **route group**. Under strict routing, route paths and HTTP methods are declared via `g.Meta` tags on request structs, while the route group supplies shared path prefixes and middlewares:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(
			ghttp.MiddlewareCORS,
			ghttp.MiddlewareHandlerResponse,
		)
		// Public routes
		group.Bind(
			new(PublicCtrl),
		)
		// Sub-group requiring authentication
		group.Group("/", func(group *ghttp.RouterGroup) {
			group.Middleware(MiddlewareAuth)
			group.Bind(
				new(UserCtrl),
				new(ContentCtrl),
			)
		})
	})
	s.Run()
}
```

### `BindHandler` Method

You can also register a single strict-route handler function directly via `BindHandler`:

```go
s := g.Server()
s.BindHandler("/user/{uid}", func(ctx context.Context, req *SaveReq) (res *SaveRes, err error) {
	// ...
	return &SaveRes{}, nil
})
```

## Standardized Parameter Structure

Request and response structs are central to strict routing. A request struct declares both input fields and API metadata (path, HTTP method, summary, tags, etc.) via `g.Meta`. Structured contracts make API evolution, cross-team collaboration, long-term maintenance, and automatic `OpenAPIv3` specification generation straightforward.

:::tip
Starting from **`v2.8.0`**, `GoFrame` removed the mandatory runtime check requiring strict-route input/output struct names to end with `Req`/`Res`:
- Naming request structs `XxxReq` and response structs `XxxRes` is now a **recommended convention** rather than a hard constraint;
- **Generic response structs** (such as `PageRes[T]` or `CommonRes[T]`) as well as non-struct-pointer types (slices, primitives, etc.) are supported directly for the first return value `res`.
:::

Example of standard request/response structs and a generic response struct:

```go
package v1

import "github.com/gogf/gf/v2/frame/g"

// Create content request
type ContentCreateReq struct {
	g.Meta     `path:"/content" method:"post" summary:"Create content API" tags:"Content"`
	Type       string   `json:"type"     v:"required#Content type is required"     dc:"Content model type"`
	CategoryId uint     `json:"cate"     v:"required#Please select a category"     dc:"Category ID"`
	Title      string   `json:"title"    v:"required#Please enter a title"         dc:"Title"`
	Content    string   `json:"content"  v:"required#Please enter content"         dc:"Content body"`
	Brief      string   `json:"brief"    dc:"Brief summary"`
	Thumb      string   `json:"thumb"    dc:"Thumbnail URL"`
	Tags       []string `json:"tags"     dc:"Tag name list"`
	Referer    string   `json:"referer"  dc:"Content referer, e.g. github/gitee"`
}

type ContentCreateRes struct {
	ContentId uint `json:"contentId" dc:"Created content ID"`
}

// Update content request
type ContentUpdateReq struct {
	g.Meta     `path:"/content/{id}" method:"put" summary:"Update content API" tags:"Content"`
	Id         uint     `json:"id"       in:"path" v:"min:1#Please select content to update" dc:"Content ID"`
	Type       string   `json:"type"     v:"required#Content type is required" dc:"Content model type"`
	CategoryId uint     `json:"cate"     v:"required#Please select a category" dc:"Category ID"`
	Title      string   `json:"title"    v:"required#Please enter a title"     dc:"Title"`
	Content    string   `json:"content"  v:"required#Please enter content"     dc:"Content body"`
	Brief      string   `json:"brief"    dc:"Brief summary"`
	Thumb      string   `json:"thumb"    dc:"Thumbnail URL"`
	Tags       []string `json:"tags"     dc:"Tag name list"`
	Referer    string   `json:"referer"  dc:"Content referer"`
}

type ContentUpdateRes struct{}

// Generic paginated response struct example
type PageRes[T any] struct {
	List  []T `json:"list"  dc:"Data list"`
	Total int `json:"total" dc:"Total count"`
}
```

:::tip
When request parameters are automatically mapped to request struct fields, field matching is case-insensitive and ignores special separator characters such as `-` and `_`.
:::

### Receiving a Top-Level `JSON` Array Request Body (`body:"*"`)

:::tip
Starting from **`v2.10.4`**, strict routing supports the `body:"*"` tag on a slice field of a request struct to receive an entire top-level `JSON` array request body (such as `[{"id":1},{"id":2}]`). `OpenAPIv3` generation also documents the field as a top-level array `requestBody` automatically.
:::

When an endpoint accepts a top-level `JSON` array body alongside path, query, header, or cookie parameters, annotate the target slice field with `body:"*"`:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type MessageItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

type BatchCreateReq struct {
	g.Meta   `path:"/batch/{bizId}" method:"post" mime:"application/json" summary:"Batch submit messages"`
	BizId    string        `json:"bizId"    in:"path" v:"required" dc:"Business ID"`
	Messages []MessageItem `json:"messages" body:"*"  v:"required" dc:"Message list (entire JSON array body)"`
}

type BatchCreateRes struct {
	BizId string `json:"bizId"`
	Count int    `json:"count"`
}

type BatchCtrl struct{}

func (BatchCtrl) Create(ctx context.Context, req *BatchCreateReq) (res *BatchCreateRes, err error) {
	return &BatchCreateRes{
		BizId: req.BizId,
		Count: len(req.Messages),
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/api/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(BatchCtrl))
	})
	s.SetPort(8199)
	s.Run()
}
```

Clients can send a top-level `JSON` array directly:

```bash
curl -X POST "http://127.0.0.1:8199/api/v1/batch/order" \
  -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"alpha"},{"id":2,"name":"beta"}]'
```

The `body:"*"` tag enforces the following constraints (violations fail immediately during route registration):

1. **Tag value must be `*`**: Only `body:"*"` is valid; any other value fails handler registration.
2. **At most one field per request struct**: Only one field in a request struct may declare `body:"*"`.
3. **Must be a non-file slice type**: The field must be a slice or pointer to a slice (e.g., `[]MessageItem`, `*[]int`). Fixed-size arrays (`[2]int`), structs, maps, primitive types, and upload file types (`*ghttp.UploadFile`, `ghttp.UploadFile`, `[]*ghttp.UploadFile`, `ghttp.UploadFiles`) are rejected.
4. **Cannot be combined with the `in` tag**: Declaring both `body:"*"` and `in:"query"` / `in:"path"` / `in:"header"` / `in:"cookie"` on the same field fails registration.
5. **Runtime format validation**: If a client submits a non-array body (such as a `JSON` object, URL-encoded form, or `multipart/form-data`), GoFrame returns a `gcode.CodeInvalidParameter` error instead of silently ignoring it. When the body is empty, the field remains its zero value (`nil`) and will not be overwritten by query or path parameters of the same name.

## Input Data Validation

The request struct is automatically validated before the `API` handler executes. If any rule fails, subsequent validation rules are stopped immediately (the `bail` validation modifier is enabled automatically). Validation is powered by GoFrame's unified validator component; see [Data Validation](https://goframe.org/en/docs/core/gvalid).

:::warning
Pay special attention: when a field has multiple validation rules including a `required*` rule, place the `required*` rule before all other rules. Because strict routing enables `bail` automatically (stopping on the first failed rule), placing `required*` later may prevent it from taking effect as expected.
:::

## Unified Return Middleware

Strict-route handlers rely on a **unified post-middleware** to format and write responses. You can use the built-in `ghttp.MiddlewareHandlerResponse` provided by `Server` or build a custom middleware based on it.

When writing a custom response middleware, retrieve the handler return value with:

```go
// GetHandlerResponse retrieves and returns the handler response object.
func (r *Request) GetHandlerResponse() any
```

Inside the post-middleware, read `r.GetHandlerResponse()` and `r.GetError()` to inspect `(res, err)` and serialize your response envelope accordingly.

:::tip
`ghttp.MiddlewareHandlerResponse` includes built-in automatic skip conditions so it never overwrites custom output or breaks streaming responses:
1. **Custom response content already written**: exits immediately when `r.Response.BufferLength() > 0 || r.Response.BytesWritten() > 0` (for example, when the handler directly wrote via `r.Response.Write`, served a file, or rendered a template);
2. **Streaming `Content-Type`**: exits immediately when the response `Content-Type` media type (parsed via `mime.ParseMediaType`) is `text/event-stream`, `application/octet-stream`, or `multipart/x-mixed-replace`.

For all built-in middlewares and recommended onion-model ordering, see [Middleware - Built-in Middleware](https://goframe.org/en/docs/web/router-middleware-builtin).
:::

## Extended Introduction

### `OpenAPIv3` Protocol

The API documentation automatically generated by `Server` follows the standard `OpenAPIv3` specification. For more details, refer to [API Document](https://goframe.org/en/docs/web/api-document).

### Retrieving Route Metadata (`GetMetaTag`)

:::tip
Starting from **`v2.9`**, GoFrame added `GetMetaTag` to both `HandlerItemParsed` and `HandlerItem`, making it easy to read standard or custom tags from a strict-route request struct's `g.Meta` either during request handling (in middleware/hooks) or when iterating over registered routes.
:::

Method signatures:

```go
// Read g.Meta tags of the matched strict route during request execution (in middleware/hooks)
func (h *HandlerItemParsed) GetMetaTag(key string) string

// Read g.Meta tags when inspecting registered routes via s.GetRoutes()
func (h *HandlerItem) GetMetaTag(key string) string
```

Usage example:

```go
type UserDeleteReq struct {
	g.Meta `path:"/user/{id}" method:"delete" summary:"Delete user" perm:"user:delete"`
	Id     int64 `json:"id" in:"path" v:"min:1"`
}

// 1. Dynamically read route metadata per request inside middleware
func MiddlewarePermission(r *ghttp.Request) {
	if perm := r.GetServeHandler().GetMetaTag("perm"); perm != "" {
		g.Log().Infof(r.Context(), "required permission: %s", perm)
	}
	r.Middleware.Next()
}

// 2. Inspect registered routes after setup (e.g., to sync permission definitions)
func collectPermissions(s *ghttp.Server) {
	for _, route := range s.GetRoutes() {
		if !route.IsServiceHandler {
			continue
		}
		if perm := route.Handler.GetMetaTag("perm"); perm != "" {
			g.Log().Infof(context.Background(), "%s %s -> %s", route.Method, route.Route, perm)
		}
	}
}
```

### `Request` Object in `Ctx`

You can retrieve the `*ghttp.Request` object from `ctx` using `ghttp.RequestFromCtx` or `g.RequestFromCtx`.

Method signature:

```go
func RequestFromCtx(ctx context.Context) *Request
```

Usage example:

```go
func (c *cHello) Hello(ctx context.Context, req *apiv1.HelloReq) (res *apiv1.HelloRes, err error) {
	g.RequestFromCtx(ctx).Response.Writeln("Hello World!")
	return
}
```
