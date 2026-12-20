---
title: "Metrics - Synchronous Metrics"
url: "https://goframe.org/en/docs/obs/metrics-sync"
markdown_url: "https://goframe.org/en/docs/obs/metrics-sync.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to using synchronous monitoring metrics in GoFrame v2.10.6 with gmetric. Covers Counter, UpDownCounter (Inc, Dec, Add), and Histogram (Record, Buckets) interface definitions and code examples, explains how they map to Prometheus metric types, and demonstrates exposing metrics via both StartPrometheusMetricsServer on a dedicated port and PrometheusHandler mounted on an existing ghttp.Server."
keywords: ["GoFrame", "GoFrame Framework", "Monitoring Alerts", "Synchronous Metrics", "Counter", "UpDownCounter", "Histogram", "UpDownCounterPerformer", "HistogramPerformer", "Buckets", "Prometheus", "PrometheusHandler", "StartPrometheusMetricsServer", "OpenTelemetry", "gmetric", "Performance Monitoring"]
---

# Metrics - Synchronous Metrics

## Introduction

**Synchronous metrics** record measurements inline during business logic execution. Regardless of whether a `Metric Reader` is currently reading them, their values are updated immediately and kept ready for collection. For example, total HTTP request count, request payload size, and request latency must be recorded during request handling, making them well suited for synchronous metrics.

The synchronous metric types provided by `gmetric` are `Counter`, `UpDownCounter`, and `Histogram`.

Let's demonstrate the basic usage of synchronous metrics with a simple example:

```go
package main

import (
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
	counter = meter.MustCounter(
		"goframe.metric.demo.counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for Counter usage",
			Unit: "bytes",
		},
	)
	upDownCounter = meter.MustUpDownCounter(
		"goframe.metric.demo.updown_counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for UpDownCounter usage",
			Unit: "%",
		},
	)
	histogram = meter.MustHistogram(
		"goframe.metric.demo.histogram",
		gmetric.MetricOption{
			Help:    "This is a simple demo for histogram usage",
			Unit:    "ms",
			Buckets: []float64{0, 10, 20, 50, 100, 500, 1000, 2000, 5000, 10000},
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
	provider := otelmetric.MustProvider(otelmetric.WithReader(exporter))
	provider.SetAsGlobal()
	defer provider.Shutdown(ctx)

	// Counter.
	counter.Inc(ctx)
	counter.Add(ctx, 10)

	// UpDownCounter.
	upDownCounter.Inc(ctx)
	upDownCounter.Add(ctx, 10)
	upDownCounter.Dec(ctx)

	// Record values for histogram.
	histogram.Record(1)
	histogram.Record(20)
	histogram.Record(30)
	histogram.Record(101)
	histogram.Record(2000)
	histogram.Record(9000)
	histogram.Record(20000)

	// HTTP Server for metrics exporting.
	otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
}
```

## Counter & UpDownCounter

`Counter` and `UpDownCounter` are straightforward to use and separate two distinct measurement semantics:

- **`Counter`** (monotonically increasing): supports only `Inc` (+1) and `Add` (non-negative values), mapping to the classic `Prometheus` `Counter` metric type. See [Metrics - Usage](https://goframe.org/en/docs/obs/metrics-example) for its interface definition.
- **`UpDownCounter`** (non-monotonic, can increase or decrease): tracks real-time counts that go both up and down (such as active request count or queue length), mapping to the classic `Prometheus` `Gauge` metric type.

The `UpDownCounter` interface is defined as follows:

```go
// UpDownCounter is a Metric that represents a single numerical value that can ever
// goes up or down.
type UpDownCounter interface {
	Metric
	UpDownCounterPerformer
}

// UpDownCounterPerformer performs operations for UpDownCounter metric.
type UpDownCounterPerformer interface {
	// Inc increments the counter by 1.
	Inc(ctx context.Context, option ...Option)

	// Dec decrements the counter by 1.
	Dec(ctx context.Context, option ...Option)

	// Add adds the given value to the counter (supports both positive and negative values).
	Add(ctx context.Context, increment float64, option ...Option)
}
```

Here, `Inc` adds `1`, `Dec` subtracts `1` (internally calling `Add(ctx, -1, option...)` in `otelmetric`), and `Add` accepts either positive or negative increments.

## Histogram

`Histogram` is a statistical distribution type used to calculate percentiles such as `p95` and `p99` for metrics like request latency, duration, or payload size. Note that `Histogram` consumes relatively more memory and storage because it tracks bucket counts for every unique attribute combination—avoid attaching high-cardinality **dynamic attributes** (such as user IDs or order IDs).

The `Histogram` interface is defined as follows:

```go
// Histogram counts individual observations from an event or sample stream in
// configurable static buckets. Similar to a Summary, it also provides a sum
// of observations and an observation count.
type Histogram interface {
	Metric
	HistogramPerformer

	// Buckets returns the bucket slice of the Histogram.
	Buckets() []float64
}

// HistogramPerformer performs operations for Histogram metric.
type HistogramPerformer interface {
	// Record adds a single value to the histogram.
	// The value is usually positive or zero.
	Record(increment float64, option ...Option)
}
```

- `Record(increment float64, option ...Option)`: records a single observation sample (usually non-negative) into the histogram, optionally with dynamic runtime attributes via `option`.
- `Buckets() []float64`: returns the explicit bucket boundary slice configured via `MetricOption.Buckets` (if omitted, the underlying `OpenTelemetry` SDK applies default bucket boundaries).

## Prometheus Exporter

In this example, we expose metrics using the `Prometheus` protocol for external scraping. `otelmetric` provides two ways to serve the `/metrics` endpoint:

### Option 1: Dedicated Port (`StartPrometheusMetricsServer`)

Suitable for background workers, RPC services, or when isolating metrics traffic on a dedicated internal port. It starts the default `g.Server()` and blocks the calling goroutine:

```go
otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
```

### Option 2: Mount on an Existing `ghttp.Server` (`PrometheusHandler`, Recommended for Web Services)

If your application already runs a `ghttp.Server`, bind `otelmetric.PrometheusHandler` directly to an existing route instead of opening another port:

```go
s := g.Server()
s.BindHandler("/metrics", otelmetric.PrometheusHandler)
s.SetPort(8000)
s.Run()
```

After execution, visit [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) to view the exposed metrics:

![](https://goframe.org/markdown/50c5c45e521aa19633873aa9f9186ac3.png)

:::tip
`otelmetric.PrometheusHandler` automatically unregisters the default `GoCollector` and `ProcessCollector` from `prometheus/client_golang` to avoid duplicate runtime metrics. For more Prometheus serving details and `OTLP` push reporting, see [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export).
:::

We focus only on the metrics in this example, while other automatically exposed metrics are introduced in subsequent sections.
