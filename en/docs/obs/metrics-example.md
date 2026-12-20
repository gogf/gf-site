---
title: "Metrics - Usage"
url: "https://goframe.org/en/docs/obs/metrics-example"
markdown_url: "https://goframe.org/en/docs/obs/metrics-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to developing monitoring metrics with gmetric in GoFrame v2.10.6. Covers global provider management and utility functions (GetGlobalProvider, SetGlobalProvider, IsEnabled, GetAllMetrics), creating Meter and metric instruments, MetricOption fields, otelmetric.NewProvider and all 5 provider options (including WithExemplarFilter added in v2.9), gmetric.Provider lifecycle management (ForceFlush and Shutdown), and collecting metric data with ManualReader."
keywords: ["GoFrame", "GoFrame Framework", "Monitoring Metrics", "otelmetric", "OpenTelemetry", "gmetric", "Provider", "NewProvider", "MustProvider", "WithExemplarFilter", "WithBuiltInMetrics", "ForceFlush", "Shutdown", "IsEnabled", "GetAllMetrics", "SetGlobalProvider", "MetricOption", "Counter"]
---

# Metrics - Usage

## Introduction

Developing monitoring metrics directly uses the `gmetric` package in the core framework library. However, because `gmetric` defines only the monitoring metric interfaces and ships with a default `NoopPerformer`, metrics collection is disabled by default. To activate metrics collection, you must import and initialize a concrete implementation such as the official community package `github.com/gogf/gf/contrib/metric/otelmetric/v2`, which implements GoFrame's metric interfaces using `OpenTelemetry`. Source code of `otelmetric`: [https://github.com/gogf/gf/tree/master/contrib/metric/otelmetric](https://github.com/gogf/gf/tree/master/contrib/metric/otelmetric)

Let's walk through the basic usage of the monitoring metrics component with a simple example:

```go
package main

import (
	"go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/metric/metricdata"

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
)

func main() {
	var (
		ctx    = gctx.New()
		reader = metric.NewManualReader()
	)

	provider := otelmetric.MustProvider(otelmetric.WithReader(reader))
	provider.SetAsGlobal()
	defer provider.Shutdown(ctx)

	counter.Inc(ctx)
	counter.Add(ctx, 10)

	var (
		rm  = metricdata.ResourceMetrics{}
		err = reader.Collect(ctx, &rm)
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	g.DumpJson(rm)
}
```

## Creation of Metric Management Components

You obtain the global monitoring **metric management entry** via `gmetric.GetGlobalProvider()`. **This object uses a singleton design—there is only one global instance.** Calling its `Meter` method creates or retrieves a **component meter** that manages all monitoring metrics under that component. When creating a `Meter`, it is recommended to specify both the component (`Instrument`) name and version for easier maintenance.

```go
meter = gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
	Instrument:        "github.com/gogf/gf/example/metric/basic",
	InstrumentVersion: "v1.0",
})
```

The `gmetric.MeterOption` struct is defined as follows:

```go
// MeterOption holds the creation option for a Meter.
type MeterOption struct {
	// Instrument is the instrumentation name to bind this Metric to a global MeterProvider.
	// This is an optional configuration for a metric.
	Instrument string

	// InstrumentVersion is the instrumentation version to bind this Metric to a global MeterProvider.
	// This is an optional configuration for a metric.
	InstrumentVersion string

	// Attributes holds the constant key-value pair description metadata for all metrics of Meter.
	// This is an optional configuration for a meter.
	Attributes Attributes
}
```

### Global Management and Utility Functions

In addition to `gmetric.GetGlobalProvider()`, the `os/gmetric` package provides the following commonly used global functions:

