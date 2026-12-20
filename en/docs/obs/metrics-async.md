---
title: "Metrics - Asynchronous Metrics"
url: "https://goframe.org/en/docs/obs/metrics-async"
markdown_url: "https://goframe.org/en/docs/obs/metrics-async.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to using asynchronous monitoring metrics in GoFrame v2.10.6 with gmetric. Covers ObservableCounter, ObservableUpDownCounter, and ObservableGauge, clarifies that Observe always reports the current cumulative sum or instantaneous value rather than an incremental delta, explains the same-Instrument and version constraint of Meter.RegisterCallback, and demonstrates MetricOption.Callback and Prometheus exposure."
keywords: ["GoFrame", "GoFrame Framework", "Asynchronous Metrics", "Monitoring Alerts", "ObservableCounter", "ObservableUpDownCounter", "ObservableGauge", "RegisterCallback", "MetricCallback", "Observer", "Observe", "Cumulative Sum", "Prometheus", "PrometheusHandler", "OpenTelemetry", "gmetric"]
---

# Metrics - Asynchronous Metrics

## Introduction

**Asynchronous** monitoring metrics execute their calculation logic only when a `Metric Reader` collects metric data. Each asynchronous metric relies on a callback function that computes and reports the current value when triggered by an external pull (such as a Prometheus scrape) or a periodic collection (such as `PeriodicReader`). For metrics like CPU utilization, memory consumption, connection pool size, or queue backlog, pre-computing values when no reader is collecting them wastes CPU resources, making them ideal for asynchronous metrics.

The asynchronous metric types provided by `gmetric` are `ObservableCounter`, `ObservableUpDownCounter`, and `ObservableGauge`. All asynchronous types begin with `Observable` and share similar callback APIs, while differing in value semantics and use cases.

Let's demonstrate the basic usage of asynchronous metrics with a simple example:

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel/exporters/prometheus"

	"github.com/gogf/gf/contrib/metric/otelmetric/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gmetric"
)

var (
	meter = gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
		Instrument:        "github.com/gogf/gf/example/metric/basic",
		InstrumentVersion: "v1.0",
	})
	observableCounter = meter.MustObservableCounter(
		"goframe.metric.demo.observable_counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for ObservableCounter usage",
			Unit: "%",
		},
	)
	observableUpDownCounter = meter.MustObservableUpDownCounter(
		"goframe.metric.demo.observable_updown_counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for ObservableUpDownCounter usage",
			Unit: "%",
		},
	)
	observableGauge = meter.MustObservableGauge(
		"goframe.metric.demo.observable_gauge",
		gmetric.MetricOption{
			Help: "This is a simple demo for ObservableGauge usage",
			Unit: "%",
		},
	)
)

func main() {
	var ctx = gctx.New()

	// Callback for observable metrics.
	meter.MustRegisterCallback(func(ctx context.Context, obs gmetric.Observer) error {
		obs.Observe(observableCounter, 10)
		obs.Observe(observableUpDownCounter, 20)
		obs.Observe(observableGauge, 30)
		return nil
	}, observableCounter, observableUpDownCounter, observableGauge)

	// Prometheus exporter to export metrics as Prometheus format.
	exporter, err := prometheus.New(
		prometheus.WithoutCounterSuffixes(),
		prometheus.WithoutUnits(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// OpenTelemetry provider.
	provider := otelmetric.MustProvider(otelmetric.WithReader(exporter))
	provider.SetAsGlobal()
	defer provider.Shutdown(ctx)

	// HTTP Server for metrics exporting.
	otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
}
```

## Meter Callback

Asynchronous metrics can register a shared callback via `meter.RegisterCallback` (returns an `error`) or `meter.MustRegisterCallback` (panics on error) to observe multiple asynchronous metrics together. The callback executes only when a `Metric Reader` collects metrics, and uses `obs.Observe` to report the observed values.

### Semantics of `Observe` Values

According to the `OpenTelemetry` specification and the `GoFrame` `gmetric` / `otelmetric` implementation, **for all asynchronous metric types, the value passed to `Observe` is an absolute observed value at collection time—NOT an incremental delta**. Repeated collections do **not** add the new value onto previous `Observe` calls:

| **Asynchronous Metric Type** | **Semantics of Value Passed to `Observe`** | **Prometheus Mapping** | **Typical Use Cases** |
| --- | --- | --- | --- |
| `ObservableCounter` | **Cumulative Sum** from the starting point up to now; must be monotonically increasing (non-decreasing) | `Counter` | Cumulative process CPU time, cumulative network bytes sent/received, cumulative completed job count read from an external system |
| `ObservableUpDownCounter` | **Non-monotonic Cumulative Sum** that can go up or down and is additive across dimensions | `Gauge` | Current active connections in a pool, current number of queued tasks in memory |
| `ObservableGauge` | **Instantaneous Value** at the moment of observation; non-additive across dimensions | `Gauge` | CPU utilization percentage, memory usage percentage, hardware temperature |

:::warning
Do **not** pass an incremental delta to `Observe` for `ObservableCounter` or `ObservableUpDownCounter`. For example, if your callback always calls `obs.Observe(observableCounter, 10)`, the exported metric remains `10` across scrapes rather than growing `10 -> 20 -> 30`. For monotonic counters, read or maintain the current cumulative total before passing it to `Observe`.
:::

### Callback Registration Constraints

Keep the following implementation constraints in mind when calling `meter.RegisterCallback` or `meter.MustRegisterCallback`:

:::important
1. **Same `Instrument` and `InstrumentVersion` requirement**: All asynchronous metrics passed into a single `RegisterCallback` call **must belong to the same `Instrument` and `InstrumentVersion`**. Passing metrics from different instruments or versions causes `otelmetric` to return `multiple instrument or instrument version metrics used in the same callback` (and `MustRegisterCallback` panics). Register separate callbacks for metrics belonging to different `Meter`s.
2. **Execution order**: Multiple callbacks registered for the same `Instrument` and `InstrumentVersion` are invoked in the order they were registered.
:::

## Metric Callback

In addition to registering a shared `Meter Callback`, you can configure a per-metric callback directly via `MetricOption.Callback` when creating the metric. This callback receives a `gmetric.MetricObserver` bound to that specific metric, so you call `obs.Observe(value, option...)` without passing the metric instance. The observed value follows the exact same cumulative/instantaneous semantics described above. For example:

```go
observableCounter = meter.MustObservableCounter(
	"goframe.metric.demo.observable_counter",
	gmetric.MetricOption{
		Help: "This is a simple demo for ObservableCounter usage",
		Unit: "%",
		Callback: func(ctx context.Context, obs gmetric.MetricObserver) error {
			// Pass the current cumulative total value, not an incremental delta.
			obs.Observe(10)
			return nil
		},
	},
)
```

## Prometheus Exporter

Expose metrics using the `Prometheus` protocol on a dedicated port with:

```go
otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
```

After execution, visit [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) to view exposed metrics:

![](https://goframe.org/markdown/5e79d0fe7ae3773ee055a5d600abe7dd.png)

If your application already runs a `ghttp.Server`, you can mount `otelmetric.PrometheusHandler` directly on an existing route (`s.BindHandler("/metrics", otelmetric.PrometheusHandler)`), or push metrics via `OTLP`. See [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export) for all production export options.

Here we only focus on the metrics from this example; other automatically exposed metrics are introduced in subsequent sections.
