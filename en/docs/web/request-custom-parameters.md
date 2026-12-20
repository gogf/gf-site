---
title: "Request - Custom Parameters"
url: "https://goframe.org/en/docs/web/request-custom-parameters"
markdown_url: "https://goframe.org/en/docs/web/request-custom-parameters.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to set and retrieve custom request parameters on ghttp.Request in GoFrame, including exact signatures and return types for SetParam, SetParamMap, and GetParam, as well as source-specific setters SetQuery and SetForm. Includes runnable middleware examples for overriding client parameters, batch injection, and sharing variables within a request lifecycle."
keywords: ["GoFrame", "GoFrame framework", "ghttp", "Request", "custom parameters", "request variables", "parameter override", "variable sharing", "middleware", "SetParam", "SetParamMap", "GetParam", "SetQuery", "SetForm", "parameter priority", "request handling"]
---

# Request - Custom Parameters

## Introduction

Developers can set custom parameters on the current request. Custom parameters have the **highest priority** in unified parameter retrieval methods (such as `Get`, `GetRequest`, `GetMap`, and `Parse`, following the priority order `Router < Query < Body < Form < Custom`). They can override client-submitted parameters with the same key, and their lifecycle is scoped to the current request.

:::tip
Custom parameters can be used to share variables across the request flow, but note that values set via `SetParam` / `SetParamMap` become part of the request parameters and are visible to subsequent parameter reads, struct binding, and validation. If you only want to pass internal state through the request context without affecting business request parameters, use `SetCtxVar` / `GetCtxVar` in [Request - Context](https://goframe.org/en/docs/web/request-context).
:::

## Method List

### Custom Parameter Methods

```go
func (r *Request) SetParam(key string, value any)
func (r *Request) SetParamMap(data map[string]any)
func (r *Request) GetParam(key string, def ...any) *gvar.Var
```

### Source-Specific Parameter Setter Methods

In addition to highest-priority custom parameters, `Request` provides methods to write values directly into the `Query` or `Form` parameter sources when you only want to override a specific source:

```go
func (r *Request) SetQuery(key string, value any)
func (r *Request) SetForm(key string, value any)
```

### Method Descriptions

| Method | Description |
| --- | --- |
| `SetParam(key, value)` | Sets a single custom parameter (stored in the `Custom` source) with the highest priority, overriding parameters with the same key from `Router`/`Query`/`Body`/`Form`. |
| `SetParamMap(data)` | Batch-sets multiple custom parameters from a `map[string]any`, equivalent to calling `SetParam` for each entry. |
| `GetParam(key, def...)` | Retrieves a custom parameter by `key` as a generic `*gvar.Var`. If `key` does not exist, it returns `gvar.New(def[0])` when `def` is provided, or `nil` otherwise. |
| `SetQuery(key, value)` | Parses existing `Query` parameters first, then sets or overrides `key` in the `Query` map. Affects both `GetQuery*`/`ParseQuery`/`GetQueryStruct` and `Get`/`Parse`, and overrides repeated query values for that key from the raw query string. |
| `SetForm(key, value)` | Parses existing `Form` parameters first, then sets or overrides `key` in the `Form` map. Affects both `GetForm*`/`ParseForm`/`GetFormStruct` and `Get`/`Parse`. |

Custom parameters set via `SetParam` / `SetParamMap` can be retrieved specifically with `GetParam`, or read through general request parameter methods such as `Get`, `GetRequest`, `GetMap`, `GetRequestMap`, `GetStruct`, `Parse`, and strict-routing request struct binding.

## Usage Examples

### Example 1, `SetParam` and `GetParam`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// Pre-middleware 1
func MiddlewareBefore1(r *ghttp.Request) {
	r.SetParam("name", "GoFrame")
	r.Response.Writeln("set name")
	r.Middleware.Next()
}

// Pre-middleware 2
func MiddlewareBefore2(r *ghttp.Request) {
	r.SetParam("site", "https://goframe.org")
	r.Response.Writeln("set site")
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareBefore1, MiddlewareBefore2)
		group.ALL("/", func(r *ghttp.Request) {
			r.Response.Writefln(
				"%s: %s (via Get: %s)",
				r.GetParam("name").String(),
				r.GetParam("site").String(),
				r.Get("name").String(),
			)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After starting the server, visit `http://127.0.0.1:8199/?name=client`. Even though the client passed `name=client`, the output is:

```text
set name
set site
GoFrame: https://goframe.org (via Get: GoFrame)
```

### Example 2, Batch Setting with `SetParamMap`

When middleware needs to inject multiple custom parameters at once (for example, injecting authenticated user info so it participates in downstream struct binding), use `SetParamMap`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserReq struct {
	UserId   int64  `json:"userId"`
	UserName string `json:"userName"`
	Action   string `json:"action"`
}

func MiddlewareAuth(r *ghttp.Request) {
	r.SetParamMap(g.Map{
		"userId":   1001,
		"userName": "john",
	})
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAuth)
		group.ALL("/action", func(r *ghttp.Request) {
			var req *UserReq
			if err := r.Parse(&req); err != nil {
				r.Response.WriteExit(err.Error())
			}
			r.Response.WriteJson(req)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

Test with `curl`:

```bash
$ curl "http://127.0.0.1:8199/action?action=create&userId=999"
{"userId":1001,"userName":"john","action":"create"}
```

Even though the client forged `userId=999`, custom parameters take highest priority, so `req.UserId` is still bound to `1001` set by `SetParamMap`.

### Example 3, `SetQuery` and `SetForm`

When you only want to modify or supplement `Query` or `Form` parameters (for example, normalizing query criteria or decrypting form fields in middleware), use `SetQuery` and `SetForm`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(func(r *ghttp.Request) {
			// Override or supplement a Query parameter
			r.SetQuery("page", 1)
			// Override or supplement a Form parameter
			r.SetForm("role", "member")
			r.Middleware.Next()
		})
		group.ALL("/test", func(r *ghttp.Request) {
			r.Response.WriteJson(g.Map{
				"queryPage": r.GetQuery("page").Int(),
				"formRole":  r.GetForm("role").String(),
				"all":       r.GetMap(),
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

Test with `curl`:

```bash
$ curl -X POST -d "role=guest&name=john" "http://127.0.0.1:8199/test?page=5"
{"all":{"name":"john","page":1,"role":"member"},"formRole":"member","queryPage":1}
```

:::note
`SetQuery` and `SetForm` preserve the standard parameter source priority (`Router < Query < Body < Form < Custom`). If the same key is set by both `SetQuery` and `SetForm`, `GetQuery` returns the `SetQuery` value, whereas `GetForm` and `Get` return the `SetForm` value.
:::
