---
title: "链路跟踪-背景知识"
url: "https://goframe.org/docs/obs/tracing-intro"
markdown_url: "https://goframe.org/docs/obs/tracing-intro.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪"
published: "2024-10-21"
updated: "2026-12-18"
description: "系统介绍 OpenTelemetry 分布式链路跟踪项目的演进背景与核心概念，涵盖 TracerProvider、Tracer、Span、Attributes、Events、SpanContext、Baggage 与 Propagator 等组件。基于 GoFrame v2.10.6（OpenTelemetry Go SDK v1.45.0），演示 gtrace 与 attribute 包的正确使用方式，列举自动支持链路跟踪的框架核心组件，并说明如何通过 gf.gtrace.tracing.internal 控制内部组件 Span 采集。"
keywords: ["OpenTelemetry", "分布式链路跟踪", "OpenTracing", "OpenCensus", "TracerProvider", "Tracer", "Span", "Attributes", "Events", "SpanContext", "Baggage", "Propagator", "GoFrame", "gtrace", "attribute", "gf.gtrace.tracing.internal"]
---

# 链路跟踪-背景知识

## OpenTelemetry

分布式链路跟踪（`Distributed Tracing`）的概念最早由 `Google` 提出，发展至今技术体系已十分成熟。此前在 `Tracing` 领域最具影响力的两大开源标准分别是 `CNCF` 旗下的 `OpenTracing` 与 `Google` 开源的 `OpenCensus`。为形成统一的可观测性技术规范，两大社区最终合并成立了 `OpenTelemetry` 项目，简称 `otel`。具体可以参考：

