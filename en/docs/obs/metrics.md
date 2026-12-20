---
title: "Service Metrics"
url: "https://goframe.org/en/docs/obs/metrics"
markdown_url: "https://goframe.org/en/docs/obs/metrics.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2026-12-18"
description: "Introduces the service monitoring and alerting capabilities of the GoFrame framework, available starting from v2.7. Developers can quickly implement monitoring metrics and metric exposure, covering built-in metrics, synchronous metrics, asynchronous metrics, and metric attributes. Supports monitoring metrics for components such as HTTP Client and HTTP Server, facilitating comprehensive system monitoring, timely alerting, and performance analysis."
keywords: ["Service Monitoring", "Alerts", "Monitoring and Alerting", "Metrics Exposure", "GoFrame", "GoFrame Framework", "Monitoring Metrics", "Developers", "v2.7", "Framework Features"]
---

# Service Metrics

The monitoring and alerting feature has been available since framework version `v2.7`.

Developers can quickly implement monitoring metrics and metric exposure through the `GoFrame` framework.

## Directory Index

- [Metrics - Intro](https://goframe.org/en/docs/obs/metrics-intro.md): Introduction to monitoring and alerting fundamentals in the GoFrame framework. Covers OpenTelemetry Metrics…
- [Metrics - Usage](https://goframe.org/en/docs/obs/metrics-example.md): Guide to developing monitoring metrics with gmetric in GoFrame v2.10.6. Covers global provider management and utility…
- [Metrics - Synchronous Metrics](https://goframe.org/en/docs/obs/metrics-sync.md): Guide to using synchronous monitoring metrics in GoFrame v2.10.6 with gmetric. Covers Counter, UpDownCounter (Inc, Dec,…
- [Metrics - Asynchronous Metrics](https://goframe.org/en/docs/obs/metrics-async.md): Guide to using asynchronous monitoring metrics in GoFrame v2.10.6 with gmetric. Covers ObservableCounter,…
- [Metrics - Attributes](https://goframe.org/en/docs/obs/metrics-attributes.md): Guide to using metric attributes (labels) in GoFrame v2.10.6 with gmetric. Explains constant attributes, variable (dyna…
- [Metrics - Built-in Metrics](https://goframe.org/en/docs/obs/metrics-builtin.md): Guide to enabling and using built-in Go runtime metrics in GoFrame v2.10.6 via otelmetric.WithBuiltInMetrics(). Covers…
- [Metrics - Component Metrics](https://goframe.org/en/docs/obs/metrics-components.md): Overview of GoFrame v2.10.6 framework components with built-in monitoring metrics, including HTTP Client (github.com/go…
- [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export.md): A comprehensive guide to configuring the otelmetric Provider and exporting metrics in production with GoFrame v2.10.6.…
