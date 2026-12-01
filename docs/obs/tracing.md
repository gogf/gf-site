---
title: "服务链路跟踪"
url: "https://goframe.org/docs/obs/tracing"
markdown_url: "https://goframe.org/docs/obs/tracing.md"
locale: "zh-Hans"
version: "2.9.x"
section: "文档"
category: "文档"
published: "2026-01-27"
updated: "2026-01-27"
description: "GoFrame框架支持服务链路跟踪，通过实现标准化的分布式链路跟踪，帮助开发者监控和分析服务之间的交互过程。利用此功能可以有效提高系统的性能和可靠性，帮助定位问题源头，优化服务架构，保证系统在复杂环境中的高效运行。"
keywords: ["服务链路跟踪", "分布式链路跟踪", "GoFrame", "GoFrame框架", "链路跟踪实现", "标准化链路跟踪", "分布式系统", "跟踪特性", "服务跟踪", "性能监测"]
---

# 服务链路跟踪

`GoFrame` 实现了标准化的分布式链路跟踪（ `Distributed Tracing`）特性。

## 目录导航

- [链路跟踪-背景知识](https://goframe.org/docs/obs/tracing-intro.md)：OpenTelemetry项目的背景和重要概念，包括TracerProvider、Tracer、Span、Attributes、Events、SpanContext和Propagator等组件，并说明了GoFrame框架在这些技术上的支持…
### 链路跟踪-最佳实践

- [链路跟踪-TraceID注入和获取](https://goframe.org/docs/obs/tracing-practice-inject-traceid.md)：在链路跟踪中如何使用GoFrame框架进行TraceID的注入和获取。TraceID是服务间请求关联的重要标识，通过Context参数传递，可在客户端和服务端中自动生成、承接或自定义TraceID。使用glog日志组件可以自动记录Trac…

- [链路跟踪-准备工作](https://goframe.org/docs/obs/tracing-prepare.md)：在GoFrame框架中使用Jaeger实现链路追踪。我们将通过Jaeger和OpenTelemetry结合的方式，展示如何在系统中引入分布式追踪，包括Jaeger的快速部署方法，以及GoFrame框架中示例代码的位置和封装好的注册模块。
- [链路跟踪-基本示例](https://goframe.org/docs/obs/tracing-example.md)：在单进程中使用GoFrame进行链路跟踪，通过创建Root Span来追踪方法调用链，并在Jaeger UI中查看结果。介绍了如何在方法间创建Span以记录方法调用过程，并通过详细的示例代码展示了如何在GoFrame框架中实现链路的信息传…
- **[链路跟踪-HTTP示例](https://goframe.org/docs/obs/tracing-http-example.md)** (3 篇)：在使用GoFrame框架时进行链路跟踪。通过两个示例，演示服务间上下文数据传递以及HTTP、数据库、Redis和日志组件的完整链路跟踪，帮助开发者更好地掌握应用服务之间的请求处理过程，提高系统的监控和分析能力。
- [链路跟踪-GRPC示例](https://goframe.org/docs/obs/tracing-grpc-example.md)：使用GoFrame框架开发一个简单的GRPC服务端和客户端，并为GRPC微服务增加链路跟踪特性。示例代码说明了如何初始化Jaeger，用Redis适配器实现缓存，以及在客户端与服务端间进行链路信息传递。
