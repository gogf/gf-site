---
title: "Metrics"
url: "https://goframe.org/en/docs/components/os-gmetric"
markdown_url: "https://goframe.org/en/docs/components/os-gmetric.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2026-12-18"
updated: "2026-12-18"
description: "Overview and navigation bridge for the os/gmetric metrics abstraction component in GoFrame, covering Provider and Meter lifecycle management, synchronous metrics (Counter, UpDownCounter, Histogram), asynchronous observable metrics (ObservableCounter, ObservableUpDownCounter, ObservableGauge), CommonAttributes, and global attributes."
keywords: ["GoFrame", "GoFrame Framework", "gmetric", "Metrics", "Monitoring", "OpenTelemetry", "Prometheus", "Counter", "UpDownCounter", "Histogram", "ObservableCounter", "ObservableUpDownCounter", "ObservableGauge", "CommonAttributes", "Global Attributes", "Observability", "Alerting"]
---

# Metrics

## Introduction

The `gmetric` component (`github.com/gogf/gf/v2/os/gmetric`) is GoFrame's backend-agnostic metrics abstraction layer. Both application code and built-in framework components (`ghttp`, `gclient`, `gdb`, `gredis`, etc.) define and record metrics against `gmetric`'s unified interfaces, while the concrete telemetry `Provider` (such as `contrib/metric/otelmetric` for OpenTelemetry / Prometheus) is registered at application startup to export and report metrics automatically.

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gmetric](https://pkg.go.dev/github.com/gogf/gf/v2/os/gmetric)

For full integration guides, exporter setup, and alerting practices, please refer to the [Service Metrics](https://goframe.org/en/docs/obs/metrics) section.

## Core Capabilities and Interfaces

### Provider and Meter Management

- **`Provider` Interface**: Manages metric export lifecycle with `SetAsGlobal()`, `MeterPerformer(config MeterOption)`, `ForceFlush(ctx)`, and `Shutdown(ctx)`.
- **Global Helpers**: Register a global provider via `gmetric.SetGlobalProvider(provider)` and obtain component-scoped meters via `gmetric.GetGlobalProvider().Meter(option)` using `MeterOption{Instrument, InstrumentVersion, Attributes}`. Use `gmetric.IsEnabled()` to check whether a global provider is active and `gmetric.GetAllMetrics()` to inspect all registered metrics in the process.

### Synchronous Metric Interfaces

Synchronous metrics record measurements immediately during execution and are created on a `Meter` via `Counter`, `UpDownCounter`, and `Histogram` (and their `Must*` variants):

| Metric Interface | Type Constant | Core Methods | Typical Use Cases |
| --- | --- | --- | --- |
| `Counter` | `MetricTypeCounter` | `Inc(ctx, opt...)`, `Add(ctx, increment, opt...)` | Monotonically increasing counts (e.g., total requests, total errors) |
| `UpDownCounter` | `MetricTypeUpDownCounter` | `Inc(ctx, opt...)`, `Dec(ctx, opt...)`, `Add(ctx, increment, opt...)` | Non-monotonic counts (e.g., active connections, queue depth) |
| `Histogram` | `MetricTypeHistogram` | `Record(increment, opt...)`, `Buckets()` | Value distributions and percentiles (e.g., request latency, payload size) |

### Asynchronous (Observable) Metric Interfaces

Asynchronous metrics (implementing `ObservableMetric`) record measurements during collection cycles via callbacks configured through `MetricOption.Callback` or registered with `Meter.RegisterCallback` / `MustRegisterCallback`:

| Metric Interface | Type Constant | Observation Mechanism | Typical Use Cases |
| --- | --- | --- | --- |
| `ObservableCounter` | `MetricTypeObservableCounter` | `obs.Observe(...)` inside callback | Asynchronous cumulative sums (e.g., process CPU time, total GC runs) |
| `ObservableUpDownCounter` | `MetricTypeObservableUpDownCounter` | `obs.Observe(...)` inside callback | Asynchronous fluctuating totals (e.g., pool utilization, cache item count) |
| `ObservableGauge` | `MetricTypeObservableGauge` | `obs.Observe(...)` inside callback | Instantaneous readings (e.g., memory usage, temperature, goroutine count) |

### Common Attributes and Global Attributes

- **Attribute Construction**: Create attributes with `gmetric.NewAttribute(key, value)` and group them in `gmetric.Attributes`. Attributes can be attached statically via `MeterOption`/`MetricOption` or passed dynamically per measurement via `gmetric.Option{Attributes: ...}`.
- **Common Process Attributes**: `gmetric.CommonAttributes()` returns built-in environment attributes containing host name (`os.host.name`) and executable path (`process.path`).
- **Global Attributes**:
  - `gmetric.SetGlobalAttributes(attrs, SetGlobalAttributesOption)`: Attaches global attributes to specific or all instruments by exact `Instrument` / `InstrumentVersion` matching or regular expression matching via `InstrumentPattern` (for example, `.+` matches all instruments and `github.com/gogf/gf.+` matches all GoFrame components).
  - `gmetric.GetGlobalAttributes(GetGlobalAttributesOption)`: Retrieves the active global attributes matching a given instrument name and version.

## Related Documentation

- [Service Metrics](https://goframe.org/en/docs/obs/metrics)
- [Metrics - Intro](https://goframe.org/en/docs/obs/metrics-intro)
- [Metrics - Usage](https://goframe.org/en/docs/obs/metrics-example)
- [Metrics - Synchronous Metrics](https://goframe.org/en/docs/obs/metrics-sync)
- [Metrics - Asynchronous Metrics](https://goframe.org/en/docs/obs/metrics-async)
- [Metrics - Attributes](https://goframe.org/en/docs/obs/metrics-attributes)
- [Metrics - Built-in Metrics](https://goframe.org/en/docs/obs/metrics-builtin)
- [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export)
