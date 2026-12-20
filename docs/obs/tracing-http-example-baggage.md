---
title: "链路跟踪-HTTP示例-Baggage"
url: "https://goframe.org/docs/obs/tracing-http-example-baggage"
markdown_url: "https://goframe.org/docs/obs/tracing-http-example-baggage.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪 / 链路跟踪-HTTP示例"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍如何在 GoFrame v2.10.6 中通过 HTTP 客户端与服务端示例实现 OpenTelemetry Baggage 跨服务数据传递与分布式链路跟踪。包含使用 otlphttp.Init 对接本地 Jaeger（4318）、调用 defer shutdown(ctx) 优雅关闭、设置与读取 Baggage 的完整可编译代码，并准确对照 v2.10.6 源码说明 HTTP Client 与 HTTP Server 的 Span Attributes 与 Events 字段差异。"
keywords: ["GoFrame", "GoFrame框架", "链路跟踪", "HTTP示例", "Baggage", "gclient", "ghttp", "客户端", "服务端", "Jaeger", "OTLP", "otlphttp", "TraceID", "Attributes", "Events"]
---

# 链路跟踪-HTTP示例-Baggage

## `Baggage` 链路数据传递

`Baggage` 用于链路间（跨服务/跨进程）传递自定义的键值对上下文信息。

