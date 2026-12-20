---
title: "服务可观测性"
url: "https://goframe.org/docs/obs"
markdown_url: "https://goframe.org/docs/obs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍GoFrame框架的服务可观测性能力，包括链路跟踪（OpenTelemetry/Jaeger）、监控告警（Prometheus/Grafana）、日志采集等特性的实现方法。通过框架提供的统一接口和工具，开发者可以轻松集成现代可观测性组件，实现服务的全方位监控和管理，确保系统的稳定性与可靠性。"
keywords: ["GoFrame", "GoFrame框架", "服务可观测性", "工程完备", "开发框架", "可观测特性", "开发者", "简便实现", "技术文档", "工程实践"]
---

# 服务可观测性

作为一款工程完备的开发框架，开发者通过 `GoFrame` 可以非常简便地实现服务的可观测特性。

## 目录导航

- **[服务链路跟踪](https://goframe.org/docs/obs/tracing.md)** (10 篇)：介绍 GoFrame 框架的服务链路跟踪功能，实现了标准化的分布式链路跟踪（Distributed Tracing）特性。包括准备工作、基本示例、背景知识、gRPC 示例等内容，帮助开发者监控和分析分布式系统中服务间的交互过程，有效提高系…
- **[服务监控告警](https://goframe.org/docs/obs/metrics.md)** (9 篇)：介绍GoFrame框架的服务监控告警功能，从 v2.7 版本开始提供。开发者可以快速实现监控指标及其暴露，包括内置指标、同步指标、异步指标、指标属性等多个方面。支持 HTTP Client、HTTP Server 等组件的监控指标，便于对…
