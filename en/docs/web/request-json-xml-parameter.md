---
title: "Request - JSON/XML"
url: "https://goframe.org/en/docs/web/request-json-xml-parameter"
markdown_url: "https://goframe.org/en/docs/web/request-json-xml-parameter.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how GoFrame natively parses, binds, and validates client-submitted JSON and XML request bodies, including the v2.10.6 AutoDecodingBodyDisabled strict decoding setting, invalid JSON/XML error reporting, JSON array body binding via body:\"*\" and r.Parse(&slice), precision-safe r.GetJson() with StrNumber, and ghttp.MiddlewareJsonBody."
keywords: ["GoFrame", "GoFrame framework", "request input", "JSON", "XML", "AutoDecodingBodyDisabled", "Content-Type", "GetJson", "StrNumber", "MiddlewareJsonBody", "JSON array", "body tag", "Parse", "CodeInvalidParameter", "data validation", "ghttp"]
---

# Request - JSON/XML

Starting from `GoFrame v1.11`, `ghttp.Request` provides native support for client-submitted `JSON` and `XML` request bodies, making parameter retrieval, struct binding, and validation straightforward.

## Example 1, Simple Example

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writef("name: %v, pass: %v", r.Get("name"), r.Get("pass"))
	})
	s.SetPort(8199)
	s.Run()
}
```

After running the server, test submitting different formats using `curl`:

1. `Query` Data Format

```bash
$ curl "http://127.0.0.1:8199/?name=john&pass=123"
name: john, pass: 123
```

2. `Form` Submission

```bash
$ curl -d "name=john&pass=123" "http://127.0.0.1:8199/"
name: john, pass: 123
```

3. `JSON` Data Format

```bash
$ curl -H "Content-Type: application/json" -d '{"name":"john","pass":"123"}' "http://127.0.0.1:8199/"
name: john, pass: 123

# With automatic body decoding enabled by default, omitting Content-Type also works
$ curl -d '{"name":"john","pass":"123"}' "http://127.0.0.1:8199/"
name: john, pass: 123
```

4. `XML` Data Format

```bash
$ curl -H "Content-Type: application/xml" -d '<?xml version="1.0" encoding="UTF-8"?><doc><name>john</name><pass>123</pass></doc>' "http://127.0.0.1:8199/"
name: john, pass: 123

$ curl -d '<doc><name>john</name><pass>123</pass></doc>' "http://127.0.0.1:8199/"
name: john, pass: 123
```

## Example 2, Object Conversion and Validation

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/util/gvalid"
)

type RegisterReq struct {
	Name  string `p:"username"  v:"required|length:6,30#Please enter account|Account length should be between:{min} to:{max}"`
	Pass  string `p:"password1" v:"required|length:6,30#Please enter password|Password is too short"`
	Pass2 string `p:"password2" v:"required|length:6,30|same:password1#Please confirm password|Password is too short|Passwords do not match"`
}

type RegisterRes struct {
	Code  int    `json:"code"`
	Error string `json:"error"`
	Data  any    `json:"data"`
}

func main() {
	s := g.Server()
	s.BindHandler("/register", func(r *ghttp.Request) {
		var req *RegisterReq
		if err := r.Parse(&req); err != nil {
			// Validation error.
			if v, ok := err.(gvalid.Error); ok {
				r.Response.WriteJsonExit(RegisterRes{
					Code:  1,
					Error: v.FirstError().Error(),
				})
			}
			// Other error (e.g., invalid JSON/XML body).
			r.Response.WriteJsonExit(RegisterRes{
				Code:  1,
				Error: err.Error(),
			})
		}
		// ...
		r.Response.WriteJsonExit(RegisterRes{
			Data: req,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

Test with `curl`:

1. `JSON` Data Format

```bash
$ curl -H "Content-Type: application/json" -d '{"username":"johngcn","password1":"123456","password2":"123456"}' "http://127.0.0.1:8199/register"
{"code":0,"error":"","data":{"Name":"johngcn","Pass":"123456","Pass2":"123456"}}

$ curl -H "Content-Type: application/json" -d '{"username":"johngcn","password1":"123456","password2":"1234567"}' "http://127.0.0.1:8199/register"
{"code":1,"error":"Passwords do not match","data":null}
```

2. `XML` Data Format

```bash
$ curl -H "Content-Type: application/xml" -d '<?xml version="1.0" encoding="UTF-8"?><doc><username>johngcn</username><password1>123456</password1><password2>123456</password2></doc>' "http://127.0.0.1:8199/register"
{"code":0,"error":"","data":{"Name":"johngcn","Pass":"123456","Pass2":"123456"}}

