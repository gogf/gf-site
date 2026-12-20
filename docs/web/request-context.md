---
title: "请求输入-Context"
url: "https://goframe.org/docs/web/request-context"
markdown_url: "https://goframe.org/docs/web/request-context.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中 ghttp.Request 的 Context 上下文对象使用方法，包括 Context、GetCtx、SetCtx、GetCtxVar、SetCtxVar，以及用于异步协程防取消的 GetNeverDoneCtx 与内置中间件 ghttp.MiddlewareNeverDoneCtx，和用于在规范路由或业务层反取请求对象的 ghttp.RequestFromCtx / g.RequestFromCtx。"
keywords: ["GoFrame", "GoFrame框架", "请求上下文", "Context对象", "上下文变量", "GetCtx", "SetCtx", "GetCtxVar", "SetCtxVar", "GetNeverDoneCtx", "MiddlewareNeverDoneCtx", "RequestFromCtx", "g.RequestFromCtx", "异步协程", "中间件", "context.Context"]
---

# 请求输入-Context

## 基本介绍

在 `HTTP` 请求流程中，经常需要在中间件、控制器及底层业务模块之间共享上下文数据（例如链路追踪信息、鉴权身份、请求元数据等）。在 `GoFrame` 框架中，推荐使用标准库 `context.Context` 接口类型的上下文对象在请求链路及模块间传递这些变量，这也是 `Go` 官方推荐的上下文传递方式。

`ghttp` 围绕请求 `Context` 提供了完整的读取、设置、防取消与反向获取能力：

```go
func RequestFromCtx(ctx context.Context) *Request
func (r *Request) Context() context.Context
func (r *Request) GetCtx() context.Context
func (r *Request) GetNeverDoneCtx() context.Context
func (r *Request) SetCtx(ctx context.Context)
func (r *Request) GetCtxVar(key any, def ...any) *gvar.Var
func (r *Request) SetCtxVar(key any, value any)
```

同时框架还提供了便捷入口与内置中间件：

```go
// frame/g 包提供的快捷方法，内部调用 ghttp.RequestFromCtx(ctx)
func RequestFromCtx(ctx context.Context) *ghttp.Request

// net/ghttp 包提供的内置中间件，将当前请求的上下文替换为永不取消的 Context
func MiddlewareNeverDoneCtx(r *Request)
```

### 方法说明

| 方法 / 函数 | 说明 |
| --- | --- |
| `r.Context()` / `r.GetCtx()` | 获取当前请求的 `context.Context` 对象（`GetCtx` 是 `Context` 的别名）。该方法覆盖了标准库 `http.Request.Context()`，并在首次调用时自动将当前 `*ghttp.Request` 注入上下文。 |
| `r.SetCtx(ctx)` | 替换当前请求的 `context.Context` 对象，常用于中间件中集成第三方链路追踪或自定义上下文包装。 |
| `r.GetCtxVar(key, def...)` | 读取上下文变量并封装为 `*gvar.Var`；若对应键不存在或值为 `nil`，传入 `def` 时返回 `gvar.New(def[0])`。 |
| `r.SetCtxVar(key, value)` | 通过 `context.WithValue` 向当前请求上下文写入键值对并回写到 `Request`。 |
| `r.GetNeverDoneCtx()` | 基于当前请求上下文创建并返回一个“永不取消”的 `context.Context`（内部调用 `gctx.NeverDone(r.Context())`），保留所有上下文键值（含链路追踪 ID 与自定义变量），但忽略 `HTTP` 请求结束或客户端断开触发的取消信号，专用于请求内派生的异步 `goroutine`。 |
| `ghttp.MiddlewareNeverDoneCtx` | 内置中间件，内部执行 `r.SetCtx(r.GetNeverDoneCtx())` 后调用 `r.Middleware.Next()`，使整条路由链路均使用永不随请求结束而取消的上下文。 |
| `ghttp.RequestFromCtx(ctx)` / `g.RequestFromCtx(ctx)` | 从 `ctx` 中反向获取当前请求对应的 `*ghttp.Request` 对象；若 `ctx` 并非来自 `ghttp` 请求（例如定时任务或单元测试中自行构造的上下文），则返回 `nil`。 |

## 使用示例

### 示例1，`SetCtxVar` 与 `GetCtxVar`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

