---
title: "链路跟踪-gtrace"
url: "https://goframe.org/docs/components/net-gtrace"
markdown_url: "https://goframe.org/docs/components/net-gtrace.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame框架中net/gtrace分布式链路跟踪组件的详细介绍与导航桥接页，概述基于OpenTelemetry封装的Tracer与Span管理、TraceID/SpanID提取与自定义注入、Baggage跨链路透传、Carrier传播载体、CommonLabels及报文截断与运行时开关配置。"
keywords: ["GoFrame", "GoFrame框架", "gtrace", "链路跟踪", "分布式追踪", "OpenTelemetry", "TraceID", "SpanID", "Tracer", "Span", "Baggage", "Carrier", "Propagator", "CommonLabels", "SafeContent", "OTLP", "可观测性", "网络组件"]
---

# 链路跟踪-gtrace

## 基本介绍

`gtrace` 组件位于 `github.com/gogf/gf/v2/net/gtrace`，是 `GoFrame` 框架基于标准 `OpenTelemetry`（`go.opentelemetry.io/otel`）协议构建的分布式链路跟踪便捷封装层。框架核心组件（`ghttp`、`gclient`、`gdb`、`gredis`、`glog`、`gproc`、`grpcx` 等）均默认接入了 `gtrace`，实现了全链路零侵入追踪与日志自动关联 `TraceID`。

在未配置外部链路采集后端时，`gtrace` 会在包初始化阶段自动启用内置轻量级默认 `TracerProvider` 与标准 `W3C TraceContext` + `Baggage` 传播器，使 `TraceID`/`SpanID` 生成与跨服务透传开箱即用；接入 `contrib/trace/otlphttp` 或 `contrib/trace/otlpgrpc` 等 `OTLP` 上报组件后即可无缝对接 `Jaeger`、`Zipkin`、`OpenTelemetry Collector` 等观测平台。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gtrace](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtrace)

关于链路跟踪的完整背景知识、`HTTP`/`gRPC` 实战以及 `OTLP` 上报配置，请参考 [服务链路跟踪](https://goframe.org/docs/obs/tracing) 章节。

## 核心对象与常用方法

| 能力分类 | 核心对象 / 函数 | 说明 |
| --- | --- | --- |
| `Tracer` 与 `Span` | `NewTracer(name...)`、`NewSpan(ctx, spanName, opts...)` | 封装 `trace.Tracer` 与 `trace.Span`，简化手动埋点与子 `Span` 创建。 |
| 标识提取与注入 | `GetTraceID(ctx)`、`GetSpanID(ctx)`、`WithTraceID(ctx, traceID)`、`WithUUID(ctx, uuid)` | 从上下文提取当前 `TraceID`/`SpanID`，或将自定义 `32` 位十六进制 `TraceID` / `UUID` 注入上下文继续向下游传播。 |
| `Baggage` 跨链路透传 | `NewBaggage(ctx)`、`SetBaggageValue`、`SetBaggageMap`、`GetBaggageMap`、`GetBaggageVar` | 基于 `OpenTelemetry Baggage` 在整条分布式调用链中跨进程传递自定义业务键值（如租户 ID、灰度标识）。 |
| 传播器与载体 | `GetDefaultTextMapPropagator()`、`CheckSetDefaultTextMapPropagator()`、`NewCarrier(data...)` | 提供组合 `TraceContext` 与 `Baggage` 的默认 `TextMapPropagator`，以及支持 `JSON` 序列化的 `Carrier`（`map[string]any`）载体。 |
| 通用属性与安全截断 | `CommonLabels()`、`SafeContent(data)`、`SafeContentForHttp(data, header)` | `CommonLabels()` 返回主机名与内网 IP 属性；`SafeContent*` 按最大日志长度截断超长请求/响应体，`HTTP` 场景自动处理 `gzip` 解压。 |
| 状态查询 | `IsUsingDefaultProvider()`、`IsTracingInternal()`、`MaxContentLogSize()` | 检查是否仍使用默认 `Provider`、是否开启内部组件 `Span` 追踪以及最大报文记录长度。 |

## 运行时开关配置

`gtrace` 支持通过命令行启动参数或环境变量调整以下运行时行为：

| 参数名 | 对应环境变量 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `gf.gtrace.tracing.internal` | `GF_GTRACE_TRACING_INTERNAL` | `true` | 控制是否记录框架内部组件（如数据库、缓存、内部方法）产生的 `Span`，生产高吞吐场景可设为 `false` 以降低追踪开销。 |
| `gf.gtrace.max.content.log.size` | `GF_GTRACE_MAX_CONTENT_LOG_SIZE` | `524288`（`512 KB`） | `SafeContent` / `SafeContentForHttp` 记录请求或响应报文的最大字符长度，超出部分自动截断并追加 `...`。 |

## 相关文档

- [服务链路跟踪](https://goframe.org/docs/obs/tracing)
- [链路跟踪-背景知识](https://goframe.org/docs/obs/tracing-intro)
- [链路跟踪-准备工作](https://goframe.org/docs/obs/tracing-prepare)
- [链路跟踪-基本示例](https://goframe.org/docs/obs/tracing-example)
- [链路跟踪-GRPC示例](https://goframe.org/docs/obs/tracing-grpc-example)
- [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)
