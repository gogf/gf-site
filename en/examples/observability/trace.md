---
title: "Tracing"
url: "https://goframe.org/en/examples/observability/trace"
markdown_url: "https://goframe.org/en/examples/observability/trace.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Examples"
category: "Examples / observability / trace"
published: "2025-01-23"
updated: "2026-12-18"
description: "A comprehensive collection of distributed tracing examples in the GoFrame framework built on the OpenTelemetry standard. Covers HTTP service tracing, combined HTTP request and database tracing, gRPC service tracing, in-process cross-component tracing, in-process gRPC call tracing, OTLP exporter configuration, multi-process distributed tracing, and custom Tracing Provider implementations. Demonstrates core capabilities including automatic instrumentation, Span creation and propagation, attribute tagging, exception capture, context propagation, and Jaeger/Zipkin integration. Ideal for microservice call-chain visualization, performance bottleneck analysis, distributed transaction tracking, root-cause error analysis, and call-chain monitoring in complex systems."
keywords: ["tracing", "monitoring", "opentelemetry", "goframe"]
---

# Tracing Examples

Github Source: https://github.com/gogf/examples/tree/main/observability/trace

## Introduction

This category contains example code related to distributed tracing in the GoFrame framework. These examples demonstrate how to use GoFrame's tracing features across different scenarios.

## Notes

1. The example code is primarily intended for demonstration purposes.
2. Adjust configurations and implementations according to your actual requirements when using them in production environments.

## Example List

## Directory Index

- **[In-Process Service (HTTP Exporter)](https://goframe.org/en/examples/observability/trace/inprocess.md)** (1 docs): Demonstrates distributed tracing in single-process applications using GoFrame v2.10.6 and the OTLP HTTP-based…
- **[gRPC with Database](https://goframe.org/en/examples/observability/trace/grpc-with-db.md)** (1 docs): Demonstrates comprehensive distributed tracing in gRPC services with database operations using GoFrame and…
- **[HTTP Service](https://goframe.org/en/examples/observability/trace/http.md)** (1 docs): Demonstrates comprehensive distributed tracing implementation in HTTP services using GoFrame with OpenTelemetry…
- **[HTTP with Database](https://goframe.org/en/examples/observability/trace/http-with-db.md)** (1 docs): Demonstrates end-to-end distributed tracing for HTTP services interacting with MySQL and Redis using GoFrame and…
- **[In-Process Service (gRPC Exporter)](https://goframe.org/en/examples/observability/trace/inprocess-grpc.md)** (1 docs): Demonstrates distributed tracing implementation in single-process applications using GoFrame with high-performance gRPC…
- **[OpenTelemetry Example](https://goframe.org/en/examples/observability/trace/otlp.md)** (1 docs): Demonstrates comprehensive OpenTelemetry trace data export methods in GoFrame using OTLP protocol with both gRPC and…
- **[Multi-Process Example](https://goframe.org/en/examples/observability/trace/processes.md)** (1 docs): Demonstrates comprehensive distributed tracing across multiple processes using GoFrame's process management approaches…
- **[OpenTelemetry Provider Examples](https://goframe.org/en/examples/observability/trace/provider.md)** (1 docs): Demonstrates comprehensive OpenTelemetry trace provider configurations in GoFrame including gRPC and HTTP exporters…
