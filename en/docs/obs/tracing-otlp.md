---
title: "Tracing - OTLP Reporting and Custom Configuration"
url: "https://goframe.org/en/docs/obs/tracing-otlp"
markdown_url: "https://goframe.org/en/docs/obs/tracing-otlp.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪"
published: "2026-12-18"
updated: "2026-12-18"
description: "A complete guide to OpenTelemetry OTLP distributed tracing reporting and advanced customization in GoFrame v2.10.6. Explains the official otlpgrpc.Init and otlphttp.Init wrapper modules (parameters, Authentication header, gzip compression, BatchSpanProcessor, and graceful shutdown), standard setups for local Jaeger (4317/4318) and OpenTelemetry Collector, production custom sdk/trace.TracerProvider configuration (TLS, ParentBased ratio sampling, custom Resource, and propagator registration), global startup flags (gf.gtrace.tracing.internal and gf.gtrace.max.content.log.size), and exported gtrace utilities (Carrier, SafeContent, SafeContentForHttp)."
keywords: ["GoFrame", "GoFrame framework", "distributed tracing", "OpenTelemetry", "OTLP", "otlpgrpc", "otlphttp", "Jaeger", "OpenTelemetry Collector", "TracerProvider", "ParentBased", "TraceIDRatioBased", "gtrace", "Carrier", "SafeContent", "SafeContentForHttp", "gf.gtrace.tracing.internal", "gf.gtrace.max.content.log.size"]
---

# Tracing - OTLP Reporting and Custom Configuration

## Introduction

With the `OpenTelemetry Protocol (OTLP)` now the industry standard for distributed tracing, the legacy standalone `jaeger` exporter module has been removed from `GoFrame`. Modern tracing backends—including `Jaeger v1.35+` / `v2`, `OpenTelemetry Collector`, Grafana Tempo, and managed cloud APM services—natively accept `OTLP gRPC` (default port `4317`) and `OTLP HTTP` (default port `4318`, path `/v1/traces`).

Before an external `TracerProvider` is registered, `net/gtrace` initializes a lightweight built-in default `TracerProvider` (with no `SpanProcessor`, so nothing is exported—it only generates and propagates `TraceID` / `SpanID` for log correlation) along with the default composite `TraceContext + Baggage` propagator. Once you call `otlpgrpc.Init`, `otlphttp.Init`, or register a custom provider via `otel.SetTracerProvider`, `gtrace.IsUsingDefaultProvider()` becomes `false`, and full span collection automatically activates across `ghttp`, `gclient`, `grpcx`, `gdb` (ORM), and `gredis`.

## Official `OTLP` Wrapper Modules: `otlpgrpc` and `otlphttp`

For rapid onboarding, `GoFrame` maintains two official OTLP wrapper modules (built on OpenTelemetry Go SDK `v1.45.0` in `v2.10.6`):

```bash
# OTLP gRPC tracing module
go get -u github.com/gogf/gf/contrib/trace/otlpgrpc/v2

# OTLP HTTP tracing module
go get -u github.com/gogf/gf/contrib/trace/otlphttp/v2
```

### Initialization Signatures and Parameters

```go
// contrib/trace/otlpgrpc
func Init(serviceName, endpoint, traceToken string) (func(ctx context.Context), error)

// contrib/trace/otlphttp
func Init(serviceName, endpoint, path string) (func(ctx context.Context), error)
```

| Module | Parameter | Description | Example |
| --- | --- | --- | --- |
| `otlpgrpc.Init` | `serviceName` | Service name displayed in the tracing backend (written to `service.name`) | `"order-service"` |
| `otlpgrpc.Init` | `endpoint` | OTLP gRPC collector `host:port` (without scheme) | `"127.0.0.1:4317"` |
| `otlpgrpc.Init` | `traceToken` | Authentication token sent in the `{"Authentication": traceToken}` header; pass `""` for unauthenticated local backends | `""` or `"your-token"` |
| `otlphttp.Init` | `serviceName` | Service name displayed in the tracing backend (written to `service.name`) | `"order-service"` |
| `otlphttp.Init` | `endpoint` | OTLP HTTP collector `host:port` (without `http://` scheme) | `"127.0.0.1:4318"` |
| `otlphttp.Init` | `path` | OTLP HTTP ingest URL path | `"/v1/traces"` |

### Built-in Defaults Comparison

