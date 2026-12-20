---
title: "常见问题"
url: "https://goframe.org/docs/web/faq"
markdown_url: "https://goframe.org/docs/web/faq.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "解答使用GoFrame框架开发HTTP服务时服务端频繁出现context canceled错误的常见原因与最佳实践。详细说明Go标准库http.Server的请求取消传播机制，分别演示在耗时异步任务中局部使用r.GetNeverDoneCtx或gctx.NeverDone以及直接注册内置中间件ghttp.MiddlewareNeverDoneCtx的规范写法，并提示全局忽略客户端取消可能带来的服务端资源占用风险。"
keywords: ["GoFrame", "GoFrame框架", "常见问题", "FAQ", "context canceled", "context cancel", "ghttp", "HTTP Server", "客户端取消请求", "MiddlewareNeverDoneCtx", "GetNeverDoneCtx", "gctx.NeverDone", "异步任务", "中间件", "资源泄漏"]
---

# 常见问题

## 服务端频繁出现 `context canceled` 错误

当 **客户端主动取消请求**（例如浏览器关闭页面、前端切换路由中止请求，或请求超过了客户端设置的超时时间）时，服务端在执行数据库查询、RPC 调用等依赖请求 `Context` 的操作时可能会收到 `context canceled` 错误。这属于正常现象，`Golang` 标准库的 `net/http` `Server` 原本即如此设计——当客户端不再需要本次请求的结果时，通过取消上下文及时中止服务端下游操作，避免无意义的资源消耗。

如果某些业务场景确实需要服务端在客户端断开后继续完成处理，可以根据影响范围选择以下两种推荐方式。

### 方式一：在耗时异步任务处按需局部使用（推荐）

如果仅需让某段异步任务或后台处理不受客户端断连影响，推荐直接调用 `r.GetNeverDoneCtx()`（或在规范路由中使用 `gctx.NeverDone(ctx)`），只对需要脱离请求生命周期的逻辑屏蔽取消信号，而正常请求链路依然遵循客户端超时与取消语义：

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/async", func(r *ghttp.Request) {
		// 获取永不触发 Done/Cancel 的上下文，保留原 Context 中的链路追踪与自定义键值
		asyncCtx := r.GetNeverDoneCtx()
		go func(ctx context.Context) {
			time.Sleep(3 * time.Second)
			g.Log().Info(ctx, "background task completed")
		}(asyncCtx)
		r.Response.Writeln("accepted")
	})
	s.SetPort(8000)
	s.Run()
}
```

在规范路由控制器（`func(ctx context.Context, req *Req) (res *Res, err error)`）中，可以直接使用 `gctx.NeverDone(ctx)`：

```go
asyncCtx := gctx.NeverDone(ctx)
go func(ctx context.Context) {
	// 即使 HTTP 请求已返回或客户端已断开，该 ctx 也不会被取消
	g.Log().Info(ctx, "async job done")
}(asyncCtx)
```

### 方式二：直接注册内置中间件 `ghttp.MiddlewareNeverDoneCtx`

如果确定某些路由（或整个服务）都需要忽略客户端主动取消并继续执行完整流程，可以直接注册 `net/ghttp` 内置中间件 `ghttp.MiddlewareNeverDoneCtx`，无需手动复制源码实现：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// 推荐优先按路由分组按需注册，而非无差别全局开启
	s.Group("/task", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareNeverDoneCtx)
		group.POST("/submit", func(r *ghttp.Request) {
			// 此分组内的 r.Context() 已被替换为 NeverDoneCtx
			r.Response.Writeln("ok")
		})
	})
	// 如确有全局需求，也可使用：s.Use(ghttp.MiddlewareNeverDoneCtx)
	s.SetPort(8000)
	s.Run()
}
```

`ghttp.MiddlewareNeverDoneCtx` 内部会通过 `r.SetCtx(r.GetNeverDoneCtx())` 替换当前请求上下文后再调用 `r.Middleware.Next()`。关于全部内置中间件的说明请参考 [中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。

:::warning
**谨慎全局启用 `s.Use(ghttp.MiddlewareNeverDoneCtx)`**：全局忽略客户端取消后，即便客户端已经超时断开或反复重试，服务端上正在执行的慢 SQL、下游 RPC 调用与重计算任务仍会继续运行直至完成，在高并发或慢请求堆积场景下极易持续占用 CPU、内存与数据库连接池资源，甚至引发雪崩。因此建议优先采用 `r.GetNeverDoneCtx()` / `gctx.NeverDone(ctx)` 局部处理，或仅在特定路由分组上按需挂载 `ghttp.MiddlewareNeverDoneCtx`。
:::
