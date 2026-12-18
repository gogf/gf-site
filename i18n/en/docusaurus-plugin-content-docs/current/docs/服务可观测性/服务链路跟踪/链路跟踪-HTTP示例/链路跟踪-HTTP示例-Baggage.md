---
slug: '/docs/obs/tracing-http-example-baggage'
title: 'Tracing HTTP - Baggage'
sidebar_position: 0
hide_title: true
keywords: [GoFrame,GoFrame framework,tracing,HTTP example,Baggage,gclient,ghttp,client,server,Jaeger,OTLP,otlphttp,TraceID,Attributes,Events]
description: 'Learn how to propagate custom OpenTelemetry Baggage data across HTTP services in GoFrame v2.10.6. Includes compilable client and server examples initialized with otlphttp.Init against local Jaeger (4318) and defer shutdown(ctx), plus accurate v2.10.6 reference tables highlighting the Span Attributes and Events recorded by HTTP Client (gclient) versus HTTP Server (ghttp).'
---

## `Baggage` Cross-Service Data Propagation

`Baggage` is used to propagate custom key-value context data across service and process boundaries along a distributed trace.

Complete example code: [https://github.com/gogf/examples/tree/main/observability/trace/http](https://github.com/gogf/examples/tree/main/observability/trace/http)

## Client

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

const (
	serviceName = "tracing-http-client"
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

	StartRequests()
}

func StartRequests() {
	ctx, span := gtrace.NewSpan(gctx.New(), "StartRequests")
	defer span.End()

	ctx = gtrace.SetBaggageValue(ctx, "name", "john")

	content := g.Client().GetContent(ctx, "http://127.0.0.1:8199/hello")
	g.Log().Print(ctx, content)
}
```

Brief explanation of the client code:

1. First, the client initializes `OTLP HTTP` exporting via `otlphttp.Init` (targeting local `Jaeger` on port `4318`; for cloud APM backends or OpenTelemetry Collector configuration, see [Tracing - OTLP Reporting and Custom Configuration](../链路跟踪-OTLP上报与自定义配置.md)) and defers `shutdown(ctx)` so buffered spans are flushed before exit.
2. Next, `gtrace.SetBaggageValue(ctx, "name", "john")` attaches a `Baggage` entry that automatically propagates downstream along the trace. It returns a new `context.Context`, which must be passed into subsequent calls.
3. The HTTP client returned by `g.Client()` has OpenTelemetry tracing and context propagation enabled automatically—no extra wiring is needed.
4. Finally, `g.Log().Print(ctx, content)` logs the response. Because `ctx` carries the active span context, `glog` automatically embeds the `TraceID` into the log line.

## Server

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

const (
	serviceName = "tracing-http-server"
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

	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.GET("/hello", HelloHandler)
	})
	s.SetPort(8199)
	s.Run()
}

func HelloHandler(r *ghttp.Request) {
	ctx, span := gtrace.NewSpan(r.Context(), "HelloHandler")
	defer span.End()

	value := gtrace.GetBaggageVar(ctx, "name").String()

	r.Response.Write("hello:", value)
}
```

Brief explanation of the server code:

1. The server likewise initializes `OTLP HTTP` exporting via `otlphttp.Init` and defers `shutdown(ctx)` for graceful flushing.
2. `ghttp` automatically installs its built-in server tracing middleware to extract incoming `TraceContext` and `Baggage` headers with zero configuration.
3. Inside `HelloHandler`, `gtrace.GetBaggageVar(ctx, "name").String()` reads the propagated `Baggage` value and writes it to the response.

## Viewing the Results

**Start the server:**

![](/markdown/54c448f0e2863c1159a5470adc52aac8.png)

**Start the client:**

![](/markdown/8237ff1b02be36ce1b4e9c160be80d26.png)

The `Baggage` set by the client is received and echoed by the server, and the client log automatically prints the `TraceID`. You can use this `TraceID` both to correlate logs across services and to look up the full trace in `Jaeger UI`.

Inspecting the trace in `Jaeger`:

![](/markdown/83cd3fa37aab22f429df13682afdbe30.png)

Two services appear—`tracing-http-client` and `tracing-http-server`—with `2` spans on each side.

Click into the trace details to view the full cross-service call hierarchy, including the outbound URL, matched server route, and child spans. Below is the accurate breakdown of `Attributes` and `Events` recorded in `GoFrame v2.10.6` (displayed as `Tags` and `Logs` in `Jaeger UI`).

### HTTP Client Attributes

![](/markdown/dcbb5e8e0444a4ce3b433aaa4308222c.png)

| Attribute/Tag | Description |
| --- | --- |
| `otel.scope.name` / `otel.library.name` | Instrumentation scope name (`github.com/gogf/gf/v2/net/gclient.Client`) |
| `otel.scope.version` / `otel.library.version` | Current `GoFrame` version |
| `span.kind` | Span kind, set to `client` for HTTP client spans (common kinds: `client`, `server`, `producer`, `consumer`, `internal`, `unspecified`) |
| `otel.status_code` / `status.code` | Span status; set to `ERROR` when the request fails |
| `otel.status_description` / `status.message` | Error message recorded on failure |
| `hostname` | Current host name (from `gtrace.CommonLabels()`) |
| `host.name` | OpenTelemetry semantic-convention host name (from `gtrace.CommonLabels()`) |
| `ip.intranet` | Intranet IP address list of the current node (from `gtrace.CommonLabels()`) |
| `http.address.local` | Local socket address and port of the established HTTP connection (client-only) |
| `http.address.remote` | Remote socket address and port of the established HTTP connection (client-only) |
| `http.dns.start` | Target hostname when DNS lookup starts (client-only) |
| `http.dns.done` | Resolved IP address list after DNS lookup completes (client-only) |
| `http.connect.start` | Network protocol and target address when dialing starts, e.g., `tcp@127.0.0.1:8199` (client-only) |
| `http.connect.done` | Network protocol and target address after dialing completes (client-only) |

### HTTP Client Events

![](/markdown/9d35a850c1713efc19d56ec3ac990013.png)

| Event | Event Attribute | Description |
| --- | --- | --- |
| `http.request` | `http.request.headers` | Request `Headers` sent by the HTTP client |
| `http.request` | `http.request.baggage` | `Baggage` data propagated with the HTTP request |
| `http.response` | `http.response.headers` | Response `Headers` received by the HTTP client |

:::note
Starting in `GoFrame v2.8` (`#3810`), built-in `gclient` and `ghttp` tracing **no longer records** `http.request.body` or `http.response.body` by default to prevent sensitive data leakage and oversized span payloads (the historical UI screenshots above may still display legacy fields). If you explicitly need body capture, add custom middleware using `gtrace.SafeContentForHttp` / `gtrace.SafeContent`—see [Tracing - OTLP Reporting and Custom Configuration](../链路跟踪-OTLP上报与自定义配置.md).
:::

### HTTP Server Attributes

![](/markdown/4df0d3d8e5de018788b9b134ea13d535.png)

`HTTP Server` (`ghttp` built-in tracing middleware) differs from `HTTP Client` in the following ways:
- `otel.scope.name` is `github.com/gogf/gf/v2/net/ghttp.Server` and `span.kind` is `server`;
- Common host labels still include `hostname`, `host.name`, and `ip.intranet` from `gtrace.CommonLabels()`;
- If `r.GetError() != nil`, the span status is marked `ERROR` with the error message;
- The server does **not** record client-only network dial attributes (`http.address.*`, `http.dns.*`, `http.connect.*`).

### HTTP Server Events

![](/markdown/f951072d1f5f116b90350788ad71bc89.png)

Compared with `HTTP Client`, `HTTP Server` additionally records `http.request.url` on the `http.request` event:

| Event | Event Attribute | Description |
| --- | --- | --- |
| `http.request` | `http.request.url` | Full request URL received by the server (server-only) |
| `http.request` | `http.request.headers` | Request `Headers` received by the server |
| `http.request` | `http.request.baggage` | `Baggage` extracted from the incoming request context |
| `http.response` | `http.response.headers` | Response `Headers` written by the server |
