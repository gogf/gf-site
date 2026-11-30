---
title: "服务监控告警"
url: "https://goframe.org/docs/obs/metrics"
markdown_url: "https://goframe.org/docs/obs/metrics.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍GoFrame框架的服务监控告警功能，从 v2.7 版本开始提供。开发者可以快速实现监控指标及其暴露，包括内置指标、同步指标、异步指标、指标属性等多个方面。支持 HTTP Client、HTTP Server 等组件的监控指标，便于对系统进行全面监控、及时预警和性能分析。"
keywords: ["服务监控", "告警", "监控告警", "指标暴露", "GoFrame", "GoFrame框架", "监控指标", "开发者", "v2.7版本", "框架特性"]
---

# 服务监控告警

监控告警特性从框架 `v2.7` 版本开始提供。

开发者通过 `GoFrame` 框架可以快速地实现监控指标及指标暴露。

## 目录导航

- [监控告警-基本介绍](https://goframe.org/docs/obs/metrics-intro.md)：介络GoFrame框架监控告警的基础知识，重点介绍 OpenTelemetry 关于监控和告警设计的相关规范和组件，涵盖 Meter Provider、Meter、Instrument、Measurements、View、Metric…
- [监控告警-基本使用](https://goframe.org/docs/obs/metrics-example.md)：介绍在GoFrame框架中使用 gmetric 组件进行监控指标的开发方法。详细讲解如何通过引入 otelmetric 组件利用 OpenTelemetry 实现框架的监控指标接口。涵盖全局 Provider 获取、Meter 组件对象创…
- [监控告警-同步指标](https://goframe.org/docs/obs/metrics-sync.md)：在GoFrame框架中使用同步指标，通过gmetric提供的Counter、UpDownCounter和Histogram等类型快速暴露和记录HTTP请求的相关数据。利用Prometheus协议实现指标输出，以供外部监控工具抓取和分析，达…
- [监控告警-异步指标](https://goframe.org/docs/obs/metrics-async.md)：在GoFrame框架下使用异步监控指标，详细说明了ObservableCounter、ObservableUpDownCounter和ObservableGauge三种异步指标的使用方法。通过定义Callback函数管理指标数值变化，并利…
- [监控告警-指标属性](https://goframe.org/docs/obs/metrics-attributes.md)：介绍GoFrame监控告警组件中指标属性的使用，包括常量属性、变量属性和全局属性三种注入方式，通过示例演示如何结合OpenTelemetry和Prometheus实现灵活的监控和分析。
- [监控告警-内置指标](https://goframe.org/docs/obs/metrics-builtin.md)：介绍 GoFrame 框架内置的 Go 运行时基础指标的使用方法。详细阐述如何通过 otelmetric.WithBuiltInMetrics() 参数开启 Go 基础指标，包括 cgo 调用次数、GC 周期统计、GC 暂停时间、协程数量…
- [监控告警-组件指标](https://goframe.org/docs/obs/metrics-components.md)：列举已支持监控指标的GoFrame框架组件，包括HTTP Client和HTTP Server的详细监控指标信息。读者可通过文档链接获取各组件的具体指标实现和使用方法。其他组件（如数据库ORM、Redis、gRPC等）的监控指标将在后续版…
