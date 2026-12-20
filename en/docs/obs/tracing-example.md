---
title: "Tracing - Basic Example"
url: "https://goframe.org/en/docs/obs/tracing-example"
markdown_url: "https://goframe.org/en/docs/obs/tracing-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to implement in-process method call tracing in GoFrame v2.10.6 using the OpenTelemetry OTLP HTTP exporter. Demonstrates initializing otlphttp.Init against local Jaeger (127.0.0.1:4318), flushing spans with defer shutdown(ctx), manually creating a Root Span, propagating context through nested methods, and inspecting the resulting call hierarchy and timeline in Jaeger UI."
keywords: ["GoFrame", "GoFrame Framework", "Tracing", "Single Process", "Root Span", "Jaeger UI", "Span Creation", "Method Call", "OpenTelemetry", "OTLP", "otlphttp", "gtrace.NewSpan", "service.name", "Context Propagation", "Performance Bottleneck"]
---

# Tracing - Basic Example

## Single Process Example

Single-process tracing tracks call chains between methods within a single application process. Because no cross-service networking is involved, it serves as an ideal introductory example for distributed tracing.

Complete example code: [https://github.com/gogf/examples/tree/main/observability/trace/inprocess](https://github.com/gogf/examples/tree/main/observability/trace/inprocess)

## Root Span

The `Root Span` is the very first `Span` in a trace. In a single-process program, you typically create it manually; any `Span` created subsequently inside downstream functions automatically becomes a child span of that root span.

:::tip
In distributed inter-service communication, developers usually do not need to create a `Root Span` manually—the built-in interceptors and middleware in `gclient`, `ghttp`, and `grpcx` create and propagate spans automatically.
:::

Initialize `OTLP HTTP` exporting and create the `Root Span` targeting the local `Jaeger` container from [Tracing - Preparation](https://goframe.org/en/docs/obs/tracing-prepare) (`GetUser` and its helper functions in the next section belong to the same `main.go` file):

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

The code above initializes the `OTLP HTTP` exporter via `otlphttp.Init` and defers `shutdown(ctx)` so buffered spans are flushed before the process exits. It then starts a `Root Span` named `main` and passes the resulting `ctx` into `GetUser` so the trace continues across nested calls.

:::note
If you are exporting to a managed cloud APM backend (such as Aliyun ARMS/SLS) or a cluster `OpenTelemetry Collector`, simply replace `endpoint` and `path` accordingly. For full OTLP options and production customization, see [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp).
:::

## Span Creation Between Methods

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

This example illustrates multi-level context propagation: pass `ctx` as the first argument to each function following standard Go convention, and use the idiomatic two-line pattern inside each function to create and finish a `Span`:

```go
ctx, span := gtrace.NewSpan(ctx, "xxx")
defer span.End()
```

Calling `defer span.End()` guarantees that the span's start and end timestamps are accurately recorded when the function returns. Passing the method or operation name as `spanName` makes the trace easy to read in the tracing UI.

## Viewing Results

After running the program, the terminal outputs:

![](https://goframe.org/markdown/8124c7049fb50f1885c70626b28869da.png)

Open `Jaeger UI` at [http://localhost:16686/search](http://localhost:16686/search) and select `tracing-inprocess` from the `Service` dropdown to see the recorded trace:

![](https://goframe.org/markdown/bd0a6f9c87f239e6730243a09de02d6d.jpg)

![](https://goframe.org/markdown/fda619bc9de75bd8040ae71d18738528.png)

Click the trace to inspect its full details—including `Span` execution order, parent-child hierarchy, timeline duration, `Attributes`, and `Events`—making it straightforward to pinpoint anomalies and performance bottlenecks:

![](https://goframe.org/markdown/a4e87a91b4ba860a8045e68b6cc34cae.png)

Here, `tracing-inprocess` is the service name configured via `serviceName` during `OTLP` initialization (corresponding to the `service.name` attribute in OpenTelemetry `Resource`). Because only a single service process is running, only one service appears. `main` is the manually created `Root Span`, and all remaining spans are its descendants. Since `GetUser` is invoked twice, the timeline clearly displays both calls along with their child calls to `GetInfo`, `GetDetail`, and `GetScores` and the duration of each step.

In `Jaeger UI`, `Tags` correspond to OpenTelemetry `Attributes`, `Logs` correspond to `Events`, and `Process` corresponds to `Resource` metadata. Subsequent chapters explore these fields in detail with HTTP and gRPC examples.
