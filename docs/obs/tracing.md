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

- [链路跟踪-背景知识](https://goframe.org/docs/obs/tracing-intro.md)：OpenTelemetry项目的背景和重要概念，包括TracerProvider、Tracer、Span、Attributes、Events、SpanContext和Propagator等组件，并说明了GoFrame框架在这些技术上的支持…
### 链路跟踪-最佳实践

- [链路跟踪-TraceID注入和获取](https://goframe.org/docs/obs/tracing-practice-inject-traceid.md)：全面介绍`GoFrame`框架中`TraceID`的注入和获取机制，`TraceID`作为服务间请求关联的唯一标识通过`Context`传递。详细讲解客户端和服务端的`TraceID`注入机制：客户端自动注入`OpenTelemetry`…

- [链路跟踪-准备工作](https://goframe.org/docs/obs/tracing-prepare.md)：介绍在 GoFrame 框架中使用 Jaeger 实现链路追踪的准备工作。包括 Jaeger 的基本介绍和快速部署方法（使用 Docker all-in-one 镜像）、GoFrame 框架中示例代码的位置、以及已封装好的 Jaeger、…
- [链路跟踪-基本示例](https://goframe.org/docs/obs/tracing-example.md)：介绍如何在单进程中使用GoFrame进行链路跟踪。通过创建Root Span来追踪方法调用链，展示如何使用gtrace.NewSpan在方法间创建Span记录方法调用过程。详细的示例代码演示了main函数创建root span、GetUs…
- **[链路跟踪-HTTP示例](https://goframe.org/docs/obs/tracing-http-example.md)** (3 篇)：在使用GoFrame框架时进行链路跟踪。通过两个示例，演示服务间上下文数据传递以及HTTP、数据库、Redis和日志组件的完整链路跟踪，帮助开发者更好地掌握应用服务之间的请求处理过程，提高系统的监控和分析能力。
- [链路跟踪-GRPC示例](https://goframe.org/docs/obs/tracing-grpc-example.md)：使用GoFrame框架开发一个简单的GRPC服务端和客户端，并为GRPC微服务增加链路跟踪特性。示例代码说明了如何初始化Jaeger，用Redis适配器实现缓存，以及在客户端与服务端间进行链路信息传递。
