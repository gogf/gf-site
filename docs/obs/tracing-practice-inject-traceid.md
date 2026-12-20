---
title: "链路跟踪-TraceID注入和获取"
url: "https://goframe.org/docs/obs/tracing-practice-inject-traceid"
markdown_url: "https://goframe.org/docs/obs/tracing-practice-inject-traceid.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪 / 链路跟踪-最佳实践"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame v2.10.6 中 TraceID 与 SpanID 的注入和获取机制。详细说明 gclient 客户端与 ghttp 服务端的自动 TraceID 注入与透传行为，讲解如何使用 gctx.New 与 gctx.WithSpan（替代已废弃的 gctx.WithCtx）初始化上下文、通过 gtrace.WithTraceID 和 gtrace.WithUUID 自定义 TraceID、使用 gctx.CtxId / gtrace.GetTraceID / gtrace.GetSpanID 获取标识，以及通过响应头 Trace-Id 读取链路 ID 的完整代码示例。"
keywords: ["链路跟踪", "TraceID", "SpanID", "GoFrame", "GoFrame框架", "OpenTelemetry", "Context", "gctx.New", "gctx.WithSpan", "gctx.CtxId", "gtrace.GetTraceID", "gtrace.GetSpanID", "gtrace.WithTraceID", "gtrace.WithUUID", "Response Header", "Trace-Id"]
---

# 链路跟踪-TraceID注入和获取

## 一、基本介绍

在链路跟踪中，`TraceID` 作为在各个服务间传递的唯一标识，用于串联服务间请求关联关系，是非常重要的一项数据。`TraceID` 是通过 `Context` 参数传递的，如果使用框架的 `glog` 日志组件，在打印日志时传入 `ctx` 将会自动读取 `TraceID` 记录到日志内容中。因此建议统一使用框架的 `glog` 日志组件打印日志，以便无缝支持链路跟踪特性。

## 二、TraceID 的注入

### 1、客户端

如果使用 `GoFrame` 框架的 `Client`（`gclient`），所有请求都会自动注入 `TraceID`。`GoFrame` 的 `TraceID` 遵循 `OpenTelemetry` 规范，是由十六进制字符（`[0-9a-f]`）组成的 `32` 位字符串。

:::tip
强烈建议统一使用 `gclient` 组件，不仅功能全面而且内置完整的 `OpenTelemetry` 链路跟踪与上下文传播能力。
:::

### 2、服务端

如果使用 `GoFrame` 框架的 `Server`（`ghttp`），当入站请求已携带 `TraceID`（例如标准 `Traceparent` 请求头）时，框架会自动承接到 `r.Context()` 中；否则会自动创建标准的 `TraceID` 并传递给后续处理逻辑。

## 三、TraceID 与 SpanID 的获取

### 1、客户端

使用 `GoFrame` 框架的 `Client` 时，可以通过以下三种方式生成或获取 `TraceID`。

#### 1）自动生成 TraceID（推荐）

通过 `gctx.New()` 或 `gctx.WithSpan(ctx, spanName)` 创建一个带有 `TraceID` 的 `Context`，并将该 `Context` 传递给请求方法。随后可以通过 `gctx.CtxId(ctx)` 或 `gtrace.GetTraceID(ctx)` 获取整条链路的 `TraceID`。

相关方法（定义于 `os/gctx`）：

```go
// New creates and returns a context which contains context id.
func New() context.Context

// WithSpan creates and returns a context containing span upon given parent context `ctx`.
func WithSpan(ctx context.Context, spanName string) context.Context

// GetInitCtx returns the initialization context (extracted from process environment variables).
// Initialization context is used in `main` or `init` functions.
func GetInitCtx() context.Context
```

使用 `gctx.WithSpan(ctx, spanName)` 时：
- 如果给定的 `ctx` 参数本身已经带有 `TraceID`（即 `gctx.CtxId(ctx) != ""`），它会直接返回原 `ctx`，不会重复新建；
- 否则会基于 `ctx` 创建一个名为 `spanName`（为空时默认 `"gctx.WithSpan"`）的 `Span` 并立即结束，从而为 `ctx` 注入新的 `TraceID`。

:::warning
旧版 `gctx.WithCtx(ctx context.Context) context.Context` 在 `GoFrame v2.10.6` 中已标记为废弃（`Deprecated: use WithSpan instead.`），新代码请统一使用 `gctx.WithSpan(ctx, spanName)` 替代。
:::

#### 2）客户端自定义 TraceID

在需要与外部系统或既有链路标识对齐的高级场景中，客户端可以使用 `gtrace.WithTraceID` 或 `gtrace.WithUUID` 注入自定义 `TraceID`：

