---
title: "Context"
url: "https://goframe.org/en/docs/components/os-gctx"
markdown_url: "https://goframe.org/en/docs/components/os-gctx.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame's os/gctx context management component, covering its exported types (Ctx, StrKey) and all public functions (New, WithSpan, CtxId, GetInitCtx, SetInitCtx, NeverDone, and deprecated WithCtx). Explains process initialization context extraction from environment variables, migrating from deprecated WithCtx to WithSpan, and propagating trace context safely to asynchronous goroutines using NeverDone."
keywords: ["GoFrame", "GoFrame Framework", "gctx", "Context Management", "context", "Distributed Tracing", "OpenTelemetry", "WithSpan", "WithCtx", "NeverDone", "CtxId", "GetInitCtx", "SetInitCtx", "StrKey", "Asynchronous Goroutine", "TraceID"]
---

# Context

## Introduction

The `gctx` component provides a lightweight wrapper around Go's standard `context.Context` to simplify `OpenTelemetry` tracing context creation, process-startup and cross-process context propagation, and safe context propagation into asynchronous goroutines.

**Usage**:

```go
import "github.com/gogf/gf/v2/os/gctx"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gctx](https://pkg.go.dev/github.com/gogf/gf/v2/os/gctx)

## Core Types

```go
type (
	Ctx    = context.Context // Short alias for context.Context.
	StrKey string            // Wraps string as a typed context key to avoid collisions and linter warnings in context.WithValue.
)
```

## Method Reference

| Signature | Description |
| --- | --- |
| `New() context.Context` | Creates and returns a new root context carrying a trace/context ID (internally calls `WithSpan(context.Background(), "gctx.New")`). |
| `WithSpan(ctx context.Context, spanName string) context.Context` | Added in `v2.9`. Returns `ctx` unchanged if `CtxId(ctx)` is already non-empty; otherwise creates a `gtrace.Span` named `spanName` (defaulting to `"gctx.WithSpan"` when empty) to attach a trace ID to `ctx`. |
| `WithCtx(ctx context.Context) context.Context` | **Deprecated**: use `WithSpan` instead. Attaches a trace ID to `ctx` using the fixed span name `"gctx.WithCtx"`. |
| `CtxId(ctx context.Context) string` | Retrieves and returns the trace ID from `ctx` (backed by `gtrace.GetTraceID(ctx)`), returning `""` if none is present. |
| `GetInitCtx() context.Context` | Returns the process initialization context extracted from environment variables. Typically used in `main` or `init` functions and for cross-process trace propagation with `gproc`. |
| `SetInitCtx(ctx context.Context)` | Sets a custom process initialization context. **Note: not concurrency-safe — do not call from multiple goroutines concurrently**; intended for application startup only. |
| `NeverDone(ctx context.Context) context.Context` | Wraps `ctx` in a context that never cancels or expires (masking `Done()`, `Deadline()`, and `Err()`) while preserving all `Value` entries including trace context, designed for passing context to asynchronous goroutines. |

:::warning `WithCtx` Is Deprecated
Since `GoFrame v2.9`, `gctx.WithCtx(ctx)` has been marked as **`Deprecated: use WithSpan instead.`** in source code. Always prefer `gctx.WithSpan(ctx, spanName)` in new code so that the created root span carries a meaningful operation name (such as a job, worker, or task name).
:::

## Detailed Usage and Examples

### `New`, `WithSpan`, `CtxId`, and `StrKey`

Use `New()` to create a brand-new context with a trace ID. When you already hold an existing context (such as `context.Background()` or a context carrying values) that lacks trace metadata, call `WithSpan(ctx, spanName)`. If `ctx` already contains a trace ID, `WithSpan` returns `ctx` directly without replacing the existing trace ID.

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/gctx"
)

const (
	ctxKeyUser gctx.StrKey = "user"
)

func main() {
	// 1. Create a new context carrying a trace ID.
	var ctx gctx.Ctx = gctx.New()
	fmt.Println("New CtxId:", gctx.CtxId(ctx))

	// 2. Store a typed key via StrKey and attach a named span via WithSpan.
	baseCtx := context.WithValue(context.Background(), ctxKeyUser, "alice")
	spanCtx := gctx.WithSpan(baseCtx, "order.sync")
	fmt.Println("WithSpan CtxId:", gctx.CtxId(spanCtx))
	fmt.Println("User:", spanCtx.Value(ctxKeyUser))

	// 3. When a trace ID already exists, WithSpan preserves it.
	sameCtx := gctx.WithSpan(spanCtx, "another.span")
	fmt.Println("Same TraceID:", gctx.CtxId(sameCtx) == gctx.CtxId(spanCtx))
}
```

