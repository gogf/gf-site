---
title: "Tracing - Preparation"
url: "https://goframe.org/en/docs/obs/tracing-prepare"
markdown_url: "https://goframe.org/en/docs/obs/tracing-prepare.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪"
published: "2024-11-24"
updated: "2026-12-18"
description: "Prepare a local distributed tracing environment with Jaeger and OpenTelemetry for GoFrame v2.10.6. Covers running the Jaeger all-in-one Docker container with native OTLP gRPC (4317) and OTLP HTTP (4318) ports, locating the official example repository, and initializing tracing cleanly via the otlphttp and otlpgrpc wrapper modules."
keywords: ["GoFrame", "GoFrame framework", "OpenTelemetry", "Jaeger", "Distributed Tracing", "Tracing", "Docker", "OTLP", "OTLP HTTP", "OTLP GRPC", "otlphttp", "otlpgrpc", "4317", "4318", "Example Code"]
---

# Tracing - Preparation

After gaining a preliminary understanding of `OpenTelemetry` concepts, let's use `Jaeger` as our backend to demonstrate how to implement distributed tracing in `GoFrame`.

## Jaeger

[Jaeger](https://www.jaegertracing.io/) (`/ˈyā-gər/`) is an open-source distributed tracing system originally created by `Uber` and now a graduated `CNCF` project with native `OpenTelemetry` and `OTLP` support. Throughout this guide we use `Jaeger` to visualize distributed traces. Below is the classic `OpenTracing + Jaeger` architecture diagram, which applies equally when working with `OpenTelemetry`:

![](https://goframe.org/markdown/cd8d6734e501e9ac4917920666cb0867.png)

## Starting a Local Jaeger Instance

`Jaeger` provides an `all-in-one` container image with native `OTLP gRPC` (port `4317`) and `OTLP HTTP` (port `4318`) ingestion enabled by default, making local testing effortless:

```bash
docker run --rm --name jaeger \
  -e COLLECTOR_ZIPKIN_HOST_PORT=:9411 \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 14250:14250 \
  -p 14268:14268 \
  -p 14269:14269 \
  -p 9411:9411 \
  jaegertracing/all-in-one:1.64.0
```

Key ports:
- `16686`: `Jaeger UI` web console
- `4317`: `OTLP gRPC` trace receiver port (for `otlpgrpc`)
- `4318`: `OTLP HTTP` trace receiver port (for `otlphttp`, default path `/v1/traces`)

Reference documentation:
- `Jaeger all-in-one` V1 docs: [https://www.jaegertracing.io/docs/1.64/getting-started/](https://www.jaegertracing.io/docs/1.64/getting-started/)
- `Jaeger all-in-one` V2 docs: [https://www.jaegertracing.io/docs/2.1/getting-started/](https://www.jaegertracing.io/docs/2.1/getting-started/)

If pulling the `Docker` image is slow in your network environment, consider configuring a nearby Docker registry mirror.

Once the container is running, open `Jaeger UI` at [http://localhost:16686](http://localhost:16686/):

![](https://goframe.org/markdown/870c4c69cfd848787f88b074f0879519.png)

## Example Code Repository

Complete distributed tracing examples are maintained in the official `GoFrame` examples repository: [https://github.com/gogf/examples/tree/main/observability/trace](https://github.com/gogf/examples/tree/main/observability/trace)

:::tip
The legacy standalone `Jaeger` exporter module was removed in `GoFrame v2.8.0` following `OpenTelemetry`'s deprecation of the Jaeger exporter. Modern `Jaeger` containers natively expose `OTLP` receiver ports (`4317` for gRPC and `4318` for HTTP), so simply use the official `otlphttp` or `otlpgrpc` wrapper modules below to export spans to `Jaeger`, `OpenTelemetry Collector`, or managed cloud APM backends.
:::

## OTLP HTTP Wrapper Module

For quick integration, `GoFrame` provides an official `OTLP HTTP` initialization module at: [https://github.com/gogf/gf/tree/master/contrib/trace/otlphttp](https://github.com/gogf/gf/tree/master/contrib/trace/otlphttp)

Install the module:

```bash
go get -u github.com/gogf/gf/contrib/trace/otlphttp/v2
```

Standard initialization targeting the local `Jaeger` container above (port `4318`, path `/v1/traces`):

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	const (
		serviceName = "demo-http-service"
		endpoint    = "127.0.0.1:4318"
		path        = "/v1/traces"
	)

	ctx := gctx.New()
	shutdown, err := otlphttp.Init(serviceName, endpoint, path)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	// Start business logic...
}
```

## OTLP GRPC Wrapper Module

Similarly, `GoFrame` provides an official `OTLP gRPC` initialization module at: [https://github.com/gogf/gf/tree/master/contrib/trace/otlpgrpc](https://github.com/gogf/gf/tree/master/contrib/trace/otlpgrpc)

Install the module:

```bash
go get -u github.com/gogf/gf/contrib/trace/otlpgrpc/v2
```

Standard initialization targeting the local `Jaeger` container above (port `4317`, pass `""` when no authentication token is required):

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlpgrpc/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	const (
		serviceName = "demo-grpc-service"
		endpoint    = "127.0.0.1:4317"
		traceToken  = ""
	)

	ctx := gctx.New()
	shutdown, err := otlpgrpc.Init(serviceName, endpoint, traceToken)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	// Start business logic...
}
```

:::note
For full parameter details, default behaviors (`gzip` compression, `AlwaysSample`, `BatchSpanProcessor`, and `1s` graceful shutdown timeout), production `TLS` / ratio-based sampling customization, `OpenTelemetry Collector` setup, and global `gtrace` startup flags, see [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp).
:::
