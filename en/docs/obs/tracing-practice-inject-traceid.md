---
title: "TraceID Injection and Retrieval"
url: "https://goframe.org/en/docs/obs/tracing-practice-inject-traceid"
markdown_url: "https://goframe.org/en/docs/obs/tracing-practice-inject-traceid.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪 / 链路跟踪-最佳实践"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to injecting and retrieving TraceID and SpanID in GoFrame v2.10.6. Covers automatic TraceID propagation in gclient and ghttp, initializing traced contexts with gctx.New and gctx.WithSpan (replacing deprecated gctx.WithCtx), custom TraceID injection via gtrace.WithTraceID and gtrace.WithUUID, retrieving IDs via gctx.CtxId, gtrace.GetTraceID, and gtrace.GetSpanID, and reading the Trace-Id HTTP response header."
keywords: ["Tracing", "TraceID", "SpanID", "GoFrame", "GoFrame Framework", "OpenTelemetry", "Context", "gctx.New", "gctx.WithSpan", "gctx.CtxId", "gtrace.GetTraceID", "gtrace.GetSpanID", "gtrace.WithTraceID", "gtrace.WithUUID", "Response Header", "Trace-Id"]
---

# TraceID Injection and Retrieval

## 1. Introduction

In distributed tracing, `TraceID` is the unique identifier passed across services to correlate all spans and logs belonging to a single request chain. `TraceID` travels through Go's `context.Context`; whenever you log with `GoFrame`'s `glog` component and pass `ctx`, `glog` automatically reads and embeds the `TraceID` in log output. Using `glog` consistently ensures seamless trace-to-log correlation across your application.

## 2. Injection of TraceID

### 1. Client

When using `GoFrame`'s `Client` (`gclient`), every outbound HTTP request automatically injects a `TraceID`. `GoFrame` follows the `OpenTelemetry` specification, where a `TraceID` is a `32`-character lowercase hexadecimal string (`[0-9a-f]`).

:::tip
We strongly recommend using `gclient` consistently across services—it is full-featured and comes with built-in `OpenTelemetry` tracing and context propagation.
:::

### 2. Server

When using `GoFrame`'s `Server` (`ghttp`), if an incoming request carries an upstream `TraceID` (such as the standard W3C `Traceparent` header), it is automatically extracted into `r.Context()`; otherwise, the server generates a new standard `TraceID` and propagates it to downstream handlers.

## 3. Retrieval of TraceID and SpanID

### 1. Client

When making requests with `gclient`, there are three ways to generate or retrieve a `TraceID`.

#### 1) Automatically Generate TraceID (Recommended)

Create a `Context` containing a `TraceID` using `gctx.New()` or `gctx.WithSpan(ctx, spanName)` and pass it into client requests. You can then read the `TraceID` at any point via `gctx.CtxId(ctx)` or `gtrace.GetTraceID(ctx)`.

Relevant functions (defined in `os/gctx`):

```go
// New creates and returns a context which contains context id.
func New() context.Context

// WithSpan creates and returns a context containing span upon given parent context `ctx`.
func WithSpan(ctx context.Context, spanName string) context.Context

// GetInitCtx returns the initialization context (extracted from process environment variables).
// Initialization context is used in `main` or `init` functions.
func GetInitCtx() context.Context
```

Behavior of `gctx.WithSpan(ctx, spanName)`:
- If `ctx` already contains a `TraceID` (`gctx.CtxId(ctx) != ""`), it returns `ctx` unchanged without creating a new trace;
- Otherwise, it starts and immediately ends a span named `spanName` (defaulting to `"gctx.WithSpan"` if empty), injecting a fresh `TraceID` into the returned context.

:::warning
The older `gctx.WithCtx(ctx context.Context) context.Context` function is deprecated in `GoFrame v2.10.6` (`Deprecated: use WithSpan instead.`). Use `gctx.WithSpan(ctx, spanName)` in all new code.
:::

#### 2) Client Custom TraceID

For advanced scenarios where you need to align with an external identifier, inject a custom `TraceID` using `gtrace.WithTraceID` or `gtrace.WithUUID`:

```go
// WithTraceID injects custom trace id into context to propagate.
// The traceID must be a 32-character hexadecimal string ([0-9a-f]).
func WithTraceID(ctx context.Context, traceID string) (context.Context, error)

// WithUUID injects custom trace id with UUID into context to propagate.
// Hyphens ("-") in the UUID are automatically stripped before validation.
func WithUUID(ctx context.Context, uuid string) (context.Context, error)
```

#### 3) Read Response Header

