---
title: "HOOK Callbacks"
url: "https://goframe.org/en/docs/web/senior-hook"
markdown_url: "https://goframe.org/en/docs/web/senior-hook.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to HOOK event callbacks on ghttp.Server, Domain, and RouterGroup in GoFrame v2. Covers the HookName type and accurate method signatures, all four request lifecycle hook events, routing priority and ExitHook/ExitAll flow control, API authentication and static file detection, differences between Middleware and HOOK, plus runnable GoFrame v2.10.6 code examples."
keywords: ["GoFrame", "GoFrame Framework", "HOOK Event", "Event Callback", "HookName", "BindHookHandler", "BindHookHandlerByMap", "RouterGroup.Hook", "HookBeforeServe", "HookAfterServe", "HookBeforeOutput", "HookAfterOutput", "ExitHook", "ExitAll", "ghttp.Server", "Routing Priority"]
---

# HOOK Callbacks

## Introduction

![](https://goframe.org/markdown/25a101c86afb67b0c4f69162657c7853.png)

`ghttp.Server` provides an event callback (`HOOK`) mechanism similar to `middleware` in other frameworks, but simpler and operating at the `Server` level (including static file requests).

`ghttp.Server` allows registering custom handlers for lifecycle events using route `pattern` rules (matching standard route registration syntax). **Multiple handlers can listen to the same event**; `ghttp.Server` invokes them according to **route matching priority** and **registration order**—for the same route pattern and event, hooks registered earlier execute first.

### Registration Methods

`Server`-level hook registration methods:

```go
func (s *Server) BindHookHandler(pattern string, hook HookName, handler HandlerFunc)
func (s *Server) BindHookHandlerByMap(pattern string, hookMap map[HookName]HandlerFunc)
```

`Domain`-level hook registration methods:

```go
func (d *Domain) BindHookHandler(pattern string, hook HookName, handler HandlerFunc)
func (d *Domain) BindHookHandlerByMap(pattern string, hookMap map[HookName]HandlerFunc)
```

`RouterGroup`-level hook registration method:

```go
func (g *RouterGroup) Hook(pattern string, hook HookName, handler HandlerFunc) *RouterGroup
```

:::note
In GoFrame v2, the `hook` parameter uses the strongly typed `ghttp.HookName` (underlying type `string`), `BindHookHandlerByMap` accepts `map[ghttp.HookName]ghttp.HandlerFunc`, and neither `BindHookHandler` nor `BindHookHandlerByMap` returns an `error`.
:::

### Supported `Hook` Events

| Event Constant (`ghttp.HookName`) | Value | Trigger Timing & Typical Use Cases |
| --- | --- | --- |
| `ghttp.HookBeforeServe` | `"HOOK_BEFORE_SERVE"` | Before entering the matched route handler or static file server; most commonly used for authentication, permission control, parameter preprocessing, and CORS |
| `ghttp.HookAfterServe` | `"HOOK_AFTER_SERVE"` | After completing the route handler or static file serving |
| `ghttp.HookBeforeOutput` | `"HOOK_BEFORE_OUTPUT"` | Before flushing the response buffer to the client; useful for modifying response content or headers |
| `ghttp.HookAfterOutput` | `"HOOK_AFTER_OUTPUT"` | After sending the response to the client; useful for audit logging or metrics reporting |

Refer to the diagram at the top of this page for the exact execution flow.

## Callback Priority

Because hook binding uses the same route patterns, its matching priority follows the exact same rules described in [Router - Route Patterns](https://goframe.org/en/docs/web/router-pattern).

However, invocation differs from normal route handlers: **multiple event callbacks can be bound to the same route pattern**, and matched hooks execute **from highest route priority to lowest**; when route priorities are equal, callbacks execute in **registration order**.

### About Global Callbacks

Binding a wildcard pattern such as `/*` enables global hook handling. Keep in mind that more specific route patterns have higher priority while broader patterns have lower priority, so `/*` has the lowest priority.

To keep modules decoupled, routes are rarely registered in a single place. For example, a module-specific hook on `/user/*` runs before a global hook on `/*`; relying solely on registration order would quickly become hard to maintain in large applications.

### Business Function Invocation Order

For multiple processing steps within the same business module (e.g., `A`, `B`, `C`), it is recommended to orchestrate them sequentially (`A -> B -> C`) inside a single `HOOK` callback rather than registering several separate hooks on the same event. While registering multiple hooks works functionally, grouping related steps improves cohesion and maintainability.

## `ExitHook` Method

When multiple `HOOK` handlers match a request, they run sequentially by priority and registration order. Calling `r.ExitHook()` inside a hook stops any remaining hooks for the current event from executing (while allowing the matched route handler itself to continue), acting like a hook override.

## API Authentication Control

A common use case for hooks is API authentication and authorization via `ghttp.HookBeforeServe` (e.g., bound to `/*` or a specific prefix). When authentication fails, call `r.ExitAll()` to terminate all subsequent processing (both remaining hooks and the target route handler).

Similarly, if a hook calls `r.Redirect*` without calling `r.ExitAll()`, the downstream handler may still run and write `Content-Type` or another status code, triggering `http: superfluous response.WriteHeader call` warnings because `Location` and the redirect status were already written.

## Middleware vs. Event Callback

Middleware (`Middleware`) and Event Callbacks (`HOOK`) are GoFrame's two primary request flow control mechanisms. Both can be attached to specific route rules, with clear distinctions:

1. **Scope**: Middleware operates at the application/route level (only matched business routes), whereas `HOOK` operates at the `Server` level and also intercepts static file requests.
2. **Execution Model**: Middleware follows an "onion" model via `r.Middleware.Next()`, letting a single function wrap pre- and post-processing; `HOOK` triggers discrete callbacks at fixed lifecycle points.
3. **Flexibility**: Middleware is more flexible and is generally recommended for business logic; `HOOK` is simpler and ideal for server-wide interception or static asset hooks.

### `Request.URL` vs. `Request.Router`

`Request.Router` holds the matched route registration metadata and is rarely needed in typical handlers. `Request.URL` is the underlying URL object inherited from standard library `http.Request`, where `Request.URL.Path` contains the requested URI path.

Inside a business route handler, `Request.Router` is always non-nil because the handler only runs after a route matches. Inside a `HOOK` callback, however, `Request.Router` may be `nil` (for unmatched routes or static file requests). Therefore, when performing authentication or path checks in a `HOOK`, **always inspect `r.URL.Path` instead of relying on `r.Router`**.

## Static File Events

:::tip
If your server only serves API endpoints (with static files fronted by a reverse proxy such as `nginx`), you may skip this section.
:::

Event callbacks also match static file requests conforming to the hook route pattern ([Static File Service](https://goframe.org/en/docs/web/senior-static-server) is disabled by default in `GoFrame` and can be enabled via server configuration; see [Configuration](https://goframe.org/en/docs/web/server-config)).

For instance, a global `/*` hook will also be triggered for requests like `/static/js/index.js` or `/upload/images/thumb.jpg`.

Use `r.IsFileRequest()` inside the hook callback to check whether the request targets a static file, and return early if your hook logic should skip static assets.

## Event Callback Examples

### Example 1: Basic Usage

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	// Basic event callback usage
	p := "/:name/info/{uid}"
	s := g.Server()
	s.BindHookHandlerByMap(p, map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe:  func(r *ghttp.Request) { glog.Print(r.Context(), ghttp.HookBeforeServe) },
		ghttp.HookAfterServe:   func(r *ghttp.Request) { glog.Print(r.Context(), ghttp.HookAfterServe) },
		ghttp.HookBeforeOutput: func(r *ghttp.Request) { glog.Print(r.Context(), ghttp.HookBeforeOutput) },
		ghttp.HookAfterOutput:  func(r *ghttp.Request) { glog.Print(r.Context(), ghttp.HookAfterOutput) },
	})
	s.BindHandler(p, func(r *ghttp.Request) {
		r.Response.Write("User:", r.Get("name"), ", uid:", r.Get("uid"))
	})
	s.SetPort(8199)
	s.Run()
}
```

When visiting [http://127.0.0.1:8199/john/info/10000](http://127.0.0.1:8199/john/info/10000), the terminal running the server prints the four event names in lifecycle order (`HOOK_BEFORE_SERVE` -> `HOOK_AFTER_SERVE` -> `HOOK_BEFORE_OUTPUT` -> `HOOK_AFTER_OUTPUT`).

### Example 2: Multiple Callbacks on the Same Event

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// First-invoked HOOK
func beforeServeHook1(r *ghttp.Request) {
	r.SetParam("name", "GoFrame")
	r.Response.Writeln("set name")
}

// Second-invoked HOOK
func beforeServeHook2(r *ghttp.Request) {
	r.SetParam("site", "https://goframe.org")
	r.Response.Writeln("set site")
}

// Multiple callbacks can be registered on the same route and event; they execute in registration order.
func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("name"))
		r.Response.Writeln(r.Get("site"))
	})
	s.BindHookHandler("/", ghttp.HookBeforeServe, beforeServeHook1)
	s.BindHookHandler("/", ghttp.HookBeforeServe, beforeServeHook2)
	s.SetPort(8199)
	s.Run()
}
```

On startup, the terminal dumps the following route table:

```text
----------|--------|-------|-----------------------|--------------------
| ADDRESS | METHOD | ROUTE |        HANDLER        |    MIDDLEWARE     |
----------|--------|-------|-----------------------|--------------------
| :8199   | ALL    | /     | main.main.func1       |                   |
----------|--------|-------|-----------------------|--------------------
| :8199   | ALL    | /     | main.beforeServeHook2 | HOOK_BEFORE_SERVE |
----------|--------|-------|-----------------------|--------------------
```

:::note
In GoFrame v2, when only the default `Server` and default `Domain` are used, the route dump displays 5 columns (`ADDRESS`, `METHOD`, `ROUTE`, `HANDLER`, `MIDDLEWARE`). Furthermore, `GetRoutes()` deduplicates displayed rows by `Method|Route|Domain|Type`, so multiple hooks on the same route appear as a single row in the startup dump, while **at runtime every registered hook executes in registration order**.
:::

Visiting [http://127.0.0.1:8199/](http://127.0.0.1:8199/) outputs:

```text
set name
set site
GoFrame
https://goframe.org
```

### Example 3: Modifying Request Parameters and Output

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// Multi-event callback example, hook 1
	pattern1 := "/:name/info"
	s.BindHookHandlerByMap(pattern1, map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe: func(r *ghttp.Request) {
			r.SetParam("uid", 1000)
		},
	})
	s.BindHandler(pattern1, func(r *ghttp.Request) {
		r.Response.Write("User:", r.Get("name"), ", uid:", r.Get("uid"))
	})

	// Multi-event callback example, hook 2
	pattern2 := "/{object}/list/{page}.java"
	s.BindHookHandlerByMap(pattern2, map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeOutput: func(r *ghttp.Request) {
			r.Response.SetBuffer([]byte(
				fmt.Sprintf("Modified output via hook, object:%s, page:%s", r.Get("object"), r.GetRouter("page").String()),
			))
		},
	})
	s.BindHandler(pattern2, func(r *ghttp.Request) {
		r.Response.Write(r.Router.Uri)
	})
	s.SetPort(8199)
	s.Run()
}
```

Hook 1 injects a custom `uid` parameter when accessing `/:name/info`; Hook 2 overwrites the response buffer when the path matches `/{object}/list/{page}.java`. Run the server and visit the following URLs:

- [http://127.0.0.1:8199/user/info](http://127.0.0.1:8199/user/info)
- [http://127.0.0.1:8199/user/list/1.java](http://127.0.0.1:8199/user/list/1.java)
- [http://127.0.0.1:8199/user/list/2.java](http://127.0.0.1:8199/user/list/2.java)

### Example 4: Callback Execution Priority

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/priority/show", func(r *ghttp.Request) {
		r.Response.Writeln("priority service")
	})

	s.BindHookHandlerByMap("/priority/:name", map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe: func(r *ghttp.Request) {
			r.Response.Writeln("/priority/:name")
		},
	})
	s.BindHookHandlerByMap("/priority/*any", map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe: func(r *ghttp.Request) {
			r.Response.Writeln("/priority/*any")
		},
	})
	s.BindHookHandlerByMap("/priority/show", map[ghttp.HookName]ghttp.HandlerFunc{
		ghttp.HookBeforeServe: func(r *ghttp.Request) {
			r.Response.Writeln("/priority/show")
		},
	})
	s.SetPort(8199)
	s.Run()
}
```

