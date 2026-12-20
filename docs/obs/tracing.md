---
title: "服务链路跟踪"
url: "https://goframe.org/docs/obs/tracing"
markdown_url: "https://goframe.org/docs/obs/tracing.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍 GoFrame 框架的服务链路跟踪功能，实现了标准化的分布式链路跟踪（Distributed Tracing）特性。包括准备工作、基本示例、背景知识、gRPC 示例等内容，帮助开发者监控和分析分布式系统中服务间的交互过程，有效提高系统性能和可靠性，定位问题源头，优化服务架构。"
keywords: ["服务链路跟踪", "分布式链路跟踪", "GoFrame", "GoFrame框架", "链路跟踪实现", "标准化链路跟踪", "分布式系统", "跟踪特性", "服务跟踪", "性能监测"]
---

# 服务链路跟踪

`GoFrame` 实现了标准化的分布式链路跟踪（ `Distributed Tracing`）特性。

## 目录导航

- [链路跟踪-背景知识](https://goframe.org/docs/obs/tracing-intro.md)：系统介绍 OpenTelemetry 分布式链路跟踪项目的演进背景与核心概念，涵盖 TracerProvider、Tracer、Span、Attributes、Events、SpanContext、Baggage 与 Propagator…
### 链路跟踪-最佳实践

- [链路跟踪-TraceID注入和获取](https://goframe.org/docs/obs/tracing-practice-inject-traceid.md)：全面介绍 GoFrame v2.10.6 中 TraceID 与 SpanID 的注入和获取机制。详细说明 gclient 客户端与 ghttp 服务端的自动 TraceID 注入与透传行为，讲解如何使用 gctx.New 与 gctx.…

- [链路跟踪-准备工作](https://goframe.org/docs/obs/tracing-prepare.md)：介绍在 GoFrame v2.10.6 中基于 OpenTelemetry 与 Jaeger 搭建分布式链路跟踪测试环境的准备工作。内容涵盖 Jaeger all-in-one 容器的快速启动命令（原生开放 4317 OTLP gRPC…
- [链路跟踪-基本示例](https://goframe.org/docs/obs/tracing-example.md)：介绍如何在 GoFrame v2.10.6 单进程程序中使用 OpenTelemetry OTLP HTTP 上报组件实现进程内方法调用链跟踪。完整演示如何通过 otlphttp.Init 对接本地 Jaeger（127.0.0.1:43…
- **[链路跟踪-HTTP示例](https://goframe.org/docs/obs/tracing-http-example.md)** (3 篇)：在使用GoFrame框架时进行链路跟踪。通过两个示例，演示服务间上下文数据传递以及HTTP、数据库、Redis和日志组件的完整链路跟踪，帮助开发者更好地掌握应用服务之间的请求处理过程，提高系统的监控和分析能力。
- [链路跟踪-GRPC示例](https://goframe.org/docs/obs/tracing-grpc-example.md)：介绍如何在 GoFrame v2.10.6 中使用 grpcx、etcd 服务发现、MySQL ORM 与 Redis 缓存开发带分布式链路跟踪的 gRPC 微服务。提供包含服务端 config.yaml、UnaryValidate 参数…
- [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp.md)：系统介绍 GoFrame v2.10.6 基于 OpenTelemetry OTLP 协议的分布式链路跟踪上报与高级自定义配置。详细讲解官方社区组件 otlpgrpc.Init 与 otlphttp.Init 的参数含义、鉴权请求头、gz…