```go
// WithTraceID injects custom trace id into context to propagate.
// The traceID must be a 32-character hexadecimal string ([0-9a-f]).
func WithTraceID(ctx context.Context, traceID string) (context.Context, error)

// WithUUID injects custom trace id with UUID into context to propagate.
// Hyphens ("-") in the UUID are automatically stripped before validation.
func WithUUID(ctx context.Context, uuid string) (context.Context, error)
```

#### 3）读取 Response Header

如果请求的是 `GoFrame` 框架的 `HTTP Server`，服务端会自动在响应头中写入 `Trace-Id` 字段，供调用方直接读取。

### 2、服务端与通用获取方法

在服务端处理器或任意持有 `ctx` 的业务函数中，均可通过 `gctx.CtxId`、`gtrace.GetTraceID` 获取当前链路的 `TraceID`，并可通过 `gtrace.GetSpanID` 获取当前节点的 `SpanID`：

```go
// os/gctx
// CtxId retrieves and returns the context id (TraceID) from context.
// Internally delegates to gtrace.GetTraceID(ctx).
func CtxId(ctx context.Context) string

// net/gtrace
// GetTraceID retrieves and returns TraceId from context.
// It returns an empty string if tracing feature is not activated.
func GetTraceID(ctx context.Context) string

// GetSpanID retrieves and returns SpanId from context.
// It returns an empty string if tracing feature is not activated.
func GetSpanID(ctx context.Context) string
```

## 四、使用示例

### 1、HTTP Response Header TraceID

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		ctx := r.Context()
		traceID := gtrace.GetTraceID(ctx)
		spanID := gtrace.GetSpanID(ctx)
		g.Log().Infof(ctx, "handler, traceID=%s, spanID=%s", traceID, spanID)
		r.Response.Write(traceID)
	})
	s.SetPort(8199)
	go s.Start()

	time.Sleep(time.Second)

	req, err := g.Client().Get(context.Background(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer req.Close()
	req.RawDump()
}
```

执行后，终端输出类似如下（可见请求头自动注入了 W3C `Traceparent`，响应头返回了 `Trace-Id`）：

```text
  ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /     | main.main.func1                                                 |
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-06 21:14:37.245 [INFO] pid[55899]: http server started listening on [:8199]
2022-06-06 21:14:38.247 [INFO] {908d2027560af616e218e912d2ac3972} handler, traceID=908d2027560af616e218e912d2ac3972, spanID=3c92b4f8c1e74102
+---------------------------------------------+
|                   REQUEST                   |
+---------------------------------------------+
GET / HTTP/1.1
Host: 127.0.0.1:8199
User-Agent: GClient v2.10.6
Traceparent: 00-908d2027560af616e218e912d2ac3972-1e291041b9afa718-01
Accept-Encoding: gzip

+---------------------------------------------+
|                   RESPONSE                  |
+---------------------------------------------+
HTTP/1.1 200 OK
Connection: close
Content-Length: 32
Content-Type: text/plain; charset=utf-8
Date: Mon, 06 Jun 2022 13:14:38 GMT
Server: GoFrame HTTP Server
Trace-Id: 908d2027560af616e218e912d2ac3972

908d2027560af616e218e912d2ac3972
```

### 2、客户端注入 `TraceID`

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		traceID := gctx.CtxId(r.Context())
		g.Log().Info(r.Context(), "handler")
		r.Response.Write(traceID)
	})
	s.SetPort(8199)
	go s.Start()

	time.Sleep(time.Second)

	ctx := gctx.New()
	g.Log().Info(ctx, "request starts")
	content := g.Client().GetContent(ctx, "http://127.0.0.1:8199/")
	g.Log().Infof(ctx, "response: %s", content)
}
```

执行后，终端输出：

```text
2022-06-06 21:17:17.447 [INFO] pid[56070]: http server started listening on [:8199]

  ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /     | main.main.func1                                                 |
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-06 21:17:18.450 [INFO] {e843f0737b0af616d8ed185d46ba65c5} request starts
2022-06-06 21:17:18.451 [INFO] {e843f0737b0af616d8ed185d46ba65c5} handler
2022-06-06 21:17:18.451 [INFO] {e843f0737b0af616d8ed185d46ba65c5} response: e843f0737b0af616d8ed185d46ba65c5
```

### 3、客户端自定义 `TraceID`

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/text/gstr"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		traceID := gctx.CtxId(r.Context())
		g.Log().Info(r.Context(), "handler")
		r.Response.Write(traceID)
	})
	s.SetPort(8199)
	go s.Start()

	time.Sleep(time.Second)

	ctx, err := gtrace.WithTraceID(context.Background(), gstr.Repeat("a", 32))
	if err != nil {
		panic(err)
	}
	g.Log().Info(ctx, "request starts")
	content := g.Client().GetContent(ctx, "http://127.0.0.1:8199/")
	g.Log().Infof(ctx, "response: %s", content)
}
```

执行后，终端输出：

```text
  ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /     | main.main.func1                                                 |
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-06 21:40:03.897 [INFO] pid[58435]: http server started listening on [:8199]
2022-06-06 21:40:04.900 [INFO] {aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa} request starts
2022-06-06 21:40:04.901 [INFO] {aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa} handler
2022-06-06 21:40:04.901 [INFO] {aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa} response: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