When calling a `GoFrame` `HTTP Server`, the server automatically adds a `Trace-Id` header to the HTTP response so callers can read it directly.

### 2. Server and General Retrieval APIs

Inside HTTP/gRPC handlers or any function receiving a `ctx`, use `gctx.CtxId` or `gtrace.GetTraceID` to read the `TraceID`, and use `gtrace.GetSpanID` to read the current node's `SpanID`:

```go
// os/gctx
// CtxId retrieves and returns the context id (TraceID) from context.
// Internally delegates to gtrace.GetTraceID(ctx).
func CtxId(ctx context.Context) string

// net/gtrace
// GetTraceID retrieves and returns TraceId from context.
// It returns an empty string if tracing feature is not activated.
func GetTraceID(ctx context.Context) string

// GetSpanID retrieves and returns SpanId from context.
// It returns an empty string if tracing feature is not activated.
func GetSpanID(ctx context.Context) string
```

## 4. Usage Examples

### 1. HTTP Response Header TraceID

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		ctx := r.Context()
		traceID := gtrace.GetTraceID(ctx)
		spanID := gtrace.GetSpanID(ctx)
		g.Log().Infof(ctx, "handler, traceID=%s, spanID=%s", traceID, spanID)
		r.Response.Write(traceID)
	})
	s.SetPort(8199)
	go s.Start()

	time.Sleep(time.Second)

	req, err := g.Client().Get(context.Background(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer req.Close()
	req.RawDump()
}
```

After execution, the terminal output resembles the following (notice the injected W3C `Traceparent` request header and the returned `Trace-Id` response header):

```text
  ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /     | main.main.func1                                                 |
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-06 21:14:37.245 [INFO] pid[55899]: http server started listening on [:8199]
2022-06-06 21:14:38.247 [INFO] {908d2027560af616e218e912d2ac3972} handler, traceID=908d2027560af616e218e912d2ac3972, spanID=3c92b4f8c1e74102
+---------------------------------------------+
|                   REQUEST                   |
+---------------------------------------------+
GET / HTTP/1.1
Host: 127.0.0.1:8199
User-Agent: GClient v2.10.6
Traceparent: 00-908d2027560af616e218e912d2ac3972-1e291041b9afa718-01
Accept-Encoding: gzip

+---------------------------------------------+
|                   RESPONSE                  |
+---------------------------------------------+
HTTP/1.1 200 OK
Connection: close
Content-Length: 32
Content-Type: text/plain; charset=utf-8
Date: Mon, 06 Jun 2022 13:14:38 GMT
Server: GoFrame HTTP Server
Trace-Id: 908d2027560af616e218e912d2ac3972

908d2027560af616e218e912d2ac3972
```

### 2. Injecting `TraceID` in Client

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		traceID := gctx.CtxId(r.Context())
		g.Log().Info(r.Context(), "handler")
		r.Response.Write(traceID)
	})
	s.SetPort(8199)
	go s.Start()

	time.Sleep(time.Second)

	ctx := gctx.New()
	g.Log().Info(ctx, "request starts")
	content := g.Client().GetContent(ctx, "http://127.0.0.1:8199/")
	g.Log().Infof(ctx, "response: %s", content)
}
```

After execution, the terminal output:

```text
2022-06-06 21:17:17.447 [INFO] pid[56070]: http server started listening on [:8199]

  ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /     | main.main.func1                                                 |
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-06 21:17:18.450 [INFO] {e843f0737b0af616d8ed185d46ba65c5} request starts
2022-06-06 21:17:18.451 [INFO] {e843f0737b0af616d8ed185d46ba65c5} handler
2022-06-06 21:17:18.451 [INFO] {e843f0737b0af616d8ed185d46ba65c5} response: e843f0737b0af616d8ed185d46ba65c5
```

### 3. Custom `TraceID` in Client

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/text/gstr"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		traceID := gctx.CtxId(r.Context())
		g.Log().Info(r.Context(), "handler")
		r.Response.Write(traceID)
	})
	s.SetPort(8199)
	go s.Start()

	time.Sleep(time.Second)

	ctx, err := gtrace.WithTraceID(context.Background(), gstr.Repeat("a", 32))
	if err != nil {
		panic(err)
	}
	g.Log().Info(ctx, "request starts")
	content := g.Client().GetContent(ctx, "http://127.0.0.1:8199/")
	g.Log().Infof(ctx, "response: %s", content)
}
```

After execution, the terminal output:

```text
  ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /     | main.main.func1                                                 |
----------|--------|-------|-----------------------------------------------------------------|--------------------
  :8199   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
