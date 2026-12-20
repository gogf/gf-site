---
title: "Distributed Tracing"
url: "https://goframe.org/en/docs/components/net-gtrace"
markdown_url: "https://goframe.org/en/docs/components/net-gtrace.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking"
published: "2026-12-18"
updated: "2026-12-18"
description: "Overview and navigation bridge for GoFrame net/gtrace distributed tracing component built on OpenTelemetry, summarizing Tracer and Span helpers, TraceID/SpanID extraction and injection, Baggage propagation, Carrier serialization, CommonLabels, payload truncation, and runtime flags."
keywords: ["GoFrame", "GoFrame Framework", "gtrace", "Tracing", "Distributed Tracing", "OpenTelemetry", "TraceID", "SpanID", "Tracer", "Span", "Baggage", "Carrier", "Propagator", "CommonLabels", "SafeContent", "OTLP", "Observability", "Network Component"]
---

# Distributed Tracing

## Introduction

The `gtrace` component (`github.com/gogf/gf/v2/net/gtrace`) provides a convenient wrapper around the standard `OpenTelemetry` (`go.opentelemetry.io/otel`) distributed tracing specification. Core GoFrame components (`ghttp`, `gclient`, `gdb`, `gredis`, `glog`, `gproc`, `grpcx`, etc.) integrate with `gtrace` by default for out-of-the-box end-to-end tracing and automatic `TraceID` log correlation.

Even without an external tracing backend, `gtrace` initializes a lightweight default `TracerProvider` and composite `W3C TraceContext` + `Baggage` propagator on package init so `TraceID`/`SpanID` generation and cross-service propagation work immediately. Registering an `OTLP` exporter (`contrib/trace/otlphttp` or `contrib/trace/otlpgrpc`) seamlessly forwards traces to platforms such as `Jaeger`, `Zipkin`, or `OpenTelemetry Collector`.

**API Reference**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtrace](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtrace)

For tracing concepts, `HTTP`/`gRPC` tutorials, and `OTLP` exporter configuration, please refer to the [Service Tracing](https://goframe.org/en/docs/obs/tracing) section.

## Core Objects and Common Functions

| Category | Core Types / Functions | Description |
| --- | --- | --- |
| `Tracer` & `Span` | `NewTracer(name...)`, `NewSpan(ctx, spanName, opts...)` | Wraps `trace.Tracer` and `trace.Span` to simplify manual instrumentation and child span creation. |
| ID Extraction & Injection | `GetTraceID(ctx)`, `GetSpanID(ctx)`, `WithTraceID(ctx, traceID)`, `WithUUID(ctx, uuid)` | Extracts the active `TraceID`/`SpanID` from context, or injects a custom 32-char hex `TraceID` / `UUID` for downstream propagation. |
| `Baggage` Propagation | `NewBaggage(ctx)`, `SetBaggageValue`, `SetBaggageMap`, `GetBaggageMap`, `GetBaggageVar` | Propagates custom business key-value pairs (such as tenant ID or canary flags) across distributed boundaries via OpenTelemetry `Baggage`. |
| Propagator & Carrier | `GetDefaultTextMapPropagator()`, `CheckSetDefaultTextMapPropagator()`, `NewCarrier(data...)` | Provides the default composite `TraceContext` + `Baggage` `TextMapPropagator` and a JSON-serializable `Carrier` (`map[string]any`). |
| Common Labels & Safe Content | `CommonLabels()`, `SafeContent(data)`, `SafeContentForHttp(data, header)` | `CommonLabels()` returns hostname and intranet IP attributes; `SafeContent*` truncates oversized payloads by `MaxContentLogSize()` and automatically decompresses `gzip` bodies for HTTP. |
| Runtime Inspection | `IsUsingDefaultProvider()`, `IsTracingInternal()`, `MaxContentLogSize()` | Reports whether the default provider is active, whether internal component spans are enabled, and the active payload log limit. |

## Runtime Configuration Flags

`gtrace` supports controlling runtime behavior via command-line arguments or environment variables:

| CLI Flag | Environment Variable | Default | Description |
| --- | --- | --- | --- |
| `gf.gtrace.tracing.internal` | `GF_GTRACE_TRACING_INTERNAL` | `true` | Controls whether internal framework component spans (database, cache, internal helpers) are recorded; set to `false` in high-throughput workloads to reduce overhead. |
| `gf.gtrace.max.content.log.size` | `GF_GTRACE_MAX_CONTENT_LOG_SIZE` | `524288` (`512 KB`) | Maximum payload length recorded by `SafeContent` / `SafeContentForHttp`; longer content is truncated with `...`. |

## Related Documentation

- [Service Tracing](https://goframe.org/en/docs/obs/tracing)
- [Tracing - Intro](https://goframe.org/en/docs/obs/tracing-intro)
- [Tracing - Preparation](https://goframe.org/en/docs/obs/tracing-prepare)
- [Tracing - Basic Example](https://goframe.org/en/docs/obs/tracing-example)
- [Tracing - GRPC Example](https://goframe.org/en/docs/obs/tracing-grpc-example)
- [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp)
