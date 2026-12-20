---
title: "Metrics - Export and Reporting"
url: "https://goframe.org/en/docs/obs/metrics-export"
markdown_url: "https://goframe.org/en/docs/obs/metrics-export.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive guide to configuring the otelmetric Provider and exporting metrics in production with GoFrame v2.10.6. Covers all 5 otelmetric options (WithReader, WithView, WithResource, WithBuiltInMetrics, and WithExemplarFilter introduced in v2.9 for TraceID exemplar linking), two Prometheus Pull serving modes (StartPrometheusMetricsServer on a dedicated port and PrometheusHandler mounted on an existing ghttp.Server with automatic duplicate collector cleanup), plus OTLP gRPC/HTTP Push reporting on OpenTelemetry v1.45.0 and graceful ForceFlush/Shutdown practices."
keywords: ["GoFrame", "GoFrame framework", "service metrics", "otelmetric", "OpenTelemetry", "Prometheus", "PrometheusHandler", "StartPrometheusMetricsServer", "WithExemplarFilter", "Exemplar", "OTLP", "otlpmetricgrpc", "otlpmetrichttp", "PeriodicReader", "ForceFlush", "Shutdown", "metrics export", "metrics reporting"]
---

# Metrics - Export and Reporting

## Introduction

In [Metrics - Usage](https://goframe.org/en/docs/obs/metrics-example), we demonstrated reading metrics locally with `ManualReader`. In production deployments, you typically use `github.com/gogf/gf/contrib/metric/otelmetric/v2` either to expose an HTTP `/metrics` endpoint for `Prometheus` to scrape (**Pull mode**), or to push metrics periodically via `OTLP` to an `OpenTelemetry Collector` or managed observability backend (**Push mode**).

In `GoFrame v2.10.6`, `otelmetric` is built on `OpenTelemetry Go SDK v1.45.0` and `prometheus/client_golang v1.24.1`. Install it with:

```bash
go get -u github.com/gogf/gf/contrib/metric/otelmetric/v2
```

### Pull Mode vs. Push Mode

| Aspect | `Prometheus` Pull Mode | `OTLP` Push Mode |
| --- | --- | --- |
| Protocol & Packages | `exporters/prometheus` + `otelmetric.PrometheusHandler` | `otlpmetricgrpc` (`:4317`) / `otlpmetrichttp` (`:4318`) + `metric.NewPeriodicReader` |
| Data Flow | App exposes HTTP `/metrics`; Prometheus scrapes periodically | App pushes batched metrics on an interval to OpenTelemetry Collector / backend |
| Best Fit | Long-running HTTP / RPC services, Kubernetes `ServiceMonitor` | Short-lived jobs (CronJob / Serverless), NAT / private networks, unified OTLP pipelines |
| Graceful Shutdown | Call `provider.Shutdown(ctx)` to release resources | Call `ForceFlush` / `Shutdown` before exit to avoid dropping the final interval |

## Complete `otelmetric` Provider Configuration

`otelmetric` provides two constructors returning `gmetric.Provider`:

```go
// Creates a metrics provider and returns any initialization error.
func NewProvider(option ...Option) (gmetric.Provider, error)

// Creates a metrics provider and panics if any error occurs.
func MustProvider(option ...Option) gmetric.Provider
```

### All 5 `Option` Functions

| Option | Signature | Default Behavior | Description |
| --- | --- | --- | --- |
| `WithReader` | `WithReader(reader metric.Reader) Option` | None (no metrics exported) | Associates a `metric.Reader` (such as `prometheus.Exporter`, `metric.NewPeriodicReader`, or `metric.NewManualReader`) with the `MeterProvider`. Passing `nil` is safely ignored |
| `WithView` | `WithView(views ...metric.View) Option` | Built-in views and default view | Configures OpenTelemetry `metric.View` rules to customize stream aggregation, renaming, or attribute filtering |
| `WithResource` | `WithResource(res *resource.Resource) Option` | `resource.Default()` | Attaches service-level `Resource` metadata (`service.name`, `service.version`, `deployment.environment`, host/process info) to all exported metrics |
| `WithBuiltInMetrics` | `WithBuiltInMetrics() Option` | Disabled | Enables Go runtime built-in metrics via `go.opentelemetry.io/contrib/instrumentation/runtime` (with `1s` minimum `ReadMemStats` interval); see [Metrics - Built-in Metrics](https://goframe.org/en/docs/obs/metrics-builtin) |
| `WithExemplarFilter` | `WithExemplarFilter(filter exemplar.Filter) Option` | SDK default `exemplar.TraceBasedFilter` | **Added in v2.9**; configures the OpenTelemetry exemplar filter for linking metric data points to distributed trace `TraceID`s |

:::note
Regarding `WithView`: `otelmetric.NewProvider` appends built-in views for Go runtime metrics (`process.runtime.go.gc.pause_ns` and `runtime.uptime`) internally. For `Histogram` instruments created via `gmetric`, prefer configuring bucket boundaries directly through `gmetric.MetricOption{Buckets: ...}`.
:::

### `WithExemplarFilter`: Linking Metrics with Trace `TraceID`s

`Exemplars` are a key observability feature supported by OpenTelemetry and Prometheus 2.x/3.x. When a metric measurement (such as `Counter.Inc(ctx)` or `Counter.Add(ctx, ...)`) receives a `ctx` carrying a sampled distributed tracing `SpanContext`, the SDK automatically attaches the `TraceID` and `SpanID` to the metric sample—allowing one-click drill-down from Grafana charts straight to the corresponding trace.

`go.opentelemetry.io/otel/sdk/metric/exemplar` provides 3 built-in filters (or you may supply a custom `func(context.Context) bool`):

| Filter | Behavior | Recommended Scenario |
| --- | --- | --- |
| `exemplar.TraceBasedFilter` | **OpenTelemetry SDK default**; offers measurements only when `ctx` carries a sampled `SpanContext` (`IsSampled() == true`) | Production services using both metrics and distributed tracing |
| `exemplar.AlwaysOnFilter` | Offers every measurement to the exemplar reservoir | Debugging or full-sampling setups |
| `exemplar.AlwaysOffFilter` | Completely disables exemplar collection | Services without tracing, backends without exemplar support, or high-throughput workloads minimizing overhead |

OpenTelemetry SDK also recognizes the standard `OTEL_METRICS_EXEMPLAR_FILTER` environment variable (`trace_based`, `always_on`, or `always_off`). Passing `otelmetric.WithExemplarFilter(...)` explicitly in code takes precedence.

#### Full Provider Configuration Example

```go
package main

import (
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/prometheus"
	"go.opentelemetry.io/otel/sdk/metric/exemplar"
	"go.opentelemetry.io/otel/sdk/resource"
	semconv "go.opentelemetry.io/otel/semconv/v1.24.0"

	"github.com/gogf/gf/contrib/metric/otelmetric/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// 1. Create a Prometheus exporter (implements metric.Reader).
	exporter, err := prometheus.New(
		prometheus.WithoutCounterSuffixes(),
		prometheus.WithoutUnits(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 2. Build service Resource metadata.
	res, err := resource.New(
		ctx,
		resource.WithFromEnv(),
		resource.WithHost(),
		resource.WithProcess(),
		resource.WithAttributes(
			semconv.ServiceNameKey.String("order-service"),
			semconv.ServiceVersionKey.String("v1.0.0"),
			attribute.String("deployment.environment", "prod"),
		),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 3. Create Provider with all commonly used options.
	// - Use exemplar.TraceBasedFilter (default) to link metrics with sampled TraceIDs.
	// - Use exemplar.AlwaysOffFilter to disable exemplars entirely.
	provider, err := otelmetric.NewProvider(
		otelmetric.WithReader(exporter),
		otelmetric.WithResource(res),
		otelmetric.WithBuiltInMetrics(),
		otelmetric.WithExemplarFilter(exemplar.TraceBasedFilter),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	provider.SetAsGlobal()
	defer func() {
		if shutdownErr := provider.Shutdown(ctx); shutdownErr != nil {
			g.Log().Error(ctx, shutdownErr)
		}
	}()

	// Start a dedicated Prometheus metrics server.
	otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
}
```

## Two Production Ways to Expose Prometheus Pull Metrics

For Prometheus scraping, `otelmetric` provides two ready-to-use HTTP exposure patterns.

### Approach 1: Dedicated Port via `StartPrometheusMetricsServer`

```go
func StartPrometheusMetricsServer(port int, path string)
```

This helper obtains the default `g.Server()` instance, binds `path` to `otelmetric.PrometheusHandler`, configures `port`, and blocks on `s.Run()`. It is well suited for:

- Background workers, queue consumers, and gRPC microservices without an existing HTTP server;
- Isolating the metrics scrape port (e.g., `:9090/metrics`) from public traffic so only internal scrapers or Kubernetes `ServiceMonitor` can reach it.

:::tip
Because `StartPrometheusMetricsServer` uses the default unnamed `g.Server()` instance and blocks the calling goroutine, if your process also serves business HTTP routes, either give your business server a distinct name (e.g., `g.Server("api")`) and run it in a separate goroutine, or use Approach 2 below to share the server.
:::

```go
package main

import (
	"go.opentelemetry.io/otel/exporters/prometheus"

	"github.com/gogf/gf/contrib/metric/otelmetric/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	exporter, err := prometheus.New()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	provider := otelmetric.MustProvider(
		otelmetric.WithReader(exporter),
		otelmetric.WithBuiltInMetrics(),
	)
	provider.SetAsGlobal()
	defer provider.Shutdown(ctx)

	// Run business HTTP server on a named instance to avoid conflicting with the default g.Server().
	apiServer := g.Server("api")
	apiServer.SetPort(8080)
	apiServer.BindHandler("/ping", func(r *ghttp.Request) {
		r.Response.Write("pong")
	})
	go apiServer.Run()

	// Expose /metrics on an isolated internal port 9090.
	otelmetric.StartPrometheusMetricsServer(9090, "/metrics")
}
```

### Approach 2: Share an Existing `ghttp.Server` via `PrometheusHandler`

```go
func PrometheusHandler(r *ghttp.Request)
```

If your application already runs a `ghttp.Server`, bind `otelmetric.PrometheusHandler` directly onto a route:

```go
package main

import (
	"go.opentelemetry.io/otel/exporters/prometheus"
	"go.opentelemetry.io/otel/sdk/metric/exemplar"

	"github.com/gogf/gf/contrib/metric/otelmetric/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gmetric"
)

var (
	meter = gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
		Instrument:        "demo/order-api",
		InstrumentVersion: "v1.0.0",
	})
	orderCounter = meter.MustCounter(
		"demo.order.created.total",
		gmetric.MetricOption{
			Help: "Total number of created orders",
			Unit: "{order}",
		},
	)
)

func main() {
	ctx := gctx.New()

	exporter, err := prometheus.New(
		prometheus.WithoutCounterSuffixes(),
		prometheus.WithoutUnits(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	provider := otelmetric.MustProvider(
		otelmetric.WithReader(exporter),
		otelmetric.WithBuiltInMetrics(),
		otelmetric.WithExemplarFilter(exemplar.AlwaysOffFilter),
	)
	provider.SetAsGlobal()
	defer provider.Shutdown(ctx)

	s := g.Server()
	s.SetPort(8000)
	s.BindHandler("/order", func(r *ghttp.Request) {
		orderCounter.Inc(r.Context())
		r.Response.Write("order created")
	})
	// Mount Prometheus metrics endpoint on the existing business HTTP server.
	s.BindHandler("/metrics", otelmetric.PrometheusHandler)
	s.Run()
}
```

#### Automatic Duplicate Collector Unregistration

By default, `prometheus/client_golang` registers `GoCollector` and `ProcessCollector` onto `prometheus.DefaultRegisterer`. Serving `promhttp.Handler()` directly causes these collectors to duplicate the OpenTelemetry Go runtime metrics enabled by `otelmetric.WithBuiltInMetrics()`.

Before invoking `promhttp.HandlerFor(prometheus.DefaultGatherer, promhttp.HandlerOpts{})`, `otelmetric.PrometheusHandler` automatically unregisters both default collectors so exported metrics remain clean and duplicate-free:

```go
prometheus.Unregister(collectors.NewProcessCollector(collectors.ProcessCollectorOpts{}))
prometheus.Unregister(collectors.NewGoCollector())
```

:::warning
If your business `ghttp.Server` port is internet-facing, restrict external access to `/metrics` at the ingress/gateway layer (e.g., Nginx or Kubernetes Ingress) or protect the route with an internal IP allowlist or BasicAuth middleware so runtime internals are never exposed publicly.
:::

## OTLP Push Reporting (OpenTelemetry `v1.45.0`)

When integrating with `OpenTelemetry Collector`, Grafana Mimir, or cloud-managed OTLP backends, pair the official OTLP metric exporter with `metric.NewPeriodicReader` and pass it to `otelmetric.WithReader`.

### Installing OTLP Metric Exporters

Install the gRPC or HTTP exporter matching the OpenTelemetry `v1.45.0` version used by `GoFrame v2.10.6`:

```bash
# OTLP gRPC metric exporter
go get go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetricgrpc@v1.45.0

# OTLP HTTP metric exporter
go get go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp@v1.45.0
```

### Common `metric.NewPeriodicReader` Options

| Option | Default | Environment Variable | Description |
| --- | --- | --- | --- |
| `metric.WithInterval(d time.Duration)` | `60 * time.Second` | `OTEL_METRIC_EXPORT_INTERVAL` | Interval between consecutive periodic exports |
| `metric.WithTimeout(d time.Duration)` | `30 * time.Second` | `OTEL_METRIC_EXPORT_TIMEOUT` | Maximum duration for each collect-and-export cycle (also used as fallback timeout for `ForceFlush` / `Shutdown` when `ctx` has no deadline) |

### OTLP gRPC Push Example (`:4317`)

```go
package main

import (
	"context"
	"time"

	"go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetricgrpc"
	"go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/resource"
	semconv "go.opentelemetry.io/otel/semconv/v1.24.0"

	"github.com/gogf/gf/contrib/metric/otelmetric/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gmetric"
)

func main() {
	ctx := gctx.New()

	// 1. Create OTLP gRPC metric exporter (remove WithInsecure and configure TLS in production).
	exporter, err := otlpmetricgrpc.New(
		ctx,
		otlpmetricgrpc.WithEndpoint("127.0.0.1:4317"),
		otlpmetricgrpc.WithInsecure(),
		otlpmetricgrpc.WithHeaders(map[string]string{
			"Authentication": "your-otlp-token",
		}),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 2. Wrap the exporter in a PeriodicReader with custom interval and timeout.
	reader := metric.NewPeriodicReader(
		exporter,
		metric.WithInterval(15*time.Second),
		metric.WithTimeout(10*time.Second),
	)

	res, err := resource.New(
		ctx,
		resource.WithFromEnv(),
		resource.WithAttributes(
			semconv.ServiceNameKey.String("payment-worker"),
		),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 3. Initialize otelmetric Provider and register it globally.
	provider, err := otelmetric.NewProvider(
		otelmetric.WithReader(reader),
		otelmetric.WithResource(res),
		otelmetric.WithBuiltInMetrics(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	provider.SetAsGlobal()

	// 4. Graceful shutdown with bounded timeout.
	defer func() {
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := provider.Shutdown(shutdownCtx); err != nil {
			g.Log().Errorf(shutdownCtx, "shutdown metric provider failed: %+v", err)
		}
	}()

	// Record business metrics.
	meter := gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
		Instrument:        "demo/payment-worker",
		InstrumentVersion: "v1.0.0",
	})
	jobCounter := meter.MustCounter("demo.payment.jobs.total", gmetric.MetricOption{
		Help: "Total processed payment jobs",
	})
	jobCounter.Inc(ctx)
}
```

### OTLP HTTP Push Example (`:4318`)

```go
package main

import (
	"context"
	"time"

	"go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp"
	"go.opentelemetry.io/otel/sdk/metric"

	"github.com/gogf/gf/contrib/metric/otelmetric/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// 1. Create OTLP HTTP metric exporter (default path is /v1/metrics).
	exporter, err := otlpmetrichttp.New(
		ctx,
		otlpmetrichttp.WithEndpoint("127.0.0.1:4318"),
		otlpmetrichttp.WithURLPath("/v1/metrics"),
		otlpmetrichttp.WithInsecure(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 2. Attach PeriodicReader to otelmetric Provider.
	reader := metric.NewPeriodicReader(
		exporter,
		metric.WithInterval(15*time.Second),
	)
	provider, err := otelmetric.NewProvider(
		otelmetric.WithReader(reader),
		otelmetric.WithBuiltInMetrics(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	provider.SetAsGlobal()

	defer func() {
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := provider.Shutdown(shutdownCtx); err != nil {
			g.Log().Errorf(shutdownCtx, "shutdown metric provider failed: %+v", err)
		}
	}()
}
```

## Global Registration and Graceful Shutdown

The `gmetric.Provider` interface exposes the core lifecycle operations:

- **`provider.SetAsGlobal()`**: Calls both `gmetric.SetGlobalProvider(provider)` and `otel.SetMeterProvider(provider)`, ensuring that all runtime `gmetric` instruments as well as third-party OpenTelemetry instrumentation share the same reporting pipeline.
- **`provider.ForceFlush(ctx context.Context) error`**: Immediately flushes all pending buffered metrics while respecting `ctx` deadlines and cancellations. Especially useful at batch-job checkpoints or before short-lived CLI processes terminate.
- **`provider.Shutdown(ctx context.Context) error`**: Flushes remaining metrics and releases background reader goroutines and network connections. Call `Shutdown` once during process termination with a bounded `context.WithTimeout` (e.g., `5s`) so an unreachable backend cannot block shutdown indefinitely.

```go
// Recommended flush-and-shutdown pattern for short-lived batch jobs.
func finishBatchJob(ctx context.Context, provider gmetric.Provider) {
	flushCtx, cancelFlush := context.WithTimeout(ctx, 3*time.Second)
	defer cancelFlush()
	if err := provider.ForceFlush(flushCtx); err != nil {
		g.Log().Warningf(flushCtx, "force flush metrics failed: %+v", err)
	}

	shutdownCtx, cancelShutdown := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancelShutdown()
	if err := provider.Shutdown(shutdownCtx); err != nil {
		g.Log().Errorf(shutdownCtx, "shutdown metric provider failed: %+v", err)
	}
}
```
