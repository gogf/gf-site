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

- [监控告警-基本介绍](https://goframe.org/docs/obs/metrics-intro.md)：全面介绍 GoFrame 框架服务监控与告警体系的基础知识，重点讲解业界可观测性标准 OpenTelemetry Metrics 的设计理念与核心组件结构，涵盖 Meter Provider、Meter、Instrument、Measur…
- [监控告警-基本使用](https://goframe.org/docs/obs/metrics-example.md)：详细介绍在 GoFrame v2.10.6 框架中使用 gmetric 组件开发业务监控指标的完整流程。内容涵盖全局指标提供者与常用工具函数（获取与设置全局提供者、启用状态检测及全量指标查询）、Meter 组件对象与同步异步指标对象的创建…
- [监控告警-同步指标](https://goframe.org/docs/obs/metrics-sync.md)：详细介绍在 GoFrame v2.10.6 框架中使用 gmetric 同步监控指标的开发实践，深入讲解 Counter、UpDownCounter（递增、递减与任意增减操作）以及 Histogram（直方图样本记录与分桶边界查询）三种同…
- [监控告警-异步指标](https://goframe.org/docs/obs/metrics-async.md)：详细介绍在 GoFrame v2.10.6 框架下使用 gmetric 异步监控指标的开发方法与核心规范，系统讲解 ObservableCounter、ObservableUpDownCounter 与 ObservableGauge 三…
- [监控告警-指标属性](https://goframe.org/docs/obs/metrics-attributes.md)：详细介绍 GoFrame v2.10.6 监控告警组件中指标属性（即 Prometheus 标签）的完整使用方法，涵盖常量属性、运行时变量属性与全局属性（包括按组件名精确匹配、基于 InstrumentPattern 正则表达式批量匹配框…
- [监控告警-内置指标](https://goframe.org/docs/obs/metrics-builtin.md)：详细介绍 GoFrame v2.10.6 框架内置的 Go 运行时基础监控指标开启与使用方法。重点说明升级至 OpenTelemetry v1.45.0 与 runtime v0.70.0 后，通过…
- [监控告警-组件指标](https://goframe.org/docs/obs/metrics-components.md)：列举 GoFrame v2.10.6 框架中已内置支持可观测性监控指标的核心组件清单，明确列出 HTTP Client（github.com/gogf/gf/v2/net/gclient.Client）与 HTTP Server（gith…
- [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export.md)：系统介绍 GoFrame v2.10.6 监控指标社区组件 otelmetric 的 Provider 完整配置项与多种生产导出模式。详细说明 WithReader、WithView、WithResource、WithBuiltInMet…
