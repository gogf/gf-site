---
title: "Router - Route Patterns"
url: "https://goframe.org/en/docs/web/router-pattern"
markdown_url: "https://goframe.org/en/docs/web/router-pattern.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame's route pattern matching and priority resolution, covering exact matching as well as named, fuzzy, and field dynamic routing rules. Explains BindHandler support for both standard and strict-route functions, full r.Router struct JSON output, parameter retrieval via GetRouter and GetRouterMap, and depth-first priority ordering."
keywords: ["GoFrame", "GoFrame framework", "ghttp", "route management", "route patterns", "BindHandler", "Router", "RegRule", "RegNames", "GetRouter", "GetRouterMap", "named matching rules", "fuzzy matching rules", "field matching rules", "route priority", "dynamic routing", "strict routing", "domain routing"]
---

# Router - Route Patterns

The `GoFrame` framework has built-in powerful routing capabilities and offers superior routing features compared to similar frameworks. It supports popular named matching rules, fuzzy matching rules, and field matching rules, along with a well-designed priority management mechanism.

## An Example

Before diving into the core content of this chapter, let's look at a simple example of using dynamic routing:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/:name", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.BindHandler("/:name/update", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.BindHandler("/:name/:action", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.BindHandler("/:name/*any", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.BindHandler("/user/list/{field}.html", func(r *ghttp.Request) {
		r.Response.Writeln(r.Router.Uri)
	})
	s.SetPort(8199)
	s.Run()
}
```

The example above demonstrates the three types of dynamic matching routing rules supported by the `GoFrame` framework: `:name`, `*any`, and `{field}`, representing **named matching rules**, **fuzzy matching rules**, and **field matching rules** respectively. Path segments are separated by `/`, and routing lookup uses a **depth-first algorithm** where rules with deeper levels have higher priority. Let's run the example and test several URLs:

```text
URL                                         Result
http://127.0.0.1:8199/user/list/2.html      /user/list/{field}.html
http://127.0.0.1:8199/user/update           /:name/update
http://127.0.0.1:8199/user/info             /:name/:action
http://127.0.0.1:8199/user                  /:name/*any
```

In this example, we can also see that due to priority rules, `/:name` is shadowed by `/:name/*any` and will never be matched. Therefore, route patterns should be planned and managed consistently to avoid unintended shadowing.

## Registration Rules

### Route Registration Parameters

The **most basic** method for binding routes is `BindHandler`. Let's examine its signature:

```go
func (s *Server) BindHandler(pattern string, handler any)
```

#### `pattern` Parameter

`pattern` is a route registration pattern string also used by other route registration methods. Its format is:

```text
[HTTPMethod:]RoutePattern[@Domain]
```

Here `HTTPMethod` (`GET/PUT/POST/DELETE/PATCH/HEAD/CONNECT/OPTIONS/TRACE`) and `@Domain` are **optional parameters**. In most scenarios, providing just the route pattern binds **all** HTTP methods automatically. Specifying `HTTPMethod` restricts the route to that method only, and specifying `@Domain` restricts the route to that domain (for multi-domain routing, see [Registration - Domain Routing](https://goframe.org/en/docs/web/router-registering-domain)).

:::tip
`BindHandler` is the most low-level route registration method. In most projects, **group routing** is used to manage routes; see [Registration - Group Routing](https://goframe.org/en/docs/web/router-registering-group).
:::

#### `handler` Parameter

The `handler` parameter specifies the route handler function. In `GoFrame v2`, `BindHandler` supports two handler signatures:

1. **Standard route handler**, taking `*ghttp.Request`:

```go
func(r *ghttp.Request) {
	// ...
}
```

2. **Strict-route handler**, taking `context.Context` and a request struct pointer, and returning a business response and an `error` (the first return value may also be a non-pointer type `BizRes`; see [Standard Router](https://goframe.org/en/docs/web/router-registering-strict-router)):

```go
func(ctx context.Context, req *BizReq) (res *BizRes, err error) {
	// ...
}
```

Let's look at an example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// This route rule is only valid for GET requests
	s.BindHandler("GET:/{table}/list/{page}.html", func(r *ghttp.Request) {
		r.Response.WriteJson(r.Router)
	})
	// This route rule is only valid for GET requests on the localhost domain
	s.BindHandler("GET:/order/info/{order_id}@localhost", func(r *ghttp.Request) {
		r.Response.WriteJson(r.Router)
	})
	// This route rule is only valid for DELETE requests
	s.BindHandler("DELETE:/comment/{id}", func(r *ghttp.Request) {
		r.Response.WriteJson(r.Router)
	})
	s.SetPort(8199)
	s.Run()
}
```

`r.Router` (`*ghttp.Router`) holds metadata about the currently matched route rule:

```go
type Router struct {
	Uri      string   // URI.
	Method   string   // HTTP method
	Domain   string   // Bound domain.
	RegRule  string   // Parsed regular expression for route matching.
	RegNames []string // Parsed router parameter names.
	Priority int      // Just for reference.
}
```

When an endpoint is requested, the server outputs the matched `Router` object as JSON. Let's test it with `curl`:

```bash
$ curl -XGET http://127.0.0.1:8199/order/list/1.html
{"Uri":"/{table}/list/{page}.html","Method":"GET","Domain":"default","RegRule":"^/([^/]+)/list/([^/]+)\\.html$","RegNames":["table","page"],"Priority":2}

$ curl -XGET http://127.0.0.1:8199/order/info/1
Not Found

$ curl -XGET http://localhost:8199/order/info/1
{"Uri":"/order/info/{order_id}","Method":"GET","Domain":"localhost","RegRule":"^/order/info/([^/]+)$","RegNames":["order_id"],"Priority":2}

$ curl -XDELETE http://127.0.0.1:8199/comment/1000
{"Uri":"/comment/{id}","Method":"DELETE","Domain":"default","RegRule":"^/comment/([^/]+)$","RegNames":["id"],"Priority":1}

$ curl -XGET http://127.0.0.1:8199/comment/1000
Not Found
```

### Exact Matching Rules

Exact matching rules are segments **without any dynamic syntax**, such as `user`, `order`, `info`, etc., matching a **literal name**. In most scenarios, exact matching rules are combined with dynamic rules (e.g., `/:name/list`, where level 1 `:name` is a named matching rule and level 2 `list` is an exact matching rule).

### Dynamic Routing Rules

Dynamic routing rules are divided into three types: **named matching rules**, **fuzzy matching rules**, and **field matching rules**. Internally, the dynamic router uses a `routing tree` built from hierarchical `hash tables` and `doubly-linked lists`. Hash tables enable fast per-level `URI` lookup, while linked lists order rules at the same level by priority (highest priority first). Pattern matching against request `URIs` uses compiled regular expressions with aggressive caching for high performance.

All matched parameters are exposed as `Router` parameters and can be retrieved via the following `ghttp.Request` methods:

```go
func (r *Request) GetRouter(key string, def ...any) *gvar.Var
func (r *Request) GetRouterMap() map[string]string
```

You can also use `ghttp.Request.Get` to retrieve matched routing parameters.

#### Named Matching Rules

Uses `:name` (`name` is a custom parameter name) to match a single segment at the specified `URI` level (compiled to regex `([^/]+)`; this `URI` level must be non-empty). The matched value is parsed into `Router` parameters for the handler.

Matching example 1:

```text
rule: /user/:user

/user/john                match
/user/you                 match
/user/john/profile        no match
/user/                    no match
```

Matching example 2:

```text
rule: /:name/action

/john/name                no match
/john/action              match
/smith/info               no match
/smith/info/age           no match
/smith/action             match
```

Matching example 3:

```text
rule: /:name/:action

/john/name                match
/john/info                match
/smith/info               match
/smith/info/age           no match
/smith/action/del         no match
```

#### Fuzzy Matching Rules

Uses `*any` (`any` is a custom parameter name) to perform fuzzy matching from the specified `URI` position onward (compiled to regex `(.*)`; this `URI` segment may be empty), exposing the matched value as a `Router` parameter.

Matching example 1:

```text
rule: /src/*path

/src/                     match
/src/somefile.go          match
/src/subdir/somefile.go   match
/user/                    no match
/user/john                no match
```

Matching example 2:

```text
rule: /src/*path/:action

/src/                     no match
/src/somefile.go          match
/src/somefile.go/del      match
/src/subdir/file.go/del   match
```

Matching example 3:

```text
rule: /src/*path/show

/src/                     no match
/src/somefile.go          no match
/src/somefile.go/del      no match
/src/somefile.go/show     match
/src/subdir/file.go/show  match
/src/show                 match
```

#### Field Matching Rules

Uses `{field}` (`field` is a custom parameter name matching `[\w\.\-]+`) to capture segments at **any position** within a `URI` level (compiled to regex `([^/]+)`; this `URI` level must be non-empty, and multiple field placeholders can appear in the same segment), exposing matched values as `Router` parameters.

Matching example 1:

```text
rule: /order/list/{page}.php

/order/list/1.php          match
/order/list/666.php        match
/order/list/2.php5         no match
/order/list/1              no match
/order/list                no match
```

Matching example 2:

```text
rule: /db-{table}/{id}

/db-user/1                     match
/db-user/2                     match
/db/user/1                     no match
/db-order/100                  match
/database-order/100            no match
```

Matching example 3:

```text
rule: /{obj}-{act}/*param

/user-delete/10                match
/order-update/20               match
/log-list                      match
/log/list/1                    no match
/comment/delete/10             no match
```

### Dynamic Route Example

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// A simple pagination route example
	s.BindHandler("/user/list/{page}.html", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("page"))
	})
	// Mixing {xxx} rules with :xxx rules
	s.BindHandler("/{object}/:attr/{act}.php", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("object"))
		r.Response.Writeln(r.Get("attr"))
		r.Response.Writeln(r.Get("act"))
	})
	// Mixing multiple dynamic matching rules
	s.BindHandler("/{class}-{course}/:name/*act", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("class"))
		r.Response.Writeln(r.Get("course"))
		r.Response.Writeln(r.Get("name"))
		r.Response.Writeln(r.Get("act"))
	})
	s.SetPort(8199)
	s.Run()
}
```

After starting the server, test the routes using `curl` or a browser:

```bash
$ curl -XGET http://127.0.0.1:8199/user/list/1.html
1

$ curl -XGET http://127.0.0.1:8199/user/info/save.php
user
info
save

$ curl -XGET http://127.0.0.1:8199/class3-math/john/score
class3
math
john
score
```

## Priority Control

Priority control follows a **depth-first strategy**:

1. **Rules with deeper levels have higher priority**;
2. **At the same level, exact matching has higher priority than dynamic matching**;
3. **At the same level, dynamic matching priority is: field matching > named matching > fuzzy matching**;

Examples (the rule on the left has higher priority than the one on the right):

```text
/:name                   >            /*any
/user/name               >            /user/:action
/:name/info              >            /:name/:action
/:name/:action           >            /:name/*action
/:name/{action}          >            /:name/:action
/src/path/del            >            /src/path
/src/path/del            >            /src/path/:action
/src/path/*any           >            /src/path
```
