---
title: "Tracing - Intro"
url: "https://goframe.org/en/docs/obs/tracing-intro"
markdown_url: "https://goframe.org/en/docs/obs/tracing-intro.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪"
published: "2024-11-24"
updated: "2026-12-18"
description: "Understand the background and core concepts of OpenTelemetry distributed tracing, including TracerProvider, Tracer, Span, Attributes, Events, SpanContext, Baggage, and Propagator. Verified against GoFrame v2.10.6 (OpenTelemetry Go SDK v1.45.0), showing modern attribute API usage, auto-instrumented GoFrame components, and how to toggle internal ORM/Redis spans via gf.gtrace.tracing.internal."
keywords: ["OpenTelemetry", "Distributed Tracing", "OpenTracing", "OpenCensus", "TracerProvider", "Tracer", "Span", "Attributes", "Events", "SpanContext", "Baggage", "Propagator", "GoFrame", "gtrace", "attribute", "gf.gtrace.tracing.internal"]
---

# Tracing - Intro

## OpenTelemetry

The concept of `Distributed Tracing` was pioneered by `Google` and has matured into a standardized observability discipline. Historically, two open-source specifications gained wide adoption: `OpenTracing` (under `CNCF`) and `OpenCensus` (by `Google`). To establish a single unified standard, the two communities merged to create the `OpenTelemetry` project, abbreviated as `otel`. For further background, see:

1. [Introduction to OpenTracing](https://johng.cn/observability/opentracing-introduction)
2. [Introduction to OpenTelemetry](https://johng.cn/observability/opentelemetry-introduction)

Accordingly, `GoFrame`'s tracing architecture is built directly on the `OpenTelemetry` standard (`GoFrame v2.10.6` depends on `go.opentelemetry.io/otel v1.45.0`), backed by the official Go implementations:

1. [https://github.com/open-telemetry/opentelemetry-go](https://github.com/open-telemetry/opentelemetry-go)
2. [https://github.com/open-telemetry/opentelemetry-go-contrib](https://github.com/open-telemetry/opentelemetry-go-contrib)

Major third-party observability platforms (such as `Jaeger`, `OpenTelemetry Collector`, `Grafana Tempo`, and `Prometheus`) natively support the standardized `OTLP` protocol, drastically reducing integration and maintenance overhead.

![](https://goframe.org/markdown/63ac4d816e08ea5dd6d986f4119d03e1.jpg)

## Key Concepts

Below is an overview of the core `OpenTelemetry` concepts most frequently used in application development. For deeper architectural details, refer to [OpenTelemetry Architecture](https://johng.cn/observability/opentelemetry-architecture), and for the Trace API specification and semantic conventions, refer to: [https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/trace/api.md](https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/trace/api.md)

![](https://goframe.org/en/assets/images/8fbc65f937aaac8c9b6947faa89a6964-e0357fb79deac85993c99b0c8df4fc15.png)

### TracerProvider

`TracerProvider` is responsible for creating and managing `Tracer` instances, typically supplied by the OpenTelemetry SDK or an exporter wrapper such as `otlpgrpc` or `otlphttp`. Before an external `TracerProvider` is registered, `GoFrame`'s `net/gtrace` installs a lightweight built-in default `TracerProvider` that only generates and propagates `TraceID` / `SpanID` for log correlation without attaching any `SpanProcessor` or exporting spans over the network.

### Tracer

`Tracer` is the interface for creating and managing `Span`s. A complete `Trace` consists of one or more `Span`s. The diagram below illustrates a trace made up of `8` spans:

```text
        [Span A]  ←←←(the root span)
            |
     +------+------+
     |             |
 [Span B]      [Span C] ←←←(Span C is a `ChildOf` Span A)
     |             |
 [Span D]      +---+-------+
               |           |
           [Span E]    [Span F] >>> [Span G] >>> [Span H]
                                       ↑
                                       ↑
                                       ↑
                         (Span G `FollowsFrom` Span F)
```

Viewing the same trace on a timeline makes the nesting even clearer:

```text
––|–––––––|–––––––|–––––––|–––––––|–––––––|–––––––|–––––––|–> time

 [Span A···················································]
   [Span B··············································]
      [Span D··········································]
    [Span C········································]
         [Span E·······]        [Span F··] [Span G··] [Span H··]
```

In `GoFrame`, obtain a `Tracer` via `gtrace.NewTracer`, which accepts an optional variadic name (`func NewTracer(name ...string) *Tracer`):

```go
// Specify a Tracer name
tr := gtrace.NewTracer("my-tracer")

// Omit the name to use the default empty name ""
defaultTr := gtrace.NewTracer()
```

### Span

A `Span` is the fundamental building block of a trace, representing an individual unit of work such as a function call, an `HTTP` request, or a database query. Each `Span` captures:

- Operation name (`Operation Name`)
- Start and end timestamps
- `Attributes` (`K/V` structured key-value pairs)
- `Events` (timestamped `K/V` entries)
- `SpanContext` (cross-process propagation metadata)

Because `Span` is the most frequently used object, `gtrace.NewSpan` provides a concise helper:

```go
ctx, span := gtrace.NewSpan(ctx, "business.operation")
defer span.End()
```

### Attributes

`Attributes` store structured `K/V` tags on a span, primarily for filtering and querying traces—for example, `http.method="GET"` and `http.status_code=200`. Keys must be strings, and values support strings, booleans, numeric types, and slices of those primitives. `Attributes` belong strictly to the current `Span` and are not propagated downstream via `SpanContext`.

In the `OpenTelemetry Go SDK`, construct attributes with the `go.opentelemetry.io/otel/attribute` package:

```go
import "go.opentelemetry.io/otel/attribute"

span.SetAttributes(
	attribute.String("http.address.remote", remoteAddr),
	attribute.String("http.address.local", localAddr),
	attribute.Int("http.status_code", 200),
)
```

### Events

Like `Attributes`, `Events` carry `K/V` attributes, but each event also records the exact timestamp when it occurred—making events ideal for marking point-in-time milestones such as request dispatch, response arrival, or errors.

Event attributes are likewise constructed with `trace.WithAttributes` and `go.opentelemetry.io/otel/attribute`. Note that the `attribute` package only supports primitive types and primitive slices (there is no `Any` constructor); serialize complex values such as maps or structs to strings (e.g., via `gconv.String`) before attaching them:

```go
import (
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/trace"

	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/util/gconv"
)

span.AddEvent("http.request", trace.WithAttributes(
	attribute.String("http.request.headers", gconv.String(headers)),
	attribute.String("http.request.baggage", gtrace.GetBaggageMap(ctx).String()),
))
```

### SpanContext

`SpanContext` carries the metadata required for **cross-service (cross-process) propagation**, primarily including:

- Identifiers that uniquely locate the span across services, such as `TraceID`, `SpanID`, and sampling flags (`TraceFlags`).
- `Baggage`: user-defined `K/V` data propagated across service and process boundaries for the entire trace. Compared with `Attributes`:
  - Both `key` and `value` must be strings.
  - `Baggage` is visible not only to the current `Span` but also automatically propagated to all downstream services and child spans. Use `Baggage` sparingly, as forwarding large entries on every hop adds network and `CPU` overhead.

### Propagator

A `Propagator` handles end-to-end encoding (`Inject`) and decoding (`Extract`) of context metadata across transport boundaries—for example, transmitting `TraceID`, `SpanID`, and `Baggage` from `Client` to `Server` over HTTP headers or gRPC metadata. Application developers rarely invoke a `Propagator` directly; it is primarily used by middleware, interceptors, and async messaging bridges. For cross-protocol compatibility, avoid special control characters in `TextMapPropagator` payloads. See: [https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/context/api-propagators.md](https://github.com/open-telemetry/opentelemetry-specification/blob/main/specification/context/api-propagators.md)

During package initialization, `GoFrame`'s `net/gtrace` automatically installs the following composite propagator globally:

```go
// defaultTextMapPropagator is the default propagator for context propagation between peers.
defaultTextMapPropagator = propagation.NewCompositeTextMapPropagator(
	propagation.TraceContext{},
	propagation.Baggage{},
)
```

To manually propagate trace context across asynchronous messaging systems such as Kafka or RabbitMQ, use `gtrace.Carrier` as demonstrated in [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp).

## Supported Components

:::tip
`GoFrame`'s core components fully implement the `OpenTelemetry` standard and **automatically enable** tracing with virtually zero boilerplate. When no external `TracerProvider` is registered, the framework uses its built-in default `TracerProvider` to generate and propagate `TraceID` and `SpanID` for log correlation without incurring heavy attribute recording or network export overhead.
:::

Auto-instrumented components include (but are not limited to):

| Auto-Instrumented Component | Package / Module | Description |
| --- | --- | --- |
| `HTTP Client` | `gclient` | Automatically instruments outbound `HTTP` requests and injects trace propagation headers. See the HTTP example chapters. |
| `HTTP Server` | `ghttp` | Automatically extracts incoming trace context (or starts a new trace) and writes the `Trace-Id` response header. |
| `gRPC Client` | `contrib/rpc/grpcx` | Automatically enables `UnaryTracing` / `StreamTracing` client interceptors. |
| `gRPC Server` | `contrib/rpc/grpcx` | Automatically enables `UnaryTracing` / `StreamTracing` server interceptors. |
| `Logging` | `glog` | Passing a trace-bearing `ctx` to logging calls (e.g., `g.Log().Info(ctx, ...)`) automatically embeds the `TraceID` into log entries; omitting a traced `ctx` omits the `TraceID`. |
| `ORM` | `gdb` | Passing `Ctx(ctx)` to ORM chains automatically records SQL executions as child spans in the trace. |
| `NoSQL Redis` | `gredis` | Automatically records Redis commands and durations as child spans in the trace. |
| `Utils` | `gtrace` | Provides convenient tracing helpers (`NewSpan`, `Baggage`, `Carrier`, `SafeContent`, etc.). API docs: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtrace](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtrace) |

:::note
In high-throughput database or cache workloads, you can disable internal `ORM` (`gdb`) and `Redis` (`gredis`) child spans via CLI flag `--gf.gtrace.tracing.internal=false` or environment variable `GF_GTRACE_TRACING_INTERNAL=false` (enabled by default as `true`) while keeping `HTTP` and `gRPC` boundary spans active. For all global startup controls and production OTLP configuration, see [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp).
:::

## Reference Materials

- [https://opentracing.io](https://opentracing.io/)
- [https://opencensus.io](https://opencensus.io/)
- [https://opentelemetry.io](https://opentelemetry.io/)
- [https://github.com/open-telemetry/opentelemetry-specification/tree/main/specification](https://github.com/open-telemetry/opentelemetry-specification/tree/main/specification)
