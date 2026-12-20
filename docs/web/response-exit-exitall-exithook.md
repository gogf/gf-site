---
title: "数据返回-Exit控制"
url: "https://goframe.org/docs/web/response-exit-exitall-exithook"
markdown_url: "https://goframe.org/docs/web/response-exit-exitall-exithook.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 数据返回"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中请求流程退出控制方法Exit、ExitAll、ExitHook及状态判断方法IsExited的底层机制与使用场景。说明这些方法在路由处理函数、全局与分组中间件以及HOOK事件回调中的精确生效范围，结合中间件权限校验与CORS预检请求等实例帮助开发者安全控制请求生命周期。"
keywords: ["GoFrame", "GoFrame框架", "Exit", "ExitAll", "ExitHook", "IsExited", "ghttp.Request", "中间件流程控制", "服务函数", "HOOK事件", "流程控制", "数据返回", "权限控制", "WriteExit", "CORS"]
---

# 数据返回-Exit控制

## 相关方法

```go
func (r *Request) Exit()
func (r *Request) ExitAll()
func (r *Request) ExitHook()
func (r *Request) IsExited() bool
```

## `Exit`、`ExitAll`、`ExitHook` 与 `IsExited`

| 方法 | 生效范围 | 行为说明 |
| --- | --- | --- |
| `r.Exit()` | 路由处理函数、全局/分组中间件、单个 `HOOK` 回调、自定义状态码处理器 | 仅立即退出**当前**正在执行的函数，不设置全局退出标志（`r.IsExited()` 仍为 `false`），不影响后续已排队的流程，常用于替代 `return` 语句。 |
| `r.ExitAll()` | 路由处理函数、全局/分组中间件、`HOOK` 回调、自定义状态码处理器 | 将当前请求标记为已退出（`r.IsExited()` 变为 `true`）并立即退出当前函数，**中断后续所有未执行的中间件、路由处理函数（含对象的 `Init`/`Shut`）及后续 `HOOK` 阶段**（`HookAfterServe`、`HookBeforeOutput`、`HookAfterOutput`），常用于权限拦截、预检请求提前返回等场景。框架内置的 `r.Response.CORS()` 处理 `OPTIONS` 预检请求时，正是通过调用 `r.Request.ExitAll()` 来中断后续中间件与业务路由流程的。 |
| `r.ExitHook()` | 仅限 `HOOK` 事件回调函数 | 当路由匹配到多个同一阶段的 `HOOK` 回调时，默认按优先级依次执行；调用 `ExitHook()` 后会立即退出当前 `HOOK` 并跳过同一阶段的其余 `HOOK` 回调（类似 `HOOK` 覆盖），但不会中断主路由处理流程。请勿在非 `HOOK` 回调中调用。 |
| `r.IsExited()` | 任意请求上下文 | 返回当前请求是否已经调用过 `r.ExitAll()`（即底层 `exitAll` 状态），常用于在后置中间件中判断请求是否已被前置逻辑提前中断。 |

:::tip
1. `Exit*` 流程退出特性底层采用 `panic...recover...` 机制实现（在 `ghttp` 中，全局中间件、分组中间件、服务函数及状态码处理器均由内部 `niceCallFunc` 包裹捕获），CPU 执行损耗仅约几十纳秒（`ns`），以极小的运行时开销换取更高的代码简洁度（即使在深层辅助函数中也可直接退出当前 Handler）。
2. 当内层中间件或业务路由调用 `r.ExitAll()` 时，已经进入并正在等待 `r.Middleware.Next()` 返回的**外层中间件**后续代码仍会继续执行（因为退出异常被每个中间件帧边界捕获），且最终仍会执行响应输出逻辑将缓冲区数据发送给客户端。若外层后置中间件需要在提前中断时跳过某些处理，可通过 `if r.IsExited()` 进行判断。
:::

## `Exit` 返回方法

先看未调用 `Exit` 的示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		if r.Get("type").Int() == 1 {
			r.Response.Writeln("john")
		}
		r.Response.Writeln("smith")
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问 [http://127.0.0.1:8199/?type=1](http://127.0.0.1:8199/?type=1)，可以看到页面输出了：

```text
john
smith
```

将以上代码加入 `r.Exit()` 调整如下：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		if r.Get("type").Int() == 1 {
			r.Response.Writeln("john")
			r.Exit()
		}
		r.Response.Writeln("smith")
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，再次访问 [http://127.0.0.1:8199/?type=1](http://127.0.0.1:8199/?type=1)，可以看到页面仅输出了：

```text
john
```

此外，`ghttp.Response` 对象提供了多个 `Write*Exit` 便捷方法（如 `WriteExit`、`WritelnExit`、`WriteJsonExit`、`WriteStatusExit` 等），内部均会在写入内容后立即调用 `r.Request.Exit()` 退出当前处理函数。

## 在中间件中使用 `ExitAll` 与 `IsExited`

在鉴权、限流或预检拦截中间件中，可以调用 `r.ExitAll()` 立即终止当前及后续所有中间件、路由函数与 `HOOK` 回调，外层中间件则可以通过 `r.IsExited()` 感知退出状态：

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAudit(r *ghttp.Request) {
	r.Middleware.Next()
	if r.IsExited() {
		g.Log().Infof(r.Context(), "request %s was terminated early", r.URL.Path)
	}
}

func MiddlewareAuth(r *ghttp.Request) {
	if r.GetHeader("X-Token") == "" {
		r.Response.WriteStatus(http.StatusUnauthorized, "unauthorized")
		// 中断后续所有中间件、业务路由处理函数及后续 HOOK
		r.ExitAll()
	}
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAudit, MiddlewareAuth)
		group.GET("/profile", func(r *ghttp.Request) {
			r.Response.WriteJson(g.Map{"user": "john"})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

当未携带 `X-Token` 请求头访问 `/api/profile` 时，`MiddlewareAuth` 会返回 `401` 并通过 `r.ExitAll()` 直接中断流程，`/api/profile` 处理函数不会被执行，同时外层 `MiddlewareAudit` 可通过 `r.IsExited()` 检测到请求被提前终止。
