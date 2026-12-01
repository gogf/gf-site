---
title: "服务监控告警"
url: "https://goframe.org/docs/obs/metrics"
markdown_url: "https://goframe.org/docs/obs/metrics.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "使用GoFrame框架进行服务监控告警，从v2.7版本开始，开发者可快速实现监控指标及其暴露，便于对系统进行全面的监控和及时预警。"
keywords: ["服务监控", "告警", "监控告警", "指标暴露", "GoFrame", "GoFrame框架", "监控指标", "开发者", "v2.7版本", "框架特性"]
---

# 服务监控告警

监控告警特性从框架 `v2.7` 版本开始提供。

开发者通过 `GoFrame` 框架可以快速地实现监控指标及指标暴露。

## 目录导航

- [监控告警-基本介绍](https://goframe.org/docs/obs/metrics-intro.md)：GoFrame框架中监控告警的基础知识，重点介绍了OpenTelemetry关于监控和告警设计的相关规范和组件，涵盖了Meter Provider、Meter、Instrument等组件与数据流关系。文中还阐述了框架如何通过gmetric…
- [监控告警-基本使用](https://goframe.org/docs/obs/metrics-example.md)：在GoFrame框架中使用gmetric组件进行监控指标的开发。通过引入otelmetric组件，可以利用OpenTelemetry实现框架的监控指标接口。文章详细描述了指标管理对象的创建、各种监控指标对象的使用及初始化方法，并通过代码示…
- [监控告警-同步指标](https://goframe.org/docs/obs/metrics-sync.md)：在GoFrame框架中使用同步指标，通过gmetric提供的Counter、UpDownCounter和Histogram等类型快速暴露和记录HTTP请求的相关数据。利用Prometheus协议实现指标输出，以供外部监控工具抓取和分析，达…
- [监控告警-异步指标](https://goframe.org/docs/obs/metrics-async.md)：在GoFrame框架下使用异步监控指标，详细说明了ObservableCounter、ObservableUpDownCounter和ObservableGauge三种异步指标的使用方法。通过定义Callback函数管理指标数值变化，并利…
- [监控告警-指标属性](https://goframe.org/docs/obs/metrics-attributes.md)：在GoFrame框架中的监控告警组件中使用指标属性进行过滤、汇总和统计。提供了常量属性、变量属性和全局属性三种属性注入方式，并通过具体示例演示了如何在不同场景下应用这些属性。结合OpenTelemetry和Prometheus，展示了如何…
- [监控告警-内置指标](https://goframe.org/docs/obs/metrics-builtin.md)：GoFrame框架中监控告警内置指标的使用方法，涵盖了如何通过otelmetric开启Go基础指标，以及如何结合Prometheus和OpenTelemetry进行性能监控和优化。文中提供了示例代码和详细的指标说明，包括指标名称、指标类型…
- [监控告警-组件指标](https://goframe.org/docs/obs/metrics-components.md)：已支持监控指标的GoFrame框架组件，包括HTTP Client和HTTP Server。读者可以通过文档链接获取更详细的监控指标信息。其他组件指标将在后续版本中陆续提供，保证对系统性能的全面监测。