| Behavior | `otlpgrpc.Init` | `otlphttp.Init` |
| --- | --- | --- |
| Transport Security | `otlptracegrpc.WithInsecure()` (plaintext, TLS disabled) | `otlptracehttp.WithInsecure()` (plaintext HTTP, TLS disabled) |
| Compression | `otlptracegrpc.WithCompressor(gzip.Name)` (`gzip` enabled) | `otlptracehttp.WithCompression(1)` (`otlptracehttp.GzipCompression`) |
| Sampler | `trace.AlwaysSample()` (100% sampling) | `trace.AlwaysSample()` (100% sampling) |
| Span Processor | `trace.NewBatchSpanProcessor(traceExp)` (async batching) | `trace.NewBatchSpanProcessor(traceExp)` (async batching) |
| Resource Attributes | Detects env, process, telemetry SDK, host, and attaches `service.name`, `host.name`, and `hostname` (resolved intranet/host IP) | Same |
| Propagator | Composite `TraceContext` + `Baggage` propagator | Composite `TraceContext` + `Baggage` propagator |
| Graceful Shutdown | Returns `func(ctx context.Context)` that derives a **`1s` timeout** context and calls `tracerProvider.Shutdown` | Same |

:::warning
Notice that the returned shutdown callback has signature `func(ctx context.Context)`. Always pass `ctx` when deferring it (`defer shutdown(ctx)`) so buffered spans are flushed before process termination.
:::

## Connecting to Local / Self-Hosted Jaeger and OpenTelemetry Collector

