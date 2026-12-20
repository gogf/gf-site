---
title: "OpenTelemetry Tracing"
url: "https://goframe.org/en/docs/design/tracing"
markdown_url: "https://goframe.org/en/docs/design/tracing.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Framework Design"
category: "Framework Design"
published: "2024-11-24"
updated: "2026-12-18"
description: "Explore the end-to-end distributed tracing architecture in GoFrame, including native OpenTelemetry (OTEL) standard support, consistent ctx propagation across all core components, automatic TraceID correlation in glog, implicit HTTP and gRPC cross-service trace propagation, and production integration guides using net/gtrace, otlpgrpc, otlphttp, and grpcx."
keywords: ["GoFrame", "Distributed Tracing", "OpenTelemetry", "OTEL", "Observability", "gtrace", "gctx", "glog", "otlpgrpc", "otlphttp", "grpcx", "HTTP Trace Propagation", "gRPC Trace Propagation", "TraceID", "Span", "Context Propagation"]
---

# OpenTelemetry Tracing

Observability is essential for modern distributed systems. The industry-standard `OpenTelemetry` (`OTEL`) specification enables components and observability vendors to expose and collect telemetry data in a unified way. This article focuses on distributed tracing—a core pillar of observability—and how it is designed in `GoFrame`.

:::tip
`GoFrame` adopted `OpenTelemetry` early in its draft phase and began supporting it as soon as the `OTEL` `alpha` releases appeared. With `OTEL`'s Go implementation now mature and stable, `GoFrame` offers one of the most complete native `OTEL` integrations in the Go ecosystem, providing built-in tracing capabilities out of the box.
:::

## I. Pain Points in Project Practices

Implementing distributed tracing in real-world Go projects often runs into several recurring pain points:

### 1. Components Not Strictly Following the Standard

Even with `OTEL` available, many third-party libraries do not adhere to it strictly. Logging, `ORM`, or caching libraries often omit `ctx` (`context.Context`) parameters from their APIs, making automatic span correlation difficult.

### 2. Fragmented Third-Party Components

When a business application stitches together disparate third-party packages, several of them—such as CLI runners, configuration loaders, caches, validators, or cron schedulers—may lack `ctx` propagation altogether. Trace context is dropped as soon as execution passes through any non-compliant component.

### 3. Business Logic Accidentally Dropping Trace Context

During day-to-day feature development, it is easy for business logic to break trace continuity by creating a fresh `context.Background()` mid-request or passing a `nil` context. When an incident hits production (especially under strict enterprise SLA timelines), disconnected traces make root-cause diagnosis painful.

## II. Full-Link Tracing Design in GoFrame

### 1. Unified Framework

Because `GoFrame` is an engineered, full-featured foundational framework that provides the core components needed by production applications, it can implement the `OpenTelemetry` standard consistently across every foundational component without gaps caused by mismatched third-party libraries.

### 2. Standard Implementation Across Components

Core `GoFrame` components (`glog`, `gdb`, `gredis`, `gcache`, `gcfg`, `ghttp`, `gclient`, `gvalid`, `gcmd`, `gcron`, etc.) uniformly accept `ctx context.Context` and follow `OTEL` conventions internally to create spans and attach structured attributes, ensuring seamless end-to-end trace propagation.

### 3. Built-In Log Correlation

In production troubleshooting, correlating traces with logs is essential. `GoFrame`'s logging component (`glog`) natively implements `OTEL` integration: whenever you log with a request context (e.g., `g.Log().Info(ctx, ...)`), the current `TraceID` and related trace metadata are automatically included without manual string formatting.

### 4. Trace Continuity Guarantees (Engineering Conventions & Defaults)

To minimize accidental context loss across projects, `GoFrame` combines compile-time API constraints with sane defaults:

- **Compile-time API discipline**: Framework component methods consistently require `ctx context.Context` as their first parameter, so missing context arguments are caught immediately by the Go compiler.
- **Out-of-the-box default trace provider**: During initialization, `net/gtrace` sets up an in-process default `TracerProvider` and W3C `TraceContext` + `Baggage` `TextMapPropagator`. Even before configuring an external `OTLP` backend, `TraceID` generation, log correlation, and cross-service propagation work automatically.
- **Business-code practices and CI linting**: Note that the `gf` CLI does not ship a dedicated static trace-loss checker subcommand. In business code, teams should consistently forward upstream `ctx` (and use `g.Go(ctx, ...)` or `r.GetNeverDoneCtx()` for async goroutines), and can optionally enable standard Go static analyzers such as `golangci-lint` (`contextcheck`) in CI pipelines to detect accidental `context.Background()` disconnections.

### 5. Implicit Cross-Service Trace Propagation

Cross-service tracing relies on unified transport components. For the two most common protocols—`HTTP` and `gRPC`—`GoFrame` provides `HTTP Client/Server` (`gclient` / `ghttp`) and `gRPC Client/Server` (`contrib/rpc/grpcx`) with built-in trace propagation. To maximize ease of integration and hide header injection/extraction boilerplate, propagation is **implicitly implemented** under the hood and completely transparent to application code.

## III. Integration Guide and Related Components

The following core package and `contrib/` modules power distributed tracing in `GoFrame v2.10`:

| Package / Module | Purpose |
| --- | --- |
| `github.com/gogf/gf/v2/net/gtrace` | Core `OpenTelemetry` wrapper providing the default `TracerProvider`, W3C `TraceContext` / `Baggage` propagation, `gtrace.NewSpan`, `gtrace.GetTraceID`, and related helpers |
| `github.com/gogf/gf/contrib/trace/otlpgrpc/v2` | `OTLP/gRPC` exporter initializer (`otlpgrpc.Init`) for shipping spans to Jaeger, Grafana Tempo, OpenTelemetry Collector, and other OTLP backends |
| `github.com/gogf/gf/contrib/trace/otlphttp/v2` | `OTLP/HTTP` exporter initializer (`otlphttp.Init`) for exporting spans over HTTP |
| `github.com/gogf/gf/contrib/rpc/grpcx/v2` | `gRPC` microservice wrapper with built-in client and server OpenTelemetry tracing interceptors |

For step-by-step setup instructions and complete examples, continue with:

- [Service Observability](https://goframe.org/en/docs/obs)
- [Service Tracing](https://goframe.org/en/docs/obs/tracing)
- [Tracing - OTLP Export and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp)
- [Tracing - HTTP Examples](https://goframe.org/en/docs/obs/tracing-http-example)
- [Tracing - gRPC Example](https://goframe.org/en/docs/obs/tracing-grpc-example)
