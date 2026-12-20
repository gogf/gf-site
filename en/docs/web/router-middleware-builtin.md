---
title: "Middleware - Built-in Middleware"
url: "https://goframe.org/en/docs/web/router-middleware-builtin"
markdown_url: "https://goframe.org/en/docs/web/router-middleware-builtin.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Routing / 路由管理-中间件拦截器"
published: "2026-12-18"
updated: "2026-12-18"
description: "A complete reference to the built-in HTTP middlewares provided by GoFrame's net/ghttp package, covering all 5 exported middlewares (MiddlewareHandlerResponse, MiddlewareCORS, MiddlewareGzip, MiddlewareJsonBody, MiddlewareNeverDoneCtx) plus the automatically enabled OpenTelemetry tracing middleware. Details trigger and skip conditions, recommended onion-model registration ordering, and complete runnable examples."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "Built-in Middleware", "MiddlewareHandlerResponse", "MiddlewareCORS", "MiddlewareGzip", "MiddlewareJsonBody", "MiddlewareNeverDoneCtx", "DefaultHandlerResponse", "ErrNeedJsonBody", "OpenTelemetry", "Distributed Tracing", "GZIP Compression", "CORS", "Onion Model"]
---

# Middleware - Built-in Middleware

## Introduction

`GoFrame`'s `net/ghttp` package includes ready-to-use built-in HTTP middlewares covering standardized JSON response wrapping, default CORS headers, GZIP response compression, JSON request body validation, disconnect-resilient request contexts, and auto-enabled OpenTelemetry distributed tracing—eliminating repetitive boilerplate across projects.

### Summary of Built-in Middlewares

| Middleware | Type | Enabled by Default | Purpose |
| --- | --- | --- | --- |
| `ghttp.MiddlewareHandlerResponse` | Post-middleware (exported) | No (opt-in) | Formats strict-route responses and errors into `DefaultHandlerResponse` JSON |
| `ghttp.MiddlewareCORS` | Pre-middleware (exported) | No (opt-in) | Enables default CORS response headers (calls `r.Response.CORSDefault()`) |
| `ghttp.MiddlewareGzip` | Pre + Post middleware (exported, **added in `v2.8.2`**) | No (opt-in) | Compresses eligible buffered HTTP responses with GZIP |
| `ghttp.MiddlewareJsonBody` | Pre-middleware (exported) | No (opt-in) | Validates that non-empty request bodies contain valid JSON |
| `ghttp.MiddlewareNeverDoneCtx` | Pre-middleware (exported) | No (opt-in) | Replaces request context with `NeverDoneCtx` to ignore client disconnects |
| `internalMiddlewareServerTracing` | Pre + Post middleware (internal) | **Yes (auto-registered)** | OpenTelemetry server-side distributed tracing |

