---
title: "Request - Parameter Binding"
url: "https://goframe.org/en/docs/web/request-struct-converting"
markdown_url: "https://goframe.org/en/docs/web/request-struct-converting.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-18"
description: "This document details how to bind HTTP request parameters to structs and struct slices in GoFrame, covering default and custom parameter mapping rules, the in location tag (header, cookie, path, query) with conflict detection in standard routing, the v2.10.4 body:\"*\" tag for binding whole JSON array request bodies, and Request.Parse, ParseQuery, and ParseForm for single-struct and slice binding and validation."
keywords: ["GoFrame", "GoFrame framework", "parameter binding", "request parsing", "struct binding", "parameter mapping", "custom binding", "in tag", "Header parameter", "Cookie parameter", "JSON array request body", "body tag", "Parse", "ParseQuery", "ParseForm", "struct slice", "standard router", "data validation"]
---

# Request - Parameter Binding

## Parameter Binding

Parameter binding is a common requirement in request processing. We recommend defining inputs and outputs as `struct` objects for structured parameter maintenance. The `GoFrame` framework provides convenient parameter binding capabilities, supporting binding of client-submitted `Router` parameters, `Query` parameters, form parameters, `Header`/`Cookie` parameters, and `JSON`/`XML` body parameters to specified `struct` objects or struct slices, while maintaining flexible mapping relationships between submitted parameters and `struct` fields.

Parameter binding is primarily performed automatically through standard routes, or explicitly via `Parse` / `ParseQuery` / `ParseForm` and `Get*Struct` methods of the `Request` object in regular handlers. For complete method signatures, please refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Request](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Request).

## Parameter Mapping

### Default Rules

When binding client-submitted parameters to server-defined `struct` properties, you can rely on the default mapping rules, which are very convenient. The default binding rules are as follows:

1. Properties in the `struct` that need to be bound must be **`public properties`** (exported, starting with an uppercase letter).
2. Parameter names automatically match `struct` properties in a **`case-insensitive`** manner while **ignoring `-`/`_`/space symbols**.
3. If a match succeeds, the value is assigned to the property; otherwise, the key-value pair is ignored.

Here are some matching examples:

```text
map key name  struct property  Match?
name          Name             match
Email         Email            match
nickname      NickName         match
NICKNAME      NickName         match
Nick-Name     NickName         match
nick_name     NickName         match
nick name     NickName         match
NickName      Nick_Name        match
Nick-name     Nick_Name        match
nick_name     Nick_Name        match
nick name     Nick_Name        match
```

Since the underlying binding implementation uses the `gconv` module, the default tag priority follows `gtag.StructTagPriority` (`gconv` > `param` > `c` > `p` > `json`). For more detailed rules, please refer to the [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct) chapter.

### Custom Rules

Use custom binding rules when struct property names differ significantly from request parameter names; otherwise, prefer the default mapping rules to avoid unnecessary tag maintenance overhead.

Custom parameter binding rules are configured by adding struct tags to fields. Commonly used parameter-name tags are `p` / `param` (short form `p` is recommended), or you can directly use `json` or `c` / `gconv` tags. For example:

```go
type User struct {
	Id    int
	Name  string
	Pass1 string `p:"password1"`
	Pass2 string `p:"password2"`
}
```

Here, the `p` tag specifies the parameter name bound to each property: `password1` maps to `Pass1`, and `password2` maps to `Pass2`. Other properties follow the default mapping rules without needing explicit tags.

### Parameter Location Tag `in`

In **standard router** request structs, you can use the `in` tag (`gtag.In`) to explicitly specify where a parameter comes from. `GoFrame` supports four `in` tag values (corresponding to the `ParameterIn*` constants in `goai`):

| Tag Value | Description |
| --- | --- |
| `in:"header"` | Automatically extracts the matching parameter from `HTTP` request headers and binds it to the field (overwriting any same-name regular request parameter), and declares it as a `Header` parameter in `OpenAPIv3` documentation. |
| `in:"cookie"` | Automatically extracts the matching parameter from `HTTP` request cookies and binds it to the field (overwriting any same-name regular request parameter), and declares it as a `Cookie` parameter in `OpenAPIv3` documentation. |
| `in:"path"` | Marks the parameter as coming from route path parameters (automatically parsed at runtime along with router parameters), primarily used for API specification and `OpenAPIv3` documentation generation. |
| `in:"query"` | Marks the parameter as coming from `URL Query String` parameters (automatically parsed at runtime along with query parameters), primarily used for API specification and `OpenAPIv3` documentation generation. |

