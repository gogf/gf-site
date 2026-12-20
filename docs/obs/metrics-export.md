---
title: "监控告警-指标暴露与上报"
url: "https://goframe.org/docs/obs/metrics-export"
markdown_url: "https://goframe.org/docs/obs/metrics-export.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务监控告警"
published: "2026-12-18"
updated: "2026-12-18"
description: "系统介绍 GoFrame v2.10.6 监控指标社区组件 otelmetric 的 Provider 完整配置项与多种生产导出模式。详细说明 WithReader、WithView、WithResource、WithBuiltInMetrics 及 v2.9 新增的 WithExemplarFilter（实现指标与链路 TraceID 的 Exemplar 关联或关闭采样）的用法；对比 Prometheus Pull 暴露的两种生产方式（StartPrometheusMetricsServer 独立端口与复用业务 ghttp.Server 路由 PrometheusHandler，含自动卸载重复采集器机制）；并基于 OpenTelemetry v1.45.0 演示 OTLP gRPC / HTTP Push 主动上报及 ForceFlush / Shutdown 优雅退出实践。"
keywords: ["GoFrame", "GoFrame框架", "监控告警", "otelmetric", "OpenTelemetry", "Prometheus", "PrometheusHandler", "StartPrometheusMetricsServer", "WithExemplarFilter", "Exemplar", "OTLP", "otlpmetricgrpc", "otlpmetrichttp", "PeriodicReader", "ForceFlush", "Shutdown", "指标暴露", "指标上报"]
---

# 监控告警-指标暴露与上报

## 基本介绍

