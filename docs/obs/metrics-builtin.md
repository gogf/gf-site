---
title: "监控告警-内置指标"
url: "https://goframe.org/docs/obs/metrics-builtin"
markdown_url: "https://goframe.org/docs/obs/metrics-builtin.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame v2.10.6 框架内置的 Go 运行时基础监控指标开启与使用方法。重点说明升级至 OpenTelemetry v1.45.0 与 runtime v0.70.0 后，通过 otelmetric.WithBuiltInMetrics() 默认采集并暴露的 8 项新版 go.* 标准语义约定指标（涵盖运行内存、内存上限、堆分配字节与次数、GC 目标、协程数量、处理器线程上限与 GOGC 配置），给出结合 Prometheus Exporter 导出指标的完整示例，并附带设置环境变量 OTEL_GO_X_DEPRECATED_RUNTIME_METRICS=true 兼容旧版 14 项运行时指标的迁移对照说明。"
keywords: ["GoFrame", "GoFrame框架", "内置指标", "监控告警", "Go运行时指标", "WithBuiltInMetrics", "OpenTelemetry", "Prometheus", "go.memory.used", "go.goroutine.count", "go.memory.allocated", "go.memory.allocations", "go.processor.limit", "go.config.gogc", "OTEL_GO_X_DEPRECATED_RUNTIME_METRICS", "性能监控"]
---

# 监控告警-内置指标

## 基本介绍

框架内置了 `Go` 运行时基础监控指标，默认情况下是关闭的，需要在创建 `Provider` 时显式传入 `otelmetric.WithBuiltInMetrics()` 参数开启。

开启后，`otelmetric` 底层会自动启动 `go.opentelemetry.io/contrib/instrumentation/runtime`（`GoFrame v2.10.6` 对应 `v0.70.0`），并默认以 `1s` 作为运行时内存统计最小刷新间隔采集当前进程的 `Go` 运行时指标。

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

执行后，访问 [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) 即可看到业务指标与默认暴露的 `Go` 运行时标准指标（示例节选）：

```text
# HELP go_config_gogc Heap size target percentage configured by the user, otherwise 100.
# TYPE go_config_gogc gauge
go_config_gogc{otel_scope_name="go.opentelemetry.io/contrib/instrumentation/runtime",otel_scope_schema_url="",otel_scope_version="0.70.0"} 100
# HELP go_goroutine_count Count of live goroutines.
# TYPE go_goroutine_count gauge
go_goroutine_count{otel_scope_name="go.opentelemetry.io/contrib/instrumentation/runtime",otel_scope_schema_url="",otel_scope_version="0.70.0"} 8
# HELP go_memory_allocated Memory allocated to the heap by the application.
# TYPE go_memory_allocated counter
go_memory_allocated{otel_scope_name="go.opentelemetry.io/contrib/instrumentation/runtime",otel_scope_schema_url="",otel_scope_version="0.70.0"} 3.214592e+06
# HELP go_memory_allocations Count of allocations to the heap by the application.
# TYPE go_memory_allocations counter
go_memory_allocations{otel_scope_name="go.opentelemetry.io/contrib/instrumentation/runtime",otel_scope_schema_url="",otel_scope_version="0.70.0"} 24812
# HELP go_memory_gc_goal Heap size target for the end of the GC cycle.
# TYPE go_memory_gc_goal gauge
go_memory_gc_goal{otel_scope_name="go.opentelemetry.io/contrib/instrumentation/runtime",otel_scope_schema_url="",otel_scope_version="0.70.0"} 4.194304e+06
# HELP go_memory_used Memory used by the Go runtime.
# TYPE go_memory_used gauge
go_memory_used{go_memory_type="other",otel_scope_name="go.opentelemetry.io/contrib/instrumentation/runtime",otel_scope_schema_url="",otel_scope_version="0.70.0"} 5.423104e+06
go_memory_used{go_memory_type="stack",otel_scope_name="go.opentelemetry.io/contrib/instrumentation/runtime",otel_scope_schema_url="",otel_scope_version="0.70.0"} 393216
# HELP go_processor_limit The number of OS threads that can execute user-level Go code simultaneously.
# TYPE go_processor_limit gauge
go_processor_limit{otel_scope_name="go.opentelemetry.io/contrib/instrumentation/runtime",otel_scope_schema_url="",otel_scope_version="0.70.0"} 8
# HELP goframe_metric_demo_counter This is a simple demo for Counter usage
# TYPE goframe_metric_demo_counter counter
goframe_metric_demo_counter{otel_scope_name="github.com/gogf/gf/example/metric/basic",otel_scope_schema_url="",otel_scope_version="v1.0"} 11
```

:::tip
在生产环境中，除了通过 `otelmetric.StartPrometheusMetricsServer` 启动独立端口，还可以将 `otelmetric.PrometheusHandler` 挂载到现有业务 `ghttp.Server` 路由，或使用 `OTLP` 协议主动上报。同时 `otelmetric.PrometheusHandler` 会自动卸载 `prometheus/client_golang` 默认注册的 `GoCollector` 与 `ProcessCollector`，避免与内置指标重复采集。更多生产配置请参考 [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)。
:::

## 默认内置指标说明（OpenTelemetry Go 标准指标）

