---
title: "Metrics - Attributes"
url: "https://goframe.org/en/docs/obs/metrics-attributes"
markdown_url: "https://goframe.org/en/docs/obs/metrics-attributes.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to using metric attributes (labels) in GoFrame v2.10.6 with gmetric. Explains constant attributes, variable (dynamic) attributes, and global attributes (including exact Instrument matching, InstrumentPattern regex batch matching, and empty-option global defaults), and introduces helper APIs such as gmetric.CommonAttributes, gmetric.GetGlobalAttributes, and gmetric.AttributeMap (Sets, Pick, PickEx)."
keywords: ["GoFrame", "GoFrame Framework", "Monitoring Alerts", "Metric Attributes", "Constant Attributes", "Variable Attributes", "Global Attributes", "SetGlobalAttributes", "GetGlobalAttributes", "InstrumentPattern", "CommonAttributes", "AttributeMap", "Pick", "PickEx", "OpenTelemetry", "Prometheus", "gmetric"]
---

# Metrics - Attributes

Metric attributes are used for filtering, aggregation, and statistical slicing across dimensions. GoFrame's monitoring component supports three attribute injection methods: **constant attributes**, **variable attributes**, and **global attributes**.

:::tip
In `OpenTelemetry`, they are called metric attributes (`attributes`), whereas in `Prometheus`, they are called metric labels (`labels`). Both refer to the same concept.
:::

## Constant Attributes

**Constant attributes** are a fixed set of key-value pairs bound either to a `Meter` or directly to a `Metric` object. Attributes bound to a `Meter` are inherited by all metrics created under that `Meter`, while attributes bound to a single metric apply only to that metric. Example:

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

const (
	instrument        = "github.com/gogf/gf/example/metric/basic"
	instrumentVersion = "v1.0"
)

var (
	meter = gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
		Instrument:        instrument,
		InstrumentVersion: instrumentVersion,
		Attributes: gmetric.Attributes{
			gmetric.NewAttribute("meter_const_attr_1", 1),
		},
	})
	counter = meter.MustCounter(
		"goframe.metric.demo.counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for Counter usage",
			Unit: "bytes",
			Attributes: gmetric.Attributes{
				gmetric.NewAttribute("metric_const_attr_1", 1),
			},
		},
	)
	observableCounter = meter.MustObservableCounter(
		"goframe.metric.demo.observable_counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for ObservableCounter usage",
			Unit: "%",
			Attributes: gmetric.Attributes{
				gmetric.NewAttribute("metric_const_attr_2", 2),
			},
		},
	)
)

func main() {
	var ctx = gctx.New()
	// Callback for observable metrics.
	meter.MustRegisterCallback(func(ctx context.Context, obs gmetric.Observer) error {
		obs.Observe(observableCounter, 10)
		return nil
	}, observableCounter)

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

As shown above, constant attributes are configured via the `Attributes` field of `MeterOption` or `MetricOption`.

Once executed, visit [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) to inspect the output. The constant attribute bound to the `Meter` appears on both metrics, while each metric's own constant attribute appears only on that metric.

![](https://goframe.org/markdown/7604946c482b5592bf13db15e99486f5.png)

## Variable Attributes

**Variable attributes** are key-value pairs passed dynamically at runtime when recording observations, allowing the same metric to capture different dimensions across execution paths.

Example:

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

const (
	instrument        = "github.com/gogf/gf/example/metric/basic"
	instrumentVersion = "v1.0"
)

var (
	meter = gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
		Instrument:        instrument,
		InstrumentVersion: instrumentVersion,
		Attributes: gmetric.Attributes{
			gmetric.NewAttribute("meter_const_attr_1", 1),
		},
	})
	counter = meter.MustCounter(
		"goframe.metric.demo.counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for Counter usage",
			Unit: "bytes",
			Attributes: gmetric.Attributes{
				gmetric.NewAttribute("metric_const_attr_1", 1),
			},
		},
	)
	observableCounter = meter.MustObservableCounter(
		"goframe.metric.demo.observable_counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for ObservableCounter usage",
			Unit: "%",
			Attributes: gmetric.Attributes{
				gmetric.NewAttribute("metric_const_attr_2", 2),
			},
		},
	)
)