For middleware fundamentals and the onion execution model, see [Middleware - Intro](https://goframe.org/en/docs/web/router-middleware-intro).

## `MiddlewareHandlerResponse`: Standardized Response & Error Handling

`ghttp.MiddlewareHandlerResponse` is the standard post-middleware for GoFrame strict routes. It wraps handler return values `(res, err)` into the standardized `ghttp.DefaultHandlerResponse` JSON envelope:

```go
type DefaultHandlerResponse struct {
	Code    int    `json:"code"    dc:"Error code"`
	Message string `json:"message" dc:"Error message"`
	Data    any    `json:"data"    dc:"Result data for certain request according API definition"`
}
```

### Automatic Skip Conditions

`MiddlewareHandlerResponse` exits without overwriting the response whenever either of the following holds:

1. **Custom response content already written**: `r.Response.BufferLength() > 0 || r.Response.BytesWritten() > 0` (for example, the handler wrote directly via `r.Response.Write(...)`, `WriteXml(...)`, served a file, or rendered a template);
2. **Streaming `Content-Type`**: The response `Content-Type` media type (parsed with `mime.ParseMediaType`) is one of:
   - `text/event-stream` (Server-Sent Events; see [Response - Stream](https://goframe.org/en/docs/web/response-stream))
   - `application/octet-stream` (binary stream)
   - `multipart/x-mixed-replace` (multipart streaming response)

### Error & HTTP Status Code Mapping

- If `r.GetError() != nil`: reads `gerror.Code(err)` (falling back to `gcode.CodeInternalError` if `gcode.CodeNil`), and sets `Message` to `err.Error()`.
- If there is no error, but `r.Response.Status > 0 && r.Response.Status != http.StatusOK`:
  - `404` -> `gcode.CodeNotFound`
  - `403` -> `gcode.CodeNotAuthorized`
  - Any other non-`200` status -> `gcode.CodeUnknown`
  - Also attaches the constructed error via `r.SetError(...)` so outer middlewares can inspect it.
- On success: sets `Code` to `gcode.CodeOK.Code()` (`0`), `Message` to `gcode.CodeOK.Message()`, and `Data` to `r.GetHandlerResponse()`.

### Registration Example

```go
s := g.Server()
s.Group("/api", func(group *ghttp.RouterGroup) {
	group.Middleware(ghttp.MiddlewareHandlerResponse)
	group.Bind(new(UserCtrl))
})
```

## `MiddlewareCORS`: Default CORS Support

`ghttp.MiddlewareCORS` directly encapsulates default CORS header handling:

```go
func MiddlewareCORS(r *Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}
```

When default CORS behavior is sufficient, register `ghttp.MiddlewareCORS` directly instead of writing an identical wrapper function:

```go
s := g.Server()
s.Group("/api", func(group *ghttp.RouterGroup) {
	group.Middleware(ghttp.MiddlewareCORS)
	group.GET("/ping", func(r *ghttp.Request) {
		r.Response.Write("pong")
	})
})
```

:::tip
If you need to restrict `AllowDomain` or customize `CORSOptions` (such as an origin allowlist or custom rejection logic), write a custom middleware calling `r.Response.CORS(corsOptions)`. See [CORS](https://goframe.org/en/docs/web/senior-cors).
:::

## `MiddlewareGzip`: GZIP Response Compression

:::tip
`ghttp.MiddlewareGzip` was introduced in **`v2.8.2`** (`#4008`), and enhanced in **`v2.10.5`** (`#4960`) to automatically skip compression when response headers have already been written to the wire (such as flushed or streaming responses).
:::

`ghttp.MiddlewareGzip` compresses eligible buffered response bodies with GZIP, sets `Content-Encoding: gzip`, and removes `Content-Length`, significantly reducing network bandwidth for large JSON or HTML payloads.

### Trigger & Skip Conditions

`MiddlewareGzip` compresses the response **only when ALL four conditions are met**; otherwise it skips compression transparently:

1. **Client accepts GZIP**: Request header `Accept-Encoding` contains `"gzip"`;
2. **Headers not yet committed**: `!r.Response.IsHeaderWrote()` (if the handler already called `Flush()` or wrote streaming/SSE headers, the body cannot be re-encoded and is skipped);
3. **Not already encoded**: Response header `Content-Encoding` is empty;
4. **Payload meets minimum size**: Buffered response length is **`>= 1024` bytes (1KB)** (smaller responses stay uncompressed to avoid unnecessary CPU overhead).

### Critical Ordering Requirement

:::warning
When combining `MiddlewareGzip` with `MiddlewareHandlerResponse`, **`ghttp.MiddlewareGzip` MUST be registered BEFORE `ghttp.MiddlewareHandlerResponse` (as the outer layer)**!

Following the onion model:
- **Correct**: `group.Middleware(ghttp.MiddlewareGzip, ghttp.MiddlewareHandlerResponse)` — after the handler returns, `MiddlewareHandlerResponse` writes the JSON payload into the response buffer first, and then outer `MiddlewareGzip` compresses the buffer.
- **Incorrect**: `group.Middleware(ghttp.MiddlewareHandlerResponse, ghttp.MiddlewareGzip)` — `MiddlewareGzip` inspects the buffer while it is still empty, so nothing gets compressed!
:::

### Registration Example

```go
package main

import (
	"strings"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	// Enable GZIP selectively on API route groups; keep binary download or SSE routes in separate groups if desired
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareGzip, ghttp.MiddlewareHandlerResponse)
		group.GET("/large", func(r *ghttp.Request) {
			r.Response.Write(strings.Repeat("GoFrame GZIP Compression! ", 100))
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

## `MiddlewareJsonBody`: JSON Request Body Validation

`ghttp.MiddlewareJsonBody` is a pre-middleware that enforces valid JSON syntax on **non-empty** request bodies:

```go
func MiddlewareJsonBody(r *Request) {
	requestBody := r.GetBody()
	if len(requestBody) > 0 {
		if !json.Valid(requestBody) {
			r.SetError(ErrNeedJsonBody)
			return
		}
	}
	r.Middleware.Next()
}
```

### Key Behaviors

1. **Empty bodies pass through**: Requests with `len(requestBody) == 0` (such as typical `GET` or `DELETE` calls) proceed normally via `r.Middleware.Next()`.
2. **Invalid JSON aborts early**: If the body is non-empty and not valid JSON, it calls `r.SetError(ghttp.ErrNeedJsonBody)` and returns without invoking downstream handlers.
   - `ghttp.ErrNeedJsonBody` carries code `gcode.CodeInvalidRequest` (`51`) and message `"the request body content should be JSON format"`.
3. **Pair with response middleware**: Because `MiddlewareJsonBody` only records the error via `r.SetError(...)` without writing a body itself, register `ghttp.MiddlewareHandlerResponse` (or a custom error-rendering middleware) **before** it so the error is returned properly to clients.

### Registration Example

```go
s := g.Server()
s.Group("/api/v1", func(group *ghttp.RouterGroup) {
	// Register MiddlewareHandlerResponse before MiddlewareJsonBody so ErrNeedJsonBody is rendered as JSON
	group.Middleware(
		ghttp.MiddlewareHandlerResponse,
		ghttp.MiddlewareJsonBody,
	)
	group.POST("/order", func(r *ghttp.Request) {
		r.Response.WriteJson(g.Map{"ok": true, "data": r.GetMap()})
	})
})
```

## `MiddlewareNeverDoneCtx`: Ignore Client Disconnect Cancellation

In standard `net/http`, if a client disconnects or times out early, `r.Context()` is immediately canceled (`context.Canceled`), which can abort in-flight database writes, downstream RPCs, or message publishes that use that context.

`ghttp.MiddlewareNeverDoneCtx` swaps the request context with `r.GetNeverDoneCtx()` (internally `gctx.NeverDone(r.Context())`):

```go
func MiddlewareNeverDoneCtx(r *Request) {
	r.SetCtx(r.GetNeverDoneCtx())
	r.Middleware.Next()
}
```

### Characteristics & Use Cases

- **Preserves context values**: Keeps all existing `Value` entries (such as tracing `TraceId` and authenticated user claims);
- **Suppresses cancellation signals**: `Done()` and `Err()` always return `nil`, so backend operations continue to completion even if the client closes the connection;
- **Typical use cases**: Payment webhook callbacks, critical ledger writes, and non-interruptible state transitions.

:::warning
Avoid registering `MiddlewareNeverDoneCtx` globally across all routes. For read-heavy queries or large exports, keeping standard client-disconnect cancellation allows database queries and compute work to stop promptly when clients abandon requests. Apply it selectively to specific route groups that require it.
:::

## Auto-Enabled OpenTelemetry Tracing Middleware

Whenever a `ghttp.Server` is created (`g.Server()` / `ghttp.GetServer()`), GoFrame automatically registers `internalMiddlewareServerTracing` via `s.Use(internalMiddlewareServerTracing)`:

1. Extracts W3C TraceContext from incoming headers (`otel.GetTextMapPropagator().Extract`), starts a `SpanKindServer` span, and attaches the updated context via `r.SetCtx(ctx)`;
2. Guards against duplicate execution on the same request;
3. **Low-overhead fast path**: When no custom OpenTelemetry TracerProvider is configured (`gtrace.IsUsingDefaultProvider() == true`), it skips recording request/response header events and extra span attributes;
4. With an active TracerProvider, it updates the span name to the matched route pattern (`handler.Handler.Router.Uri`), records request URL/headers/baggage and response headers, and marks the span status as `Error` whenever `r.GetError() != nil`.

## Recommended Combination & Ordering

When combining multiple built-in middlewares on a route group, register them in the following **outer-to-inner** order:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type EchoReq struct {
	g.Meta  `path:"/echo" method:"post"`
	Message string `json:"message" v:"required"`
}

type EchoRes struct {
	Reply string `json:"reply"`
}

type EchoCtrl struct{}

func (EchoCtrl) Echo(ctx context.Context, req *EchoReq) (res *EchoRes, err error) {
	return &EchoRes{Reply: req.Message}, nil
}

func main() {
	s := g.Server()
	s.Group("/api/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(
			ghttp.MiddlewareGzip,            // 1. Outermost: compress final response buffer
			ghttp.MiddlewareCORS,            // 2. Attach CORS headers (also covers error responses)
			ghttp.MiddlewareHandlerResponse, // 3. Wrap inner handler result/error into standard JSON
			ghttp.MiddlewareJsonBody,        // 4. Reject invalid non-empty JSON bodies early
		)
		group.Bind(new(EchoCtrl))
	})
	s.SetPort(8199)
	s.Run()
}
```