1. [OpenTracing介绍](https://johng.cn/observability/opentracing-introduction)
2. [OpenTelemetry介绍](https://johng.cn/observability/opentelemetry-introduction)

因此，`GoFrame` 的 `Tracing` 技术方案全面以 `OpenTelemetry` 为实施标准（`GoFrame v2.10.6` 内置依赖 `go.opentelemetry.io/otel v1.45.0`），对应的 `Golang` 官方开源实现库为：

1. [https://github.com/open-telemetry/opentelemetry-go](https://github.com/open-telemetry/opentelemetry-go)
2. [https://github.com/open-telemetry/opentelemetry-go-contrib](https://github.com/open-telemetry/opentelemetry-go-contrib)

主流第三方可观测性后端与系统（如 `Jaeger`、`OpenTelemetry Collector`、`Grafana Tempo`、`Prometheus` 等）均遵循 `OpenTelemetry` 标准协议（`OTLP`）进行对接，显著降低了系统的接入与维护成本。

![](https://goframe.org/markdown/63ac4d816e08ea5dd6d986f4119d03e1.jpg)

## 重要概念

下面结合 `OpenTelemetry` 架构图介绍业务开发中最常用的几个核心概念。关于 `OpenTelemetry` 的内部技术架构设计可以参考 [OpenTelemetry架构](https://johng.cn/observability/opentelemetry-architecture)，关于 Tracing API 规范与语义约定请参考：[https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/trace/api.md](https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/trace/api.md)

![](https://goframe.org/assets/images/8fbc65f937aaac8c9b6947faa89a6964-e0357fb79deac85993c99b0c8df4fc15.png)

### TracerProvider

`TracerProvider` 主要负责创建与管理 `Tracer`，通常由 OpenTelemetry SDK 或具体的链路追踪上报组件（如 `otlpgrpc`、`otlphttp`）提供实现。在未注册外部 `TracerProvider` 前，`GoFrame` 的 `net/gtrace` 会自动注册一个轻量的内置默认 `TracerProvider`：它仅负责生成并传递 `TraceID` / `SpanID` 以关联日志，不挂载 `SpanProcessor`，也不会执行网络上报。

### Tracer

`Tracer` 是创建和管理 `Span` 的接口。一次完整的追踪链路（`Trace`）由一个或多个 `Span` 组成。下图示例表示了一个由 `8` 个 `Span` 组成的追踪链路：

```text
        [Span A]  ←←←(the root span)
            |
     +------+------+
     |             |
 [Span B]      [Span C] ←←←(Span C is a `ChildOf` Span A)
     |             |
 [Span D]      +---+-------+
               |           |
           [Span E]    [Span F] >>> [Span G] >>> [Span H]
                                       ↑
                                       ↑
                                       ↑
                         (Span G `FollowsFrom` Span F)
```

时间轴的展现方式会更容易理解：

```text
––|–––––––|–––––––|–––––––|–––––––|–––––––|–––––––|–––––––|–> time

 [Span A···················································]
   [Span B··············································]
      [Span D··········································]
    [Span C········································]
         [Span E·······]        [Span F··] [Span G··] [Span H··]
```

在 `GoFrame` 中可以通过 `gtrace.NewTracer` 获取 `Tracer`，其函数签名为可选可变参数 `func NewTracer(name ...string) *Tracer`：

```go
// 指定 Tracer 名称
tr := gtrace.NewTracer("my-tracer")

// 省略名称时默认使用空字符串 ""
defaultTr := gtrace.NewTracer()
```

### Span

`Span` 是一条追踪链路中的基本组成要素，一个 `Span` 表示一个独立的工作单元，例如一次函数调用、一次 `HTTP` 请求或一次数据库查询。`Span` 会记录如下基本要素：

- 操作名称（`Operation Name`）
- 操作的开始时间和结束时间
- `Attributes`（属性，`K/V` 键值对形式）
- `Events`（事件，带时间戳的 `K/V` 键值对形式）
- `SpanContext`（跨进程传播的上下文信息）

`Span` 是开发中使用频率最高的对象，使用 `gtrace.NewSpan` 可以非常方便地创建并结束一个 `Span`：

```go
ctx, span := gtrace.NewSpan(ctx, "business.operation")
defer span.End()
```

### Attributes

`Attributes` 以 `K/V` 键值对的形式保存结构化标签，主要用于链路追踪结果的查询与过滤，例如 `http.method="GET"`、`http.status_code=200`。其中 `key` 必须为字符串，`value` 支持字符串、布尔值、数值类型及其切片。`Span` 中的 `Attributes` 仅对当前 `Span` 可见，不会随 `SpanContext` 传递给后续 `Span`。

在 `OpenTelemetry Go SDK` 中，属性统一使用 `go.opentelemetry.io/otel/attribute` 包构造：

```go
import "go.opentelemetry.io/otel/attribute"

span.SetAttributes(
	attribute.String("http.address.remote", remoteAddr),
	attribute.String("http.address.local", localAddr),
	attribute.Int("http.status_code", 200),
)
```

### Events

`Events` 与 `Attributes` 类似，同样可以附带一组 `K/V` 属性，但 `Events` 还会记录事件发生的时间戳，因此常用于标记某个具体时间点发生的事件（如请求发送、响应接收或异常记录）。

`Events` 的属性同样通过 `trace.WithAttributes` 与 `go.opentelemetry.io/otel/attribute` 包构造。需要注意的是，`attribute` 包仅支持基本类型及其切片（不存在 `Any` 方法），对于 `map`、结构体等复杂对象，应先通过 `gconv.String` 或自定义格式化转为字符串属性再记录：

```go
import (
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/trace"

	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/util/gconv"
)

span.AddEvent("http.request", trace.WithAttributes(
	attribute.String("http.request.headers", gconv.String(headers)),
	attribute.String("http.request.baggage", gtrace.GetBaggageMap(ctx).String()),
))
```

### SpanContext

`SpanContext` 携带着用于**跨服务通信（跨进程）**的标识与传播数据，主要包含：

- 足够在分布式系统中唯一标识该 `Span` 的信息，例如 `TraceID`、`SpanID` 与采样标记（`TraceFlags`）。
- `Baggage`：为整条追踪链路保存跨服务（跨进程）传递的 `K/V` 格式用户自定义数据。`Baggage` 与 `Attributes` 类似，都是 `K/V` 键值对，区别在于：
  - 其 `key` 和 `value` 都只能是字符串格式；
  - `Baggage` 不仅当前 `Span` 可见，还会随着上下文自动传递给后续所有下游服务与子 `Span`。请谨慎控制 `Baggage` 的体积，因为随每次跨进程请求携带过多数据会带来额外的网络与 `CPU` 开销。

### Propagator

`Propagator`（传播器）用于端到端的上下文数据编码与解码（`Inject` / `Extract`），例如 `Client` 到 `Server` 端通信时，`TraceID`、`SpanID` 和 `Baggage` 都需要通过传播器写入和提取传输载体（如 HTTP Header 或 gRPC Metadata）。业务开发者通常无需直接操作 `Propagator`，中间件/拦截器或异步消息集成场景下才会显式调用它。为保证跨协议兼容性，通过 `TextMapPropagator` 传递的数据应避免包含特殊控制字符，详情可参考：[https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/context/api-propagators.md](https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/context/api-propagators.md)

`GoFrame` 框架通过 `net/gtrace` 模块在包初始化时自动配置了以下复合传播器到 `OpenTelemetry` 全局：

```go
// defaultTextMapPropagator is the default propagator for context propagation between peers.
defaultTextMapPropagator = propagation.NewCompositeTextMapPropagator(
	propagation.TraceContext{},
	propagation.Baggage{},
)
```

如需在 Kafka、RabbitMQ 等异步消息场景下手动注入与提取链路上下文，可直接使用框架提供的 `gtrace.Carrier`，详见 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)。

## 支持组件

:::tip
`GoFrame` 的核心组件均已全面遵循 `OpenTelemetry` 标准并**自动开启**链路跟踪特性，开发者无需显式调用，业务代码近乎无感知。在未注入外部 `TracerProvider` 时，框架使用内置默认 `TracerProvider`，仅生成并透传 `TraceID` 与 `SpanID` 以打通请求日志链路，不执行耗时的属性采集与网络上报。
:::

包括但不限于以下核心组件：

| 自动支持链路跟踪特性的组件 | 组件名 | 描述 |
| --- | --- | --- |
| `HTTP Client` | `gclient` | `HTTP` 客户端自动启用链路跟踪特性，自动注入请求头传播上下文，详见后续示例章节。 |
| `HTTP Server` | `ghttp` | `HTTP` 服务端自动启用链路跟踪特性，自动提取上游链路或创建新链路，并在响应头写入 `Trace-Id`。 |
| `gRPC Client` | `contrib/rpc/grpcx` | `gRPC` 客户端内置 `UnaryTracing` / `StreamTracing` 拦截器，自动启用链路跟踪特性。 |
| `gRPC Server` | `contrib/rpc/grpcx` | `gRPC` 服务端内置 `UnaryTracing` / `StreamTracing` 拦截器，自动启用链路跟踪特性。 |
| `Logging` | `glog` | 在输出日志时传入包含链路信息的 `ctx`（例如 `g.Log().Info(ctx, ...)`），`glog` 会自动读取 `TraceID` 并写入日志内容；若未传入带链路上下文的 `ctx`，日志中将不会包含 `TraceID`。 |
| `ORM` | `gdb` | 数据库执行是链路排障的重要环节，`ORM` 组件在传入 `Ctx(ctx)` 后会自动将 SQL 执行信息记录为子 `Span`。 |
| `NoSQL Redis` | `gredis` | `Redis` 执行同样会自动将命令与耗时信息记录为子 `Span`，作为完整调用链的一部分。 |
| `Utils` | `gtrace` | 提供易用的链路追踪封装工具（`NewSpan`、`Baggage`、`Carrier`、`SafeContent` 等），文档地址：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gtrace](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtrace) |

:::note
在高频数据库或缓存访问场景下，如果希望减少 Span 数量，可以通过启动命令行参数 `--gf.gtrace.tracing.internal=false` 或环境变量 `GF_GTRACE_TRACING_INTERNAL=false` 关闭 `ORM`（`gdb`）与 `Redis`（`gredis`）等内部组件的 Span 追踪（默认开启为 `true`），同时保留 `HTTP` / `gRPC` 服务入口与出口链路。更多全局参数配置与生产 OTLP 上报方案，请参见 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)。
:::

## 参考资料

- [https://opentracing.io](https://opentracing.io/)
- [https://opencensus.io](https://opencensus.io/)
- [https://opentelemetry.io](https://opentelemetry.io/)
- [https://github.com/open-telemetry/opentelemetry-specification/tree/main/specification](https://github.com/open-telemetry/opentelemetry-specification/tree/main/specification)