func main() {
	var ctx = gctx.New()
	// Callback for observable metrics.
	meter.MustRegisterCallback(func(ctx context.Context, obs gmetric.Observer) error {
		obs.Observe(observableCounter, 10, gmetric.Option{
			Attributes: gmetric.Attributes{
				gmetric.NewAttribute("dynamic_attr_1", 1),
			},
		})
		return nil
	}, observableCounter)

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
	)
	provider.SetAsGlobal()
	defer provider.Shutdown(ctx)

	// Counter.
	counter.Inc(ctx, gmetric.Option{
		Attributes: gmetric.Attributes{
			gmetric.NewAttribute("dynamic_attr_2", 2),
		},
	})
	counter.Add(ctx, 10, gmetric.Option{
		Attributes: gmetric.Attributes{
			gmetric.NewAttribute("dynamic_attr_3", 3),
		},
	})

	// HTTP Server for metrics exporting.
	otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
}
```

At runtime, variable attributes are passed via `gmetric.Option{Attributes: ...}`, allowing flexible labeling per call.

Visit [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) to view the results:

![](https://goframe.org/markdown/17cd106aa40f6ca397486301bdaf16cd.png)

## Global Attributes

**Global attributes** provide a flexible way to automatically inject attributes across metrics based on `Instrument` metadata, regular expression matching via `InstrumentPattern`, or an empty option applying globally by default.

The configuration structs are defined as follows:

```go
// SetGlobalAttributesOption binds the global attributes to certain instrument.
type SetGlobalAttributesOption struct {
	// Instrument specifies the instrument name.
	Instrument string

	// InstrumentVersion specifies the instrument version.
	InstrumentVersion string

	// InstrumentPattern specifies instrument by regular expression on Instrument name.
	// Example:
	// 1. given `.+` will match all instruments.
	// 2. given `github.com/gogf/gf.+` will match all goframe instruments.
	InstrumentPattern string
}

// GetGlobalAttributesOption binds the global attributes to certain instrument.
type GetGlobalAttributesOption struct {
	Instrument        string // Instrument specifies the instrument name.
	InstrumentVersion string // Instrument specifies the instrument version.
}
```

### Basic Example (Exact `Instrument` Matching)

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

const (
	instrument        = "github.com/gogf/gf/example/metric/basic"
	instrumentVersion = "v1.0"
)

var (
	meter = gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
		Instrument:        instrument,
		InstrumentVersion: instrumentVersion,
		Attributes: gmetric.Attributes{
			gmetric.NewAttribute("meter_const_attr_1", 1),
		},
	})
	counter = meter.MustCounter(
		"goframe.metric.demo.counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for Counter usage",
			Unit: "bytes",
			Attributes: gmetric.Attributes{
				gmetric.NewAttribute("metric_const_attr_1", 1),
			},
		},
	)
	observableCounter = meter.MustObservableCounter(
		"goframe.metric.demo.observable_counter",
		gmetric.MetricOption{
			Help: "This is a simple demo for ObservableCounter usage",
			Unit: "%",
			Attributes: gmetric.Attributes{
				gmetric.NewAttribute("metric_const_attr_2", 2),
			},
		},
	)
)

func main() {
	var ctx = gctx.New()

	gmetric.SetGlobalAttributes(gmetric.Attributes{
		gmetric.NewAttribute("global_attr_1", 1),
	}, gmetric.SetGlobalAttributesOption{
		Instrument:        instrument,
		InstrumentVersion: instrumentVersion,
		InstrumentPattern: "",
	})

	// Callback for observable metrics.
	meter.MustRegisterCallback(func(ctx context.Context, obs gmetric.Observer) error {
		obs.Observe(observableCounter, 10, gmetric.Option{
			Attributes: gmetric.Attributes{
				gmetric.NewAttribute("dynamic_attr_1", 1),
			},
		})
		return nil
	}, observableCounter)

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
	)
	provider.SetAsGlobal()
	defer provider.Shutdown(ctx)

	// Counter.
	counter.Inc(ctx, gmetric.Option{
		Attributes: gmetric.Attributes{
			gmetric.NewAttribute("dynamic_attr_2", 2),
		},
	})
	counter.Add(ctx, 10, gmetric.Option{
		Attributes: gmetric.Attributes{
			gmetric.NewAttribute("dynamic_attr_3", 3),
		},
	})

	// HTTP Server for metrics exporting.
	otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
}
```

Use `gmetric.SetGlobalAttributes` with `gmetric.SetGlobalAttributesOption` to scope which metrics receive the global attributes.

After execution, visit [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) to verify that the global attributes are automatically attached:

![](https://goframe.org/markdown/dfc79773cb999c35208fe27c98e1ab48.png)

### Regex Matching (`InstrumentPattern`) and Global Defaults

In real applications, two additional patterns are commonly used:

1. **Batch-matching built-in framework metrics via `InstrumentPattern`**: For example, use `"github.com/gogf/gf.+"` together with `InstrumentVersion: gf.VERSION` to attach application labels to both built-in `HTTP Server` (`github.com/gogf/gf/v2/net/ghttp.Server`) and `HTTP Client` (`github.com/gogf/gf/v2/net/gclient.Client`) metrics at once:

```go
package main

import (
	"github.com/gogf/gf/v2"
	"github.com/gogf/gf/v2/os/gmetric"
)

func initGlobalMetricAttributes() {
	// 1. Batch-match all GoFrame built-in component metrics via InstrumentPattern.
	gmetric.SetGlobalAttributes(gmetric.Attributes{
		gmetric.NewAttribute("app", "order-service"),
		gmetric.NewAttribute("env", "prod"),
	}, gmetric.SetGlobalAttributesOption{
		InstrumentPattern: `github.com/gogf/gf.+`,
		InstrumentVersion: gf.VERSION,
	})

	// 2. Empty SetGlobalAttributesOption{} applies globally across all metrics.
	gmetric.SetGlobalAttributes(gmetric.Attributes{
		gmetric.NewAttribute("region", "cn-hangzhou"),
	}, gmetric.SetGlobalAttributesOption{})
}
```

2. **Querying registered global attributes**: Use `gmetric.GetGlobalAttributes(option gmetric.GetGlobalAttributesOption) gmetric.Attributes` to inspect active global attributes:

```go
// Query attributes registered with empty SetGlobalAttributesOption{}.
defaultGlobalAttrs := gmetric.GetGlobalAttributes(gmetric.GetGlobalAttributesOption{})

// Query attributes matching a specific instrument and version.
httpServerAttrs := gmetric.GetGlobalAttributes(gmetric.GetGlobalAttributesOption{
	Instrument:        "github.com/gogf/gf/v2/net/ghttp.Server",
	InstrumentVersion: gf.VERSION,
})
```

:::note
1. **Version matching rule**: Internally, `gmetric.GetGlobalAttributes` compares `InstrumentVersion` strictly—even when `InstrumentPattern` is used to regex-match the instrument name, `InstrumentVersion` must match the target `Meter`'s version (for GoFrame built-in HTTP components, pass `gf.VERSION`).
2. **Precedence**: In `otelmetric`, if a metric matches both an instrument-specific rule (exact or regex) and an empty `SetGlobalAttributesOption{}` rule, the instrument-specific attributes take precedence. For service-wide metadata attached to every exported metric (such as `service.name` and `deployment.environment`), prefer configuring `otelmetric.WithResource` when creating the `Provider`; see [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export).
:::

## Attribute Helper APIs

`os/gmetric` provides two convenient helper APIs for building standard environment attributes and selectively picking dynamic attributes.

### `gmetric.CommonAttributes()`

`gmetric.CommonAttributes()` automatically collects the host name and executable path of the current process and returns them as `gmetric.Attributes`:

| **Attribute Key** | **Source** | **Description** |
| --- | --- | --- |
| `os.host.name` | `os.Hostname()` | Current machine hostname |
| `process.path` | `gfile.SelfPath()` | Full file path of the running binary |

You can pass it directly to `SetGlobalAttributes` or `MeterOption.Attributes`:

```go
gmetric.SetGlobalAttributes(
	gmetric.CommonAttributes(),
	gmetric.SetGlobalAttributesOption{},
)
```

### `gmetric.AttributeMap`

Within a single request or job, multiple metrics often share a common pool of candidate labels, while cardinality-sensitive metrics (such as `Histogram`) should attach only a small subset. `gmetric.AttributeMap` (underlying type `map[string]any`) provides convenient assembly and filtering methods:

- `Sets(attrMap map[string]any)`: merges a `map[string]any` into the current `AttributeMap`.
- `Pick(keys ...string) gmetric.Attributes`: extracts only the specified `keys` that exist in the map as `gmetric.Attributes`.
- `PickEx(keys ...string) gmetric.Attributes`: extracts all entries except the specified `keys` as `gmetric.Attributes`.

Example:

```go
package main

import (
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gmetric"
)

func recordOrderMetrics(method, status, channel, region string, costMs float64, counter gmetric.Counter, hist gmetric.Histogram) {
	ctx := gctx.New()

	attrMap := make(gmetric.AttributeMap)
	attrMap.Sets(map[string]any{
		"http.method": method,
		"status":      status,
		"channel":     channel,
		"region":      region,
	})

	// Pick only low-cardinality keys for Histogram to avoid bucket explosion.
	hist.Record(costMs, gmetric.Option{
		Attributes: attrMap.Pick("http.method", "status"),
	})

	// Exclude specific keys with PickEx when recording Counter.
	counter.Inc(ctx, gmetric.Option{
		Attributes: attrMap.PickEx("region"),
	})
}
```

For the list of `Instrument` names used by GoFrame built-in components, see [Metrics - Component Metrics](https://goframe.org/en/docs/obs/metrics-components).
