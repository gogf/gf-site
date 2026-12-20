---
title: "链路跟踪-基本示例"
url: "https://goframe.org/docs/obs/tracing-example"
markdown_url: "https://goframe.org/docs/obs/tracing-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍如何在 GoFrame v2.10.6 单进程程序中使用 OpenTelemetry OTLP HTTP 上报组件实现进程内方法调用链跟踪。完整演示如何通过 otlphttp.Init 对接本地 Jaeger（127.0.0.1:4318）、调用 defer shutdown(ctx) 优雅刷新 Span、手动创建 Root Span 并在 GetUser/GetInfo/GetDetail/GetScores 方法间透传 Context，最后在 Jaeger UI 中查看调用层级、时间轴与标签信息。"
keywords: ["GoFrame", "GoFrame框架", "链路跟踪", "单进程", "Root Span", "Jaeger UI", "Span创建", "方法调用", "OpenTelemetry", "OTLP", "otlphttp", "gtrace.NewSpan", "service.name", "Context传递", "性能瓶颈"]
---

# 链路跟踪-基本示例

## 单进程示例

单进程的链路跟踪即进程内方法之间的调用链关系。这种场景不涉及跨服务网络通信，结构简单，适合作为链路跟踪的入门示例。

完整示例代码地址：[https://github.com/gogf/examples/tree/main/observability/trace/inprocess](https://github.com/gogf/examples/tree/main/observability/trace/inprocess)

## Root Span

`Root Span` 即一条链路中第一个 `Span` 对象。在单进程场景中通常需要手动创建它，随后在子方法中创建的 `Span` 都会自动挂载为它的子级 `Span`。

:::tip
在分布式架构的服务间通信场景中，通常不需要开发者手动创建 `Root Span`，而是由 `gclient` / `ghttp` / `grpcx` 等组件的内置拦截器或中间件自动创建。
:::

初始化 `OTLP HTTP` 上报并创建 `Root Span`（对接 [链路跟踪-准备工作](https://goframe.org/docs/obs/tracing-prepare) 中启动的本地 `Jaeger` 容器，下文 `GetUser` 等函数位于同一 `main.go` 文件中）：

```go
package main

import (
	"context"

	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gutil"
)

const (
	serviceName = "tracing-inprocess"
	endpoint    = "127.0.0.1:4318"
	path        = "/v1/traces"
)

func main() {
	var ctx = gctx.New()
	shutdown, err := otlphttp.Init(serviceName, endpoint, path)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	ctx, span := gtrace.NewSpan(ctx, "main")
	defer span.End()

	// Trace 1.
	user1 := GetUser(ctx, 1)
	g.Dump(user1)

	// Trace 2.
	user100 := GetUser(ctx, 100)
	g.Dump(user100)
}
```

上述代码通过 `otlphttp.Init` 初始化了 `OTLP HTTP` 上报器，并通过 `defer shutdown(ctx)` 确保程序结束前刷新缓冲中的 `Span` 数据；随后创建了名为 `main` 的 `Root Span`，并将携带该 `Span` 上下文的 `ctx` 传递给 `GetUser` 方法以延续追踪链。

:::note
如果上报至云厂商 APM 平台（如阿里云 ARMS / SLS）或集群 `OpenTelemetry Collector`，将 `endpoint` 与 `path` 替换为对应接入点即可。更多参数与生产环境自定义配置请参考 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)。
:::

## 方法间 Span 创建

```go
// GetUser retrieves and returns hard coded user data for demonstration.
func GetUser(ctx context.Context, id int) g.Map {
	ctx, span := gtrace.NewSpan(ctx, "GetUser")
	defer span.End()
	m := g.Map{}
	gutil.MapMerge(
		m,
		GetInfo(ctx, id),
		GetDetail(ctx, id),
		GetScores(ctx, id),
	)
	return m
}

// GetInfo retrieves and returns hard coded user info for demonstration.
func GetInfo(ctx context.Context, id int) g.Map {
	ctx, span := gtrace.NewSpan(ctx, "GetInfo")
	defer span.End()
	if id == 100 {
		return g.Map{
			"id":     100,
			"name":   "john",
			"gender": 1,
		}
	}
	return nil
}

// GetDetail retrieves and returns hard coded user detail for demonstration.
func GetDetail(ctx context.Context, id int) g.Map {
	ctx, span := gtrace.NewSpan(ctx, "GetDetail")
	defer span.End()
	if id == 100 {
		return g.Map{
			"site":  "https://goframe.org",
			"email": "john@goframe.org",
		}
	}
	return nil
}

// GetScores retrieves and returns hard coded user scores for demonstration.
func GetScores(ctx context.Context, id int) g.Map {
	ctx, span := gtrace.NewSpan(ctx, "GetScores")
	defer span.End()
	if id == 100 {
		return g.Map{
			"math":    100,
			"english": 60,
			"chinese": 50,
		}
	}
	return nil
}
```

该示例代码展示了多层级方法间的链路信息传递：只需按照 Go 惯例将 `ctx` 上下文变量作为方法的第一个参数传递即可。在方法内部使用如下固定模式创建并结束一个 `Span`：

```go
ctx, span := gtrace.NewSpan(ctx, "xxx")
defer span.End()
```

通过 `defer span.End()` 在函数返回时自动结束 `Span`，即可准确记录每个 `Span` 的开始与结束时间，并展示到链路追踪系统中。`gtrace.NewSpan` 的第二个参数 `spanName` 通常直接传入方法名或业务操作名，便于在追踪界面中快速识别。

## 效果查看

执行完上面的程序后，终端输出：

![](https://goframe.org/markdown/8124c7049fb50f1885c70626b28869da.png)

打开 `Jaeger UI`：[http://localhost:16686/search](http://localhost:16686/search)，在 `Service` 下拉框选择 `tracing-inprocess`，即可看到链路追踪的结果：

![](https://goframe.org/markdown/bd0a6f9c87f239e6730243a09de02d6d.jpg)

![](https://goframe.org/markdown/fda619bc9de75bd8040ae71d18738528.png)

点击详情可以查看具体信息，包括 `Span` 的调用顺序、父子调用关系、执行时间轴，以及记录的 `Attributes` 和 `Events` 信息，极大方便我们定位系统异常和发现性能瓶颈：

![](https://goframe.org/markdown/a4e87a91b4ba860a8045e68b6cc34cae.png)

其中的 `tracing-inprocess` 是我们在初始化 `OTLP` 上报时通过 `serviceName` 配置的服务名称（对应 OpenTelemetry `Resource` 中的 `service.name` 属性）。由于本示例只有一个单进程服务，这里只显示这一个服务名。`main` 为我们手动创建的 `Root Span`，其余 `Span` 均为基于该 `Root Span` 创建的子级 `Span`。由于程序中调用了两次 `GetUser` 方法，时间轴中清晰地展示了两次 `GetUser` 调用及其内部依次调用 `GetInfo`、`GetDetail`、`GetScores` 的层级关系与各自耗时。

在 `Jaeger UI` 中，每个 `Span` 展示的 `Tags` 对应 `OpenTelemetry` 中的 `Attributes`，`Logs` 对应 `Events`，`Process` 则对应上报的 `Resource` 元数据，后续章节将结合 HTTP 与 gRPC 示例进一步展开说明。
