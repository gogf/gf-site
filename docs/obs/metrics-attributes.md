---
title: "监控告警-指标属性"
url: "https://goframe.org/docs/obs/metrics-attributes"
markdown_url: "https://goframe.org/docs/obs/metrics-attributes.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame v2.10.6 监控告警组件中指标属性（即 Prometheus 标签）的完整使用方法，涵盖常量属性、运行时变量属性与全局属性（包括按组件名精确匹配、基于 InstrumentPattern 正则表达式批量匹配框架内置指标及空配置全局默认生效）三种灵活的属性注入方式，同时深入讲解内置环境通用属性构造函数 gmetric.CommonAttributes、全局属性查询函数 gmetric.GetGlobalAttributes 以及支持批量设置与按需筛选键集合的 gmetric.AttributeMap 辅助工具。"
keywords: ["GoFrame", "GoFrame框架", "监控告警", "指标属性", "常量属性", "变量属性", "全局属性", "SetGlobalAttributes", "GetGlobalAttributes", "InstrumentPattern", "CommonAttributes", "AttributeMap", "Pick", "PickEx", "OpenTelemetry", "Prometheus", "gmetric"]
---

# 监控告警-指标属性

指标属性用于在更上层的指标使用中进行过滤、汇总、统计等高维度操作。在 `GoFrame` 框架的监控告警组件中，提供了 3 种属性注入方式：**常量属性**、**变量属性**和**全局属性**。

:::tip
在 `OpenTelemetry` 中叫做指标属性（`attributes`），但在 `Prometheus` 中叫做指标标签（`labels`），两者是一个含义。
:::

## 常量属性

**常量属性**是固定的一系列属性键值对，可以绑定到 `Meter` 中，也可以直接绑定到指标对象上。如果绑定到 `Meter` 上，那么 `Meter` 下所有创建的指标对象均带有该属性键值对；如果绑定到指标对象上，那么仅会在当前指标上生效。我们来看一个示例：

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

可以看到，我们通过创建 `Meter` 对象或者 `Metric` 对象时的 `MeterOption` 或 `MetricOption` 参数中的 `Attributes` 属性字段来指定常量属性。

执行后，我们访问 [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) 看看结果。可以看到绑定到 `Meter` 上的常量属性在两个指标上生效了，但是在各个指标上绑定的常量属性仅在对应的指标上生效了。

![](https://goframe.org/markdown/7604946c482b5592bf13db15e99486f5.png)

## 变量属性

**变量属性**是在指标运行时指定的属性键值对，通常只能在运行时才能确定属性的键值对信息，并且键值对可能根据不同的执行场景而发生变化，因此叫做变量属性。

我们来看一个示例：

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

可以看到，我们在运行时通过 `Option` 参数中的 `Attributes` 字段来指定指标变量属性，变量属性比较灵活，相同的指标也可以使用不同的变量属性。

同样的，执行后，我们访问 [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) 看看结果。

![](https://goframe.org/markdown/17cd106aa40f6ca397486301bdaf16cd.png)

## 全局属性

**全局属性**是一种更加灵活的指标属性注入方式，可以根据 `Instrument` 信息进行属性自动注入，也支持通过正则表达式 `InstrumentPattern` 批量匹配 `Instrument` 名称，或传入空配置实现全局默认注入。

相关配置结构与查询接口如下：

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

### 基本示例（按 `Instrument` 精确匹配）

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

通过 `gmetric.SetGlobalAttributes` 方法设置全局属性，并且根据参数 `gmetric.SetGlobalAttributesOption` 限制影响的指标范围。

同样的，执行后，我们访问 [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics) 看看结果。可以看到，全局属性已经自动添加到了指标中。

![](https://goframe.org/markdown/dfc79773cb999c35208fe27c98e1ab48.png)

### 正则批量匹配与全局默认生效

在实际项目中，除精确匹配外，以下两种用法非常常见：

1. **通过 `InstrumentPattern` 正则批量匹配框架内置指标**：例如使用 `"github.com/gogf/gf.+"` 一次性为框架内置的 `HTTP Server`（`github.com/gogf/gf/v2/net/ghttp.Server`）与 `HTTP Client`（`github.com/gogf/gf/v2/net/gclient.Client`）指标注入应用级标签（由于框架内置组件均以 `gf.VERSION` 作为 `InstrumentVersion`，需一并传入）：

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

2. **查询已注册的全局属性**：可通过 `gmetric.GetGlobalAttributes(option gmetric.GetGlobalAttributesOption) gmetric.Attributes` 按条件查看当前生效的全局属性：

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
1. **版本匹配规则**：在 `gmetric.GetGlobalAttributes` 内部，`InstrumentVersion` 会进行精确比对——即使用 `InstrumentPattern` 正则匹配 `Instrument` 名称时，`InstrumentVersion` 也需要与目标 `Meter` 的版本一致（例如框架内置 HTTP 组件均为 `gf.VERSION`，自定义 `Meter` 则对应其设置的 `InstrumentVersion`）。
2. **覆盖优先级**：在 `otelmetric` 实现中，如果某个指标同时命中了“特定 `Instrument` 规则（精确或正则）”与“空 `SetGlobalAttributesOption{}` 规则”，会优先采用命中该 `Instrument` 的属性集合。如果需要为所有指标统一附加服务级元数据（如 `service.name`、`deployment.environment`），更推荐在创建 `Provider` 时通过 `otelmetric.WithResource` 配置，详见 [监控告警-指标暴露与上报](https://goframe.org/docs/obs/metrics-export)。
:::

## 常用属性辅助 API

`os/gmetric` 还提供了两组便捷的辅助 API，用于快速生成基础环境属性以及按需筛选动态属性集合。

### `gmetric.CommonAttributes()`

`gmetric.CommonAttributes()` 会自动采集当前进程所在主机名与可执行文件路径，返回包含以下两个内置属性的 `gmetric.Attributes`：

| **属性键（Key）** | **取值来源** | **说明** |
| --- | --- | --- |
| `os.host.name` | `os.Hostname()` | 当前主机名 |
| `process.path` | `gfile.SelfPath()` | 当前进程可执行文件完整路径 |

可直接与 `SetGlobalAttributes` 或 `MeterOption.Attributes` 配合使用：

```go
gmetric.SetGlobalAttributes(
	gmetric.CommonAttributes(),
	gmetric.SetGlobalAttributesOption{},
)
```

### `gmetric.AttributeMap`

在同一个请求或任务中，往往存在多个指标需要共用一部分基础属性，但又希望对某些高基数敏感指标（如 `Histogram`）仅挑选少数关键属性。`gmetric.AttributeMap`（底层类型为 `map[string]any`）提供了批量写入与按需筛选能力：

- `Sets(attrMap map[string]any)`：将另一个 `map[string]any` 批量合并到当前 `AttributeMap` 中。
- `Pick(keys ...string) gmetric.Attributes`：仅提取指定 `keys` 中存在的键值对，转换为 `gmetric.Attributes`。
- `PickEx(keys ...string) gmetric.Attributes`：排除指定 `keys` 后，将剩余所有键值对转换为 `gmetric.Attributes`。

使用示例：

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

更多内置组件的 `Instrument` 名称列表可参考 [监控告警-组件指标](https://goframe.org/docs/obs/metrics-components)。
