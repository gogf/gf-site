---
title: "监控指标-gmetric"
url: "https://goframe.org/docs/components/os-gmetric"
markdown_url: "https://goframe.org/docs/components/os-gmetric.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame框架中os/gmetric监控指标抽象层组件的详细介绍与导航入口，全面梳理Provider与Meter管理、同步指标（Counter/UpDownCounter/Histogram）与异步回调指标（ObservableCounter/ObservableUpDownCounter/ObservableGauge）接口，以及CommonAttributes与全局属性配置能力。"
keywords: ["GoFrame", "GoFrame框架", "gmetric", "监控指标", "Metrics", "OpenTelemetry", "Prometheus", "Counter", "UpDownCounter", "Histogram", "ObservableCounter", "ObservableUpDownCounter", "ObservableGauge", "CommonAttributes", "全局属性", "服务可观测性", "监控告警"]
---

# 监控指标-gmetric

## 基本介绍

`gmetric` 组件位于 `github.com/gogf/gf/v2/os/gmetric`，是 `GoFrame` 框架中与具体后端实现完全解耦的监控指标（`Metrics`）抽象层。业务代码与框架内置组件（如 `ghttp`、`gclient`、`gdb`、`gredis` 等）只需面向 `gmetric` 提供的统一接口定义和采集指标，再在应用入口注入具体的指标 `Provider` 实现（如基于 `OpenTelemetry` / `Prometheus` 的 `contrib/metric/otelmetric`），即可自动完成指标暴露与上报。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/os/gmetric](https://pkg.go.dev/github.com/gogf/gf/v2/os/gmetric)

监控指标的完整接入、配置与监控告警实践请参考 [服务监控告警](https://goframe.org/docs/obs/metrics) 章节。

## 核心能力与接口

### Provider 与 Meter 管理

- **`Provider` 接口**：负责指标导出生命周期管理，定义 `SetAsGlobal()`、`MeterPerformer(config MeterOption)`、`ForceFlush(ctx)`、`Shutdown(ctx)` 方法。
- **全局管理函数**：通过 `gmetric.SetGlobalProvider(provider)` 注册全局 `Provider`，通过 `gmetric.GetGlobalProvider().Meter(option)` 创建按组件名称与版本隔离的 `Meter`（配置结构为 `MeterOption{Instrument, InstrumentVersion, Attributes}`）；提供 `gmetric.IsEnabled()` 判断监控指标是否已启用，以及 `gmetric.GetAllMetrics()` 获取当前进程已创建的全部指标元数据。

### 同步指标接口

同步指标在业务代码执行过程中即时更新数值，支持通过 `Meter` 的 `Counter`/`UpDownCounter`/`Histogram`（及对应的 `Must*` 方法）创建：

| 指标类型 | 常量标识 | 核心操作方法 | 典型场景 |
| --- | --- | --- | --- |
| `Counter` | `MetricTypeCounter` | `Inc(ctx, opt...)`、`Add(ctx, increment, opt...)` | 单调递增计数（如请求总数、错误总数） |
| `UpDownCounter` | `MetricTypeUpDownCounter` | `Inc(ctx, opt...)`、`Dec(ctx, opt...)`、`Add(ctx, increment, opt...)` | 可增可减计数（如当前活跃连接数、队列长度） |
| `Histogram` | `MetricTypeHistogram` | `Record(increment, opt...)`、`Buckets()` | 分布统计与分位数计算（如接口耗时、响应包大小） |

### 异步指标接口

异步指标（实现 `ObservableMetric`）在采集端拉取或周期性导出时，通过绑定的回调（`MetricOption.Callback` 或 `Meter.RegisterCallback` / `MustRegisterCallback`）触发观测上报：

| 指标类型 | 常量标识 | 观测方式 | 典型场景 |
| --- | --- | --- | --- |
| `ObservableCounter` | `MetricTypeObservableCounter` | 回调中调用 `obs.Observe(...)` | 异步累计值（如进程启动累计 CPU 时间、累计 GC 次数） |
| `ObservableUpDownCounter` | `MetricTypeObservableUpDownCounter` | 回调中调用 `obs.Observe(...)` | 异步可增减状态值（如连接池占用数、缓存条目数） |
| `ObservableGauge` | `MetricTypeObservableGauge` | 回调中调用 `obs.Observe(...)` | 异步瞬时仪表值（如内存使用率、温度、Goroutine 数量） |

### 通用属性与全局属性

- **属性构造**：通过 `gmetric.NewAttribute(key, value)` 构造单个键值属性，多个属性组成 `gmetric.Attributes`，既可在 `MeterOption`/`MetricOption` 中声明为静态常量属性，也可在每次指标记录时通过 `gmetric.Option{Attributes: ...}` 传入动态标签。
- **进程通用属性**：`gmetric.CommonAttributes()` 返回框架预置的常用环境属性，包含主机名（`os.host.name`）与当前进程可执行文件路径（`process.path`）。
- **全局属性管理**：
  - `gmetric.SetGlobalAttributes(attrs, SetGlobalAttributesOption)`：按规则为指定组件或全部组件批量附加全局属性，支持精确匹配 `Instrument`、`InstrumentVersion`，或通过 `InstrumentPattern` 正则表达式批量匹配（如 `.+` 匹配全部组件，`github.com/gogf/gf.+` 匹配所有 `GoFrame` 内置组件）。
  - `gmetric.GetGlobalAttributes(GetGlobalAttributesOption)`：按组件名称和版本检索生效的全局属性集合。

## 相关文档

- [服务监控告警](https://goframe.org/docs/obs/metrics)
- [监控告警-基本介绍](https://goframe.org/docs/obs/metrics-intro)
- [监控告警-基本使用](https://goframe.org/docs/obs/metrics-example)
- [监控告警-同步指标](https://goframe.org/docs/obs/metrics-sync)
- [监控告警-异步指标](https://goframe.org/docs/obs/metrics-async)
- [监控告警-指标属性](https://goframe.org/docs/obs/metrics-attributes)
- [监控告警-内置指标](https://goframe.org/docs/obs/metrics-builtin)
- [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)
