---
title: "Metrics - Intro"
url: "https://goframe.org/en/docs/obs/metrics-intro"
markdown_url: "https://goframe.org/en/docs/obs/metrics-intro.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2026-12-18"
description: "Introduction to monitoring and alerting fundamentals in the GoFrame framework. Covers OpenTelemetry Metrics specifications and core components (Meter Provider, Meter, Instrument, Measurements, View, Metric Reader, and Metric Exporter), compares synchronous metrics (Counter, UpDownCounter, Histogram) and asynchronous metrics (ObservableCounter, ObservableUpDownCounter, ObservableGauge), and explains how gmetric achieves zero-dependency abstraction with automatic enablement."
keywords: ["GoFrame", "GoFrame Framework", "Monitoring Alerts", "OpenTelemetry", "Metric Types", "Plugin Interface", "Metrics Standard", "Abstract Decoupling Design", "Synchronous Metrics", "Asynchronous Metrics", "gmetric", "otelmetric", "Prometheus", "OTLP", "MeterProvider", "NoopPerformer"]
---

# Metrics - Intro

Before diving into the framework's monitoring and alerting capabilities, it is helpful to understand the industry observability standard—specifically the design and specifications of `OpenTelemetry Metrics`. Here we highlight the key concepts.

## OpenTelemetry

### Related Components

The diagram below shows how the core `OpenTelemetry Metrics` components fit together:

![](https://goframe.org/markdown/f7c048b9050aa8d6c17f85e1dc1c0540.png)

In the standard implementation, each component is designed around interfaces to maximize extensibility:

#### Meter Provider

Manages the global creation of `Meter` instances, acting as the top-level factory for monitoring metrics.

#### Meter

Creates and manages `Instrument`s scoped to a logical program component. For example, different components in GoFrame such as `gclient` and `ghttp` each use their own `Meter`.

#### Instrument

Represents individual metrics under a component—for instance, `http.server.request.duration` and `http.server.request.body_size` under `ghttp`.

#### Measurements

The concrete `DataPoint` measurement samples recorded for an instrument as a stream of numerical values.

#### View

Performs aggregation, filtering, renaming, or modification on `Measurements`. Because metrics are typically **numerical**, the default `View` is sufficient for most cases.

#### Metric Reader

Reads the metric data stream and defines the collection trigger model. The `OpenTelemetry` SDK provides flexible `Reader` implementations such as `PeriodicReader` and `ManualReader`.

#### Metric Exporter

Exposes or reports local metrics to an observability backend, defining whether data transfer uses `push` or `pull` semantics. An `Exporter` works together with a `Reader`; while there are only a few `Reader` types, `Exporter` implementations vary widely by protocol and ecosystem—such as `Prometheus` (Pull mode) and `OTLP` (`gRPC` / `HTTP` Push mode).

The data flow of multiple `DataPoint`s for a single `Instrument` is shown below:

![](https://goframe.org/markdown/5d476c4969a41f996ac8c39a6d841f81.png)

### Related Types

To cover diverse use cases, the `OpenTelemetry` Go SDK provides fine-grained `int64` and `float64` variants across both **synchronous** and **asynchronous** metric types.

#### Synchronous Types

**Synchronous types** record measurements inline during execution. Whether or not a `Metric Reader` is currently reading them, the values are updated immediately and kept ready for export. For example, HTTP total request count and request size must be recorded during request handling, making them ideal for synchronous metrics.

| **Type** | **Description** | **Example** |
| --- | --- | --- |
| `Int64Counter` | `int64` monotonically increasing metric. | Total request count, total request byte size |
| `Int64UpDownCounter` | `int64` metric that can increase or decrease. | Current active requests, execution queue size |
| `Float64Counter` | `float64` monotonically increasing metric. | Total request count, total request byte size |
| `Float64UpDownCounter` | `float64` metric that can increase or decrease. | Current active requests, execution queue size |
| `Int64Histogram` | `int64` distribution/bucketed metric. | Request execution latency `p99` |
| `Float64Histogram` | `float64` distribution/bucketed metric. | Request execution latency `p99` |

#### Asynchronous Types

**Asynchronous types** run their calculation logic only when a `Metric Reader` collects metrics. They rely on a callback function that computes and reports metric values on demand. For example, host CPU, memory, and disk stats would waste resources if computed continuously when no collector is scraping them, making them ideal for asynchronous metrics.

| **Type** | **Description** | **Example** |
| --- | --- | --- |
| `Int64ObservableCounter` | `int64` monotonically increasing cumulative metric. | Cumulative CPU time, cumulative network bytes transferred |
| `Int64ObservableUpDownCounter` | `int64` cumulative metric that can increase or decrease. | Current active connections, memory queue size |
| `Float64ObservableCounter` | `float64` monotonically increasing cumulative metric. | Cumulative CPU time, cumulative network bytes transferred |
| `Float64ObservableUpDownCounter` | `float64` cumulative metric that can increase or decrease. | Current active requests, execution queue size |
| `Int64ObservableGauge` | `int64` instantaneous sampled metric. | Memory usage, disk usage |
| `Float64ObservableGauge` | `float64` dynamically changing instantaneous metric. | CPU utilization, memory usage percentage, temperature |

## Framework Monitoring Components

### Component Abstraction

GoFrame provides monitoring capabilities through the `gmetric` package, whose internal hierarchy closely mirrors `OpenTelemetry Metrics`:

![](https://goframe.org/markdown/a1f33528941fcf91e87b87aa8c0219cd.png)

The `gmetric` package uses an **abstract decoupling design** both to avoid heavy external dependencies in the core library and to support automatic enable/disable switching. By default, `gmetric` uses `NoopPerformer` with metrics disabled; once a concrete implementation (such as the community `otelmetric` package) is imported and its `Provider` is initialized, monitoring turns on automatically.

![](https://goframe.org/markdown/99374a3d9b7e4805c5c7c0bd3fefb221.png)

### Metric Types

Compared with the `OpenTelemetry` SDK, `gmetric` simplifies usage by removing separate `int64` types and standardizing on `float64`. However, developers should **avoid fractional values where possible to prevent floating-point precision issues**, especially when defining `Histogram` `Buckets`.

#### Synchronous Types

| **Type** | **Description** | **Example** |
| --- | --- | --- |
| `Counter` | `float64` monotonically increasing metric. | Total request count, total request byte size |
| `UpDownCounter` | `float64` metric that can increase or decrease. | Current active requests, execution queue size |
| `Histogram` | `float64` distribution/bucketed metric. | Request execution latency `p99` |

#### Asynchronous Types

| **Type** | **Description** | **Example** |
| --- | --- | --- |
| `ObservableCounter` | `float64` monotonically increasing cumulative metric. | Cumulative CPU time, cumulative network bytes transferred |
| `ObservableUpDownCounter` | `float64` cumulative metric that can increase or decrease. | Current active connections, task queue length |
| `ObservableGauge` | `float64` dynamically changing instantaneous metric. | CPU utilization, memory usage, disk usage |

:::tip
Next, see [Metrics - Usage](https://goframe.org/en/docs/obs/metrics-example) to get started quickly, or jump to [Metrics - Export and Reporting](https://goframe.org/en/docs/obs/metrics-export) for production `Prometheus` Pull serving and `OTLP` Push reporting configurations.
:::

## Reference Materials

- [https://github.com/prometheus/client_golang](https://github.com/prometheus/client_golang)
- [https://github.com/open-telemetry/opentelemetry-go-contrib](https://github.com/open-telemetry/opentelemetry-go-contrib)
- [https://opentelemetry.io/docs/specs/otel/metrics/api/](https://opentelemetry.io/docs/specs/otel/metrics/api/)
- [https://opentelemetry.io/docs/specs/otel/metrics/data-model/](https://opentelemetry.io/docs/specs/otel/metrics/data-model/)