| **Function Signature** | **Description** |
| --- | --- |
| `gmetric.GetGlobalProvider() GlobalProvider` | Returns the global metric creation entry (singleton) for creating component `Meter` instances. |
| `gmetric.SetGlobalProvider(provider Provider)` | Registers the given `Provider` as the process-wide global provider (pass `nil` to reset/disable; `provider.SetAsGlobal()` calls this internally and also registers `otel.SetMeterProvider`). |
| `gmetric.IsEnabled() bool` | Reports whether a global monitoring `Provider` has been enabled (`globalProvider != nil`). Useful to skip expensive attribute construction when metrics are turned off. |
| `gmetric.GetAllMetrics() []Metric` | Returns all metric objects created via `gmetric` in the current process, useful for introspection, diagnostics, or custom `Provider` initialization. |

## Creation of Monitoring Metric Objects

Through the `Meter` interface, you can create different types of metrics under a component. The `Meter` interface is defined as follows:

```go
// Meter hold the functions for kinds of Metric creating.
type Meter interface {
	// Counter creates and returns a new Counter.
	Counter(name string, option MetricOption) (Counter, error)

	// UpDownCounter creates and returns a new UpDownCounter.
	UpDownCounter(name string, option MetricOption) (UpDownCounter, error)

	// Histogram creates and returns a new Histogram.
	Histogram(name string, option MetricOption) (Histogram, error)

	// ObservableCounter creates and returns a new ObservableCounter.
	ObservableCounter(name string, option MetricOption) (ObservableCounter, error)

	// ObservableUpDownCounter creates and returns a new ObservableUpDownCounter.
	ObservableUpDownCounter(name string, option MetricOption) (ObservableUpDownCounter, error)

	// ObservableGauge creates and returns a new ObservableGauge.
	ObservableGauge(name string, option MetricOption) (ObservableGauge, error)

	// MustCounter creates and returns a new Counter.
	// It panics if any error occurs.
	MustCounter(name string, option MetricOption) Counter

	// MustUpDownCounter creates and returns a new UpDownCounter.
	// It panics if any error occurs.
	MustUpDownCounter(name string, option MetricOption) UpDownCounter

	// MustHistogram creates and returns a new Histogram.
	// It panics if any error occurs.
	MustHistogram(name string, option MetricOption) Histogram

	// MustObservableCounter creates and returns a new ObservableCounter.
	// It panics if any error occurs.
	MustObservableCounter(name string, option MetricOption) ObservableCounter

	// MustObservableUpDownCounter creates and returns a new ObservableUpDownCounter.
	// It panics if any error occurs.
	MustObservableUpDownCounter(name string, option MetricOption) ObservableUpDownCounter

	// MustObservableGauge creates and returns a new ObservableGauge.
	// It panics if any error occurs.
	MustObservableGauge(name string, option MetricOption) ObservableGauge

	// RegisterCallback registers callback on certain metrics.
	// A callback is bound to certain component and version, it is called when the associated metrics are read.
	// Multiple callbacks on the same component and version will be called by their registered sequence.
	RegisterCallback(callback Callback, canBeCallbackMetrics ...ObservableMetric) error

	// MustRegisterCallback performs as RegisterCallback, but it panics if any error occurs.
	MustRegisterCallback(callback Callback, canBeCallbackMetrics ...ObservableMetric)
}
```

Taking `meter.MustCounter` used in the example above, it creates a synchronous `Counter` metric and panics if creation fails (for explicit error handling, use the non-`Must*` methods that return an `error`). The metric `name` is required, while `MetricOption` is optional for configuring metadata and behavior. `MetricOption` is defined as follows:

```go
// MetricOption holds the basic options for creating a metric.
type MetricOption struct {
	// Help provides information about this Histogram.
	// This is an optional configuration for a metric.
	Help string

	// Unit is the unit for metric value.
	// This is an optional configuration for a metric.
	Unit string

	// Attributes holds the constant key-value pair description metadata for this metric.
	// This is an optional configuration for a metric.
	Attributes Attributes

	// Buckets defines the buckets into which observations are counted.
	// For Histogram metric only.
	// A histogram metric uses default buckets if no explicit buckets configured.
	Buckets []float64

	// Callback function for metric, which is called when metric value changes.
	// For observable metric only.
	// If an observable metric has either Callback attribute nor global callback configured, it does nothing.
	Callback MetricCallback
}
```

