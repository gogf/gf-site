---
title: "监控告警-同步指标"
url: "https://goframe.org/docs/obs/metrics-sync"
markdown_url: "https://goframe.org/docs/obs/metrics-sync.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame v2.10.6 框架中使用 gmetric 同步监控指标的开发实践，深入讲解 Counter、UpDownCounter（递增、递减与任意增减操作）以及 Histogram（直方图样本记录与分桶边界查询）三种同步指标类型的接口定义、适用场景与 Prometheus 指标类型映射关系，并结合完整示例对比通过 StartPrometheusMetricsServer 启动独立监控端口与通过 PrometheusHandler 复用现有业务 HTTP 服务路由暴露监控指标的两种生产方式。"
keywords: ["GoFrame", "GoFrame框架", "监控告警", "同步指标", "Counter", "UpDownCounter", "Histogram", "UpDownCounterPerformer", "HistogramPerformer", "Buckets", "Prometheus", "PrometheusHandler", "StartPrometheusMetricsServer", "OpenTelemetry", "gmetric", "性能监控"]
---

# 监控告警-同步指标

## 基本介绍

**同步类型**用于快速暴露监控指标，无论 `Metric Reader` 是否使用该监控指标，指标的计算结果均在业务执行过程中实时完成并待读取使用。例如，HTTP 的请求总数、请求大小、请求耗时等数值必须在请求执行流程中即时记录到对应的监控指标中，适合作为同步指标来管理。

`gmetric` 提供的同步类型指标包含：`Counter`、`UpDownCounter`、`Histogram`。

我们用一个简单的示例来演示同步指标的基本使用：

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

`Counter` 和 `UpDownCounter` 的用法相对直观，两者是为了更严谨和精细化地划分使用场景：

- **`Counter`**（只增不减）：仅支持 `Inc`（加 `1`）和 `Add`（增加任意非负数），对应经典的 `Prometheus` `Counter` 指标类型。接口定义已在 [监控告警-基本使用](https://goframe.org/docs/obs/metrics-example) 中列出。
- **`UpDownCounter`**（可增可减）：用于记录会随业务发生上升或下降的实时计数（例如当前活跃请求数、队列长度），对应经典的 `Prometheus` `Gauge` 指标类型。

`UpDownCounter` 的接口定义如下：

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

其中，`Inc` 表示加 `1`，`Dec` 表示减 `1`（在 `otelmetric` 实现中内部调用 `Add(ctx, -1, option...)`），`Add` 则可按需传入正数或负数完成任意幅度的增减。

## Histogram

`Histogram` 是一种直方图统计类型，通过该指标可以快速统计出指标的 `p95`、`p99` 等百分位分布结果，常用于接口耗时、响应延迟、数据包大小等指标。需要注意的是，`Histogram` 指标在分桶存储上相对占用内存和空间，切勿为其添加基数过高的**动态属性**（如用户 ID、订单号等），因为每组不同属性都会衍生出一套独立的分桶计数序列。

`Histogram` 的接口定义如下：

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

- `Record(increment float64, option ...Option)`：向直方图记录一次观测样本值（通常为非负数），并可通过 `option` 传入本次观测的动态属性。
- `Buckets() []float64`：返回创建该 `Histogram` 时通过 `MetricOption.Buckets` 配置的分桶边界切片（未显式配置时由底层 `OpenTelemetry` SDK 使用默认分桶）。

## Prometheus Exporter

在示例中，我们使用了常用的 `Prometheus` 协议对外暴露指标供监控系统抓取。`otelmetric` 提供了两种常用的暴露方式：

### 方式一：独立端口启动（`StartPrometheusMetricsServer`）

适合纯后台服务、RPC 服务或希望使用独立内网端口隔离监控路由的场景，该方法会启动默认 `g.Server()` 并阻塞运行：

```go
otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
```

### 方式二：挂载到现有 `ghttp.Server` 路由（`PrometheusHandler`，生产推荐）

如果项目本身已经运行了业务 `ghttp.Server`，推荐直接使用 `otelmetric.PrometheusHandler` 将 `/metrics` 挂载到现有服务路由上，无需额外独占端口：

```go
s := g.Server()
s.BindHandler("/metrics", otelmetric.PrometheusHandler)
s.SetPort(8000)
s.Run()
```

执行后，访问 [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) 查看暴露的指标：

![](https://goframe.org/markdown/50c5c45e521aa19633873aa9f9186ac3.png)

:::tip
`otelmetric.PrometheusHandler` 内部会自动卸载 `prometheus/client_golang` 默认注册的 `GoCollector` 与 `ProcessCollector`，避免与框架内置指标重复。更多关于 Prometheus 暴露细节以及 `OTLP` 主动上报模式，请参考 [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)。
:::

我们这里只关注本次示例中的指标，其他自动暴露的指标在后续章节介绍。