----------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-06 21:40:03.897 [INFO] pid[58435]: http server started listening on [:8199]
2022-06-06 21:40:04.900 [INFO] {aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa} request starts
2022-06-06 21:40:04.901 [INFO] {aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa} handler
2022-06-06 21:40:04.901 [INFO] {aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa} response: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

## 5. FAQ

### 1. If not using `GoFrame`'s `Client/Server`, how can I obtain or propagate `TraceID`?

You can follow the same pattern used by `gclient` and `ghttp`—calling `otel.GetTextMapPropagator().Inject` and `Extract` inside your third-party HTTP/RPC interceptor or middleware. For asynchronous messaging (MQ) or custom transports, reuse `GoFrame`'s `gtrace.Carrier` helper as shown in [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp).

### 2. Our internal services do not follow `OpenTelemetry` yet, but every request carries a `RequestID` such as `33612a70-990a-11ea-87fe-fd68517e7a2d`. How can I integrate it with `TraceID`?

That `RequestID` is a standard `UUID` string: once hyphens are removed, it matches the `OpenTelemetry` 32-character hexadecimal `TraceID` format. Convert `RequestID` to a `TraceID` inside an early middleware on your ingress `Server` using `gtrace.WithUUID`, update the request context via `r.SetCtx`, and pass that context through all downstream calls.

Complete example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	// Internal service
	internalServer := g.Server("internalServer")
	internalServer.BindHandler("/", func(r *ghttp.Request) {
		traceID := gctx.CtxId(r.Context())
		g.Log().Info(r.Context(), "internalServer handler")
		r.Response.Write(traceID)
	})
	internalServer.SetPort(8199)
	go internalServer.Start()

	// External service, access for testing:
	// http://127.0.0.1:8299/?RequestID=33612a70-990a-11ea-87fe-fd68517e7a2d
	userSideServer := g.Server("userSideServer")
	userSideServer.Use(func(r *ghttp.Request) {
		requestID := r.Get("RequestID").String()
		if requestID != "" {
			newCtx, err := gtrace.WithUUID(r.Context(), requestID)
			if err != nil {
				panic(err)
			}
			r.SetCtx(newCtx)
		}
		r.Middleware.Next()
	})
	userSideServer.BindHandler("/", func(r *ghttp.Request) {
		ctx := r.Context()
		g.Log().Info(ctx, "request internalServer starts")
		content := g.Client().GetContent(ctx, "http://127.0.0.1:8199/")
		g.Log().Infof(ctx, "internalServer response: %s", content)
		r.Response.Write(content)
	})
	userSideServer.SetPort(8299)
	userSideServer.Run()
}
```

This example launches two `HTTP` services: an internal backend service and an external gateway service that calls the internal service. After running the program, open: [http://127.0.0.1:8299/?RequestID=33612a70-990a-11ea-87fe-fd68517e7a2d](http://127.0.0.1:8299/?RequestID=33612a70-990a-11ea-87fe-fd68517e7a2d)

Terminal output:

```text
2022-06-07 14:51:21.957 [INFO] openapi specification is disabled
2022-06-07 14:51:21.958 [INTE] ghttp_server.go:78 78198: graceful reload feature is disabled

      SERVER     | DOMAIN  | ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  internalServer | default | :8199   | ALL    | /     | main.main.func1                                                 |
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  internalServer | default | :8199   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-07 14:51:21.959 [INFO] pid[78198]: http server started listening on [:8199]
2022-06-07 14:51:21.965 [INFO] openapi specification is disabled

      SERVER     | DOMAIN  | ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  userSideServer | default | :8299   | ALL    | /     | main.main.func3                                                 |
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  userSideServer | default | :8299   | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  userSideServer | default | :8299   | ALL    | /*    | main.main.func2                                                 | GLOBAL MIDDLEWARE
-----------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------

2022-06-07 14:51:21.965 [INFO] pid[78198]: http server started listening on [:8299]
2022-06-07 14:53:05.322 [INFO] {33612a70990a11ea87fefd68517e7a2d} request internalServer starts
2022-06-07 14:53:05.323 [INFO] {33612a70990a11ea87fefd68517e7a2d} internalServer handler
2022-06-07 14:53:05.323 [INFO] {33612a70990a11ea87fefd68517e7a2d} internalServer response: 33612a70990a11ea87fefd68517e7a2d
```

As shown above, the `RequestID` flows end-to-end across services as the `TraceID`. To export these traces to `Jaeger` or an `OpenTelemetry Collector`, see [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp).
