---
title: "链路跟踪-OTLP上报与自定义配置"
url: "https://goframe.org/docs/obs/tracing-otlp"
markdown_url: "https://goframe.org/docs/obs/tracing-otlp.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪"
published: "2026-12-18"
updated: "2026-12-18"
description: "系统介绍 GoFrame v2.10.6 基于 OpenTelemetry OTLP 协议的分布式链路跟踪上报与高级自定义配置。详细讲解官方社区组件 otlpgrpc.Init 与 otlphttp.Init 的参数含义、鉴权请求头、gzip 压缩、BatchSpanProcessor 与优雅关闭机制；给出对接本地 Jaeger（4317/4318）和 OpenTelemetry Collector 的标准配置示例；演示生产环境自定义 sdk/trace.TracerProvider（TLS 证书、按比例采样、自定义 Resource 与 Propagator 注册）；并全面说明 gf.gtrace.tracing.internal、gf.gtrace.max.content.log.size 启动控制项及 gtrace.Carrier、gtrace.SafeContent / SafeContentForHttp 工具 API。"
keywords: ["GoFrame", "GoFrame框架", "链路跟踪", "OpenTelemetry", "OTLP", "otlpgrpc", "otlphttp", "Jaeger", "OpenTelemetry Collector", "TracerProvider", "ParentBased", "TraceIDRatioBased", "gtrace", "Carrier", "SafeContent", "SafeContentForHttp", "gf.gtrace.tracing.internal", "gf.gtrace.max.content.log.size"]
---

# 链路跟踪-OTLP上报与自定义配置

## 基本介绍

随着 `OpenTelemetry` 协议（`OTLP`）成为分布式追踪的事实标准，旧版独立 `jaeger` 导出器模块已在 `GoFrame` 中移除，主流追踪后端（包括 `Jaeger v1.35+` / `v2`、`OpenTelemetry Collector`、Grafana Tempo、阿里云 ARMS / SLS 等）均原生支持 `OTLP gRPC`（默认端口 `4317`）与 `OTLP HTTP`（默认端口 `4318`、路径 `/v1/traces`）。

在未手动注册外部 `TracerProvider` 前，`net/gtrace` 包初始化时会自动注册一个轻量的内置默认 `TracerProvider`（不包含 `SpanProcessor`，不上报数据，仅生成与透传 `TraceID` / `SpanID` 供日志关联），并配置默认的 `TraceContext + Baggage` 传播器。一旦通过 `otlpgrpc.Init`、`otlphttp.Init` 或自定义的 `otel.SetTracerProvider` 注册了真实导出器，`gtrace.IsUsingDefaultProvider()` 变为 `false`，框架内 `ghttp`、`gclient`、`grpcx`、`gdb`（ORM）与 `gredis` 的完整链路采集便会自动生效。

## 官方 `OTLP` 封装组件：`otlpgrpc` 与 `otlphttp`

为便于快速接入，`GoFrame` 社区提供了 `otlpgrpc` 与 `otlphttp` 两个官方封装模块（`v2.10.6` 均基于 OpenTelemetry Go SDK `v1.45.0`）：

```bash
# OTLP gRPC 上报组件
go get -u github.com/gogf/gf/contrib/trace/otlpgrpc/v2

# OTLP HTTP 上报组件
go get -u github.com/gogf/gf/contrib/trace/otlphttp/v2
```

### 初始化函数签名与参数说明

```go
// contrib/trace/otlpgrpc
func Init(serviceName, endpoint, traceToken string) (func(ctx context.Context), error)

// contrib/trace/otlphttp
func Init(serviceName, endpoint, path string) (func(ctx context.Context), error)
```

