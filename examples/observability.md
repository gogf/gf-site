---
title: "可观测性"
url: "https://goframe.org/examples/observability"
markdown_url: "https://goframe.org/examples/observability.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "示例项目"
category: "示例项目 / observability"
published: "2025-01-23"
updated: "2026-02-11"
description: "GoFrame框架中的可观测性功能全面示例集合，涵盖分布式链路追踪(Tracing)和指标监控(Metrics)两大核心领域。展示如何集成OpenTelemetry标准、Jaeger链路追踪、Prometheus指标收集、Zipkin分布式追踪等主流可观测性方案。包含HTTP/gRPC服务自动埋点、跨进程链路传播、自定义Span创建、指标类型实现(Counter/Gauge/Histogram)、全局属性配置、动态标签管理等高级功能。适合微服务架构的分布式监控、性能瓶颈分析、服务调用链可视化、SLA监控和告警、以及生产环境的全面可观测性体系建设。"
keywords: ["可观测性", "监控", "指标", "追踪", "goframe"]
---

# 可观测性示例

Github Source: https://github.com/gogf/examples/tree/main/observability

## 介绍

本分类包含了一些使用 `GoFrame` 框架实现可观测性的各种示例。

## 示例列表

## 目录导航

- **[指标收集](https://goframe.org/examples/observability/metric.md)** (9 篇)：GoFrame框架中的指标收集功能全面示例集合，基于OpenTelemetry标准和Prometheus实现。涵盖基础指标类型(Counter/Gauge/Histogram/UpDownCounter)、HTTP客户端指标收集、HTTP…
- **[链路跟踪](https://goframe.org/examples/observability/trace.md)** (9 篇)：GoFrame框架中的分布式链路追踪功能全面示例集合，基于OpenTelemetry标准实现。涵盖HTTP服务追踪、HTTP请求与数据库联动追踪、gRPC服务链路追踪、进程内跨组件追踪、进程内gRPC调用追踪、OTLP导出器配置、多进程分…
- **[标准库slog集成glog](https://goframe.org/examples/observability/slog.md)** (1 篇)：演示 GoFrame v2.10.5 新增的标准库 log/slog 桥接处理器 glog.NewSlogHandler 与 glog.SlogHandler 的完整可运行示例。涵盖将标准库 slog.New(glog.NewSlogHa…
