---
title: "指标收集"
url: "https://goframe.org/examples/observability/metric"
markdown_url: "https://goframe.org/examples/observability/metric.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "示例项目"
category: "示例项目 / observability / metric"
published: "2025-01-23"
updated: "2026-02-11"
description: "GoFrame框架中的指标收集功能全面示例集合，基于OpenTelemetry标准和Prometheus实现。涵盖基础指标类型(Counter/Gauge/Histogram/UpDownCounter)、HTTP客户端指标收集、HTTP服务器指标收集、原生Prometheus直接集成、基于回调的异步指标、全局属性管理、仪表级属性作用域、动态属性注入等多种场景。展示了自动埋点、自定义指标创建、标签管理、指标聚合、Prometheus端点暴露、多种导出器配置等核心功能。适合服务性能监控、资源使用跟踪、SLA指标采集、业务指标统计、实时告警系统、以及生产环境的全面指标监控体系建设。"
keywords: ["指标", "监控", "prometheus", "opentelemetry", "goframe"]
---

# 指标收集示例

Github Source: https://github.com/gogf/examples/tree/main/observability/metric

## 介绍

本分类包含了一些在 GoFrame 框架中实现指标收集相关的示例代码。这些示例展示了如何在不同场景下使用 GoFrame 的指标收集功能。

## 注意事项

1. 示例代码主要用于演示目的
2. 生产环境使用时需要根据实际需求进行调整

## 示例列表

## 目录导航

- **[基础用法](https://goframe.org/examples/observability/metric/basic.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry和Prometheus集成的全面基础指标类型及其用法。本示例展示了用于跟踪事件发生的计数器指标、用于测量分布的直方图指标、用于当前值的仪表指标、以及用于双向计数的UpDownCounte…
- **[回调处理](https://goframe.org/examples/observability/metric/callback.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry和Prometheus实现基于回调的指标收集以进行异步指标更新。本示例展示了指标的回调函数注册、通过回调自动更新指标值、异步指标观察、可观察的计数器和仪表模式、系统资源指标收集、以及定时…
- **[动态属性](https://goframe.org/examples/observability/metric/dynamic_attributes.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry和Prometheus管理动态指标属性以实现运行时属性更新。本示例展示了运行时属性修改、基于上下文的属性注入、请求作用域的指标标签、动态属性值解析、每请求指标自定义、以及灵活的标签模式。…
- **[全局属性](https://goframe.org/examples/observability/metric/global_attributes.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry和Prometheus管理全局指标属性以实现一致的指标标签。本示例展示了全局属性配置和管理、跨所有指标自动应用属性、服务级元数据(service.name、service.version…
- **[HTTP客户端](https://goframe.org/examples/observability/metric/http_client.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry和Prometheus收集全面的HTTP客户端指标以监控出站HTTP请求。本示例展示了自动HTTP客户端埋点、请求持续时间直方图、按状态码和方法分类的请求计数指标、错误率跟踪、连接池指标…
- **[HTTP服务器](https://goframe.org/examples/observability/metric/http_server.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry和Prometheus收集全面的HTTP服务器指标以监控入站HTTP请求。本示例展示了自动HTTP服务器埋点、请求延迟直方图、按端点和方法分类的吞吐量指标、HTTP状态码分布、并发请求跟…
- **[指标计量器属性](https://goframe.org/examples/observability/metric/meter_attributes.md)** (1 篇)：演示在GoFrame中使用OpenTelemetry和Prometheus管理仪表级属性以实现作用域指标标签。本示例展示了仪表特定的属性配置、仪表内的属性作用域、隔离的指标标签、仪表级元数据管理、从仪表到指标的属性继承、以及精细的属性控制…
- **[Prometheus集成](https://goframe.org/examples/observability/metric/prometheus.md)** (1 篇)：演示在GoFrame中不使用OpenTelemetry直接集成Prometheus指标以实现轻量级监控解决方案。本示例展示了原生Prometheus客户端库的使用、直接向Prometheus注册表注册指标、counter、gauge、hi…