:::important
自 `GoFrame v2.10.6` 升级至 `OpenTelemetry v1.45.0` 及 `go.opentelemetry.io/contrib/instrumentation/runtime v0.70.0` 起，开启 `otelmetric.WithBuiltInMetrics()` **默认仅采集并暴露以下 8 项新版 `go.*` 标准语义约定指标**；早期版本中的 `process.runtime.go.*` 与 `process.runtime.uptime` 指标已默认禁用。若已有告警规则或仪表盘仍依赖旧版指标，请参考下方兼容说明按需开启。
:::

| **指标名称** | **指标类型（OTel / Prometheus）** | **指标单位** | **指标描述与属性说明** |
| --- | --- | --- | --- |
| `go.memory.used` | `ObservableUpDownCounter` / `Gauge` | `By` | Go 运行时当前已使用的内存字节数，附带属性 `go.memory.type`：`stack` 表示协程栈内存，`other` 表示除栈内存之外的其余运行时已使用内存。 |
| `go.memory.limit` | `ObservableUpDownCounter` / `Gauge` | `By` | 用户配置的 Go 运行时内存上限；**仅当配置了 `GOMEMLIMIT` 环境变量或调用 `debug.SetMemoryLimit` 时才会输出**。 |
| `go.memory.allocated` | `ObservableCounter` / `Counter` | `By` | 应用程序累计分配到堆上的内存字节数。 |
| `go.memory.allocations` | `ObservableCounter` / `Counter` | `{allocation}` | 应用程序累计向堆分配对象的次数。 |
| `go.memory.gc.goal` | `ObservableUpDownCounter` / `Gauge` | `By` | 当前 GC 周期结束时的堆内存目标大小。 |
| `go.goroutine.count` | `ObservableUpDownCounter` / `Gauge` | `{goroutine}` | 当前活跃（存活）的协程数量。 |
| `go.processor.limit` | `ObservableUpDownCounter` / `Gauge` | `{thread}` | 可并行执行用户级 Go 代码的 OS 线程数上限（对应 `GOMAXPROCS`）。 |
| `go.config.gogc` | `ObservableUpDownCounter` / `Gauge` | `%` | 用户配置的 `GOGC` 堆大小目标百分比（未显式配置时默认为 `100`）。 |

## 旧版内置指标兼容说明（已废弃）

如果监控大盘或告警规则仍依赖旧版 `process.runtime.go.*` / `process.runtime.uptime` 指标，可以在服务启动前显式设置环境变量开启兼容输出（不区分大小写的 `true` 或 `1`）：

```bash
export OTEL_GO_X_DEPRECATED_RUNTIME_METRICS=true
```

:::warning
开启 `OTEL_GO_X_DEPRECATED_RUNTIME_METRICS=true` 后，程序会**同时输出**上述 8 项新版 `go.*` 指标以及下方 14 项旧版指标。旧版指标已被 OpenTelemetry 标记为废弃（Deprecated），建议仅在平滑迁移期临时启用，并尽快将监控面板和告警迁移至新版 `go.*` 指标。
:::

开启兼容开关后额外输出的 14 项旧版运行时指标如下：

| **指标名称** | **指标类型（OTel / Prometheus）** | **指标单位** | **指标描述** |
| --- | --- | --- | --- |
| `process.runtime.go.cgo.calls` | `ObservableUpDownCounter` / `Gauge` |  | 当前进程调用的 CGO 次数。 |
| `process.runtime.go.gc.count` | `ObservableCounter` / `Counter` |  | 已完成的 GC 周期次数。 |
| `process.runtime.go.gc.pause_ns` | `Histogram` / `Histogram` | `ns` | GC stop-the-world 暂停时间分布（`otelmetric` 内置 `View` 预设分桶边界为 `[500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000]`）。 |
| `process.runtime.go.gc.pause_total_ns` | `ObservableCounter` / `Counter` | `ns` | 自程序启动以来，GC stop-the-world 的累计暂停纳秒数。 |
| `process.runtime.go.goroutines` | `ObservableUpDownCounter` / `Gauge` |  | 当前存在的协程数量。 |
| `process.runtime.go.mem.lookups` | `ObservableCounter` / `Counter` |  | 运行时执行的指针查找次数。 |
| `process.runtime.go.mem.heap_alloc` | `ObservableUpDownCounter` / `Gauge` | `By` | 已分配的堆对象字节数。 |
| `process.runtime.go.mem.heap_idle` | `ObservableUpDownCounter` / `Gauge` | `By` | 空闲（未使用）span 中的堆内存字节数。 |
| `process.runtime.go.mem.heap_inuse` | `ObservableUpDownCounter` / `Gauge` | `By` | 正在使用的 span 中的堆内存字节数。 |
| `process.runtime.go.mem.heap_objects` | `ObservableUpDownCounter` / `Gauge` |  | 已分配的堆对象数量。 |
| `process.runtime.go.mem.live_objects` | `ObservableUpDownCounter` / `Gauge` |  | 存活对象数量（累计 `Mallocs - Frees`）。 |
| `process.runtime.go.mem.heap_released` | `ObservableUpDownCounter` / `Gauge` | `By` | 已归还给操作系统的空闲 span 堆内存字节数。 |
| `process.runtime.go.mem.heap_sys` | `ObservableUpDownCounter` / `Gauge` | `By` | 从操作系统获取的堆内存字节数。 |
| `process.runtime.uptime` | `ObservableCounter` / `Counter` | `ms` | 自应用程序初始化以来的运行毫秒数（底层原始指标名为 `runtime.uptime`，由 `otelmetric` 内置 `View` 重命名为 `process.runtime.uptime`）。 |
