---
title: "监控告警-异步指标"
url: "https://goframe.org/docs/obs/metrics-async"
markdown_url: "https://goframe.org/docs/obs/metrics-async.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame v2.10.6 框架下使用 gmetric 异步监控指标的开发方法与核心规范，系统讲解 ObservableCounter、ObservableUpDownCounter 与 ObservableGauge 三种异步指标类型的特点、Prometheus 映射关系与典型业务场景，重点澄清回调函数中 Observe 传入的是当前累计总值或瞬时采样值而非增量，并解析 Meter.RegisterCallback 的同组件同版本注册约束、MetricOption.Callback 单指标回调写法以及 Prometheus 指标暴露方式。"
keywords: ["GoFrame", "GoFrame框架", "异步指标", "监控告警", "ObservableCounter", "ObservableUpDownCounter", "ObservableGauge", "RegisterCallback", "MetricCallback", "Observer", "Observe", "累计总值", "Prometheus", "PrometheusHandler", "OpenTelemetry", "gmetric"]
---

# 监控告警-异步指标

## 基本介绍

**异步类型**的监控指标只有在 `Metric Reader` 读取指标数据时才会触发计算逻辑。异步指标需要绑定一个回调函数，该回调函数负责采集并上报当前指标数值，只有在外部拉取（如 Prometheus 抓取）或周期性读取（如 `PeriodicReader`）时才会被执行。例如，机器 CPU 利用率、内存占用、连接池当前状态、队列积压量等指标，如果在没有采集端读取时提前频繁计算既无意义又浪费计算资源，非常适合作为异步指标来管理。

`gmetric` 提供的异步类型指标包含：`ObservableCounter`、`ObservableUpDownCounter`、`ObservableGauge`。异步指标类型均以 `Observable` 开头命名，调用方式相似，但在数值语义与业务场景上存在明确区别。

我们用一个简单的示例来演示异步指标的基本使用：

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

异步指标可以通过 `meter.RegisterCallback`（返回 `error`）或 `meter.MustRegisterCallback`（失败时 `panic`）统一注册回调函数，在单次回调中批量观测多个异步指标。只有在 `Metric Reader` 读取指标时才会执行该 `Callback` 函数，并在回调中通过 `obs.Observe` 上报当前观测到的数值。

### `Observe` 数值语义说明

在 `OpenTelemetry` 规范及 `GoFrame` `gmetric` / `otelmetric` 实现中，**无论哪种异步指标类型，`Observe` 传入的都不是增量（Delta），而是当前时刻的绝对观测值**。多次触发采集回调时，框架**不会**在旧值基础上自动累加或扣减：

| **异步指标类型** | **`Observe` 传入值的语义** | **对应 Prometheus 类型** | **典型场景** |
| --- | --- | --- | --- |
| `ObservableCounter` | 从统计起点至今的**累计总值（Cumulative Sum）**，要求单调递增（只增不减） | `Counter` | 进程累计消耗 CPU 时间、网卡累计收发字节数、从内核/第三方库读取的累计完成任务总数 |
| `ObservableUpDownCounter` | 当前时刻可增可减的**累计总和（Non-monotonic Cumulative Sum）**，支持跨维度求和 | `Gauge` | 连接池当前活跃连接数、内存队列中积压的任务数 |
| `ObservableGauge` | 当前时刻的**瞬时采样值（Instantaneous Value）**，不可跨维度直接求和 | `Gauge` | CPU 使用率、内存占用率、硬件温度 |

:::warning
请勿误将“本次增量”传入 `ObservableCounter` 或 `ObservableUpDownCounter` 的 `Observe` 方法。例如回调中每次都执行 `obs.Observe(observableCounter, 10)`，无论被 Prometheus 拉取多少次，暴露的指标值始终是 `10` 而非 `10 -> 20 -> 30`。如需上报单调递增的累计指标，请在业务侧读取或维护当前的累计总值后再调用 `Observe`。
:::

### 回调注册约束

使用 `meter.RegisterCallback` / `meter.MustRegisterCallback` 时，需要注意以下源码级约束：

:::important
1. **同 `Instrument` 与同版本约束**：同一次 `RegisterCallback` 调用中传入的所有异步指标，**必须属于同一个 `Instrument` 和 `InstrumentVersion`**。若混入了不同组件名称或不同版本的指标，`otelmetric` 会返回错误 `multiple instrument or instrument version metrics used in the same callback`（使用 `MustRegisterCallback` 时会直接 `panic`）。如需观测不同 `Meter` 下的指标，请分别调用各自的 `RegisterCallback`。
2. **执行顺序**：针对同一个 `Instrument` 与 `InstrumentVersion` 注册的多个回调函数，会按照注册顺序依次调用。
:::

## Metric Callback

除了通过 `Meter Callback` 批量注册异步指标回调外，也可以在创建单个指标时直接通过 `MetricOption` 中的 `Callback` 字段指定单指标回调函数。单指标回调接收的是已绑定当前指标的 `gmetric.MetricObserver`，因此调用 `obs.Observe(value, option...)` 时无需再次传入指标对象，其数值语义与上述 `Meter Callback` 完全一致。例如：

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

在示例中，我们通过以下方式启动独立 HTTP 服务并按 `Prometheus` 协议暴露指标：

```go
otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
```

执行后，访问 [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) 查看暴露的指标：

![](https://goframe.org/markdown/5e79d0fe7ae3773ee055a5d600abe7dd.png)

如果项目已有业务 `ghttp.Server`，也可以直接挂载 `otelmetric.PrometheusHandler` 复用现有端口（`s.BindHandler("/metrics", otelmetric.PrometheusHandler)`），或采用 `OTLP` 协议主动推送上报。更多导出与上报方式请参考 [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)。

我们这里只关注本次示例中的指标，其他自动暴露的指标在后续章节介绍。
