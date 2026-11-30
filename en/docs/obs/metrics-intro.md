---
title: "Metrics - Intro"
url: "https://goframe.org/en/docs/obs/metrics-intro"
markdown_url: "https://goframe.org/en/docs/obs/metrics-intro.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2024-11-24"
description: "The fundamentals of monitoring alerts in the GoFrame framework, focusing on OpenTelemetry's design specifications and components related to monitoring and alerting. Covers the relationships and data flow among components like Meter Provider, Meter, and Instrument. The article also explains how the framework achieves observability through the gmetric component by adopting an abstract decoupling design, supporting various types of synchronous and asynchronous metrics, aiding developers in handling and extending monitoring functionalities flexibly."
keywords: ["GoFrame", "GoFrame Framework", "Monitoring Alerts", "OpenTelemetry", "Metric Types", "Plugin Interface", "Metrics Standard", "Abstract Decoupling Design", "Synchronous Metrics", "Asynchronous Metrics"]
---

# Metrics - Intro

Before introducing the framework's monitoring alerts, we cannot avoid introducing industry standard observability and the design and specifications of `OpenTelemetry` concerning monitoring alerts. `OpenTelemetry` has a lot of content on this front, and we will highlight some key points.

## OpenTelemetry

### Related Components

Let's look at a diagram showing the relationships between `OpenTelemetry` components. In the implementation of the `OpenTelemetry Metrics` standard, the following components are primarily included.