Here, three hooks all match `/priority/show`, demonstrating execution order by route pattern specificity.

Visiting [http://127.0.0.1:8199/priority/show](http://127.0.0.1:8199/priority/show) outputs:

```text
/priority/show
/priority/:name
/priority/*any
priority service
```

### Example 5: Allowing Cross-Origin Requests via `RouterGroup.Hook`

In [Middleware - Intro](https://goframe.org/en/docs/web/router-middleware-intro) and [CORS](https://goframe.org/en/docs/web/senior-cors), we demonstrated handling CORS with the built-in `ghttp.MiddlewareCORS` middleware (recommended).

`HOOK` can also enable CORS via `RouterGroup.Hook`. Start with a basic endpoint without CORS:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

The endpoint URL is [http://localhost:8199/api.v1/order](http://localhost:8199/api.v1/order), which rejects cross-origin requests by default. Executing an `AJAX` request from another origin in browser DevTools `Console`:

```javascript
$.get("http://localhost:8199/api.v1/order", function(result){
    console.log(result)
});
```

Produces a CORS error:

![](https://goframe.org/markdown/a6db04d4319bfebb80ff75d5d0f64e6a.png)

Now register a `ghttp.HookBeforeServe` callback on the route group using `group.Hook`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.Hook("/*any", ghttp.HookBeforeServe, func(r *ghttp.Request) {
			r.Response.CORSDefault()
		})
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

This binds `ghttp.HookBeforeServe` to `/api.v1/*any`, calling `r.Response.CORSDefault()` before any handler under `/api.v1` executes.

Run the `AJAX` request in the browser console again—it succeeds:

![](https://goframe.org/markdown/60e832386a9f7ae79a1022d33cb58db6.png)