:::note
- Automatic extraction for `in:"header"` and `in:"cookie"` relies on the pre-scanning of request struct fields performed when registering standard routes. Header and cookie lookup uses the field's priority tag name (such as `p` or `json`) or field name with case-insensitive, symbol-ignoring (`-`/`_`/space) matching.
- **Conflict detection**: A single request struct field cannot declare conflicting `in` tag values (for example, `` `in:"query" in:"header"` ``). At **route registration time**, the framework checks this via `checkDuplicatedInTag` and returns an error immediately to prevent ambiguity between runtime binding and `OpenAPI` document generation.
:::

Usage example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserInfoReq struct {
	g.Meta    `path:"/user/{id}" method:"get"`
	Id        int    `in:"path"   json:"id"`
	Verbose   bool   `in:"query"  json:"verbose"`
	AuthToken string `in:"header" p:"X-Auth-Token" json:"authToken"`
	SessionId string `in:"cookie" p:"sid"          json:"sessionId"`
}

type UserInfoRes struct {
	Id        int    `json:"id"`
	Verbose   bool   `json:"verbose"`
	AuthToken string `json:"authToken"`
	SessionId string `json:"sessionId"`
}

type UserController struct{}

func (c *UserController) Info(ctx context.Context, req *UserInfoReq) (res *UserInfoRes, err error) {
	return &UserInfoRes{
		Id:        req.Id,
		Verbose:   req.Verbose,
		AuthToken: req.AuthToken,
		SessionId: req.SessionId,
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(UserController))
	})
	s.SetPort(8199)
	s.Run()
}
```

Test with `curl` after running the server:

```bash
$ curl -H "X-Auth-Token: token-abc" -H "Cookie: sid=session-123" "http://127.0.0.1:8199/user/100?verbose=true"
{"code":0,"message":"OK","data":{"id":100,"verbose":true,"authToken":"token-abc","sessionId":"session-123"}}
```

## Binding `JSON` Array Request Body (`body:"*"`)

:::tip
This feature was introduced in `GoFrame v2.10.4`. Note that binding the whole request body uses the `body:"*"` tag (`gtag.Body` / `gtag.BodyValueAll`), **not** `in:"body"`.
:::

In standard routing, ordinary request structs map fields from a `JSON` object request body to struct attributes by default. When a client sends a **top-level `JSON` array** request body (such as `[{"id":1,"name":"john"},{"id":2,"name":"smith"}]`), you can tag a **slice field** on the request struct with `body:"*"` to receive the entire `JSON` array request body, while other fields on the same struct continue to receive path parameters, `Query` parameters, `Header`/`Cookie` values, or default values as usual.

### Usage Example

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type BatchUserItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

type BatchCreateReq struct {
	g.Meta  `path:"/groups/{groupId}/users" method:"post" mime:"application/json"`
	GroupId int             `in:"path" json:"groupId" v:"required"`
	Users   []BatchUserItem `json:"users" body:"*" v:"required"`
}

type BatchCreateRes struct {
	GroupId int             `json:"groupId"`
	Count   int             `json:"count"`
	Users   []BatchUserItem `json:"users"`
}

type GroupController struct{}

func (c *GroupController) BatchCreate(ctx context.Context, req *BatchCreateReq) (res *BatchCreateRes, err error) {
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
		group.Bind(new(GroupController))
	})
	s.SetPort(8199)
	s.Run()
}
```

Test by sending a top-level `JSON` array request body with `curl`:

```bash
$ curl -X POST -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"john"},{"id":2,"name":"smith"}]' \
  "http://127.0.0.1:8199/groups/7/users"
{"code":0,"message":"OK","data":{"groupId":7,"count":2,"users":[{"id":1,"name":"john"},{"id":2,"name":"smith"}]}}
```

### Constraints and Behavior

The framework enforces strict checks on `body:"*"` both at **route registration time** (`checkAndCreateReqBodyField`) and during **request parsing**:

1. **Tag value must be `*`**: Currently, `"*"` (`gtag.BodyValueAll`) is the only valid value for the `body` tag. Any other value causes a route registration error.
2. **At most one `body:"*"` field per request struct**: Only one field in a request struct may carry `body:"*"`; declaring multiple fields fails at route registration.
3. **Cannot be combined with `in`**: A field cannot declare both `body:"*"` and `in:"..."`; doing so fails at route registration.
4. **Field type must be a non-file slice (or pointer to slice)**: Supported types include `[]T`, `[]*T`, and `*[]T`. Structs, maps, fixed-size arrays (use a slice with a length validation rule instead), and upload file types (`*ghttp.UploadFile`, `ghttp.UploadFiles`, `[]*ghttp.UploadFile`) are rejected because files are uploaded via `multipart/form-data` into ordinary request struct fields.
5. **Isolated from same-name request parameters**: A field tagged with `body:"*"` only binds from the request body and will not be overwritten or polluted by `Query` or route parameters of the same name (including case or symbol variants).
6. **Empty and non-array request bodies**:
   - An empty JSON array `[]` binds to an empty, non-`nil` slice.
   - An absent/empty request body leaves the field as a `nil` slice.
   - A `JSON` object, URL-encoded form body, or `multipart/form-data` request is rejected with an invalid parameter error (`gcode.CodeInvalidParameter`) instead of being silently ignored.