![](https://goframe.org/markdown/f7c048b9050aa8d6c17f85e1dc1c0540.png)

In the implementation of standardized documentation, each component is typically designed using interfaces to enhance scalability:

#### Meter Provider

Used for interfacing with global management of `Meter` creation, akin to a global monitoring metrics management factory.

#### Meter

Used for interfacing with the creation and management of global `Instruments`. Different `Meters` can be regarded as different program components. For example, various components in a framework can be seen as different `Meters`, like `gclient` and `ghttp` being two different `Meters`.

#### Instrument

Used to manage the various types of metrics under different components, such as `http.server.request.duration`, `http.server.request.body_size`, etc., under `ghttp`.

#### Measurements

The specific `DataPoint` metrics data reported for metrics, consisting of a series of numerical items.

#### View

Implements operations like calculation, aggregation, filtering, and modification on `Measurements`. Since metrics are usually **numerical types**, the default `View` is typically used.

#### Metric Reader

Used for implementing data flow readings of metrics and defining specific metric data structures internally. The `OpenTelemetry` community provides various flexible `Reader` implementations, such as `PeridRader`, `ManualReader`, etc.

#### Metric Exporter

The `Exporter` is used to expose local metrics to corresponding third-party vendors and define whether data transfer is `push` or `pull`. `Exporter` leverages `Reader`, and while there are only several ways for `Reader`, `Exporter` varies by vendor, with many available, such as `prometheus`, `zipkin`, etc.

The data flow of multiple `DataPoints` for one `Instrument` is shown below:

![](https://goframe.org/markdown/5d476c4969a41f996ac8c39a6d841f81.png)

### Related Types

The `OpenTelemetry` community implementation aims to meet various usage scenarios, hence the detailed granularity of type designs. It includes `int64` and `float64` data types and encompasses both **synchronous** and **asynchronous** metric types.

#### Synchronous Types

**Synchronous types** are used for promptly exposing monitoring metrics. Regardless of whether the `metrics reader` employs the metric, the calculation results are completed and ready for reading. For example, HTTP request total count and request size must be recorded in the monitoring metrics during the request execution flow, making them suitable for management as synchronous metrics.

| **Type** | **Description** | **Example** |
| --- | --- | --- |
| `Int64Counter` | `int64` metrics that only increase. | Total request count, total request byte size |
| `Int64UpDownCounter` | `int64` metrics that can increase or decrease. | Current active requests, execution queue size |
| `Float64Counter` | `float64` metrics that only increase. | Total request count, total request byte size |
| `Float64UpDownCounter` | `float64` metrics that can increase or decrease. | Total request count, total request byte size |
| `Int64Histogram` | `int64` metrics that can be grouped. | Request execution time `p99` |
| `Float64Histogram` | `float64` metrics that can be grouped. | Request execution time `p99` |

#### Asynchronous Types

Monitoring metrics of **asynchronous types** execute metric calculation logic only when the `metrics reader` begins using the metric. Asynchronous-type metrics require a callback function that generates metric values, triggering only when the `metrics reader` reads the metric. For examples like machine CPU, memory, and disk usage metrics, if there's no pulling or use by the target end, pre-calculating metric values is meaningless and wastes computing resources, making them suitable for management as asynchronous metrics.

| **Type** | **Description** | **Example** |
| --- | --- | --- |
| `Int64ObservableCouter` | `int64` metrics that only increase. | CPU, memory, disk usage |
| `Int64ObservableUpDownCounter` | `int64` metrics that can increase or decrease. | CPU, memory, disk usage |
| `Float64ObservableCouter` | `float64` metrics that only increase. | CPU, memory, disk usage |
| `Float64ObservableUpDownCounter` | `float64` metrics that can increase or decrease. | Current active requests, execution queue size |
| `Int64ObservableGauge` | `int64` metrics that can increase or decrease. | CPU, memory, disk usage |
| `Float64ObservableGauge` | `float64` metrics that can dynamically increase or decrease. | CPU, memory, disk usage |

## Framework Monitoring Components

### Component Abstraction

The framework achieves monitoring capabilities through the `gmetric` component, with its internal component hierarchy design similar to `OpenTelemetry Metrics`:

![](https://goframe.org/markdown/a1f33528941fcf91e87b87aa8c0219cd.png)

The `gmetric` component employs an **abstract decoupling design**, partly because the framework aims to reduce external dependencies and partly to achieve automatic switching of monitoring capabilities. By default, the component uses an implementation object of `NoopPerform`, where monitoring capabilities are disabled; they automatically enable once a monitoring interface implementation is introduced.

![](https://goframe.org/markdown/99374a3d9b7e4805c5c7c0bd3fefb221.png)

### Metric Types

The metric types provided by the framework simplify by removing the `int64` numerical type in contrast to `OpenTelemetry`, using a unified `float64` numerical type. However, it is crucial for developers to **avoid designing values as decimals to prevent precision issues**. This is particularly vital in `Histogram` type `Buckets` design, where using decimals is not recommended.

#### Synchronous Types

| **Type** | **Description** | **Example** |
| --- | --- | --- |
| `Counter` | `float64` metrics that only increase. | Total request count, total request byte size |
| `UpDownCounter` | `float64` metrics that can increase or decrease. | Total request count, total request byte size |
| `Histogram` | `float64` metrics that can be grouped. | Request execution time `p99` |

#### Asynchronous Types

| **Type** | **Description** | **Example** |
| --- | --- | --- |
| `ObservableCounter` | `float64` metrics that only increase. | Total request count, total request byte size |
| `ObservableUpDownCounter` | `float64` metrics that can increase or decrease. | Total request count, total request byte size |
| `ObservableGauge` | `float64` metric that can dynamically increase or decrease. | CPU, memory, disk usage |

## Reference Materials

- [https://github.com/prometheus/client_golang](https://github.com/prometheus/client_golang%20"https://github.com/prometheus/client_golang")

- [https://github.com/open-telemetry/opentelemetry-go-contrib](https://github.com/open-telemetry/opentelemetry-go-contrib%20"https://github.com/open-telemetry/opentelemetry-go-contrib")

- [https://opentelemetry.io/docs/specs/otel/metrics/api/](https://opentelemetry.io/docs/specs/otel/metrics/api/%20"https://opentelemetry.io/docs/specs/otel/metrics/api/")

- [https://opentelemetry.io/docs/specs/otel/metrics/data-model](https://opentelemetry.io/docs/specs/otel/metrics/data-model%20"https://opentelemetry.io/docs/specs/otel/metrics/data-model")