| 组件 | 参数 | 说明 | 示例值 |
| --- | --- | --- | --- |
| `otlpgrpc.Init` | `serviceName` | 上报到追踪后端显示的服务名称（写入 `service.name`） | `"order-service"` |
| `otlpgrpc.Init` | `endpoint` | OTLP gRPC 接收端 `host:port`（不含协议前缀） | `"127.0.0.1:4317"` |
| `otlpgrpc.Init` | `traceToken` | 鉴权令牌，自动写入请求头 `{"Authentication": traceToken}`；本地无鉴权时传 `""` | `""` 或 `"your-token"` |
| `otlphttp.Init` | `serviceName` | 上报到追踪后端显示的服务名称（写入 `service.name`） | `"order-service"` |
| `otlphttp.Init` | `endpoint` | OTLP HTTP 接收端 `host:port`（不含 `http://` 前缀） | `"127.0.0.1:4318"` |
| `otlphttp.Init` | `path` | OTLP HTTP 上报 URL 路径 | `"/v1/traces"` |

### 默认内置行为一览

| 特性 | `otlpgrpc.Init` | `otlphttp.Init` |
| --- | --- | --- |
| 传输加密 | `otlptracegrpc.WithInsecure()`（明文传输，不启用 TLS） | `otlptracehttp.WithInsecure()`（明文 HTTP，不启用 TLS） |
| 压缩方式 | `otlptracegrpc.WithCompressor(gzip.Name)`（启用 `gzip` 压缩） | `otlptracehttp.WithCompression(1)`（对应 `otlptracehttp.GzipCompression`） |
| 采样策略 | `trace.AlwaysSample()`（100% 全量采样） | `trace.AlwaysSample()`（100% 全量采样） |
| Span 处理器 | `trace.NewBatchSpanProcessor(traceExp)`（异步批量上报） | `trace.NewBatchSpanProcessor(traceExp)`（异步批量上报） |
| Resource 属性 | 自动探测环境变量、进程、SDK、主机，并附加 `service.name`、`host.name` 与 `hostname`（自动获取本机内网 IP） | 同左 |
| 上下文传播器 | `TraceContext` + `Baggage` 复合传播器 | `TraceContext` + `Baggage` 复合传播器 |
| 优雅关闭回调 | 返回 `func(ctx context.Context)`，内部派生 **`1s` 超时** 上下文调用 `tracerProvider.Shutdown` | 同左 |

:::warning
请注意 `Init` 返回的关闭回调签名为 `func(ctx context.Context)`，调用时应传入 `ctx`（即 `defer shutdown(ctx)`），以确保进程退出前将内存队列中尚未发送的 `Span` 及时刷新至远端。
:::

## 对接本地 / 自建 Jaeger 与 OpenTelemetry Collector

参考 [链路跟踪-准备工作](https://goframe.org/docs/obs/tracing-prepare) 启动本地 `Jaeger all-in-one`（暴露 `4317`、`4318` 与 UI `16686` 端口）后，即可直接通过 `otlpgrpc` 或 `otlphttp` 上报数据。

### 对接 Jaeger / Collector（`OTLP gRPC :4317`）

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlpgrpc/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// 本地 Jaeger 或 OpenTelemetry Collector 默认无需 Token，traceToken 传空字符串即可
	shutdown, err := otlpgrpc.Init("demo-grpc-otlp", "127.0.0.1:4317", "")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	s := g.Server()
	s.SetPort(8000)
	s.BindHandler("/hello", func(r *ghttp.Request) {
		reqCtx, span := gtrace.NewSpan(r.Context(), "business.handle")
		defer span.End()

		g.Log().Infof(reqCtx, "handling request, traceId=%s", gtrace.GetTraceID(reqCtx))
		r.Response.Write("Hello OTLP gRPC")
	})
	s.Run()
}
```

### 对接 Jaeger / Collector（`OTLP HTTP :4318` + `/v1/traces`）

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// 本地 Jaeger / OpenTelemetry Collector 的标准 OTLP HTTP 路径为 /v1/traces
	shutdown, err := otlphttp.Init("demo-http-otlp", "127.0.0.1:4318", "/v1/traces")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	s := g.Server()
	s.SetPort(8000)
	s.BindHandler("/hello", func(r *ghttp.Request) {
		reqCtx, span := gtrace.NewSpan(r.Context(), "business.handle")
		defer span.End()

		g.Log().Infof(reqCtx, "handling request, traceId=%s", gtrace.GetTraceID(reqCtx))
		r.Response.Write("Hello OTLP HTTP")
	})
	s.Run()
}
```

