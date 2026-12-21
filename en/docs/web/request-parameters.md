---
title: "Request - Parameters"
url: "https://goframe.org/en/docs/web/request-parameters"
markdown_url: "https://goframe.org/en/docs/web/request-parameters.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Request Input"
published: "2024-11-24"
updated: "2026-12-21"
description: "Learn how ghttp.Request parses complex Query and Form parameters in GoFrame, including repeated query parameter auto-binding to struct slice fields (v2.10.4), array and nested Map parameters, filtered GetQueryMap preserving GET body values (v2.10.5), GetHeader default values (since v2.9.1), exported canonical ghttp.Header* constants (v2.10.4), deprecating HeaderXUrlPath in favor of RequestWithServePath for in-process route re-dispatch (v2.10.7), and strict-routing in:\"header\" / in:\"cookie\" struct tag binding."
keywords: ["GoFrame", "GoFrame framework", "complex parameters", "request input", "Query parameters", "Form parameters", "repeated parameters", "slice binding", "array parameters", "Map parameters", "GetQueryMap", "Header parameters", "GetHeader", "Header constants", "RequestWithServePath", "in tag", "Cookie binding", "ghttp"]
---

# Request - Parameters

:::tip
The complex parameter rules in this chapter target traditional `Query` or `Form` submissions. Because complex nested structures are harder to maintain in `Query`/`Form` format, we recommend using `JSON` encoding whenever possible.
:::

## Complex Parameters

`ghttp.Request` supports intelligent parameter type parsing regardless of submission method or type. The table below shows example parameter formats and their parsed representations on the server side:

| Parameter | Variable |
| --- | --- |
| `k=m&k=n` | `map[k:n]` (auto-merged into `[m n]` when binding to a struct slice field) |
| `k1=m&k2=n` | `map[k1:m k2:n]` |
| `k[]=m&k[]=n` | `map[k:[m n]]` |
| `k[a][]=m&k[a][]=n` | `map[k:map[a:[m n]]]` |
| `k[a]=m&k[b]=n` | `map[k:map[a:m b:n]]` |
| `k[a][a]=m&k[a][b]=n` | `map[k:map[a:map[a:m b:n]]]` |
| `k=m&k[a]=n` | `error` |

## Parameters with the Same Name

### Standard Retrieval (Last Value Wins)

Repeated parameters are submitted as `k=v1&k=v2`. When read via `r.Get`, `r.GetQuery`, or `r.GetMap`, later values overwrite earlier ones:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write(r.Get("name"))
	})
	s.SetPort(8199)
	s.Run()
}
```

After running the server, accessing `http://127.0.0.1:8199/?name=john&name=smith` returns `smith`.

:::warning
For standard key-value parsing, the framework's `HTTP Server` follows `PHP`-style semantics, which differs from the `Go` standard library `net/http` (where repeated keys are always stored as `[]string`).
:::

### Auto-Binding Repeated Query Parameters to Struct Slice Fields (Added in `v2.10.4`)

Starting from `v2.10.4`, when binding parameters to a struct via `r.Parse`, `r.ParseQuery`, `r.GetStruct`, `r.GetQueryStruct`, or **strict routing**, if a target struct field has a **slice type** (excluding `[]byte`, which receives the value as a single unit like `string`), the framework automatically collects all values of repeated plain `Query` parameters (such as `?names=john&names=smith&ids=1&ids=2`) and binds them to the slice field—without requiring `[]` brackets in the query string. Scalar fields (such as `Name string`) and `r.Get("names")` continue to return the last value for backward compatibility.

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type FilterReq struct {
	g.Meta `path:"/filter" method:"get"`
	Names  []string `json:"names"`
	Ids    []int    `json:"ids"`
	Name   string   `json:"name"`
}

type FilterRes struct {
	Names   []string `json:"names"`
	Ids     []int    `json:"ids"`
	Name    string   `json:"name"`
	LastVal string   `json:"lastVal"`
}

type Controller struct{}

