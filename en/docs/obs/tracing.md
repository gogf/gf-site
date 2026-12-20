---
title: "Service Tracing"
url: "https://goframe.org/en/docs/obs/tracing"
markdown_url: "https://goframe.org/en/docs/obs/tracing.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪"
published: "2024-11-24"
updated: "2026-12-18"
description: "Introduces the service tracing capabilities of the GoFrame framework, which implements standardized Distributed Tracing. Covers preparation, basic examples, background concepts, and gRPC examples to help developers monitor and analyze interactions between services in distributed systems, effectively improving system performance and reliability, pinpointing root causes of issues, and optimizing service architecture."
keywords: ["Service Tracing", "Distributed Tracing", "GoFrame", "GoFrame Framework", "Tracing Implementation", "Standardized Tracing", "Distributed Systems", "Tracing Features", "Telemetry", "Performance Monitoring"]
---

# Service Tracing

`GoFrame` implements standardized `Distributed Tracing` features.

## Directory Index

### 链路跟踪-最佳实践

- [TraceID Injection and Retrieval](https://goframe.org/en/docs/obs/tracing-practice-inject-traceid.md): A comprehensive guide to injecting and retrieving TraceID and SpanID in GoFrame v2.10.6. Covers automatic TraceID…

- [Tracing - Intro](https://goframe.org/en/docs/obs/tracing-intro.md): Understand the background and core concepts of OpenTelemetry distributed tracing, including TracerProvider, Tracer,…
- [Tracing - Preparation](https://goframe.org/en/docs/obs/tracing-prepare.md): Prepare a local distributed tracing environment with Jaeger and OpenTelemetry for GoFrame v2.10.6. Covers running the…
- [Tracing - Basic Example](https://goframe.org/en/docs/obs/tracing-example.md): Learn how to implement in-process method call tracing in GoFrame v2.10.6 using the OpenTelemetry OTLP HTTP exporter.…
- **[Tracing - HTTP Example](https://goframe.org/en/docs/obs/tracing-http-example.md)** (3 docs): Trace the link when using the GoFrame framework. Through two examples, demonstrating the context data transfer between…
- [Tracing - GRPC Example](https://goframe.org/en/docs/obs/tracing-grpc-example.md): Build a distributed-traced gRPC microservice using grpcx, etcd service discovery, MySQL ORM, and Redis caching in…
- [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp.md): A complete guide to OpenTelemetry OTLP distributed tracing reporting and advanced customization in GoFrame v2.10.6.…