在 [监控告警-基本使用](https://goframe.org/docs/obs/metrics-example) 中，我们使用 `ManualReader` 演示了指标采集流程。在生产环境中，通常需要通过 `github.com/gogf/gf/contrib/metric/otelmetric/v2` 将指标持续暴露给 `Prometheus` 抓取（**Pull 模式**），或通过 `OTLP` 协议主动推送至 `OpenTelemetry Collector` / 云监控平台（**Push 模式**）。

`GoFrame v2.10.6` 中 `otelmetric` 基于 `OpenTelemetry Go SDK v1.45.0` 与 `prometheus/client_golang v1.24.1` 构建，安装方式如下：

```bash
go get -u github.com/gogf/gf/contrib/metric/otelmetric/v2
```

### 两种导出模式对比

| 维度 | `Prometheus` Pull 拉取模式 | `OTLP` Push 主动上报模式 |
| --- | --- | --- |
| 协议与组件 | `exporters/prometheus` + `otelmetric.PrometheusHandler` | `otlpmetricgrpc`（`:4317`）/ `otlpmetrichttp`（`:4318`）+ `metric.NewPeriodicReader` |
| 数据流向 | 服务端暴露 HTTP `/metrics` 接口，由 Prometheus 定期拉取 | 应用按固定周期主动批量推送至 OpenTelemetry Collector / 监控后端 |
| 适用场景 | 常驻 HTTP / RPC 服务、Kubernetes `ServiceMonitor` | 短生命周期任务（CronJob / Serverless）、NAT / 私有网络、统一 OTLP 可观测管线 |
| 优雅退出要求 | 关闭时调用 `provider.Shutdown(ctx)` 释放资源 | 退出前建议显式 `ForceFlush` / `Shutdown`，避免丢失最后一个周期的指标 |

## `otelmetric` Provider 完整配置项

`otelmetric` 提供以下两个入口创建 `gmetric.Provider`：

```go
// 创建指标 Provider，返回错误由调用方处理
func NewProvider(option ...Option) (gmetric.Provider, error)

// 创建指标 Provider，失败时直接 panic
func MustProvider(option ...Option) gmetric.Provider
```

### 全部 5 个 `Option` 配置项

| 配置项 | 签名 | 默认行为 | 说明 |
| --- | --- | --- | --- |
| `WithReader` | `WithReader(reader metric.Reader) Option` | 无（不导出数据） | 为 `MeterProvider` 绑定 `metric.Reader`（如 `prometheus.Exporter`、`metric.NewPeriodicReader`、`metric.NewManualReader`）。传入 `nil` 时自动忽略 |
| `WithView` | `WithView(views ...metric.View) Option` | 仅使用内置视图与默认视图 | 配置 OpenTelemetry `metric.View`，用于自定义指标流聚合规则、重命名或属性过滤 |
| `WithResource` | `WithResource(res *resource.Resource) Option` | `resource.Default()` | 绑定服务级别的 `Resource` 元数据（如 `service.name`、`service.version`、`deployment.environment`、主机与进程信息） |
| `WithBuiltInMetrics` | `WithBuiltInMetrics() Option` | 关闭 | 开启 Go 运行时内置指标（底层调用 `go.opentelemetry.io/contrib/instrumentation/runtime`，采样间隔下限 `1s`），详见 [监控告警-内置指标](https://goframe.org/docs/obs/metrics-builtin) |
| `WithExemplarFilter` | `WithExemplarFilter(filter exemplar.Filter) Option` | SDK 默认 `exemplar.TraceBasedFilter` | **v2.9 新增**，配置 Exemplar（指标样本与链路 TraceID 关联）的采样过滤器 |

:::note
关于 `WithView` 的说明：`otelmetric.NewProvider` 内部会为 Go 运行时内置指标（`process.runtime.go.gc.pause_ns` 与 `runtime.uptime`）追加内置 `View`。对于通过 `gmetric` 创建的 `Histogram` 指标，推荐直接通过 `gmetric.MetricOption{Buckets: ...}` 指定分桶边界。
:::

### `WithExemplarFilter`：监控指标与链路 `TraceID` 关联

`Exemplar` 是 OpenTelemetry 与 Prometheus 2.x/3.x 支持的关键可观测性特性：当指标记录（例如 `Counter.Inc(ctx)`、`Counter.Add(ctx, ...)`）携带的 `ctx` 中包含已采样的分布式链路 `SpanContext` 时，SDK 会自动在指标数据点上附带对应的 `TraceID` 和 `SpanID`，从而在 Grafana 监控图表上直接下钻跳转到对应的链路详情。

`go.opentelemetry.io/otel/sdk/metric/exemplar` 提供以下 3 种内置过滤器（也可自定义 `func(context.Context) bool`）：

| 过滤器 | 说明 | 适用场景 |
| --- | --- | --- |
| `exemplar.TraceBasedFilter` | **OpenTelemetry SDK 默认值**；仅当 `ctx` 中存在已采样的 `SpanContext`（`IsSampled() == true`）时才写入 Exemplar | 同时启用了指标与链路追踪的生产环境 |
| `exemplar.AlwaysOnFilter` | 对所有指标测量都尝试采集 Exemplar | 调试或全量采集场景 |
| `exemplar.AlwaysOffFilter` | 完全关闭 Exemplar 采集 | 未接入链路追踪、监控后端不支持 Exemplar，或希望降低内存与 CPU 开销的高吞吐场景 |

此外，OpenTelemetry SDK 同样支持通过标准环境变量 `OTEL_METRICS_EXEMPLAR_FILTER`（可选值 `trace_based`、`always_on`、`always_off`）配置默认策略；若代码显式传入 `otelmetric.WithExemplarFilter(...)`，以代码配置为准。

#### 完整 Provider 配置示例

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

	// 1. 创建 Prometheus Exporter（实现了 metric.Reader 接口）
	exporter, err := prometheus.New(
		prometheus.WithoutCounterSuffixes(),
		prometheus.WithoutUnits(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 2. 构建服务 Resource 元数据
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

	// 3. 创建 Provider 并组合全部常用配置项
	// - 需要将指标与已采样链路 TraceID 关联时，使用 exemplar.TraceBasedFilter（默认）
	// - 需要彻底关闭 Exemplar 采集以节省资源时，切换为 exemplar.AlwaysOffFilter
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

	// 启动独立的 Prometheus 暴露端口
	otelmetric.StartPrometheusMetricsServer(8000, "/metrics")
}
```

## Prometheus Pull 暴露的两种生产方式

在 Prometheus 拉取模式下，`otelmetric` 提供了两种开箱即用的 HTTP 暴露方式。

### 方式一：独立端口服务 `StartPrometheusMetricsServer`

```go
func StartPrometheusMetricsServer(port int, path string)
```

该方法会在内部创建默认 HTTP 服务实例 `g.Server()`，将 `path` 路由绑定到 `otelmetric.PrometheusHandler`，监听 `port` 并阻塞运行。适合：

- 纯后台 Worker、消费端、gRPC 微服务等本身没有 HTTP 业务端口的进程；
- 希望将监控指标端口（如 `:9090/metrics`）与业务端口隔离，仅在内网或 Kubernetes `ServiceMonitor` 中开放抓取引流。

:::tip
由于 `StartPrometheusMetricsServer` 内部使用的是默认未命名实例 `g.Server()` 且会阻塞当前协程，如果进程同时运行业务 HTTP 服务，请为业务服务指定独立名称（如 `g.Server("api")`）并在单独协程中启动，或直接使用下面的方式二复用路由。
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

	// 在独立命名实例上启动业务 HTTP 服务（避免与 StartPrometheusMetricsServer 内部默认 g.Server() 冲突）
	apiServer := g.Server("api")
	apiServer.SetPort(8080)
	apiServer.BindHandler("/ping", func(r *ghttp.Request) {
		r.Response.Write("pong")
	})
	go apiServer.Run()

	// 在独立内网端口 9090 暴露 /metrics
	otelmetric.StartPrometheusMetricsServer(9090, "/metrics")
}
```

### 方式二：复用现有业务 `ghttp.Server` 路由 `PrometheusHandler`

```go
func PrometheusHandler(r *ghttp.Request)
```

对于已存在 HTTP 服务的项目，可以直接将 `otelmetric.PrometheusHandler` 挂载到现有 `ghttp.Server` 的路由上：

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
	// 复用业务 HTTP Server 暴露 Prometheus 指标
	s.BindHandler("/metrics", otelmetric.PrometheusHandler)
	s.Run()
}
```

#### 自动卸载重复采集器机制

`prometheus/client_golang` 默认会在全局 `prometheus.DefaultRegisterer` 中自动注册 `GoCollector` 与 `ProcessCollector`。如果直接使用 `promhttp.Handler()`，这些默认采集器会与 `otelmetric.WithBuiltInMetrics()` 开启的 OpenTelemetry Go 运行时指标产生重叠。

`otelmetric.PrometheusHandler` 在处理请求前会自动执行以下清理逻辑，再交由 `promhttp.HandlerFor(prometheus.DefaultGatherer, promhttp.HandlerOpts{})` 输出，从而避免重复指标：

```go
prometheus.Unregister(collectors.NewProcessCollector(collectors.ProcessCollectorOpts{}))
prometheus.Unregister(collectors.NewGoCollector())
```

:::warning
如果业务端口面向公网开放，复用业务 `ghttp.Server` 暴露 `/metrics` 时，请务必在网关层（如 Nginx / Ingress）屏蔽外部访问，或在 `/metrics` 路由前挂载内网 IP 白名单 / BasicAuth 中间件，避免泄露服务运行状态与内部指标信息。
:::

## OTLP Push 主动上报（OpenTelemetry `v1.45.0`）

当采用 `OpenTelemetry Collector`、Grafana Mimir、阿里云 ARMS / SLS 或其他 OTLP 后端时，可以结合官方 OTLP 指标导出器与 `metric.NewPeriodicReader`，通过 `otelmetric.WithReader` 将指标周期性推送上报。

### 安装 OTLP 指标导出器

按需安装 gRPC 或 HTTP 导出器（建议与 `GoFrame v2.10.6` 所依赖的 OpenTelemetry `v1.45.0` 保持版本一致）：

```bash
# OTLP gRPC 导出器
go get go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetricgrpc@v1.45.0

# OTLP HTTP 导出器
go get go.opentelemetry.io/otel/exporters/otlp/otlpmetric/otlpmetrichttp@v1.45.0
```

### `metric.NewPeriodicReader` 常用配置

| 选项 | 默认值 | 对应环境变量 | 说明 |
| --- | --- | --- | --- |
| `metric.WithInterval(d time.Duration)` | `60 * time.Second` | `OTEL_METRIC_EXPORT_INTERVAL` | 两次周期性上报之间的时间间隔 |
| `metric.WithTimeout(d time.Duration)` | `30 * time.Second` | `OTEL_METRIC_EXPORT_TIMEOUT` | 单次采集与上报的总超时时间（也作为 `ForceFlush` / `Shutdown` 未设置截止时间时的默认超时） |

### OTLP gRPC 上报示例（`:4317`）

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

	// 1. 创建 OTLP gRPC 指标导出器（生产环境请移除 WithInsecure 并配置 TLS 证书）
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

	// 2. 使用 PeriodicReader 配置上报周期与超时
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

	// 3. 初始化 otelmetric Provider 并设为全局
	provider, err := otelmetric.NewProvider(
		otelmetric.WithReader(reader),
		otelmetric.WithResource(res),
		otelmetric.WithBuiltInMetrics(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	provider.SetAsGlobal()

	// 4. 优雅退出：带超时执行刷新并关闭 Provider
	defer func() {
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := provider.Shutdown(shutdownCtx); err != nil {
			g.Log().Errorf(shutdownCtx, "shutdown metric provider failed: %+v", err)
		}
	}()

	// 记录业务指标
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

### OTLP HTTP 上报示例（`:4318`）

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

	// 1. 创建 OTLP HTTP 指标导出器（默认路径 /v1/metrics，可按后端要求自定义）
	exporter, err := otlpmetrichttp.New(
		ctx,
		otlpmetrichttp.WithEndpoint("127.0.0.1:4318"),
		otlpmetrichttp.WithURLPath("/v1/metrics"),
		otlpmetrichttp.WithInsecure(),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 2. 配合 PeriodicReader 绑定至 otelmetric Provider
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

## 全局注册与优雅退出实践

`gmetric.Provider` 接口定义了生命周期管理的核心方法：

- **`provider.SetAsGlobal()`**：同时注册到 `gmetric.SetGlobalProvider(provider)` 与 `otel.SetMeterProvider(provider)`。这样不仅所有后续运行时创建的 `gmetric` 指标会绑定到该 `Provider`，第三方直接调用 OpenTelemetry API 的组件也能共用同一套上报管线。
- **`provider.ForceFlush(ctx context.Context) error`**：主动将内存缓冲区中待导出的指标立即刷新至远端，并遵循 `ctx` 的超时与取消控制。在批处理任务阶段性检查点或短生命周期 CLI 工具结束前尤为有用。
- **`provider.Shutdown(ctx context.Context) error`**：刷新所有未导出指标并释放后台周期任务与底层连接资源。**注意**：`Shutdown` 应仅在进程退出阶段调用一次，并为其传入带超时的 `context.WithTimeout`（如 `5s`），防止监控后端不可达时无限阻塞服务停机。

```go
// 短生命周期批处理任务退出前的标准刷新与关闭模式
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
