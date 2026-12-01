---
title: "Metrics - Asynchronous Metrics"
url: "https://goframe.org/en/docs/obs/metrics-async"
markdown_url: "https://goframe.org/en/docs/obs/metrics-async.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务监控告警"
published: "2024-11-24"
updated: "2024-11-24"
description: "Using asynchronous monitoring metrics in the GoFrame framework, this document details the usage of three types of asynchronous metrics: ObservableCounter, ObservableUpDownCounter, and ObservableGauge. It explains how to define Callback functions to manage metric value changes and uses Prometheus to export metric data."
keywords: ["GoFrame", "GoFrame Framework", "Asynchronous Metrics", "Monitoring Alerts", "ObservableCounter", "ObservableUpDownCounter", "ObservableGauge", "Callback Function", "Prometheus Export", "OpenTelemetry"]
---

# Metrics - Asynchronous Metrics

## Introduction

**Asynchronous** monitoring metrics execute the metric calculation logic only when `metrics reader` starts using that metric. Asynchronous metrics require a callback function, which is used to generate metric values and is triggered only when the `metrics reader` reads the metric. For example, metrics for machine CPU, memory, and disk usage, if not pulled or used by the target end, calculating metric values in advance is meaningless and wasteful of computational resources, making them suitable to manage as asynchronous metrics.

The asynchronous metrics provided by `gmetric` include: `ObservableCounter, ObservableUpDownCounter, OvservableGauge`. Asynchronous metric types are named starting with `Observable`, and operations for the three asynchronous metrics are quite similar, differing only in usage across different business scenarios.

Let's demonstrate the basic usage of asynchronous metrics with a simple example.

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

Asynchronous metrics require the definition of a `Callback` function to manage metric value changes, and this `Callback` function will only execute upon request or use of the metric. The `Observe` function is used within the `Callback` function to update the metric's value, producing different results for different types of asynchronous metrics.

- For `ObservableCounter/ObservableUpDownCounter` metric types, using the `Observe` function will increment or decrement the existing metric value.
- For `ObservableGauge` metric types, using the `Observe` function will update the metric to the value given by `Observe`.

## Metric Callback

In addition to updating the value of asynchronous metrics using `Meter Callback`, you can also specify the `Callback` function by using `MetricOption` when creating metrics. For example:

```
observableCounter = meter.MustObservableCounter(
    "goframe.metric.demo.observable_counter",
    gmetric.MetricOption{
        Help: "This is a simple demo for ObservableCounter usage",
        Unit: "%",
        Callback: func(ctx context.Context, obs gmetric.MetricObserver) error {
            obs.Observe(10)
            return nil
        },
    },
)
```

## Prometheus Exporter

Expose metrics using the `Prometheus` protocol through the following route:

```
otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
```

After execution, visit [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) to view exposed metrics:

![](https://goframe.org/markdown/5e79d0fe7ae3773ee055a5d600abe7dd.png)

Here we only focus on the metrics from this example; other automatically exposed metrics will be introduced in subsequent sections.