7. **`OpenAPIv3` support**: The built-in `goai` package recognizes `body:"*"` and automatically generates a top-level array `RequestBody` schema for the tagged slice field.

## `Parse` Binding

In non-standard routes, you can use the `Parse` family of methods on the `Request` object to bind parameters to a `struct` (or struct slice). These methods automatically perform both parameter conversion and data validation; if the target struct has no validation `tags`, validation is skipped.

:::warning
Starting from `GoFrame v2`, we recommend defining endpoints with standard routes so the framework automatically handles request/response struct binding, validation, and `OpenAPI` generation. Please refer to: [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router).
:::

### Common Parse Methods

| Method | Signature | Description |
| --- | --- | --- |
| `Parse` | `Parse(pointer any) error` | Parses request parameters from all sources (`Router` / `Query` / `Body` / `Form` / `Custom`), binds them to the target struct or struct slice, and runs validation automatically. |
| `ParseQuery` | `ParseQuery(pointer any) error` | Parses only `Query` parameters (also parses `Body` for `GET` requests), binds them to the target object, and runs validation automatically. |
| `ParseForm` | `ParseForm(pointer any) error` | Parses only form parameters or request body content, binds them to the target object, and runs validation automatically. |

The `pointer` parameter supports 4 pointer types:

- **Single struct**: `*struct` or `**struct` (for example, `var req *RegisterReq; r.Parse(&req)`), supporting `Query`, form, and `JSON`/`XML` object request bodies.
- **Struct slice**: `*[]struct` or `*[]*struct` (for example, `var list []*UserItem; r.Parse(&list)`), which uses `gjson.LoadContent(r.GetBody())` to decode a top-level `JSON` array request body and validates **every element** in the slice using `v` tags (`Bail()` is enabled by default, returning on the first validation failure).

:::tip
If you only need struct conversion without running automatic validation, use `GetStruct` (alias for `GetRequestStruct`), `GetQueryStruct`, or `GetFormStruct`.
:::

### Single Struct Binding Example

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type RegisterReq struct {
	Name  string
	Pass  string `p:"password1"`
	Pass2 string `p:"password2"`
}

type RegisterRes struct {
	Code  int         `json:"code"`
	Error string      `json:"error"`
	Data  interface{} `json:"data"`
}

func main() {
	s := g.Server()
	s.BindHandler("/register", func(r *ghttp.Request) {
		var req *RegisterReq
		if err := r.Parse(&req); err != nil {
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

In this example, we define two structs: `RegisterReq` for binding request parameters and `RegisterRes` for response data.

We use `r.Parse(&req)` to bind client-submitted parameters to a `RegisterReq` object. When binding succeeds, `req` is initialized with the bound values (it starts as `nil`); otherwise, `Parse` returns `err` and `req` remains `nil`. The response data structure is defined by `RegisterRes` and returned as `JSON` via `r.Response.WriteJsonExit`, which serializes `RegisterRes` according to its `json` tags and exits the current handler.

To demonstrate the binding result, we return `RegisterReq` in the `Data` field. Because `RegisterReq` has no `json` tags, the returned `JSON` keys match its struct field names.

Let's test it with `curl`:

```bash
$ curl "http://127.0.0.1:8199/register?name=john&password1=123&password2=456"
{"code":0,"error":"","data":{"Name":"john","Pass":"123","Pass2":"456"}}

$ curl -d "name=john&password1=123&password2=456" -X POST "http://127.0.0.1:8199/register"
{"code":0,"error":"","data":{"Name":"john","Pass":"123","Pass2":"456"}}
```

Both `GET` and `POST` requests are parsed and bound cleanly into the struct object.

### Struct Slice Binding Example

In traditional callback handlers, you can also pass a struct slice pointer (`*[]struct` or `*[]*struct`) directly to `r.Parse` to decode a `JSON` array request body and validate each element:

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
		var list []*UserItem
		if err := r.Parse(&list); err != nil {
			r.Response.WriteJsonExit(g.Map{
				"code":  1,
				"error": err.Error(),
			})
		}
		r.Response.WriteJsonExit(g.Map{
			"code": 0,
			"data": list,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

Test with `curl`:

```bash
$ curl -X POST -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"john"},{"id":2,"name":"smith"}]' \
  "http://127.0.0.1:8199/users/batch"
{"code":0,"data":[{"id":1,"name":"john"},{"id":2,"name":"smith"}]}

$ curl -X POST -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"john"},{"id":2}]' \
  "http://127.0.0.1:8199/users/batch"
{"code":1,"error":"The Name field is required"}
```