func (Controller) Filter(ctx context.Context, req *FilterReq) (res *FilterRes, err error) {
	r := g.RequestFromCtx(ctx)
	return &FilterRes{
		Names:   req.Names,
		Ids:     req.Ids,
		Name:    req.Name,
		LastVal: r.Get("names").String(),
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

Test with `curl`:

```bash
$ curl "http://127.0.0.1:8199/filter?names=john&names=smith&ids=1&ids=2&name=first&name=second"
{"code":0,"message":"","data":{"names":["john","smith"],"ids":[1,2],"name":"second","lastVal":"smith"}}
```

:::note
Repeated `Query` parameter merging respects existing parameter priority rules:
- If the key is overridden with `r.SetQuery(key, value)`, the custom `Query` value takes precedence.
- In `Parse` / `GetStruct` / strict routing, if a higher-priority parameter source (`Form`, `Body`, custom `SetParam`, or uploaded files) supplies the same key, that source takes precedence and is not overwritten by repeated query values.
:::

## Array Parameters

In addition to automatic slice field binding (`v2.10.4+`), array parameters can be submitted explicitly with empty brackets `[]`, in the format `k[]=v1&k[]=v2`, so even `r.Get("array")` directly returns an array:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write(r.Get("array"))
	})
	s.SetPort(8199)
	s.Run()
}
```

After running the server, accessing `http://127.0.0.1:8199/?array[]=john&array[]=smith` returns `["john","smith"]`.

:::warning
If passed parameters contain brackets with **index numbers**, they are converted into a `map` according to the complex parameter rules above. For example, `array[0]=john&array[1]=smith` is parsed as `map{"0":"john","1":"smith"}`.
:::

## `Map` Parameters

`Map` parameters use the format `k[a]=m&k[b]=n`, and support multi-level nested `Map`s such as `k[a][a]=m&k[a][b]=n`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write(r.Get("map"))
	})
	s.SetPort(8199)
	s.Run()
}
```

After running the server, accessing `http://127.0.0.1:8199/?map[id]=1&map[name]=john` returns `{"id":"1","name":"john"}`.

For a multi-level `Map`, visit:

`http://127.0.0.1:8199/?map[user1][id]=1&map[user1][name]=john&map[user2][id]=2&map[user2][name]=smith`

The returned value is `{"user1":{"id":"1","name":"john"},"user2":{"id":"2","name":"smith"}}`.

## Filtered `GetQueryMap` and Preserving `GET Body` Values

`GetQueryMap` (along with `GetQueryMapStrStr` and `GetQueryMapStrVar`) accepts an optional key/default filter map `kvMap` to select only specified keys and supply default values for missing keys:

```go
func (r *Request) GetQueryMap(kvMap ...map[string]any) map[string]any
func (r *Request) GetQueryMapStrStr(kvMap ...map[string]any) map[string]string
func (r *Request) GetQueryMapStrVar(kvMap ...map[string]any) map[string]*gvar.Var
```

For `HTTP GET` requests, `GetQuery*` methods read both `URL Query` and `Body` parameters with priority `Query > Body` (for non-`GET` methods, `Body` is not parsed by `GetQuery*`).

Starting from `v2.10.5`, when calling `GetQueryMap` with a filter map `kvMap` (such as `r.GetQueryMap(g.Map{"name": "default", "limit": 10})`) on a `GET` request that contains both unrelated `URL Query` parameters and `Body` parameters, **values already supplied by the `GET Body` are preserved** instead of being overwritten by the defaults in `kvMap`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/search", func(r *ghttp.Request) {
		params := r.GetQueryMap(g.Map{
			"name":  "default",
			"limit": 10,
		})
		r.Response.WriteJson(params)
	})
	s.SetPort(8199)
	s.Run()
}
```

Test examples (`GET` request with `JSON Body`):

```bash
# URL has an unrelated key other=query, Body supplies name="body", missing limit falls back to default 10
$ curl -X GET -H "Content-Type: application/json" -d '{"name":"body"}' "http://127.0.0.1:8199/search?other=query"
{"limit":10,"name":"body"}