After starting a local `Jaeger all-in-one` container (exposing OTLP gRPC `4317`, OTLP HTTP `4318`, and UI `16686`; see [Tracing - Preparation](https://goframe.org/en/docs/obs/tracing-prepare)), connect directly via `otlpgrpc` or `otlphttp`.

### Connecting via `OTLP gRPC (:4317)`

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlpgrpc/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// Local Jaeger / OpenTelemetry Collector requires no auth token; pass an empty string.
	shutdown, err := otlpgrpc.Init("demo-grpc-otlp", "127.0.0.1:4317", "")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	s := g.Server()
	s.SetPort(8000)
	s.BindHandler("/hello", func(r *ghttp.Request) {
		reqCtx, span := gtrace.NewSpan(r.Context(), "business.handle")
		defer span.End()

		g.Log().Infof(reqCtx, "handling request, traceId=%s", gtrace.GetTraceID(reqCtx))
		r.Response.Write("Hello OTLP gRPC")
	})
	s.Run()
}
```

### Connecting via `OTLP HTTP (:4318 + /v1/traces)`

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// Standard OTLP HTTP trace endpoint path for Jaeger / OpenTelemetry Collector is /v1/traces.
	shutdown, err := otlphttp.Init("demo-http-otlp", "127.0.0.1:4318", "/v1/traces")
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	s := g.Server()
	s.SetPort(8000)
	s.BindHandler("/hello", func(r *ghttp.Request) {
		reqCtx, span := gtrace.NewSpan(r.Context(), "business.handle")
		defer span.End()

		g.Log().Infof(reqCtx, "handling request, traceId=%s", gtrace.GetTraceID(reqCtx))
		r.Response.Write("Hello OTLP HTTP")
	})
	s.Run()
}
```

### OpenTelemetry Collector Reference Configuration

In production clusters, applications typically report spans to a sidecar or cluster-level `OpenTelemetry Collector`, which centrally handles tail sampling, redaction, and fan-out. A minimal `otel-collector-config.yaml` looks like:

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  batch:
    timeout: 5s
    send_batch_size: 1024

exporters:
  otlp/jaeger:
    endpoint: jaeger-collector:4317
    tls:
      insecure: true

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [batch]
      exporters: [otlp/jaeger]
```

## Production Custom `sdk/trace.TracerProvider`

`otlpgrpc.Init` and `otlphttp.Init` are designed as zero-boilerplate helpers that default to plaintext transport (`WithInsecure`) and 100% sampling (`AlwaysSample`). Construct a custom `sdk/trace.TracerProvider` directly when your production deployment requires:

- **TLS / mTLS transport security** instead of plaintext connections;
- **Ratio-based sampling** such as `ParentBased(TraceIDRatioBased(0.1))` (sampling 10% of root requests while respecting upstream sampling decisions to control storage cost under high QPS);
- **Custom `Resource` attributes** such as `service.version`, `deployment.environment`, or Kubernetes pod/region labels;
- **Tuned `BatchSpanProcessor`** queue limits, batch sizes, export timeouts, or a longer graceful `Shutdown` timeout;
- **Custom authentication headers** (e.g., `Authorization: Bearer ...` or tenant headers instead of `Authentication`).

When registering a custom provider, always complete both global bindings:
1. Call `otel.SetTracerProvider(tp)` to replace GoFrame's default internal `TracerProvider`;
2. Call `gtrace.CheckSetDefaultTextMapPropagator()` (or explicitly call `otel.SetTextMapPropagator(...)`) so cross-service `HTTP` / `gRPC` calls continue propagating `TraceContext` and `Baggage`.

### Production Custom `TracerProvider` Example

```go
package main

import (
	"context"
	"time"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.24.0"
	"google.golang.org/grpc/credentials"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

func initCustomTracerProvider(ctx context.Context) (func(context.Context) error, error) {
	// 1. Load TLS credentials (use credentials.NewClientTLSFromFile("/path/to/ca.crt", "") for custom CAs).
	creds := credentials.NewClientTLSFromCert(nil, "")

	// 2. Create OTLP gRPC exporter with TLS, gzip compression, and custom auth headers.
	exporter, err := otlptracegrpc.New(
		ctx,
		otlptracegrpc.WithEndpoint("otel-collector.example.com:4317"),
		otlptracegrpc.WithTLSCredentials(creds),
		otlptracegrpc.WithCompressor("gzip"),
		otlptracegrpc.WithHeaders(map[string]string{
			"authorization": "Bearer your-production-token",
		}),
	)
	if err != nil {
		return nil, err
	}

	// 3. Build Resource with service and deployment metadata.
	res, err := resource.New(
		ctx,
		resource.WithFromEnv(),
		resource.WithHost(),
		resource.WithProcess(),
		resource.WithTelemetrySDK(),
		resource.WithAttributes(
			semconv.ServiceNameKey.String("order-service"),
			semconv.ServiceVersionKey.String("v2.3.0"),
			attribute.String("deployment.environment", "prod"),
		),
	)
	if err != nil {
		return nil, err
	}

	// 4. Create TracerProvider with ParentBased 10% sampling and custom batching limits.
	tp := sdktrace.NewTracerProvider(
		sdktrace.WithSampler(sdktrace.ParentBased(sdktrace.TraceIDRatioBased(0.1))),
		sdktrace.WithResource(res),
		sdktrace.WithBatcher(
			exporter,
			sdktrace.WithMaxQueueSize(4096),
			sdktrace.WithMaxExportBatchSize(512),
			sdktrace.WithBatchTimeout(5*time.Second),
			sdktrace.WithExportTimeout(10*time.Second),
		),
	)

	// 5. Register globally and ensure the default TextMapPropagator is active.
	otel.SetTracerProvider(tp)
	gtrace.CheckSetDefaultTextMapPropagator()

	return tp.Shutdown, nil
}

func main() {
	ctx := gctx.New()
	shutdown, err := initCustomTracerProvider(ctx)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer func() {
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := shutdown(shutdownCtx); err != nil {
			g.Log().Errorf(shutdownCtx, "shutdown tracer provider failed: %+v", err)
		}
	}()

	// Application startup logic ...
	g.Log().Infof(ctx, "using default provider: %v", gtrace.IsUsingDefaultProvider())
}
```

## Global `gtrace` Startup Flags and Environment Variables

During package `init()`, `net/gtrace` reads two global control knobs via `command.GetOptWithEnv`, supporting both CLI flags and OS environment variables (CLI flags take precedence over environment variables):

| Key | CLI Flag | Environment Variable | Default | Getter | Description |
| --- | --- | --- | --- | --- | --- |
| `gf.gtrace.tracing.internal` | `--gf.gtrace.tracing.internal=false` | `GF_GTRACE_TRACING_INTERNAL=false` | `true` | `gtrace.IsTracingInternal()` | Controls whether internal framework components—`database/gdb` ORM SQL queries and `contrib/nosql/redis` commands—emit child spans. Setting to `false` reduces span volume in high-throughput DB/cache workloads while keeping HTTP/gRPC spans active |
| `gf.gtrace.max.content.log.size` | `--gf.gtrace.max.content.log.size=65536` | `GF_GTRACE_MAX_CONTENT_LOG_SIZE=65536` | `524288` (`512 * 1024`, measured in runes) | `gtrace.MaxContentLogSize()` | Maximum character (`rune`) count kept by `gtrace.SafeContent` and `gtrace.SafeContentForHttp` before truncating with `"..."`, preventing oversized bodies from bloating span payloads |

:::note
Both controls are parsed once during `net/gtrace`'s package `init()`. They must be provided before process startup via environment variables or CLI arguments; mutating environment variables at runtime has no effect.
:::

Startup examples:

```bash
# Configure via environment variables
export GF_GTRACE_TRACING_INTERNAL=false
export GF_GTRACE_MAX_CONTENT_LOG_SIZE=65536
./app

# Override via CLI flags (higher priority than environment variables)
./app --gf.gtrace.tracing.internal=false --gf.gtrace.max.content.log.size=65536
```

## Exported `gtrace` Utility APIs

In addition to `gtrace.NewSpan`, `gtrace.GetTraceID`, `gtrace.GetSpanID`, and the `Baggage` helpers, `net/gtrace` exports several utilities useful in custom middleware and asynchronous pipelines:

| API | Signature | Description |
| --- | --- | --- |
| `IsUsingDefaultProvider` | `IsUsingDefaultProvider() bool` | Reports whether the global `TracerProvider` is still GoFrame's default no-export internal provider |
| `IsTracingInternal` | `IsTracingInternal() bool` | Reports whether internal component (ORM / Redis) span recording is enabled |
| `MaxContentLogSize` | `MaxContentLogSize() int` | Returns the content truncation threshold in runes (default `512 * 1024`) |
| `CommonLabels` | `CommonLabels() []attribute.KeyValue` | Returns common host attribute labels (`hostname`, `ip.intranet`, `host.name`) |
| `CheckSetDefaultTextMapPropagator` | `CheckSetDefaultTextMapPropagator()` | Installs the default composite `TraceContext + Baggage` propagator if no global propagator is configured |
| `GetDefaultTextMapPropagator` | `GetDefaultTextMapPropagator() propagation.TextMapPropagator` | Returns GoFrame's default composite propagator |
| `NewCarrier` / `Carrier` | `NewCarrier(data ...map[string]any) Carrier` | A `map[string]any` implementing OpenTelemetry `propagation.TextMapCarrier` (`Get`, `Set`, `Keys`, `MustMarshal`, `String`), ideal for propagating trace context across message queues, WebSockets, or async jobs |
| `SafeContent` | `SafeContent(data []byte) string` | Truncates content safely at `MaxContentLogSize()` runes (preserving multi-byte UTF-8 boundaries) and appends `"..."` when truncated |
| `SafeContentForHttp` | `SafeContentForHttp(data []byte, header http.Header) (string, error)` | Inspects `Content-Encoding` (case-insensitive, supporting comma-separated values and parameters like `gzip; level=1`), transparently decompresses gzip bodies, and truncates via `SafeContent` |

### Propagating Trace Context Across Async Messaging (MQ) with `gtrace.Carrier`

In Kafka, RabbitMQ, or RocketMQ pipelines, use `gtrace.Carrier` to inject tracing headers into outgoing messages and extract them in the consumer so both sides share the same `TraceID`:

```go
package main

import (
	"context"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/trace"

	"github.com/gogf/gf/v2/encoding/gjson"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

// Producer: inject TraceContext / Baggage from ctx into a Carrier and serialize to JSON.
func produceMessage(ctx context.Context) []byte {
	ctx, span := gtrace.NewSpan(ctx, "mq.produce", trace.WithSpanKind(trace.SpanKindProducer))
	defer span.End()

	carrier := gtrace.NewCarrier()
	otel.GetTextMapPropagator().Inject(ctx, carrier)

	g.Log().Infof(ctx, "produced trace carrier: %s", carrier.String())
	return carrier.MustMarshal()
}

// Consumer: unmarshal into a map, wrap as Carrier, and extract the upstream trace context.
func consumeMessage(payload []byte) {
	data := gjson.New(payload).Map()
	carrier := gtrace.NewCarrier(data)

	ctx := otel.GetTextMapPropagator().Extract(gctx.New(), carrier)
	ctx, span := gtrace.NewSpan(ctx, "mq.consume", trace.WithSpanKind(trace.SpanKindConsumer))
	defer span.End()

	g.Log().Infof(ctx, "consumed under traceId=%s", gtrace.GetTraceID(ctx))
}
```

### Safely Recording Payloads with `SafeContent` and `SafeContentForHttp`

When capturing request or response bodies in custom HTTP middleware or RPC interceptors, use `SafeContent` and `SafeContentForHttp` to handle gzip decompression and size truncation automatically:

```go
package main

import (
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/trace"

	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
)

func TraceBodyMiddleware(r *ghttp.Request) {
	ctx := r.Context()
	span := trace.SpanFromContext(ctx)

	// Automatically handles Content-Encoding: gzip and truncates by gf.gtrace.max.content.log.size.
	safeReqBody, err := gtrace.SafeContentForHttp(r.GetBody(), r.Header)
	if err == nil && safeReqBody != "" {
		span.SetAttributes(attribute.String("http.request.body", safeReqBody))
	}

	r.Middleware.Next()

	// Truncate raw byte payloads safely using SafeContent.
	safeRespBody := gtrace.SafeContent(r.Response.Buffer())
	if safeRespBody != "" {
		span.SetAttributes(attribute.String("http.response.body", safeRespBody))
	}
}
```