完整示例代码地址：[https://github.com/gogf/examples/tree/main/observability/trace/http](https://github.com/gogf/examples/tree/main/observability/trace/http)

## 客户端

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

const (
	serviceName = "tracing-http-client"
	endpoint    = "127.0.0.1:4318"
	path        = "/v1/traces"
)

func main() {
	var ctx = gctx.New()
	shutdown, err := otlphttp.Init(serviceName, endpoint, path)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	StartRequests()
}

func StartRequests() {
	ctx, span := gtrace.NewSpan(gctx.New(), "StartRequests")
	defer span.End()

	ctx = gtrace.SetBaggageValue(ctx, "name", "john")

	content := g.Client().GetContent(ctx, "http://127.0.0.1:8199/hello")
	g.Log().Print(ctx, content)
}
```

客户端代码简要说明：

1. 首先，客户端通过 `otlphttp.Init` 方法初始化 `OTLP HTTP` 上报（此处对接本地 `Jaeger` 的 `4318` 端口，如需对接云厂商 APM 或集群 Collector，请参考 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)），并调用 `defer shutdown(ctx)` 确保进程退出前将缓冲中的 `Span` 刷新上报。
2. 随后，通过 `gtrace.SetBaggageValue(ctx, "name", "john")` 设置了一个 `Baggage` 键值对，该数据会自动随请求透传至下游链路。该方法会返回一个新的 `context.Context`，后续调用需传递这个新上下文。
3. 通过 `g.Client()` 创建的 `HTTP` 客户端默认自动启用链路跟踪与上下文传播，无需开发者显式调用任何配置方法。
4. 最后，调用 `g.Log().Print(ctx, content)` 打印服务端返回结果。传入携带链路信息的 `ctx` 后，`glog` 日志组件会自动在日志中输出当前请求的 `TraceID`。

## 服务端

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

const (
	serviceName = "tracing-http-server"
	endpoint    = "127.0.0.1:4318"
	path        = "/v1/traces"
)

func main() {
	var ctx = gctx.New()
	shutdown, err := otlphttp.Init(serviceName, endpoint, path)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.GET("/hello", HelloHandler)
	})
	s.SetPort(8199)
	s.Run()
}

func HelloHandler(r *ghttp.Request) {
	ctx, span := gtrace.NewSpan(r.Context(), "HelloHandler")
	defer span.End()

	value := gtrace.GetBaggageVar(ctx, "name").String()

	r.Response.Write("hello:", value)
}
```

服务端代码简要说明：

1. 服务端同样需要通过 `otlphttp.Init` 方法初始化 `OTLP HTTP` 上报，并通过 `defer shutdown(ctx)` 优雅关闭。
2. `ghttp` 服务端默认内置链路跟踪中间件，自动提取上游请求头中的 `TraceContext` 与 `Baggage`，开发者无需显式配置。
3. 服务端通过 `gtrace.GetBaggageVar(ctx, "name").String()` 读取客户端传递的 `Baggage` 数据并写入响应。

## 效果查看

**启动服务端：**

![](https://goframe.org/markdown/54c448f0e2863c1159a5470adc52aac8.png)

**启动客户端：**

![](https://goframe.org/markdown/8237ff1b02be36ce1b4e9c160be80d26.png)

可以看到，客户端设置的 `Baggage` 已被服务端成功接收并返回，同时客户端日志自动输出了当前链路的 `TraceID`。借助该 `TraceID`，既可在日志系统中检索整条链路的日志，也可在 `Jaeger UI` 中查询完整的分布式调用链。

在 `Jaeger` 上查看链路信息：

![](https://goframe.org/markdown/83cd3fa37aab22f429df13682afdbe30.png)

可以看到本次请求涉及两个服务：`tracing-http-client` 和 `tracing-http-server`，分别对应客户端和服务端，每个服务各包含 `2` 个 `Span` 链路节点。

点击该 `Trace` 详情，可以看到完整的跨服务调用层级，包括客户端请求地址、服务端命中路由及业务子 `Span`。下面对照 `GoFrame v2.10.6` 源码详细介绍 `HTTP Client` 与 `HTTP Server` 各自采集的 `Attributes` 和 `Events` 信息（对应 `Jaeger UI` 中展示的 `Tags` 与 `Logs`）。

### HTTP Client Attributes

![](https://goframe.org/markdown/dcbb5e8e0444a4ce3b433aaa4308222c.png)

| Attribute/Tag | 说明 |
| --- | --- |
| `otel.scope.name` / `otel.library.name` | 仪表器（Instrumentation Scope）名称，此处为 `github.com/gogf/gf/v2/net/gclient.Client` |
| `otel.scope.version` / `otel.library.version` | 当前 `GoFrame` 版本号 |
| `span.kind` | 当前 `Span` 类型，HTTP 客户端固定为 `client`（常见枚举：`client`、`server`、`producer`、`consumer`、`internal`、`unspecified`） |
| `otel.status_code` / `status.code` | 当前 `Span` 执行状态，发生请求错误时置为 `ERROR` |
| `otel.status_description` / `status.message` | 失败时的错误描述信息 |
| `hostname` | 当前节点主机名（来自 `gtrace.CommonLabels()`） |
| `host.name` | 符合 OpenTelemetry 语义约定的主机名（来自 `gtrace.CommonLabels()`） |
| `ip.intranet` | 当前节点的内网 IP 地址列表（来自 `gtrace.CommonLabels()`） |
| `http.address.local` | HTTP 通信建立连接后的本地地址和端口（客户端专属） |
| `http.address.remote` | HTTP 通信建立连接后的目标地址和端口（客户端专属） |
| `http.dns.start` | 当请求目标包含域名时，开始 DNS 解析的域名（客户端专属） |
| `http.dns.done` | DNS 解析完成后返回的 IP 地址列表（客户端专属） |
| `http.connect.start` | 开始建立网络连接时的协议与地址，如 `tcp@127.0.0.1:8199`（客户端专属） |
| `http.connect.done` | 网络连接建立完成时的协议与地址（客户端专属） |

### HTTP Client Events

![](https://goframe.org/markdown/9d35a850c1713efc19d56ec3ac990013.png)

| Event | Event Attribute | 说明 |
| --- | --- | --- |
| `http.request` | `http.request.headers` | HTTP 客户端发送的请求 `Header` 信息 |
| `http.request` | `http.request.baggage` | HTTP 客户端随请求透传的 `Baggage` 数据 |
| `http.response` | `http.response.headers` | HTTP 客户端接收到的响应 `Header` 信息 |

:::note
自 `GoFrame v2.8`（`#3810`）起，为避免敏感业务数据泄露与超大报文拖垮链路存储，框架内置的 `gclient` 与 `ghttp` 链路跟踪**默认不再记录** `http.request.body` 和 `http.response.body`（上方历史 UI 截图可能仍展示旧版本字段）。如业务确有记录请求/响应体的需求，请编写自定义中间件并结合 `gtrace.SafeContentForHttp` / `gtrace.SafeContent` 安全截断，示例见 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)。
:::

### HTTP Server Attributes

![](https://goframe.org/markdown/4df0d3d8e5de018788b9b134ea13d535.png)

`HTTP Server`（`ghttp` 内置追踪中间件）的 `Span` 属性与 `HTTP Client` 有所不同：
- `otel.scope.name` 为 `github.com/gogf/gf/v2/net/ghttp.Server`，`span.kind` 为 `server`；
- 通用主机属性同样包含 `gtrace.CommonLabels()` 写入的 `hostname`、`host.name`、`ip.intranet`；
- 请求处理出现错误（`r.GetError() != nil`）时会标记 `ERROR` 状态与错误信息；
- 服务端**不会**记录客户端专属的网络探测属性（即不包含 `http.address.*`、`http.dns.*`、`http.connect.*`）。

### HTTP Server Events

![](https://goframe.org/markdown/f951072d1f5f116b90350788ad71bc89.png)

相比 `HTTP Client`，`HTTP Server` 在 `http.request` 事件中额外记录了 `http.request.url`：

| Event | Event Attribute | 说明 |
| --- | --- | --- |
| `http.request` | `http.request.url` | 服务端接收到的完整请求 URL（服务端专属） |
| `http.request` | `http.request.headers` | 服务端接收到的请求 `Header` 信息 |
| `http.request` | `http.request.baggage` | 服务端从请求上下文提取到的 `Baggage` 数据 |
| `http.response` | `http.response.headers` | 服务端返回的响应 `Header` 信息 |
