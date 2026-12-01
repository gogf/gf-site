---
title: "链路跟踪"
url: "https://goframe.org/examples/observability/trace"
markdown_url: "https://goframe.org/examples/observability/trace.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "示例项目"
category: "示例项目 / observability / trace"
published: "2025-01-23"
updated: "2026-02-11"
description: "GoFrame框架中的分布式链路追踪功能全面示例集合，基于OpenTelemetry标准实现。涵盖HTTP服务追踪、HTTP请求与数据库联动追踪、gRPC服务链路追踪、进程内跨组件追踪、进程内gRPC调用追踪、OTLP导出器配置、多进程分布式追踪、自定义Tracing Provider实现等多种场景。展示了自动埋点、Span创建与传播、属性标记、异常捕捉、上下文传递、Jaeger/Zipkin集成等核心功能。适合微服务调用链可视化、性能瓶颈分析、分布式事务跟踪、错误根因分析、以及复杂系统的调用链路监控。"
keywords: ["链路跟踪", "监控", "opentelemetry", "goframe"]
---

# 链路跟踪示例

Github Source: https://github.com/gogf/examples/tree/main/observability/trace

## 介绍

本分类包含了一些在 GoFrame 框架中链路跟踪相关的示例代码。这些示例展示了如何在不同场景下使用 GoFrame 的链路跟踪功能。

## 注意事项

1. 示例代码主要用于演示目的
2. 生产环境使用时需要根据实际需求进行调整

## 示例列表

## 目录导航

- **[gRPC带数据库](https://goframe.org/examples/observability/trace/grpc-with-db.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry实现gRPC服务与数据库操作的全面分布式跟踪。本示例展示了从gRPC调用到数据库查询的端到端trace埋点、自动gRPC方法和数据库操作跟踪、RPC通信中的trace上下文传播、服务调用…
- **[HTTP服务](https://goframe.org/examples/observability/trace/http.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry集成实现HTTP服务的全面分布式链路跟踪。本示例展示了带有自动埋点的HTTP请求和响应跟踪、跨服务边界的trace上下文传播、span创建和属性管理、向OpenTelemetry收集器导…
- **[HTTP带数据库](https://goframe.org/examples/observability/trace/http-with-db.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry实现HTTP服务与数据库操作的全面分布式跟踪。本示例展示了从HTTP请求到数据库查询的端到端trace埋点、包括MySQL和Redis操作的自动数据库操作跟踪、贯穿整个请求生命周期的tr…
- **[进程内服务 (HTTP导出器)](https://goframe.org/examples/observability/trace/inprocess.md)** (1 篇)：演示在单进程应用中使用GoFrame和基于HTTP的OpenTelemetry导出器实现分布式跟踪以简化可观测性。本示例展示了使用HTTP OTLP导出器配置的进程内函数调用跟踪、内部操作的span创建和管理、单进程内的trace上下文传…
- **[进程内服务 (gRPC导出器)](https://goframe.org/examples/observability/trace/inprocess-grpc.md)** (1 篇)：演示在单进程应用中使用GoFrame和高性能gRPC基础的OpenTelemetry导出器实现分布式跟踪。本示例展示了使用gRPC OTLP导出器配置的进程内函数调用跟踪、内部操作的span创建和管理、单进程内的trace上下文传播、高效…
- **[多进程示例](https://goframe.org/examples/observability/trace/processes.md)** (1 篇)：演示使用GoFrame的进程管理方式（包括gcmd和gproc）实现跨多个进程的全面分布式跟踪。本示例展示了进程间的trace上下文传播、带有跟踪的进程生成和生命周期管理、跨进程边界的分布式span关系、多进程架构中的trace关联、带有…
- **[OpenTelemetry示例](https://goframe.org/examples/observability/trace/otlp.md)** (1 篇)：演示在GoFrame中使用OTLP协议通过gRPC和HTTP导出器实现全面的OpenTelemetry链路跟踪数据导出方法。本示例展示了用于trace导出的OTLP（OpenTelemetry协议）配置、gRPC和HTTP导出器的设置与比…
- **[OpenTelemetry Provider](https://goframe.org/examples/observability/trace/provider.md)** (1 篇)：演示在GoFrame中配置包括gRPC和HTTP导出器的全面OpenTelemetry链路跟踪provider配置和不同设置模式。本示例展示了trace provider的初始化和配置、用于服务识别的资源属性管理、采样策略配置和选择、基于…