# Matching Query key still takes precedence over Body
$ curl -X GET -H "Content-Type: application/json" -d '{"name":"body"}' "http://127.0.0.1:8199/search?name=query"
{"limit":10,"name":"query"}
```

:::note
Explicit empty strings `""` and `JSON null` values supplied in the `GET Body` (e.g., `{"name":""}` or `{"name":null}`) are also preserved when no matching key exists in the `Query` string, rather than being replaced by defaults from `kvMap`.
:::

## `Header` Parameters and Constants

### Retrieving Headers with `GetHeader`

Use `GetHeader` to retrieve `HTTP` request header values:

```go
func (r *Request) GetHeader(key string, def ...string) string
```

This method looks up the request header for `key` (case-insensitively, following `http.Header.Get`). If the header **does not exist**, or exists with an **empty string `""`** value, it returns the optional default value `def`.

**Version note:** Support for the optional default value `def` was introduced in `v2.9.1`.

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/header", func(r *ghttp.Request) {
		// Retrieve a header; returns empty string if absent or empty
		userAgent := r.GetHeader("User-Agent")

		// Retrieve a header using an exported canonical ghttp constant
		contentType := r.GetHeader(ghttp.HeaderContentType, "text/plain")

		// Retrieve a custom header with a fallback default value
		customHeader := r.GetHeader("X-Custom-Header", "default-value")

		r.Response.Writef("User-Agent: %s\n", userAgent)
		r.Response.Writef("Content-Type: %s\n", contentType)
		r.Response.Writef("X-Custom-Header: %s\n", customHeader)
	})
	s.SetPort(8199)
	s.Run()
}
```

Test with `curl`:

```bash
$ curl -H "X-Custom-Header: my-value" http://127.0.0.1:8199/header
User-Agent: curl/8.7.1
Content-Type: text/plain
X-Custom-Header: my-value

$ curl http://127.0.0.1:8199/header
User-Agent: curl/8.7.1
Content-Type: text/plain
X-Custom-Header: default-value
```

### Exported HTTP Header Constants (Added in `v2.10.4`)

Starting from `v2.10.4`, `net/ghttp` (`ghttp_header.go`) exports commonly used `HTTP Header` name constants. Every constant value is in canonical format (`net/textproto.CanonicalMIMEHeaderKey`), preventing typos and avoiding repeated canonicalization overhead in `http.Header.Get`/`Set`/`Del`.

#### Request Headers

| Constant | Value |
| --- | --- |
| `ghttp.HeaderAcceptEncoding` | `"Accept-Encoding"` |
| `ghttp.HeaderAuthorization` | `"Authorization"` |
| `ghttp.HeaderContentType` | `"Content-Type"` |
| `ghttp.HeaderOrigin` | `"Origin"` |
| `ghttp.HeaderReferer` | `"Referer"` |
| `ghttp.HeaderXForwardedFor` | `"X-Forwarded-For"` |
| `ghttp.HeaderXForwardedProto` | `"X-Forwarded-Proto"` |
| `ghttp.HeaderXRealIp` | `"X-Real-Ip"` |
| `ghttp.HeaderXRequestedWith` | `"X-Requested-With"` |

#### Response Headers

| Constant | Value |
| --- | --- |
| `ghttp.HeaderAcceptRanges` | `"Accept-Ranges"` |
| `ghttp.HeaderContentDisposition` | `"Content-Disposition"` |
| `ghttp.HeaderContentEncoding` | `"Content-Encoding"` |
| `ghttp.HeaderContentLength` | `"Content-Length"` |
| `ghttp.HeaderLocation` | `"Location"` |
| `ghttp.HeaderServer` | `"Server"` |
| `ghttp.HeaderTraceId` | `"Trace-Id"` |
| `ghttp.HeaderWwwAuthenticate` | `"Www-Authenticate"` |

#### CORS Headers

| Constant | Value |
| --- | --- |
| `ghttp.HeaderAccessControlAllowCredentials` | `"Access-Control-Allow-Credentials"` |
| `ghttp.HeaderAccessControlAllowHeaders` | `"Access-Control-Allow-Headers"` |
| `ghttp.HeaderAccessControlAllowMethods` | `"Access-Control-Allow-Methods"` |
| `ghttp.HeaderAccessControlAllowOrigin` | `"Access-Control-Allow-Origin"` |
| `ghttp.HeaderAccessControlExposeHeaders` | `"Access-Control-Expose-Headers"` |
| `ghttp.HeaderAccessControlMaxAge` | `"Access-Control-Max-Age"` |
| `ghttp.HeaderAccessControlRequestHeaders` | `"Access-Control-Request-Headers"` |
| `ghttp.HeaderAccessControlRequestMethod` | `"Access-Control-Request-Method"` |

