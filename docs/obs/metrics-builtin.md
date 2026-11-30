---
title: "监控告警-内置指标"
url: "https://goframe.org/docs/obs/metrics-builtin"
markdown_url: "https://goframe.org/docs/obs/metrics-builtin.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍 GoFrame 框架内置的 Go 运行时基础指标的使用方法。详细阐述如何通过 otelmetric.WithBuiltInMetrics() 参数开启 Go 基础指标，包括 cgo 调用次数、GC 周期统计、GC 暂停时间、协程数量、堆内存分配与使用情况等 13 种运行时指标。文中提供完整的示例代码，展示如何结合 Prometheus Exporter 导出指标，并启动 HTTP 服务器供 Prometheus 拉取指标数据。包含详细的指标说明表，明确每个指标的名称、类型（Counter、Histogram、Gauge）、单位和描述，帮助开发者实现 Go 应用的性能监测和优化。"
keywords: ["GoFrame", "GoFrame框架", "内置指标", "监控告警", "指标类型", "性能监控", "Prometheus", "OpenTelemetry", "性能优化", "Go基础指标"]
---

# 监控告警-内置指标

## 基本介绍

框架内置了 `Go` 基础指标，默认情况下是关闭的，需要手动开启，可以通过创建 `Provider` 时通过 `otelmetric.WithBuiltInMetrics()` 参数开启。

```go
package main

import (
    "go.opentelemetry.io/otel/exporters/prometheus"

    "github.com/gogf/gf/contrib/metric/otelmetric/v2"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/gmetric"
)

const (
    instrument        = "github.com/gogf/gf/example/metric/basic"
    instrumentVersion = "v1.0"
)

var (
    meter = gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
        Instrument:        instrument,
        InstrumentVersion: instrumentVersion,
    })
    counter = meter.MustCounter(
        "goframe.metric.demo.counter",
        gmetric.MetricOption{
            Help: "This is a simple demo for Counter usage",
            Unit: "bytes",
        },
    )
)

func main() {
    var ctx = gctx.New()

    // Prometheus exporter to export metrics as Prometheus format.
    exporter, err := prometheus.New(
        prometheus.WithoutCounterSuffixes(),
        prometheus.WithoutUnits(),
    )
    if err != nil {
        g.Log().Fatal(ctx, err)
    }

    // OpenTelemetry provider.
    provider := otelmetric.MustProvider(
        otelmetric.WithReader(exporter),
        otelmetric.WithBuiltInMetrics(),
    )
    provider.SetAsGlobal()
    defer provider.Shutdown(ctx)

    // Counter.
    counter.Inc(ctx)
    counter.Add(ctx, 10)

    // HTTP Server for metrics exporting.
    otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
}
```

执行后，访问 [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) 查看结果。

![](https://goframe.org/markdown/daf1d8449208ba307efd483c505b7b5a.png)

## 内置指标说明

| **指标名称** | **指标类型** | **指标单位** | **指标描述** |
| --- | --- | --- | --- |
| `process.runtime.go.cgo.calls` | `Counter` |  | 当前进程调用的 CGO 次数。 |
| `process.runtime.go.gc.count` | `Counter` |  | 已完成的 GC 周期的次数。 |
| `process.runtime.go.gc.pause_ns` | `Histogram` | `ns` | 在 GC stop-the-world 中暂停的纳秒数量。 |
| `process.runtime.go.gc.pause_total_ns` | `Counter` | `ns` | 自程序启动以来，GC stop-the-world 的累计纳秒计数。 |
| `process.runtime.go.goroutines` | `Gauge` |  | 当前运行的协程数量。 |
| `process.runtime.go.lookups` | `Counter` |  | 运行时执行的指针查找的数量。 |
| `process.runtime.go.mem.heap_alloc` | `Gauge` | `bytes` | 分配的堆对象的字节数。 |
| `process.runtime.go.mem.heap_idle` | `Gauge` | `bytes` | 空闲（未使用）的堆内存。 |
| `process.runtime.go.mem.heap_inuse` | `Gauge` | `bytes` | 已使用的堆内存。 |
| `process.runtime.go.mem.heap_objects` | `Gauge` |  | 已分配的堆对象数量。 |
| `process.runtime.go.mem.live_objects` | `Gauge` |  | 存活对象数量（Mallocs - Frees）。 |
| `process.runtime.go.mem.heap_released` | `Gauge` | `bytes` | 已交还给操作系统的堆内存。 |
| `process.runtime.go.mem.heap_sys` | `Gauge` | `bytes` | 从操作系统获得的堆内存。 |
| `process.runtime.uptime` | `Counter` | `ms` | 自应用程序被初始化以来的毫秒数。 |