### OpenTelemetry Collector 标准接收配置参考

在生产集群中，推荐应用先将链路数据上报给本地 Sidecar 或集群内的 `OpenTelemetry Collector`，再由 Collector 统一做尾部采样、脱敏和转发。典型的 `otel-collector-config.yaml` 配置如下：

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  batch:
    timeout: 5s
    send_batch_size: 1024

exporters:
  otlp/jaeger:
    endpoint: jaeger-collector:4317
    tls:
      insecure: true

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [batch]
      exporters: [otlp/jaeger]
```

## 生产环境自定义 `sdk/trace.TracerProvider`

`otlpgrpc.Init` 与 `otlphttp.Init` 定位为开箱即用的快捷封装，默认开启明文传输（`WithInsecure`）与 100% 全量采样（`AlwaysSample`）。在以下生产场景中，建议直接使用 OpenTelemetry SDK 构建自定义 `TracerProvider` 并注册到全局：

- 需要通过 **TLS / mTLS 证书**加密传输链路数据；
- 高并发服务需要**按比例采样**（例如 `ParentBased(TraceIDRatioBased(0.1))` 仅对 10% 的根请求采样，同时遵循上游已采样决策，防止全量上报压垮后端存储）；
- 需要自定义 `Resource` 属性（如 `service.version`、`deployment.environment`、Kubernetes Pod / 区域标签）；
- 需要调优 `BatchSpanProcessor` 队列大小、批量大小、导出超时或更长的 `Shutdown` 等待超时；
- 后端鉴权请求头不是 `Authentication`（例如需要 `Authorization: Bearer ...` 或自定义租户头）。

自定义注册时请确保完成两步全局绑定：
1. 调用 `otel.SetTracerProvider(tp)` 替换框架默认的 `TracerProvider`；
2. 调用 `gtrace.CheckSetDefaultTextMapPropagator()`（或显式调用 `otel.SetTextMapPropagator(...)`），确保跨服务 `HTTP` / `gRPC` 调用自动注入和提取 `TraceContext` 与 `Baggage`。

### 生产级自定义 `TracerProvider` 示例

```go
package main