## 五、常见问题

### 1、如果没有使用 `GoFrame` 框架的 `Client/Server`，如何获取或传递链路的 `TraceID`？

可以参考 `GoFrame` 框架 `gclient` / `ghttp` 的链路跟踪实现，在第三方 `Client/Server` 或消息队列的拦截器中通过 `otel.GetTextMapPropagator().Inject` / `Extract` 自行传播上下文。在异步消息（MQ）或自定义协议场景中，可直接复用 `GoFrame` 提供的 `gtrace.Carrier` 载体，详见 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)。

### 2、企业内部服务没有使用标准的 `OpenTelemetry` 规范，但每个请求都带 `RequestID` 参数（形如 `33612a70-990a-11ea-87fe-fd68517e7a2d`），如何与 `TraceID` 结合？

此类 `RequestID` 属于标准 `UUID` 字符串，去掉连字符后正好符合 `OpenTelemetry` 32 位十六进制 `TraceID` 规范。建议在入口 `Server` 的前置中间件中通过 `gtrace.WithUUID` 将 `RequestID` 转换为 `TraceID` 注入到 `Context` 中，并将该 `Context` 传递给后续业务逻辑与下游服务调用。

完整示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	// 内部服务
	internalServer := g.Server("internalServer")
	internalServer.BindHandler("/", func(r *ghttp.Request) {
		traceID := gctx.CtxId(r.Context())
		g.Log().Info(r.Context(), "internalServer handler")
		r.Response.Write(traceID)
	})
	internalServer.SetPort(8199)
	go internalServer.Start()

	// 外部服务，访问以测试：
	// http://127.0.0.1:8299/?RequestID=33612a70-990a-11ea-87fe-fd68517e7a2d
	userSideServer := g.Server("userSideServer")
	userSideServer.Use(func(r *ghttp.Request) {
		requestID := r.Get("RequestID").String()
		if requestID != "" {
			newCtx, err := gtrace.WithUUID(r.Context(), requestID)
			if err != nil {
				panic(err)
			}
			r.SetCtx(newCtx)
		}
		r.Middleware.Next()
	})
	userSideServer.BindHandler("/", func(r *ghttp.Request) {
		ctx := r.Context()
		g.Log().Info(ctx, "request internalServer starts")
		content := g.Client().GetContent(ctx, "http://127.0.0.1:8199/")
		g.Log().Infof(ctx, "internalServer response: %s", content)
		r.Response.Write(content)
	})
	userSideServer.SetPort(8299)
	userSideServer.Run()
}
```

该示例同时启动了两个 `HTTP` 服务：一个内部服务提供核心逻辑，一个外部服务接收带 `RequestID` 的请求并调用内部服务。运行后访问：[http://127.0.0.1:8299/?RequestID=33612a70-990a-11ea-87fe-fd68517e7a2d](http://127.0.0.1:8299/?RequestID=33612a70-990a-11ea-87fe-fd68517e7a2d)

查看终端输出：

```text
2022-06-07 14:51:21.957 [INFO] openapi specification is disabled
2022-06-07 14:51:21.958 [INTE] ghttp_server.go:78 78198: graceful reload feature is disabled

      SERVER     | DOMAIN  | ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  internalServer | default | :8199   | ALL    | /     | main.main.func1                                                 |
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  internalServer | default | :8199   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-07 14:51:21.959 [INFO] pid[78198]: http server started listening on [:8199]
2022-06-07 14:51:21.965 [INFO] openapi specification is disabled

      SERVER     | DOMAIN  | ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  userSideServer | default | :8299   | ALL    | /     | main.main.func3                                                 |
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  userSideServer | default | :8299   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  userSideServer | default | :8299   | ALL    | /*    | main.main.func2                                                 | GLOBAL MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-07 14:51:21.965 [INFO] pid[78198]: http server started listening on [:8299]
2022-06-07 14:53:05.322 [INFO] {33612a70990a11ea87fefd68517e7a2d} request internalServer starts
2022-06-07 14:53:05.323 [INFO] {33612a70990a11ea87fefd68517e7a2d} internalServer handler
2022-06-07 14:53:05.323 [INFO] {33612a70990a11ea87fefd68517e7a2d} internalServer response: 33612a70990a11ea87fefd68517e7a2d
```

可以看到，`RequestID` 已作为 `TraceID` 顺利贯通了整个服务调用链路。如需将这些链路数据上报至 `Jaeger` 或 `OpenTelemetry Collector`，请参阅 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)。