### `GetInitCtx` and `SetInitCtx`

During package initialization (`init()`), `gctx` reads all process environment variables and extracts `OpenTelemetry` trace propagation headers via `otel.GetTextMapPropagator().Extract(...)` into `initCtx`.

- Call `gctx.GetInitCtx()` in `main` or `init` functions to obtain the startup context; when spawning child processes with `gproc`, parent trace context flows automatically into child processes — see [Process - Tracing](https://goframe.org/en/docs/components/os-gproc-tracing).
- To enrich or customize the global initialization context during startup, call `gctx.SetInitCtx(ctx)` once on the main goroutine:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/gctx"
)

const ctxKeyApp gctx.StrKey = "app"

func init() {
	// Wrap the default initCtx during startup (never call SetInitCtx concurrently).
	ctx := gctx.WithSpan(gctx.GetInitCtx(), "app.init")
	ctx = context.WithValue(ctx, ctxKeyApp, "demo-service")
	gctx.SetInitCtx(ctx)
}

func main() {
	ctx := gctx.GetInitCtx()
	fmt.Println("Init CtxId:", gctx.CtxId(ctx))
	fmt.Println("App:", ctx.Value(ctxKeyApp))
}
```

### `NeverDone` (Propagating Context to Async Goroutines)

In `HTTP` or `gRPC` request handlers, the request `ctx` is automatically canceled once the request completes. If the handler spawns a background goroutine (for example, sending notifications, writing audit logs, or refreshing caches) using the original request `ctx`, downstream DB/HTTP/RPC calls inside that goroutine will fail with `context canceled` as soon as the request returns.

Wrapping the context with `gctx.NeverDone(ctx)` shields the async task from parent cancellation and deadlines while preserving trace IDs and context values:

- On the returned context, `Done()` returns `nil`, `Deadline()` returns `(time.Time{}, false)`, and `Err()` returns `nil`.
- Wrapping does **not** affect cancellation or expiration of the parent context itself; it only affects the returned wrapper and any child contexts derived from it.
- If the async task needs its own timeout, wrap the result with `context.WithTimeout(gctx.NeverDone(ctx), ...)`.

```go
package main

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
)

const ctxKeyRequestID gctx.StrKey = "request_id"

func main() {
	parentCtx, cancel := context.WithTimeout(gctx.New(), 50*time.Millisecond)
	parentCtx = context.WithValue(parentCtx, ctxKeyRequestID, "req-1001")

	asyncCtx := gctx.NeverDone(parentCtx)

	var wg sync.WaitGroup
	wg.Add(1)
	go func(ctx context.Context) {
		defer wg.Done()
		// Even after parentCtx is canceled, asyncCtx stays active with its trace ID and values intact.
		time.Sleep(100 * time.Millisecond)
		fmt.Println("async ctx Err:", ctx.Err())
		fmt.Println("async ctx CtxId:", gctx.CtxId(ctx))
		fmt.Println("async ctx RequestID:", ctx.Value(ctxKeyRequestID))
	}(asyncCtx)

	// Cancel the parent context immediately (simulating request completion).
	cancel()
	fmt.Println("parent ctx Err:", parentCtx.Err())

	wg.Wait()
}
```
