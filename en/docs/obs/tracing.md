---
title: "Service Tracing"
url: "https://goframe.org/en/docs/obs/tracing"
markdown_url: "https://goframe.org/en/docs/obs/tracing.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪"
published: "2024-11-24"
updated: "2024-11-24"
description: "The GoFrame framework supports service link tracing by implementing standardized distributed link tracing, helping developers monitor and analyze the interaction process between services. Utilizing this feature can effectively improve the system's performance and reliability, help pinpoint problem sources, optimize service architecture, and ensure efficient operation of the system in complex environments."
keywords: ["Service Link Tracing", "Distributed Link Tracing", "GoFrame", "GoFrame Framework", "Link Tracing Implementation", "Standardized Link Tracing", "Distributed Systems", "Tracing Features", "Service Tracing", "Performance Monitoring"]
---

# Service Tracing

`GoFrame` implements standardized Distributed Tracing features.

## Directory Index

### 链路跟踪-最佳实践

- [TraceID Injection and Retrieval](https://goframe.org/en/docs/obs/tracing-practice-inject-traceid.md): How to inject and retrieve TraceID using the GoFrame framework in tracing. TraceID is an important identifier for…

- [Tracing - Intro](https://goframe.org/en/docs/obs/tracing-intro.md): The background and important concepts of the OpenTelemetry project, including components like TracerProvider, Tracer,…
- [Tracing - Preparation](https://goframe.org/en/docs/obs/tracing-prepare.md): Implement tracing with Jaeger in the GoFrame framework. We will demonstrate how to introduce distributed tracing in a…
- [Tracing - Basic Example](https://goframe.org/en/docs/obs/tracing-example.md): Using GoFrame for tracing in a single process by creating a Root Span to trace method call chains and viewing results…
- **[Tracing - HTTP Example](https://goframe.org/en/docs/obs/tracing-http-example.md)** (3 docs): Trace the link when using the GoFrame framework. Through two examples, demonstrating the context data transfer between…
- [Tracing - GRPC Example](https://goframe.org/en/docs/obs/tracing-grpc-example.md): Develop a simple GRPC server and client using the GoFrame framework, and add tracing features to GRPC microservices.…
