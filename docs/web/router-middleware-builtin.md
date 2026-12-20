---
title: "中间件/拦截器-内置中间件"
url: "https://goframe.org/docs/web/router-middleware-builtin"
markdown_url: "https://goframe.org/docs/web/router-middleware-builtin.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-中间件拦截器"
published: "2026-12-18"
updated: "2026-12-18"
description: "全面介绍GoFrame框架net/ghttp包提供的全部内置服务端中间件，系统涵盖5个导出内置中间件（MiddlewareHandlerResponse、MiddlewareCORS、MiddlewareGzip、MiddlewareJsonBody、MiddlewareNeverDoneCtx）以及服务创建时默认自动启用的OpenTelemetry链路追踪中间件。详细解析每个内置中间件的适用业务场景、自动触发与跳过条件、洋葱模型下的推荐组合注册顺序以及完整可运行的代码示例，帮助开发者避免重复编写样板代码并规避常见顺序踩坑。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "内置中间件", "MiddlewareHandlerResponse", "MiddlewareCORS", "MiddlewareGzip", "MiddlewareJsonBody", "MiddlewareNeverDoneCtx", "DefaultHandlerResponse", "ErrNeedJsonBody", "OpenTelemetry", "链路追踪", "GZIP压缩", "CORS跨域", "洋葱模型"]
---

# 中间件/拦截器-内置中间件

## 基本介绍

`GoFrame` 的 `net/ghttp` 包内置了多个开箱即用的 HTTP 中间件，涵盖统一响应封装、默认跨域处理、响应体 GZIP 压缩、JSON 请求体校验、防断连上下文控制以及默认启用的 OpenTelemetry 链路追踪能力，无需开发者重复编写样板代码。

### 内置中间件总览

| 中间件名称 | 类型 | 是否默认启用 | 核心作用 |
| --- | --- | --- | --- |
| `ghttp.MiddlewareHandlerResponse` | 后置中间件（导出） | 否（需手动注册） | 规范路由统一 JSON 响应格式与错误处理（`DefaultHandlerResponse`） |
| `ghttp.MiddlewareCORS` | 前置中间件（导出） | 否（需手动注册） | 一键启用默认 CORS 跨域响应头（等价于 `r.Response.CORSDefault()`） |
| `ghttp.MiddlewareGzip` | 前置+后置中间件（导出，**`v2.8.2` 新增**） | 否（需手动注册） | 对满足条件的响应内容进行 GZIP 压缩 |
| `ghttp.MiddlewareJsonBody` | 前置中间件（导出） | 否（需手动注册） | 校验非空请求体是否为合法 JSON 格式 |
| `ghttp.MiddlewareNeverDoneCtx` | 前置中间件（导出） | 否（需手动注册） | 将请求上下文替换为不受客户端断连取消影响的 `NeverDoneCtx` |
| `internalMiddlewareServerTracing` | 前置+后置中间件（内部） | **是（自动注册）** | OpenTelemetry 服务端分布式链路追踪 |