import (
	"context"
	"time"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.24.0"
	"google.golang.org/grpc/credentials"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

func initCustomTracerProvider(ctx context.Context) (func(context.Context) error, error) {
	// 1. 加载 TLS 凭据（如需自签名 CA，可使用 credentials.NewClientTLSFromFile("/path/to/ca.crt", "")）
	creds := credentials.NewClientTLSFromCert(nil, "")

	// 2. 创建 OTLP gRPC Exporter（支持自定义 Header、TLS、gzip 压缩）
	exporter, err := otlptracegrpc.New(
		ctx,
		otlptracegrpc.WithEndpoint("otel-collector.example.com:4317"),
		otlptracegrpc.WithTLSCredentials(creds),
		otlptracegrpc.WithCompressor("gzip"),
		otlptracegrpc.WithHeaders(map[string]string{
			"authorization": "Bearer your-production-token",
		}),
	)
	if err != nil {
		return nil, err
	}

	// 3. 构建包含业务元数据的 Resource
	res, err := resource.New(
		ctx,
		resource.WithFromEnv(),
		resource.WithHost(),
		resource.WithProcess(),
		resource.WithTelemetrySDK(),
		resource.WithAttributes(
			semconv.ServiceNameKey.String("order-service"),
			semconv.ServiceVersionKey.String("v2.3.0"),
			attribute.String("deployment.environment", "prod"),
		),
	)
	if err != nil {
		return nil, err
	}

	// 4. 创建 TracerProvider：使用 ParentBased + 10% 采样率，并自定义批处理参数
	tp := sdktrace.NewTracerProvider(
		sdktrace.WithSampler(sdktrace.ParentBased(sdktrace.TraceIDRatioBased(0.1))),
		sdktrace.WithResource(res),
		sdktrace.WithBatcher(
			exporter,
			sdktrace.WithMaxQueueSize(4096),
			sdktrace.WithMaxExportBatchSize(512),
			sdktrace.WithBatchTimeout(5*time.Second),
			sdktrace.WithExportTimeout(10*time.Second),
		),
	)

	// 5. 注册到全局 TracerProvider，并确认默认 TextMapPropagator 已生效
	otel.SetTracerProvider(tp)
	gtrace.CheckSetDefaultTextMapPropagator()

	return tp.Shutdown, nil
}

func main() {
	ctx := gctx.New()
	shutdown, err := initCustomTracerProvider(ctx)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer func() {
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := shutdown(shutdownCtx); err != nil {
			g.Log().Errorf(shutdownCtx, "shutdown tracer provider failed: %+v", err)
		}
	}()

	// 业务启动逻辑 ...
	g.Log().Infof(ctx, "using default provider: %v", gtrace.IsUsingDefaultProvider())
}
```

## `gtrace` 全局启动参数与环境变量控制项

`net/gtrace` 在包初始化（`init()`）阶段通过 `command.GetOptWithEnv` 读取两个全局控制项，支持命令行参数与操作系统环境变量两种注入方式（命令行参数优先级高于环境变量）：

| 配置键 | 命令行参数 | 环境变量 | 默认值 | 查询函数 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `gf.gtrace.tracing.internal` | `--gf.gtrace.tracing.internal=false` | `GF_GTRACE_TRACING_INTERNAL=false` | `true` | `gtrace.IsTracingInternal()` | 控制是否采集框架内部组件（`database/gdb` ORM SQL 与 `contrib/nosql/redis` Redis 命令）的子 `Span`。在高频数据库/缓存场景下设为 `false` 可显著降低 Span 数量，同时保留 HTTP / gRPC 入口与出口链路 |
| `gf.gtrace.max.content.log.size` | `--gf.gtrace.max.content.log.size=65536` | `GF_GTRACE_MAX_CONTENT_LOG_SIZE=65536` | `524288`（`512 * 1024`，单位：字符 `rune`） | `gtrace.MaxContentLogSize()` | 限制 `gtrace.SafeContent` 与 `gtrace.SafeContentForHttp` 保留的最大内容长度，超出部分自动截断并追加 `"..."`，防止超大请求/响应体拖垮链路存储 |

:::note
以上两项控制参数均在 `net/gtrace` 包 `init()` 阶段解析并缓存，因此必须在程序启动前通过环境变量或启动命令行参数传入，运行时动态修改环境变量不会生效。
:::

启动示例：

```bash
# 通过环境变量关闭内部 ORM / Redis Span 采集，并将内容截断阈值设为 64K 字符
export GF_GTRACE_TRACING_INTERNAL=false
export GF_GTRACE_MAX_CONTENT_LOG_SIZE=65536
./app

# 通过命令行参数设置（优先级高于环境变量）
./app --gf.gtrace.tracing.internal=false --gf.gtrace.max.content.log.size=65536
```

## `gtrace` 导出工具 API 详解

除 `gtrace.NewSpan`、`gtrace.GetTraceID`、`gtrace.GetSpanID` 与 `Baggage` 系列函数外，`net/gtrace` 还提供了若干在生产开发与自定义中间件中非常实用的工具 API：

| API | 签名 | 说明 |
| --- | --- | --- |
| `IsUsingDefaultProvider` | `IsUsingDefaultProvider() bool` | 判断当前全局是否仍在使用框架默认的不上报 `TracerProvider` |
| `IsTracingInternal` | `IsTracingInternal() bool` | 返回当前是否开启 ORM / Redis 等内部组件 `Span` 采集 |
| `MaxContentLogSize` | `MaxContentLogSize() int` | 返回链路内容安全截断阈值（单位：字符 `rune`，默认 `512 * 1024`） |
| `CommonLabels` | `CommonLabels() []attribute.KeyValue` | 返回通用主机属性标签切片（`hostname`、`ip.intranet`、`host.name`） |
| `CheckSetDefaultTextMapPropagator` | `CheckSetDefaultTextMapPropagator()` | 若全局未设置 `TextMapPropagator`，自动设置为默认 `TraceContext + Baggage` 传播器 |
| `GetDefaultTextMapPropagator` | `GetDefaultTextMapPropagator() propagation.TextMapPropagator` | 获取框架默认的复合传播器实例 |
| `NewCarrier` / `Carrier` | `NewCarrier(data ...map[string]any) Carrier` | 实现了 OpenTelemetry `propagation.TextMapCarrier` 的 `map[string]any` 载体，支持 `Get`、`Set`、`Keys`、`MustMarshal`、`String`，适合跨 MQ / WebSocket / 异步任务传递链路上下文 |
| `SafeContent` | `SafeContent(data []byte) string` | 按 `MaxContentLogSize()` 以 `rune` 粒度安全截断字节内容（避免截断多字节 UTF-8 中文乱码），超长时末尾追加 `"..."` |
| `SafeContentForHttp` | `SafeContentForHttp(data []byte, header http.Header) (string, error)` | 根据 `header` 中的 `Content-Encoding`（不区分大小写，支持多编码与参数如 `gzip; level=1`）自动解压 `gzip` 数据后，再调用 `SafeContent` 截断返回 |

### 使用 `gtrace.Carrier` 在异步消息（MQ）中透传链路上下文

在 Kafka、RabbitMQ、RocketMQ 等异步消息场景中，可借助 `gtrace.Carrier` 将上游链路上下文序列化写入消息头或消息体，并在消费者端还原继续串联同一条 `TraceID`：

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/trace"

	"github.com/gogf/gf/v2/encoding/gjson"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

// 生产者：将当前 ctx 中的 TraceContext / Baggage 注入 Carrier 并序列化为 JSON
func produceMessage(ctx context.Context) []byte {
	ctx, span := gtrace.NewSpan(ctx, "mq.produce", trace.WithSpanKind(trace.SpanKindProducer))
	defer span.End()

	carrier := gtrace.NewCarrier()
	otel.GetTextMapPropagator().Inject(ctx, carrier)

	g.Log().Infof(ctx, "produced trace carrier: %s", carrier.String())
	return carrier.MustMarshal()
}

// 消费者：反序列化为 map 并构造 Carrier，从上游还原链路上下文
func consumeMessage(payload []byte) {
	data := gjson.New(payload).Map()
	carrier := gtrace.NewCarrier(data)

	ctx := otel.GetTextMapPropagator().Extract(gctx.New(), carrier)
	ctx, span := gtrace.NewSpan(ctx, "mq.consume", trace.WithSpanKind(trace.SpanKindConsumer))
	defer span.End()

	g.Log().Infof(ctx, "consumed under traceId=%s", gtrace.GetTraceID(ctx))
}
```

### 使用 `SafeContent` 与 `SafeContentForHttp` 安全记录载荷

在自定义 HTTP 中间件或 RPC 拦截器中需要把请求/响应体写入 Span 事件或属性时，推荐使用 `SafeContent` / `SafeContentForHttp` 自动处理 `gzip` 解压与超长内容截断：

```go
package main

import (
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/trace"

	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
)

func TraceBodyMiddleware(r *ghttp.Request) {
	ctx := r.Context()
	span := trace.SpanFromContext(ctx)

	// 自动识别 Content-Encoding: gzip 并按 gf.gtrace.max.content.log.size 截断
	safeReqBody, err := gtrace.SafeContentForHttp(r.GetBody(), r.Header)
	if err == nil && safeReqBody != "" {
		span.SetAttributes(attribute.String("http.request.body", safeReqBody))
	}

	r.Middleware.Next()

	// 普通字节内容直接通过 SafeContent 截断
	safeRespBody := gtrace.SafeContent(r.Response.Buffer())
	if safeRespBody != "" {
		span.SetAttributes(attribute.String("http.response.body", safeRespBody))
	}
}
```
