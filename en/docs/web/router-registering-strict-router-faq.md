---
title: "Standard Router - FAQ"
url: "https://goframe.org/en/docs/web/router-registering-strict-router-faq"
markdown_url: "https://goframe.org/en/docs/web/router-registering-strict-router-faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-路由注册 / 路由注册-规范路由"
published: "2024-11-24"
updated: "2026-12-18"
description: "Frequently asked questions and solutions for GoFrame v2 strict routing, including binding multiple HTTP methods or all methods via method:\"all\", receiving a top-level JSON array request body directly in a Req struct with the v2.10.4 body:\"*\" tag, and returning a JSON array directly in the Data field of Response via a slice type."
keywords: ["GoFrame", "GoFrame Framework", "Strict Routing", "Standard Router", "FAQ", "HTTP Method", "method:all", "RESTful API", "API Design", "Meta Tags", "body Tag", "JSON Array Request Body", "Top-Level JSON Array", "Response Struct", "Type Alias", "JSON Array Response"]
---

# Standard Router - FAQ

## How to support multiple `HTTP Method` submissions for the same API under strict routing

First, an API should do one thing well, and `HTTP Method` carries clear semantics (for example, in `RESTful` API design). An endpoint accepting multiple `HTTP Methods` is often a sign that the API design should be reconsidered.

Normally, a single `API` does not need multiple `HTTP Methods`. For instance, a `CRUD` user resource in `RESTful` style typically defines `4-5` distinct APIs:

```text
API Name       Method    Path
Create User    PUT       /user
User List      GET       /user
User Details   GET       /user/{uid}
Modify User    POST      /user/{uid}
Delete User    DELETE    /user/{uid}
```

If an endpoint genuinely needs to support multiple `HTTP Methods`, separate them with commas `,` in the `method` attribute of `g.Meta`:

```go
type SaveReq struct {
	g.Meta `path:"/user/{uid}" method:"put,post" summary:"Save User" tags:"User Management"`
	Uid    int64  `dc:"User ID"`
	Name   string `dc:"Username"`
	// ...
}
```

If you need an endpoint to bind **all** supported `HTTP` methods (for example, a generic webhook or proxy endpoint), set `method:"all"` (case-insensitive; GoFrame normalizes it internally to `ALL`):

```go
type WebhookReq struct {
	g.Meta `path:"/webhook" method:"all" summary:"Generic webhook endpoint"`
	// ...
}
```

## How to receive a top-level `JSON` array request body directly in a strict-route `Req` struct

:::tip
Starting from **`v2.10.4`**, `GoFrame` introduced the `body:"*"` struct field tag specifically for receiving an entire top-level `JSON` array request body (such as `[{"id":1,"name":"a"},{"id":2,"name":"b"}]`) in a strict-route request struct, with built-in support for `OpenAPIv3` documentation and validation.
:::

Declare a slice field annotated with `body:"*"` in your request struct; other fields in the same struct continue to bind path, query, `Header`, or `Cookie` parameters as usual:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type BatchItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

type BatchCreateReq struct {
	g.Meta `path:"/batch/{bizId}" method:"post" mime:"application/json" summary:"Batch create"`
	BizId  string      `json:"bizId" in:"path" v:"required" dc:"Business ID"`
	Items  []BatchItem `json:"items" body:"*"  v:"required" dc:"Batch items (entire JSON array body)"`
}

type BatchCreateRes struct {
	BizId string `json:"bizId"`
	Count int    `json:"count"`
}

type BatchCtrl struct{}

func (BatchCtrl) Create(ctx context.Context, req *BatchCreateReq) (res *BatchCreateRes, err error) {
	return &BatchCreateRes{
		BizId: req.BizId,
		Count: len(req.Items),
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

Important constraints:

- **At most one field** per request struct may declare `body:"*"`, and the tag value must be `*`.
- The field type must be a slice or pointer to a slice (e.g., `[]BatchItem`, `*[]int`), and must not be an upload file type (`UploadFile` / `UploadFiles`), fixed-size array, struct, or `map`.
- It cannot be combined with the `in` tag (e.g., `body:"*" in:"query"` fails at route registration).
- If the client submits a `JSON` object, form payload, or `multipart/form-data` instead of a `JSON` array, GoFrame returns a `gcode.CodeInvalidParameter` error.

For full details, see [Standard Router - Usage](https://goframe.org/en/docs/web/router-registering-strict-router-usage).

## How to make the `Data` field return only as an array without a named key-value pair using the default provided `Response` structure

Define the response type as a slice type (or type alias):

```go
type UserItem struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

// Defining the response type as a slice serializes Data directly as a JSON array
type UserListRes []UserItem
```

Complete Source Code: [JSON Array Response](https://goframe.org/en/examples/httpserver/response-json-array)

Result Example:

![](https://goframe.org/markdown/ad6f068521ad869d5b9c9f4be3f44681.png)
