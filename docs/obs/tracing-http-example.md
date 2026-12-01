---
title: "链路跟踪-HTTP示例"
url: "https://goframe.org/docs/obs/tracing-http-example"
markdown_url: "https://goframe.org/docs/obs/tracing-http-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪 / 链路跟踪-HTTP示例"
published: "2024-10-21"
updated: "2024-11-11"
description: "在使用GoFrame框架时进行链路跟踪。通过两个示例，演示服务间上下文数据传递以及HTTP、数据库、Redis和日志组件的完整链路跟踪，帮助开发者更好地掌握应用服务之间的请求处理过程，提高系统的监控和分析能力。"
keywords: ["GoFrame", "GoFrame框架", "链路跟踪", "HTTP示例", "baggage", "上下文数据传递", "HTTP+DB+Redis+Logging", "服务链路", "示例演示", "组件跟踪"]
---

# 链路跟踪-HTTP示例

在本章节中，我们演示两个示例，一个用于演示 `baggage` 服务间上下文数据传递；一个用于演示较完整的 `HTTP+DB+Redis+Logging` 组件的链路跟踪。

## 目录导航

- [链路跟踪-HTTP示例-Baggage](https://goframe.org/docs/obs/tracing-http-example-baggage.md)：使用GoFrame框架进行链路跟踪，重点展示了通过HTTP示例实现Baggage数据在服务间传递的方法。详细说明了客户端和服务端的代码实现，包括如何设置和获取Baggage，并提供了Jaeger查看链路信息的方式，为开发者在分布式系统中实…
- [链路跟踪-HTTP示例-数据操作](https://goframe.org/docs/obs/tracing-http-example-with-database.md)：该文档详细介绍了如何在GoFrame框架中实现链路跟踪，通过HTTP和数据库操作示例，展示了如何使用OTLP进行端到端的追踪。在示例中集成了缓存管理、数据库操作和Redis使用，通过Jaeger查看详细的链路信息，并分析了跨越客户端和服务…