#### In-Process Route Re-Dispatch (`v2.10.7` Security Change)

| Constant / Function | Description |
| --- | --- |
| `ghttp.HeaderXUrlPath` | **Deprecated (since `v2.10.7`)**: Historical routing override header `"X-Url-Path"`. Starting from `v2.10.7`, `Server.ServeHTTP` ignores and deletes any client-supplied `X-Url-Path` header before routing to prevent external callers from forging the header to bypass path-based access controls. |
| `ghttp.RequestWithServePath(r *http.Request, path string) *http.Request` | **Added in `v2.10.7`**: Safely attaches an application-chosen routing path to the request `context` for in-process re-dispatch (such as inside `s.SetHandler`), keeping the original client `r.URL.Path` unchanged while still executing middleware and hooks registered on the target route. Pass an empty string `""` to clear a previous override. |

If your application previously used `ghttp.HeaderXUrlPath` inside `SetHandler` for in-process re-dispatch, migrate to `ghttp.RequestWithServePath`:

```go
s.SetHandler(func(w http.ResponseWriter, r *http.Request) {
	// Before (no longer takes effect in v2.10.7+; header is ignored and stripped):
	// r.Header.Set(ghttp.HeaderXUrlPath, "/internal")
	// s.ServeHTTP(w, r)

	// After (recommended in v2.10.7+):
	r = ghttp.RequestWithServePath(r, "/internal")
	s.ServeHTTP(w, r)
})
```

:::warning Security Note
The `path` passed to `ghttp.RequestWithServePath` must be determined strictly by server-side application code. **Never** pass a client header or any other client-controlled value directly, as doing so would still allow access control bypass.
:::

### Binding Headers and Cookies with `in:"header"` and `in:"cookie"` Struct Tags

In **strict routing** request structs, fields can be tagged with `in:"header"` or `in:"cookie"` to automatically bind values from `HTTP` request headers or cookies, working seamlessly with parameter name tags (`p`/`param`/`json`), default value tags (`d`/`default`), and validation tags (`v`):

- Key lookup uses the field's priority tag name (`p`/`param`/`params`/`json`, falling back to the field name) with case-insensitive matching that ignores `-`/`_`/spaces.
- When a matching `Header` or `Cookie` is found, it overrides same-named parameters from other sources.

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type ProfileReq struct {
	g.Meta        `path:"/profile" method:"get"`
	Authorization string `in:"header" v:"required#Missing authorization header"`
	TraceId       string `in:"header" p:"X-Trace-Id" d:"none"`
	SessionToken  string `in:"cookie" p:"session_token" v:"required#Missing session cookie"`
}

type ProfileRes struct {
	Authorization string `json:"authorization"`
	TraceId       string `json:"traceId"`
	SessionToken  string `json:"sessionToken"`
}

type Controller struct{}

func (Controller) Profile(ctx context.Context, req *ProfileReq) (res *ProfileRes, err error) {
	return &ProfileRes{
		Authorization: req.Authorization,
		TraceId:       req.TraceId,
		SessionToken:  req.SessionToken,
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

Test with `curl`:

```bash
$ curl -H "Authorization: Bearer demo-token" -H "X-Trace-Id: trace-001" -b "session_token=abc123" "http://127.0.0.1:8199/profile"
{"code":0,"message":"","data":{"authorization":"Bearer demo-token","traceId":"trace-001","sessionToken":"abc123"}}
```

:::tip
The `in:"header"` and `in:"cookie"` tags rely on request struct metadata parsed at route registration time, so they only take effect in **strict routing** request structs. In regular `BindHandler` handlers, read headers and cookies directly via `r.GetHeader(...)` and `r.Cookie.Get(...)`.
:::