$ curl -H "Content-Type: application/xml" -d '<?xml version="1.0" encoding="UTF-8"?><doc><username>johngcn</username><password1>123456</password1><password2>1234567</password2></doc>' "http://127.0.0.1:8199/register"
{"code":1,"error":"Passwords do not match","data":null}
```

## Controlling Automatic Body Decoding: `AutoDecodingBodyDisabled`

In Example 1, `curl -d '{...}'` succeeds even without `-H "Content-Type: application/json"` because `ghttp.Server` enables relaxed body sniffing by default (`AutoDecodingBodyDisabled: false`).

Starting from `v2.10.6`, `ghttp.ServerConfig` introduces the `AutoDecodingBodyDisabled` option (config key `autoDecodingBodyDisabled`, default `false`) to disable automatic `JSON`/`XML` sniffing when `Content-Type` does not declare it:

| `autoDecodingBodyDisabled` | Decoding Behavior |
| --- | --- |
| `false` (default) | Relaxed automatic sniffing is enabled: in addition to explicitly declared `JSON`/`XML` content types, bodies shaped like a `JSON` object (`{...}`), a `JSON` array (`[...]` for strict routes with `body:"*"`), or `XML` (`<?xml...` or `<...>`) are decoded automatically even when `Content-Type` is omitted or non-binary. |
| `true` | Relaxed sniffing is disabled: the request body is automatically decoded **only when** `Content-Type` explicitly declares `JSON` (`application/json` or `*+json`, such as `application/problem+json`, `application/vnd.api+json`) or `XML` (`application/xml`, `text/xml`, or `*+xml`, such as `application/atom+xml`). |

:::note
Regardless of `AutoDecodingBodyDisabled`, binary media types (`application/octet-stream`, `image/*`, `audio/*`, `video/*`) and `multipart/*` request bodies are never parsed as request parameters.
:::

### Configuration

1. In `config.yaml`:

```yaml
server:
  address: ":8199"
  autoDecodingBodyDisabled: true
```

2. In Go code via `ServerConfig` or `SetConfigWithMap`:

```go
s := g.Server()
_ = s.SetConfigWithMap(g.Map{
	"autoDecodingBodyDisabled": true,
})
```

## Invalid `JSON`/`XML` Body Error Reporting

When the client explicitly declares a `JSON` or `XML` `Content-Type` header but sends a malformed body, the framework records a `gcode.CodeInvalidParameter` error rather than silently binding an empty struct:

- **Invalid `JSON` body (since `v2.10.3`)**: When `Content-Type` declares `application/json` or `*+json` (for `GET` requests, strict checking applies when the body starts with `{` or `[` to keep compatibility with legacy `GET` form bodies) and the body is invalid `JSON`, `parseBody` sets a `gcode.CodeInvalidParameter` error (`Parse JSON body failed`) via `r.SetError`.
- **Invalid `XML` body (since `v2.10.6`)**: When `Content-Type` declares `application/xml`, `text/xml`, or `*+xml` and the body is invalid `XML`, `parseBody` sets a `gcode.CodeInvalidParameter` error (`Parse XML body failed`).
- Calling `r.Parse`, `r.GetStruct`, `r.GetQueryStruct`, `r.GetFormStruct`, or using **strict routing** checks `r.GetError()` and returns the parse error directly to the caller.

For example, sending invalid `JSON` to Example 2:

```bash
$ curl -H "Content-Type: application/json" -d '{"username": "johngcn"' "http://127.0.0.1:8199/register"
{"code":1,"error":"Parse JSON body failed: unexpected end of JSON input","data":null}
```

:::tip
If `Content-Type` does not declare `JSON`/`XML` and relaxed sniffing is enabled (`autoDecodingBodyDisabled: false`), malformed `{...}` or `<...>` content does not set an error and instead falls back to default key-value parameter decoding.
:::

## Binding `JSON` Array Request Bodies

When an endpoint accepts a top-level `JSON` array body (such as `[{"id":1,"name":"john"},{"id":2,"name":"smith"}]`), `GoFrame` supports two approaches:

### Approach 1, Using `body:"*"` Tag in Strict Routing (Added in `v2.10.4`)

In a strict-routing request struct, tag a slice field with `body:"*"` to receive the entire `JSON` array request body while continuing to bind path, `Query`, or `Header` parameters into other struct fields as usual:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

type BatchCreateReq struct {
	g.Meta  `path:"/groups/{groupId}/users" method:"post" mime:"application/json"`
	GroupId int        `json:"groupId"`
	Users   []UserItem `json:"users" body:"*"`
}

type BatchCreateRes struct {
	GroupId int        `json:"groupId"`
	Count   int        `json:"count"`
	Users   []UserItem `json:"users"`
}

type Controller struct{}

func (Controller) BatchCreate(ctx context.Context, req *BatchCreateReq) (res *BatchCreateRes, err error) {
	return &BatchCreateRes{
		GroupId: req.GroupId,
		Count:   len(req.Users),
		Users:   req.Users,
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(&Controller{})
	})
	s.SetPort(8199)
	s.Run()
}
```

Test request:

```bash
$ curl -X POST -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"john"},{"id":2,"name":"smith"}]' \
  "http://127.0.0.1:8199/groups/10/users"
{"code":0,"message":"","data":{"groupId":10,"count":2,"users":[{"id":1,"name":"john"},{"id":2,"name":"smith"}]}}
```

Constraints for `body:"*"` (validated at route registration time):
1. At most **one** field per request struct may carry `body:"*"`.
2. The tag value must be `*` and cannot be combined with `in:"..."` on the same field.
3. The field type must be a slice (or pointer to a slice, e.g., `[]UserItem`, `*[]int`), not a fixed-size array, struct, `map`, interface, or upload file type (`*ghttp.UploadFile` / `ghttp.UploadFiles`).
4. Submitting a non-array body (such as a `JSON` object, form parameters, or `multipart/form-data`) returns a `gcode.CodeInvalidParameter` error.

### Approach 2, Using `r.Parse(&slice)` in Plain Handlers

In regular handlers, `r.Parse` accepts `*[]struct` or `*[]*struct`, loading the `JSON` array body via `gjson.LoadContent(r.GetBody())` and automatically validating each slice element against its struct validation tags:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

func main() {
	s := g.Server()
	s.BindHandler("/users/batch", func(r *ghttp.Request) {
		var users []*UserItem
		if err := r.Parse(&users); err != nil {
			r.Response.WriteJsonExit(g.Map{"code": 1, "error": err.Error()})
		}
		r.Response.WriteJsonExit(g.Map{"code": 0, "data": users})
	})
	s.SetPort(8199)
	s.Run()
}
```

## Parsing Dynamically with `r.GetJson()` and 64-Bit Integer Precision

To query arbitrary or deeply nested `JSON` bodies dynamically by path expression, use `r.GetJson()`:

```go
func (r *Request) GetJson() (*gjson.Json, error)
```

`r.GetJson()` reads directly from the raw request body `r.GetBody()` and parses it with `gjson.Options{Type: gjson.ContentTypeJSON, StrNumber: true}`. Because `StrNumber: true` uses `json.Number`, **large 64-bit integers (such as Snowflake IDs exceeding `2^53 - 1`) preserve exact precision** without `float64` rounding errors.

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/order", func(r *ghttp.Request) {
		j, err := r.GetJson()
		if err != nil {
			r.Response.WriteJsonExit(g.Map{"code": 1, "error": err.Error()})
		}
		// With StrNumber enabled, 64-bit integers beyond 2^53 - 1 retain full precision
		orderId := j.Get("order.id").Int64()
		buyer := j.Get("order.buyer").String()
		r.Response.WriteJson(g.Map{
			"orderId": orderId,
			"buyer":   buyer,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

For full path querying, type conversion, and manipulation features of `*gjson.Json`, refer to [General Codec - gjson](https://goframe.org/en/docs/components/encoding-gjson).

:::tip
`r.GetBody()` and `r.GetBodyString()` cache the payload and enable repeatable reads (`MakeBodyRepeatableRead(true)`), so calling `r.GetBody()`, `r.GetJson()`, and `r.Parse()` multiple times within the same request will not drain `r.Body`.
:::

## Validating JSON Bodies with `ghttp.MiddlewareJsonBody`

If a group of endpoints strictly requires every non-empty request body to be valid `JSON` (regardless of whether `Content-Type: application/json` is sent), attach the built-in `ghttp.MiddlewareJsonBody` middleware:

```go
func MiddlewareJsonBody(r *Request)
```

It reads `r.GetBody()` and, whenever `len(requestBody) > 0` and the body is not valid `JSON`, sets `r.SetError(ghttp.ErrNeedJsonBody)` (code `gcode.CodeInvalidRequest`, message `"the request body content should be JSON format"`) and stops calling `r.Middleware.Next()`. Requests with an empty body (such as typical `GET` requests) pass through normally.

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(
			ghttp.MiddlewareHandlerResponse,
			ghttp.MiddlewareJsonBody,
		)
		group.POST("/echo", func(r *ghttp.Request) {
			r.Response.WriteJson(r.GetMap())
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

Test sending non-`JSON` content with `curl`:

```bash
$ curl -X POST -d "not-a-json" "http://127.0.0.1:8199/api/echo"
{"code":66,"message":"the request body content should be JSON format","data":null}
```