const (
	TraceIdName = "trace-id"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(func(r *ghttp.Request) {
			r.SetCtxVar(TraceIdName, "HBm876TFCde435Tgf")
			r.Middleware.Next()
		})
		group.ALL("/", func(r *ghttp.Request) {
			r.Response.Write(r.GetCtxVar(TraceIdName))
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

可以看到，我们可以通过 `SetCtxVar` 和 `GetCtxVar` 来设置和获取自定义上下文变量，该变量生命周期仅限于当前请求流程，且不会污染请求业务参数。

执行后，访问 `http://127.0.0.1:8199/`，页面输出内容为：

```text
HBm876TFCde435Tgf
```

### 示例2，`SetCtx`

`SetCtx` 方法常用于在中间件中整合第三方组件，例如第三方链路追踪组件或自定义 `context.Context` 封装。

为简化演示，下面使用 `SetCtx` 改写上面的示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

const (
	TraceIdName = "trace-id"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(func(r *ghttp.Request) {
			ctx := context.WithValue(r.Context(), TraceIdName, "HBm876TFCde435Tgf")
			r.SetCtx(ctx)
			r.Middleware.Next()
		})
		group.ALL("/", func(r *ghttp.Request) {
			r.Response.Write(r.Context().Value(TraceIdName))
			// 也可以使用
			// r.Response.Write(r.GetCtxVar(TraceIdName))
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问 `http://127.0.0.1:8199/`，页面输出内容为：

```text
HBm876TFCde435Tgf
```

### 示例3，`GetNeverDoneCtx` 与 `MiddlewareNeverDoneCtx`

在 `HTTP` 处理函数中启动异步 `goroutine` 执行耗时任务（如异步写日志、发送通知、异步落库）时，如果直接将 `r.Context()` 传入子协程，一旦 `HTTP` 响应返回，标准库会取消原请求上下文，导致子协程内的数据库查询、`HTTP` 调用等操作因 `context canceled` 失败。

此时应通过 `r.GetNeverDoneCtx()`（或在路由组挂载 `ghttp.MiddlewareNeverDoneCtx`）获取永不随请求结束而取消的上下文：

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()

	// 方式1：在单个处理器中按需获取 NeverDoneCtx 传给异步协程
	s.BindHandler("/async", func(r *ghttp.Request) {
		neverDoneCtx := r.GetNeverDoneCtx()
		go func() {
			time.Sleep(2 * time.Second)
			// 即使 HTTP 响应早已返回，neverDoneCtx 仍未被取消，且保留了原请求的 TraceId 等上下文信息
			g.Log().Info(neverDoneCtx, "async task finished, err:", neverDoneCtx.Err())
		}()
		r.Response.Write("accepted")
	})

	// 方式2：通过内置中间件为整组路由启用 NeverDoneCtx
	s.Group("/never-done", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareNeverDoneCtx)
		group.GET("/task", func(r *ghttp.Request) {
			ctx := r.Context()
			go func() {
				time.Sleep(2 * time.Second)
				g.Log().Info(ctx, "middleware never-done task finished, err:", ctx.Err())
			}()
			r.Response.Write("accepted")
		})
	})

	s.SetPort(8199)
	s.Run()
}
```

:::warning
使用 `GetNeverDoneCtx()` 或 `MiddlewareNeverDoneCtx` 会忽略客户端断开连接与请求结束时的取消信号。对于可能长时间阻塞的后台异步任务，建议基于 `neverDoneCtx` 再使用 `context.WithTimeout` 设置合理的业务超时时间，避免协程泄漏。
:::

### 示例4，`RequestFromCtx` 从上下文反取 `Request`

在规范路由控制器方法（签名为 `func(ctx context.Context, req *Req) (res *Res, err error)`）或下游业务层中，方法入参通常只有 `ctx context.Context`。如果需要访问当前 `HTTP` 请求对象（如读取客户端 IP、请求头、`Cookie`、`Session` 或操作 `Response`），可以通过 `g.RequestFromCtx(ctx)` 或 `ghttp.RequestFromCtx(ctx)` 获取：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
	g.Meta `path:"/hello" method:"get"`
	Name   string `d:"GoFrame"`
}

type HelloRes struct {
	Message  string `json:"message"`
	ClientIp string `json:"clientIp"`
}

type Controller struct{}

func (Controller) Hello(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	var clientIp string
	// 等价于 ghttp.RequestFromCtx(ctx)
	if r := g.RequestFromCtx(ctx); r != nil {
		clientIp = r.GetClientIp()
	}
	return &HelloRes{
		Message:  "Hello, " + req.Name,
		ClientIp: clientIp,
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

:::tip
在非 `HTTP` 场景（如命令行任务、定时任务或直接调用服务的单元测试）中，`g.RequestFromCtx(ctx)` 可能返回 `nil`。在业务层使用时务必进行 `r != nil` 判空保护，以保证代码的通用性与安全性。
:::