关于中间件的定义方式与洋葱执行模型，请参考 [中间件/拦截器-基本介绍](https://goframe.org/docs/web/router-middleware-intro)。

## `MiddlewareHandlerResponse`：统一响应与错误处理

`ghttp.MiddlewareHandlerResponse` 是 `GoFrame` 规范路由的核心配套后置中间件，负责将业务 Handler 返回的 `(res, err)` 统一包装为标准的 JSON 响应结构体 `ghttp.DefaultHandlerResponse`：

```go
type DefaultHandlerResponse struct {
	Code    int    `json:"code"    dc:"Error code"`
	Message string `json:"message" dc:"Error message"`
	Data    any    `json:"data"    dc:"Result data for certain request according API definition"`
}
```

### 自动跳过条件

以下任意一种情况发生时，`MiddlewareHandlerResponse` 会直接退出，不会覆盖原有输出：

1. **已自定义输出内容**：`r.Response.BufferLength() > 0 || r.Response.BytesWritten() > 0`（例如 Handler 自行调用了 `r.Response.Write(...)`、`WriteXml(...)` 或文件下载、模板渲染等）；
2. **流式响应 `Content-Type`**：响应头 `Content-Type` 的媒体类型（经 `mime.ParseMediaType` 解析）属于以下三种之一：
   - `text/event-stream`（SSE 事件流，参考 [数据返回-Stream返回](https://goframe.org/docs/web/response-stream)）
   - `application/octet-stream`（二进制流）
   - `multipart/x-mixed-replace`（多部分流式替换响应）

### 错误码与状态码映射规则

- 若 `r.GetError() != nil`：提取 `gerror.Code(err)`，若为 `gcode.CodeNil` 则默认回退为 `gcode.CodeInternalError`；`Message` 为 `err.Error()`。
- 若无错误但 `r.Response.Status > 0 && r.Response.Status != http.StatusOK`：
  - `404` -> `gcode.CodeNotFound`
  - `403` -> `gcode.CodeNotAuthorized`
  - 其他非 `200` 状态码 -> `gcode.CodeUnknown`
  - 同时会通过 `r.SetError(...)` 写入对应错误供外层中间件感知。
- 正常成功时：`Code` 为 `gcode.CodeOK.Code()`（`0`），`Message` 为 `gcode.CodeOK.Message()`，`Data` 为 `r.GetHandlerResponse()`。

### 注册示例

```go
s := g.Server()
s.Group("/api", func(group *ghttp.RouterGroup) {
	group.Middleware(ghttp.MiddlewareHandlerResponse)
	group.Bind(new(UserCtrl))
})
```

## `MiddlewareCORS`：默认跨域处理

`ghttp.MiddlewareCORS` 直接封装了默认跨域逻辑：

```go
func MiddlewareCORS(r *Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}
```

对于允许默认跨域配置的接口，直接注册 `ghttp.MiddlewareCORS` 即可，无需再手写相同的包装函数：

```go
s := g.Server()
s.Group("/api", func(group *ghttp.RouterGroup) {
	group.Middleware(ghttp.MiddlewareCORS)
	group.GET("/ping", func(r *ghttp.Request) {
		r.Response.Write("pong")
	})
})
```

:::tip
如果需要限制 `AllowDomain` 或自定义 `CORSOptions`（例如指定允许的域名白名单、响应头或自定义校验拦截），仍应编写自定义中间件并调用 `r.Response.CORS(corsOptions)`，详见 [CORS跨域处理](https://goframe.org/docs/web/senior-cors)。
:::

## `MiddlewareGzip`：响应 GZIP 压缩

:::tip
`ghttp.MiddlewareGzip` 自 **`v2.8.2`**（`#4008`）起提供，并在 **`v2.10.5`**（`#4960`）中完善了已输出响应头（Flush/流式响应）自动跳过压缩的保护机制。
:::

`ghttp.MiddlewareGzip` 会检查请求与响应条件，在满足条件时对缓冲区中的响应体进行 GZIP 压缩，自动设置 `Content-Encoding: gzip` 并移除原有的 `Content-Length` 响应头，从而显著降低大体积 JSON/HTML 响应的网络带宽开销。

### 触发与跳过条件

`MiddlewareGzip` 仅在**同时满足以下全部条件**时才执行压缩，任意一条不满足则自动跳过：

1. **客户端支持 GZIP**：请求头 `Accept-Encoding` 包含 `"gzip"`；
2. **响应头尚未写出**：`!r.Response.IsHeaderWrote()`（若 Handler 已调用 `Flush()` 或以流式/SSE 方式直接写出响应头，则无法重编码，自动跳过）；
3. **尚未设置压缩编码**：响应头 `Content-Encoding` 为空（避免重复压缩）；
4. **响应体足够大**：响应缓冲区内容长度 **`>= 1024` 字节（1KB）**（小于 1KB 的小响应跳过压缩，避免 CPU 与头开销得不偿失）。

### 注册顺序注意（关键）

:::warning
当 `MiddlewareGzip` 与 `MiddlewareHandlerResponse` 组合使用时，**必须将 `ghttp.MiddlewareGzip` 注册在 `ghttp.MiddlewareHandlerResponse` 之前（外层）**！

依据中间件洋葱模型：
- 正确顺序：`group.Middleware(ghttp.MiddlewareGzip, ghttp.MiddlewareHandlerResponse)` —— Handler 返回后，先由内层 `MiddlewareHandlerResponse` 将 JSON 写入缓冲区，再由外层 `MiddlewareGzip` 读取缓冲区完成压缩。
- 错误顺序：`group.Middleware(ghttp.MiddlewareHandlerResponse, ghttp.MiddlewareGzip)` —— `MiddlewareGzip` 执行后置逻辑时缓冲区尚为空，导致压缩完全不生效！
:::

### 注册示例

```go
package main

import (
	"strings"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// 按分组按需开启 GZIP，静态大文件下载或 SSE 流式路由可放在不启用该中间件的分组中
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareGzip, ghttp.MiddlewareHandlerResponse)
		group.GET("/large", func(r *ghttp.Request) {
			r.Response.Write(strings.Repeat("GoFrame GZIP Compression! ", 100))
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

## `MiddlewareJsonBody`：请求体 JSON 格式校验

`ghttp.MiddlewareJsonBody` 是一个前置中间件，用于强制要求进入该路由分组的**非空请求体**必须是合法的 JSON 格式：

```go
func MiddlewareJsonBody(r *Request) {
	requestBody := r.GetBody()
	if len(requestBody) > 0 {
		if !json.Valid(requestBody) {
			r.SetError(ErrNeedJsonBody)
			return
		}
	}
	r.Middleware.Next()
}
```

### 行为说明

1. **空请求体直接放行**：当 `len(requestBody) == 0`（如常规 `GET`/`DELETE` 请求）时，直接调用 `r.Middleware.Next()` 放行，不会误拦截。
2. **非法 JSON 立即中断**：当请求体非空且不合法时，调用 `r.SetError(ghttp.ErrNeedJsonBody)` 并直接 `return`（不再执行后续处理器）。
   - `ghttp.ErrNeedJsonBody` 的错误码为 `gcode.CodeInvalidRequest`（`51`），错误信息为 `"the request body content should be JSON format"`。
3. **配套响应处理**：由于 `MiddlewareJsonBody` 仅设置 `r.SetError(...)` 而不会直接输出响应内容，**需要配合注册在其外层的 `ghttp.MiddlewareHandlerResponse`（或自定义错误处理中间件）**将错误格式化返回给客户端。

### 注册示例

```go
s := g.Server()
s.Group("/api/v1", func(group *ghttp.RouterGroup) {
	// MiddlewareHandlerResponse 必须在 MiddlewareJsonBody 之前，以便捕获 ErrNeedJsonBody 并输出 JSON 错误
	group.Middleware(
		ghttp.MiddlewareHandlerResponse,
		ghttp.MiddlewareJsonBody,
	)
	group.POST("/order", func(r *ghttp.Request) {
		r.Response.WriteJson(g.Map{"ok": true, "data": r.GetMap()})
	})
})
```

## `MiddlewareNeverDoneCtx`：忽略客户端断连取消

在标准 `net/http` 中，一旦客户端主动断开连接或客户端超时，请求上下文 `r.Context()` 会立即被取消（`context.Canceled`），进而导致 Handler 内部依赖该 `ctx` 的数据库写入、下游 RPC 或消息发送中途失败。

`ghttp.MiddlewareNeverDoneCtx` 会将请求上下文替换为 `r.GetNeverDoneCtx()`（内部调用 `gctx.NeverDone(r.Context())`）：

```go
func MiddlewareNeverDoneCtx(r *Request) {
	r.SetCtx(r.GetNeverDoneCtx())
	r.Middleware.Next()
}
```

### 特性与适用场景

- **保留上下文数据**：完整保留原 `ctx` 中的所有 `Value`（如链路追踪 `TraceId`、认证用户信息等）；
- **屏蔽取消信号**：`Done()` 永远返回 `nil`，`Err()` 永远返回 `nil`，不再因客户端主动断连而取消正在执行的后端事务；
- **典型场景**：支付回调处理、关键账务写入、不可中断的状态流转接口等。

:::warning
不建议盲目将 `MiddlewareNeverDoneCtx` 注册为全局中间件。对于普通查询接口或大结果集导出接口，保留默认的客户端断连取消机制可以及时释放数据库与计算资源，避免无效请求拖垮服务端。推荐仅针对确有需要的特定路由分组按需启用。
:::

## 默认启用的链路追踪中间件

`ghttp.Server` 在创建实例（`g.Server()` / `ghttp.GetServer()`）时，会自动通过 `s.Use(internalMiddlewareServerTracing)` 注册内置的 OpenTelemetry 服务端链路追踪中间件，无需手动注册：

1. 自动从请求头提取 W3C TraceContext（`otel.GetTextMapPropagator().Extract`），创建 `SpanKindServer` 类型的 Span，并将注入追踪信息的新 `ctx` 设置到 `r.SetCtx(ctx)`；
2. 内置幂等标记防重复执行；
3. **零开销快路径**：若当前进程未配置外部 OpenTelemetry Exporter（仍在使用默认 noop Provider，`gtrace.IsUsingDefaultProvider() == true`），不会记录请求/响应头事件与额外属性，几乎无性能开销；
4. 配置了真实的 OpenTelemetry TracerProvider 后，会自动将 Span 名称更新为命中的路由模板（`handler.Handler.Router.Uri`），记录请求 URL/Header/Baggage、响应 Header，并在 `r.GetError() != nil` 时将 Span 状态标记为 `Error`。

## 组合使用推荐顺序

在实际业务项目中同时启用多个内置中间件时，建议遵循以下**由外向内**的注册顺序：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type EchoReq struct {
	g.Meta  `path:"/echo" method:"post"`
	Message string `json:"message" v:"required"`
}

type EchoRes struct {
	Reply string `json:"reply"`
}

type EchoCtrl struct{}

func (EchoCtrl) Echo(ctx context.Context, req *EchoReq) (res *EchoRes, err error) {
	return &EchoRes{Reply: req.Message}, nil
}

func main() {
	s := g.Server()
	s.Group("/api/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(
			ghttp.MiddlewareGzip,            // 1. 最外层：压缩最终响应缓冲区
			ghttp.MiddlewareCORS,            // 2. 注入 CORS 响应头（异常响应也可携带）
			ghttp.MiddlewareHandlerResponse, // 3. 统一捕获内层错误与返回值并输出 JSON
			ghttp.MiddlewareJsonBody,        // 4. 校验非空请求体是否为合法 JSON
		)
		group.Bind(new(EchoCtrl))
	})
	s.SetPort(8199)
	s.Run()
}
```