## Initialization of Monitoring Metric Implementation

`otelmetric` provides two constructors to create and initialize a monitoring metrics `Provider`:

```go
// Creates a metrics provider and returns any initialization error.
func NewProvider(option ...Option) (gmetric.Provider, error)

// Creates a metrics provider and panics if any error occurs.
func MustProvider(option ...Option) gmetric.Provider
```

A standard initialization flow looks like this:

```go
provider, err := otelmetric.NewProvider(
	otelmetric.WithReader(reader),
	otelmetric.WithBuiltInMetrics(),
)
if err != nil {
	g.Log().Fatal(ctx, err)
}
provider.SetAsGlobal()
defer provider.Shutdown(ctx)
```

### Complete `otelmetric` Options

`otelmetric.NewProvider` and `otelmetric.MustProvider` support all 5 `otelmetric.Option` functions below:

| **Option** | **Signature** | **Description** |
| --- | --- | --- |
| `WithReader` | `WithReader(reader metric.Reader) Option` | Associates an `OpenTelemetry` `metric.Reader` (such as `prometheus.Exporter`, `metric.NewPeriodicReader`, or `metric.NewManualReader`). No data is exported if omitted; passing `nil` is ignored. |
| `WithResource` | `WithResource(res *resource.Resource) Option` | Associates service-level `Resource` metadata (`service.name`, `service.version`, host/process info, etc.) with the `MeterProvider`. |
| `WithView` | `WithView(views ...metric.View) Option` | Configures `OpenTelemetry` `metric.View` rules to customize stream aggregation, renaming, or attribute filtering. |
| `WithBuiltInMetrics` | `WithBuiltInMetrics() Option` | Enables built-in `Go` runtime metrics; see [Metrics - Built-in Metrics](https://goframe.org/en/docs/obs/metrics-builtin). |
| `WithExemplarFilter` | `WithExemplarFilter(filter exemplar.Filter) Option` | **Added in v2.9**; configures the `Exemplar` sampling filter (linking metric data points to distributed trace `TraceID`s), such as `exemplar.TraceBasedFilter` (SDK default), `exemplar.AlwaysOnFilter`, or `exemplar.AlwaysOffFilter` (to disable exemplars and save resources). |

### `gmetric.Provider` Interface and Lifecycle Management

The provider returned by `otelmetric.NewProvider` / `otelmetric.MustProvider` implements `gmetric.Provider`:

```go
// Provider manages all Metric exporting.
type Provider interface {
	// SetAsGlobal sets current provider as global meter provider for current process,
	// which makes the following metrics creating on this Provider, especially the metrics created in runtime.
	SetAsGlobal()

	// MeterPerformer creates and returns the MeterPerformer that can produce kinds of metric Performer.
	MeterPerformer(config MeterOption) MeterPerformer

	// ForceFlush flushes all pending metrics.
	//
	// This method honors the deadline or cancellation of ctx. An appropriate
	// error will be returned in these situations. There is no guaranteed that all
	// metrics be flushed or all resources have been released in these situations.
	ForceFlush(ctx context.Context) error

	// Shutdown shuts down the Provider flushing all pending metrics and
	// releasing any held computational resources.
	Shutdown(ctx context.Context) error
}
```

Key lifecycle methods:

- **`SetAsGlobal()`**: Registers this provider as the global metric provider (internally calling both `gmetric.SetGlobalProvider` and `otel.SetMeterProvider`), ensuring subsequently created runtime metrics use this provider.
- **`ForceFlush(ctx)`**: Immediately flushes pending buffered metrics to the target backend while honoring `ctx` deadlines and cancellation—particularly useful for short-lived batch jobs or periodic checkpoints.
- **`Shutdown(ctx)`**: Gracefully flushes all pending metrics and releases underlying resources upon application exit (commonly called via `defer provider.Shutdown(ctx)` in `main`).

:::tip
For complete production configuration examples covering all `otelmetric` options, Prometheus serving (`PrometheusHandler` and `StartPrometheusMetricsServer`), `OTLP` (`gRPC` / `HTTP`) push reporting, and graceful `ForceFlush` / `Shutdown` patterns, see [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export).
:::

## Usage of Monitoring Metric Objects

Different metric types provide different operations for updating metric values. Taking `Counter` from the example above, its interface is defined as:

```go
// Counter is a Metric that represents a single numerical value that can ever
// goes up.
type Counter interface {
	Metric
	CounterPerformer
}

// CounterPerformer performs operations for Counter metric.
type CounterPerformer interface {
	// Inc increments the counter by 1. Use Add to increment it by arbitrary
	// non-negative values.
	Inc(ctx context.Context, option ...Option)

	// Add adds the given value to the counter. It panics if the value is < 0.
	Add(ctx context.Context, increment float64, option ...Option)
}
```

As shown above, `Counter` provides `Inc` and `Add`. In addition, all metrics implement the `Metric` interface to expose basic metric metadata:

```go
// Metric models a single sample value with its metadata being exported.
type Metric interface {
	// Info returns the basic information of a Metric.
	Info() MetricInfo
}

// MetricInfo exports information of the Metric.
type MetricInfo interface {
	Key() string                // Key returns the unique string key of the metric.
	Name() string               // Name returns the name of the metric.
	Help() string               // Help returns the help description of the metric.
	Unit() string               // Unit returns the unit name of the metric.
	Type() MetricType           // Type returns the type of the metric.
	Attributes() Attributes     // Attributes returns the constant attribute slice of the metric.
	Instrument() InstrumentInfo // InstrumentInfo returns the instrument info of the metric.
}

// InstrumentInfo exports the instrument information of a metric.
type InstrumentInfo interface {
	Name() string    // Name returns the instrument name of the metric.
	Version() string // Version returns the instrument version of the metric.
}
```

## Data Reading of Monitoring Metrics

From the `OpenTelemetry` component relationships introduced in the previous chapter, collecting metrics requires a `MetricReader`. In this example, we use `ManualReader` provided by the official `OpenTelemetry` Go SDK to read metric data manually:

```go
reader := metric.NewManualReader()
```

Attach it to the `Provider` using `WithReader`:

```go
provider := otelmetric.MustProvider(otelmetric.WithReader(reader))
```

Then collect the current metric data via `Collect`:

```go
var (
	rm  = metricdata.ResourceMetrics{}
	err = reader.Collect(ctx, &rm)
)
if err != nil {
	g.Log().Fatal(ctx, err)
}
g.DumpJson(rm)
```

After execution, the terminal outputs:

```json
...
    "ScopeMetrics": [
        {
            "Scope": {
                "Name": "github.com/gogf/gf/example/metric/basic",
                "Version": "v1.0",
                "SchemaURL": ""
            },
            "Metrics": [
                {
                    "Name": "goframe.metric.demo.counter",
                    "Description": "This is a simple demo for Counter usage",
                    "Unit": "bytes",
                    "Data": {
                        "DataPoints": [
                            {
                                "Attributes": [],
                                "StartTime": "2024-03-25T10:13:19.326977+08:00",
                                "Time": "2024-03-25T10:13:19.327144+08:00",
                                "Value": 11
                            }
                        ],
                        "Temporality": "CumulativeTemporality",
                        "IsMonotonic": true
                    }
                }
            ]
        },
...
```

Some output fields are omitted for brevity. For detailed metric types, attribute injection, and production export/reporting setups, see the following chapters and [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export).
