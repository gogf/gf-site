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

- [链路跟踪-HTTP示例-Baggage](https://goframe.org/docs/obs/tracing-http-example-baggage.md)：介绍如何在 GoFrame v2.10.6 中通过 HTTP 客户端与服务端示例实现 OpenTelemetry Baggage 跨服务数据传递与分布式链路跟踪。包含使用 otlphttp.Init 对接本地 Jaeger（4318）、调…
- [链路跟踪-HTTP示例-数据操作](https://goframe.org/docs/obs/tracing-http-example-with-database.md)：详细介绍如何在 GoFrame v2.10.6 中实现 HTTP、MySQL ORM、Redis 缓存与 Logging 的全链路分布式跟踪。提供包含 MySQL/Redis 驱动匿名导入与 defer shutdown(ctx) 的完整…
