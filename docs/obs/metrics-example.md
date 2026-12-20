---
title: "监控告警-基本使用"
url: "https://goframe.org/docs/obs/metrics-example"
markdown_url: "https://goframe.org/docs/obs/metrics-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame v2.10.6 框架中使用 gmetric 组件开发业务监控指标的完整流程。内容涵盖全局指标提供者与常用工具函数（获取与设置全局提供者、启用状态检测及全量指标查询）、Meter 组件对象与同步异步指标对象的创建及 MetricOption 配置项说明、otelmetric.NewProvider 与全部 5 个初始化选项（包含 v2.9 新增的 WithExemplarFilter 采样过滤器）、Provider 主动刷盘与优雅关闭接口定义，以及结合 ManualReader 本地读取指标数据的完整示例代码。"
keywords: ["GoFrame", "GoFrame框架", "监控指标", "otelmetric", "OpenTelemetry", "gmetric", "Provider", "NewProvider", "MustProvider", "WithExemplarFilter", "WithBuiltInMetrics", "ForceFlush", "Shutdown", "IsEnabled", "GetAllMetrics", "SetGlobalProvider", "MetricOption", "Counter"]
---

# 监控告警-基本使用

## 基本介绍

监控指标的代码开发直接使用框架主库的 `gmetric` 组件即可，但由于 `gmetric` 组件实际上只是定义了监控指标的相关接口，并且默认提供的是 `NoopPerformer` 实现，默认监控指标特性是关闭的。因此需要引入具体的接口实现组件才能真正开启监控指标特性。框架社区提供了社区组件 `github.com/gogf/gf/contrib/metric/otelmetric/v2`，使用 `OpenTelemetry` 实现了框架的监控指标接口，引入该社区组件并执行监控指标管理对象创建即可开启监控指标特性。`otelmetric` 组件源码地址：[https://github.com/gogf/gf/tree/master/contrib/metric/otelmetric](https://github.com/gogf/gf/tree/master/contrib/metric/otelmetric)

我们通过一个简单的监控指标实现示例来介绍一下监控指标组件的基本使用。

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

## 指标管理组件的创建

通过 `gmetric.GetGlobalProvider()` 方法可以获取全局的监控**指标管理对象**，**该对象是一个单例设计，全局只能有一个**。并通过该对象的 `Meter` 方法可以创建或获取对应的**组件对象**。组件对象用于管理该组件下所有的监控指标。在创建组件对象时通常需要定义组件（`Instrument`）的名称以及版本（虽然也可以为空，但为了方便后续维护建议都设置上）。

```go
meter = gmetric.GetGlobalProvider().Meter(gmetric.MeterOption{
	Instrument:        "github.com/gogf/gf/example/metric/basic",
	InstrumentVersion: "v1.0",
})
```

其中的 `gmetric.MeterOption` 数据结构如下：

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

### 全局管理与工具函数

除 `gmetric.GetGlobalProvider()` 外，`os/gmetric` 包还提供了以下常用全局管理与自省函数：

| **函数签名** | **说明** |
| --- | --- |
| `gmetric.GetGlobalProvider() GlobalProvider` | 获取全局指标创建入口（单例），用于创建各个组件的 `Meter` 对象。 |
| `gmetric.SetGlobalProvider(provider Provider)` | 将指定 `Provider` 注册为当前进程的全局指标提供者（传入 `nil` 可重置关闭；`provider.SetAsGlobal()` 内部会调用该方法并同步注册 `otel.SetMeterProvider`）。 |
| `gmetric.IsEnabled() bool` | 判断当前进程是否已启用全局监控指标（即是否已设置全局 `Provider`）。可在执行开销较大的属性组装或统计逻辑前进行快速判断。 |
| `gmetric.GetAllMetrics() []Metric` | 返回当前进程中通过 `gmetric` 创建的所有指标对象切片，便于自省、调试或自定义 `Provider` 初始化。 |

## 监控指标对象的创建

通过 `Meter` 接口对象，我们可以在该组件下创建对应的各种指标。指标有各种数据类型，因此 `Meter` 接口的定义如下：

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

以本示例代码中使用的 `meter.MustCounter` 方法来介绍，该方法是创建一个 `Counter` 同步指标，同时由于我们使用了 `Must*` 方法，如果创建指标失败，该方法会 `panic` 报错（生产代码可按需使用返回 `error` 的非 `Must*` 方法）。在创建指标对象时，指标名称 `name` 是必需参数，另外的 `MetricOption` 是可选参数，用于进一步描述指标信息。`MetricOption` 的数据结构定义如下：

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

## 初始化监控指标实现

`otelmetric` 提供了两个入口用于创建并初始化监控指标 `Provider`：

```go
// 创建指标 Provider，返回错误由调用方处理
func NewProvider(option ...Option) (gmetric.Provider, error)

// 创建指标 Provider，若发生错误直接 panic
func MustProvider(option ...Option) gmetric.Provider
```

基本初始化流程如下：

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

### `otelmetric` 完整配置选项

`otelmetric.NewProvider` / `otelmetric.MustProvider` 支持传入以下全部 5 个 `otelmetric.Option` 配置项：

| **配置选项** | **签名** | **说明** |
| --- | --- | --- |
| `WithReader` | `WithReader(reader metric.Reader) Option` | 绑定 `OpenTelemetry` `metric.Reader`（如 `prometheus.Exporter`、`metric.NewPeriodicReader`、`metric.NewManualReader`）；未设置时不导出数据，传入 `nil` 会自动忽略。 |
| `WithResource` | `WithResource(res *resource.Resource) Option` | 绑定服务级别的 `Resource` 元数据（如 `service.name`、`service.version`、主机与进程信息等）。 |
| `WithView` | `WithView(views ...metric.View) Option` | 配置 `OpenTelemetry` `metric.View`，用于自定义指标流的聚合规则、重命名或属性过滤。 |
| `WithBuiltInMetrics` | `WithBuiltInMetrics() Option` | 开启框架内置的 `Go` 运行时基础指标，详见 [监控告警-内置指标](https://goframe.org/docs/obs/metrics-builtin)。 |
| `WithExemplarFilter` | `WithExemplarFilter(filter exemplar.Filter) Option` | **v2.9 新增**，配置 `Exemplar`（指标样本与链路追踪 `TraceID` 关联）采样过滤策略，例如 `exemplar.TraceBasedFilter`（SDK 默认）、`exemplar.AlwaysOnFilter` 或 `exemplar.AlwaysOffFilter`（关闭采集以节省资源）。 |

### `gmetric.Provider` 接口与生命周期管理

`otelmetric.NewProvider` / `otelmetric.MustProvider` 返回的对象实现了 `gmetric.Provider` 接口，其完整定义如下：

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

核心生命周期方法说明：

- **`SetAsGlobal()`**：将当前 `Provider` 注册为全局指标管理对象（同时调用 `gmetric.SetGlobalProvider` 与 `otel.SetMeterProvider`），确保后续运行时创建的指标均绑定到该 `Provider`。
- **`ForceFlush(ctx)`**：主动将缓冲区中待导出的指标立即刷新到目标端（遵循 `ctx` 超时与取消控制），适用于短生命周期批处理任务或阶段性检查点上报。
- **`Shutdown(ctx)`**：在程序退出时（通常在 `main` 中使用 `defer provider.Shutdown(ctx)`）刷新未导出指标并释放底层资源，实现优雅关闭。

:::tip
关于 `otelmetric` 全部配置项的完整生产示例、`Prometheus` 路由暴露（`PrometheusHandler` / `StartPrometheusMetricsServer`）以及 `OTLP`（`gRPC` / `HTTP`）主动上报与优雅退出实践，请参考 [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)。
:::

## 监控指标对象的使用

不同的指标对象有不同的操作方法用于实现指标数值的变化。以示例中的 `Counter` 指标类型为例，其接口定义如下：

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

可以看到，`Counter` 指标主要可以执行 `Inc` 及 `Add` 两个操作方法。其中还有一个 `Metric` 的接口，所有的指标均实现了该接口用于获取当前指标的基础信息，其接口定义如下：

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

## 监控指标的数据读取

通过上一章节介绍的 `OpenTelemetry` 组件关系我们知道，如果想要使用指标必须要通过 `MetricReader`，因此在该示例代码中我们通过 `OpenTelemetry` 官方社区开源组件中最常用的 `ManualReader` 来简单实现指标数据读取，`ManualReader` 是 `OpenTelemetry` 官方社区提供的实现。

```go
reader := metric.NewManualReader()
```

并通过 `WithReader` 方法配置到 `Provider` 中：

```go
provider := otelmetric.MustProvider(otelmetric.WithReader(reader))
```

随后通过 `Collect` 方法可以获取当前所有的指标数据：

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

执行后，终端输出：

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

为了简化示例介绍，我们在这里省略了一些输出内容。更详细的指标类型、属性注入及生产环境指标暴露与上报方式，请参考后续章节及 [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)。
