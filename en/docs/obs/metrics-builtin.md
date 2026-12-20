---
title: "Metrics - Built-in Metrics"
url: "https://goframe.org/en/docs/obs/metrics-builtin"
markdown_url: "https://goframe.org/en/docs/obs/metrics-builtin.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to enabling and using built-in Go runtime metrics in GoFrame v2.10.6 via otelmetric.WithBuiltInMetrics(). Covers the 8 default OpenTelemetry v1.45.0 / runtime v0.70.0 Go semantic convention metrics (including go.memory.used, go.goroutine.count, go.memory.allocated, go.processor.limit, and go.config.gogc), a complete Prometheus exporter example, and backward compatibility for the 14 deprecated process.runtime.go.* metrics via OTEL_GO_X_DEPRECATED_RUNTIME_METRICS=true."
keywords: ["GoFrame", "GoFrame Framework", "Built-in Metrics", "Monitoring Alerts", "Go Runtime Metrics", "WithBuiltInMetrics", "OpenTelemetry", "Prometheus", "go.memory.used", "go.goroutine.count", "go.memory.allocated", "go.memory.allocations", "go.processor.limit", "go.config.gogc", "OTEL_GO_X_DEPRECATED_RUNTIME_METRICS", "Performance Monitoring"]
---

# Metrics - Built-in Metrics

## Introduction

The framework provides built-in `Go` runtime monitoring metrics, which are disabled by default and must be enabled explicitly by passing `otelmetric.WithBuiltInMetrics()` when creating the `Provider`.

When enabled, `otelmetric` starts `go.opentelemetry.io/contrib/instrumentation/runtime` (`v0.70.0` in `GoFrame v2.10.6`) internally with a minimum runtime stats refresh interval of `1s` to collect process runtime metrics automatically.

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

After running the program, visit [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) to inspect your custom metric alongside the default `Go` runtime standard metrics (sample excerpt):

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
In production, besides starting a dedicated port with `otelmetric.StartPrometheusMetricsServer`, you can mount `otelmetric.PrometheusHandler` on an existing `ghttp.Server` route or push metrics via `OTLP`. `otelmetric.PrometheusHandler` also automatically unregisters the default `GoCollector` and `ProcessCollector` from `prometheus/client_golang` to avoid duplicate runtime metrics. See [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export) for details.
:::

## Default Built-in Metrics (OpenTelemetry Go Semantic Conventions)

:::important
Starting with `GoFrame v2.10.6` (upgraded to `OpenTelemetry v1.45.0` and `go.opentelemetry.io/contrib/instrumentation/runtime v0.70.0`), enabling `otelmetric.WithBuiltInMetrics()` **emits only the 8 standard `go.*` runtime metrics listed below by default**. The 14 legacy `process.runtime.go.*` and `process.runtime.uptime` metrics are disabled by default. If your existing dashboards or alerts still rely on the legacy names, see the compatibility section below.
:::

| **Metric Name** | **Metric Type (OTel / Prometheus)** | **Unit** | **Description & Attributes** |
| --- | --- | --- | --- |
| `go.memory.used` | `ObservableUpDownCounter` / `Gauge` | `By` | Memory currently used by the Go runtime, tagged with `go.memory.type`: `stack` for goroutine stack memory and `other` for all other runtime memory in use. |
| `go.memory.limit` | `ObservableUpDownCounter` / `Gauge` | `By` | Go runtime memory limit configured by the user; **emitted only when `GOMEMLIMIT` or `debug.SetMemoryLimit` is configured**. |
| `go.memory.allocated` | `ObservableCounter` / `Counter` | `By` | Cumulative bytes of memory allocated to the heap by the application. |
| `go.memory.allocations` | `ObservableCounter` / `Counter` | `{allocation}` | Cumulative count of allocations to the heap by the application. |
| `go.memory.gc.goal` | `ObservableUpDownCounter` / `Gauge` | `By` | Heap size target for the end of the current GC cycle. |
| `go.goroutine.count` | `ObservableUpDownCounter` / `Gauge` | `{goroutine}` | Count of currently live goroutines. |
| `go.processor.limit` | `ObservableUpDownCounter` / `Gauge` | `{thread}` | Maximum number of OS threads that can execute user-level Go code simultaneously (`GOMAXPROCS`). |
| `go.config.gogc` | `ObservableUpDownCounter` / `Gauge` | `%` | Heap size target percentage configured via `GOGC` (defaults to `100` if not configured). |

## Legacy Built-in Metrics Compatibility (Deprecated)

If your dashboards or alert rules still depend on the legacy `process.runtime.go.*` / `process.runtime.uptime` metrics, set the following environment variable before starting your service (case-insensitive `true` or `1`):

```bash
export OTEL_GO_X_DEPRECATED_RUNTIME_METRICS=true
```

:::warning
When `OTEL_GO_X_DEPRECATED_RUNTIME_METRICS=true` is set, the application emits **both** the 8 new `go.*` metrics above and the 14 deprecated metrics below. Because these legacy metrics are deprecated by OpenTelemetry, enable this flag only during migration and update your dashboards and alerts to the `go.*` metrics as soon as possible.
:::

The 14 deprecated runtime metrics produced when compatibility mode is enabled are:

| **Metric Name** | **Metric Type (OTel / Prometheus)** | **Unit** | **Metric Description** |
| --- | --- | --- | --- |
| `process.runtime.go.cgo.calls` | `ObservableUpDownCounter` / `Gauge` |  | Number of CGO calls made by the current process. |
| `process.runtime.go.gc.count` | `ObservableCounter` / `Counter` |  | Number of completed GC cycles. |
| `process.runtime.go.gc.pause_ns` | `Histogram` / `Histogram` | `ns` | Distribution of nanoseconds paused in GC stop-the-world pauses (`otelmetric` registers a built-in `View` with bucket boundaries `[500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000]`). |
| `process.runtime.go.gc.pause_total_ns` | `ObservableCounter` / `Counter` | `ns` | Cumulative nanoseconds in GC stop-the-world pauses since the program started. |
| `process.runtime.go.goroutines` | `ObservableUpDownCounter` / `Gauge` |  | Number of goroutines that currently exist. |
| `process.runtime.go.mem.lookups` | `ObservableCounter` / `Counter` |  | Number of pointer lookups performed by the runtime. |
| `process.runtime.go.mem.heap_alloc` | `ObservableUpDownCounter` / `Gauge` | `By` | Bytes of allocated heap objects. |
| `process.runtime.go.mem.heap_idle` | `ObservableUpDownCounter` / `Gauge` | `By` | Bytes in idle (unused) spans. |
| `process.runtime.go.mem.heap_inuse` | `ObservableUpDownCounter` / `Gauge` | `By` | Bytes in in-use spans. |
| `process.runtime.go.mem.heap_objects` | `ObservableUpDownCounter` / `Gauge` |  | Number of allocated heap objects. |
| `process.runtime.go.mem.live_objects` | `ObservableUpDownCounter` / `Gauge` |  | Number of live objects (cumulative `Mallocs - Frees`). |
| `process.runtime.go.mem.heap_released` | `ObservableUpDownCounter` / `Gauge` | `By` | Bytes of idle spans whose physical memory has been returned to the OS. |
| `process.runtime.go.mem.heap_sys` | `ObservableUpDownCounter` / `Gauge` | `By` | Bytes of heap memory obtained from the OS. |
| `process.runtime.uptime` | `ObservableCounter` / `Counter` | `ms` | Milliseconds since the application was initialized (underlying instrument name `runtime.uptime`, renamed to `process.runtime.uptime` by an `otelmetric` built-in `View`). |
