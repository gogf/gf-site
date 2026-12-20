---
title: "Logging - Slog Integration"
url: "https://goframe.org/en/docs/core/glog-slog"
markdown_url: "https://goframe.org/en/docs/core/glog-slog.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2026-12-18"
updated: "2026-12-18"
description: "A detailed guide to glog.SlogHandler and glog.NewSlogHandler introduced in GoFrame v2.10.5 for bridging Go standard library log/slog with glog. Covers basic usage and slog.SetDefault takeover, level mapping rules, structured attribute and group flattening, HandlerStructure and HandlerJson compatibility, and accurate caller/stack restoration via record.PC even in -trimpath builds."
keywords: ["GoFrame", "GoFrame framework", "logging", "glog", "slog", "log/slog", "SlogHandler", "NewSlogHandler", "structured logging", "log bridge", "HandlerStructure", "HandlerJson", "log level mapping", "stack trace", "trimpath", "third-party logging"]
---

# Logging - Slog Integration

:::tip Version Support
This feature was introduced in `GoFrame v2.10.5` (PR `#4986`).
:::

## Overview

Since Go 1.21, the standard library provides the `log/slog` package for structured logging, and many standard and third-party libraries emit logs via `slog`. To let GoFrame applications seamlessly capture and route all `slog` logs through `glog`—reusing existing configuration management, file rotation (`Rotate`), context propagation (`TraceId` / `CtxKeys`), log levels, and custom `Handler` pipelines—the `os/glog` package provides a native `slog.Handler` bridge: `glog.SlogHandler`.

## Core API

Source location: `os/glog/glog_slog.go`.

```go
// SlogHandler is a slog.Handler that forwards records to a glog.Logger.
type SlogHandler struct { ... }

// NewSlogHandler creates and returns a slog.Handler that forwards records to `logger`.
// It uses glog.DefaultLogger() if `logger` is omitted or nil.
func NewSlogHandler(logger ...*Logger) *SlogHandler
```

`SlogHandler` implements the full `log/slog.Handler` interface:

| Method Signature | Description |
| --- | --- |
| `Enabled(ctx context.Context, level slog.Level) bool` | Maps `slog.Level` to a `glog` level and checks whether it is enabled on the underlying `*glog.Logger` |
| `Handle(ctx context.Context, record slog.Record) error` | Forwards the message, attributes, groups, `Context`, caller `record.PC`, and error stack to the underlying `*glog.Logger` |
| `WithAttrs(attrs []slog.Attr) slog.Handler` | Returns a derived `SlogHandler` with pre-bound attributes (clones the slice internally; immutable and concurrency-safe) |
| `WithGroup(name string) slog.Handler` | Returns a derived `SlogHandler` that prefixes subsequent attributes with `name` (returns the original handler if `name` is empty) |

## Basic Usage

### 1. Bind to `g.Log()` or a Custom `*glog.Logger`

Pass `g.Log()` (or a named/custom logger such as `g.Log("custom")` or `glog.New()`) to `glog.NewSlogHandler`. If omitted or `nil`, records are forwarded to `glog.DefaultLogger()`:

```go
package main

import (
	"log/slog"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := gctx.New()

	// Option 1: Bind to g.Log() (reuses logger settings from config.yaml)
	slogger := slog.New(glog.NewSlogHandler(g.Log()))

	// Option 2: Omit argument or pass nil to use glog.DefaultLogger()
	// defaultSlogger := slog.New(glog.NewSlogHandler())

	slogger.InfoContext(ctx, "user login",
		slog.Int("uid", 1001),
		slog.String("ip", "127.0.0.1"),
	)
}
```

### 2. Global Takeover via `slog.SetDefault`

Calling `slog.SetDefault` during application startup routes all process-wide `slog` calls (including standard library and third-party libraries using `slog.Default()`) directly into `glog`:

```go
package main

import (
	"log/slog"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := gctx.New()

	// Route global default slog records through glog
	slog.SetDefault(slog.New(glog.NewSlogHandler(g.Log())))

	slog.InfoContext(ctx, "service started", slog.String("addr", ":8000"))
	slog.WarnContext(ctx, "slow query detected", slog.Int64("cost_ms", 320))
}
```

:::tip Pass `ctx` to Preserve Tracing and Context Keys
Prefer context-aware methods such as `InfoContext`, `WarnContext`, and `ErrorContext` so `glog` can automatically extract OpenTelemetry `TraceId` and configured `CtxKeys` values (see [Logging - Context](https://goframe.org/en/docs/core/glog-context)).
:::

## Log Level Mapping Rules

`SlogHandler` maps `slog.Level` integer ranges to `glog` levels via `slogLevelToGlogLevel`, consistently applied in both `Enabled` and `Handle`:

| `slog.Level` Range | Examples | Mapped `glog` Level | Output Prefix |
| --- | --- | --- | --- |
| `level < slog.LevelInfo` | `slog.LevelDebug` (`-4`), `slog.LevelInfo - 1` | `glog.LEVEL_DEBU` | `[DEBU]` |
| `level == slog.LevelInfo` | `slog.LevelInfo` (`0`) | `glog.LEVEL_INFO` | `[INFO]` |
| `slog.LevelInfo < level < slog.LevelWarn` | `slog.LevelInfo + 2` (`2`) | `glog.LEVEL_NOTI` | `[NOTI]` |
| `slog.LevelWarn <= level < slog.LevelError` | `slog.LevelWarn` (`4`), `slog.LevelWarn + 2` | `glog.LEVEL_WARN` | `[WARN]` |
| `level >= slog.LevelError` | `slog.LevelError` (`8`), `slog.LevelError + 4` | `glog.LEVEL_ERRO` | `[ERRO]` |

Notes:

- When the underlying `glog.Logger` filters out a level (e.g., `logger.SetLevel(glog.LEVEL_WARN | glog.LEVEL_ERRO | glog.LEVEL_CRIT)`), `SlogHandler.Enabled` returns `false`, allowing `slog` to short-circuit before evaluating expensive attributes.
- Custom intermediate levels between `Info` and `Warn` (such as `slog.LevelInfo + 2`) map directly to `glog.LEVEL_NOTI` and can be toggled with `glog.LEVEL_NOTI`.

## Structured Attribute and Group Flattening

In `Handle`, `SlogHandler` populates `HandlerInput.Values` in the following order:

```text
[record.Message, attrKey1, attrVal1, attrKey2, attrVal2, ...]
```

Detailed rules:

1. **Message and Attributes**: `Values[0]` is always `record.Message`, followed by pre-bound key-value pairs from `WithAttrs`, and then attributes attached to the `record`.
2. **Nested Group Flattening**: Both handler-level groups (`WithGroup("req")`) and inline `slog.Group("user", ...)` (`slog.KindGroup`) are flattened into dot-separated keys such as `"group.key"` (or `"g1.g2.key"` for nested groups). If an inline `slog.Group` has an empty key `""`, its child attributes are expanded directly under the current prefix without adding an extra dot.
3. **`slog.LogValuer` and Empty Attributes**: Each attribute calls `attr.Value.Resolve()` before expansion to resolve lazy `slog.LogValuer` values. Empty `slog.Attr{}` entries (including those that resolve to empty) are skipped cleanly without emitting stray `<nil>` output.
4. **Value Formatting**: Each non-group attribute is appended as two entries: `prefix + attr.Key` and `attr.Value.String()`.
5. **Immutability and Concurrency Safety**: `WithAttrs` and `WithGroup` clone their backing slices with `slices.Clone`, so sibling handlers derived from a shared base handler are completely isolated and safe for concurrent use across goroutines.

### Seamless Compatibility with `HandlerStructure` and `HandlerJson`

Because `SlogHandler` places `record.Message` at `Values[0]` and appends attributes as key-value pairs in `Values[1:]` (making `len(Values)` odd), it works out of the box with `glog`'s built-in structured handlers (see [Logging - Handler](https://goframe.org/en/docs/core/glog-handler) and [Logging - JSON Format](https://goframe.org/en/docs/core/glog-json)):

- **`glog.HandlerStructure`**: automatically treats `Values[0]` as `Content=<message>` and formats all remaining pairs as `key=value` (automatically quoting/escaping spaces, quotes, and newlines to prevent log injection).
- **`glog.HandlerJson`**: outputs a single-line JSON object containing time, level, `TraceId`, `CtxKeys`, caller info, content, and stack.

```go
package main

import (
	"log/slog"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := gctx.New()

	// 1. Pair with HandlerStructure for structured key=value output
	structLogger := glog.New()
	structLogger.SetLevel(glog.LEVEL_ALL)
	structLogger.SetHandlers(glog.HandlerStructure)

	slogger := slog.New(glog.NewSlogHandler(structLogger)).
		With("app", "order-svc").
		WithGroup("req")

	slogger.InfoContext(ctx, "create order",
		slog.String("id", "ORD-2026"),
		slog.Group("user", slog.Int("uid", 42), slog.String("name", "alice")),
	)

	// 2. Pair with HandlerJson for JSON output
	jsonLogger := glog.New()
	jsonLogger.SetLevel(glog.LEVEL_ALL)
	jsonLogger.SetHandlers(glog.HandlerJson)

	jsonSlogger := slog.New(glog.NewSlogHandler(jsonLogger))
	jsonSlogger.InfoContext(ctx, "payment succeeded",
		slog.String("order_id", "ORD-2026"),
		slog.Float64("amount", 99.5),
	)
}
```

Sample output:

```text
Time=2026-10-01T12:00:00.123+08:00 TraceId=a06c90221b38f2180e2f6d1c353eb61d Level=INFO Content="create order" app=order-svc req.id=ORD-2026 req.user.uid=42 req.user.name=alice
{"Content":"payment succeeded order_id ORD-2026 amount 99.5","Level":"INFO","Time":"2026-10-01T12:00:00.123+08:00","TraceId":"a06c90221b38f2180e2f6d1c353eb61d"}
```

## Accurate Caller Location and Error Stack Restoration

Naive wrappers bridging `log/slog` to another logger often misreport the file name, line number, and function name inside `log/slog` or the adapter itself. `glog.SlogHandler` solves this using `record.PC`:

### 1. Real Business Call Site (`F_FILE_SHORT` / `F_FILE_LONG` / `F_CALLER_FN`)

`SlogHandler.Handle` passes `record.PC` directly into the underlying `printWithCaller` method. When any of the following flags are enabled (see [Logging - Flags](https://goframe.org/en/docs/core/glog-flags)), `glog` resolves the exact business call site directly from `record.PC`:

- `glog.F_FILE_SHORT`: prints the short file name and business line number (e.g., `main.go:25:`);
- `glog.F_FILE_LONG`: prints the full file path and business line number;
- `glog.F_CALLER_FN`: prints the actual business caller function name (e.g., `[main.handleOrder]`).

### 2. Error Stack Restoration and `-trimpath` Build Compatibility

When the mapped log level is `glog.LEVEL_ERRO` and stack printing is enabled on the underlying `Logger` (`StStatus == 1`, enabled by default):

- If `record.PC != 0`, `SlogHandler` uses `slogStackFromPC` to build the stack trace anchored directly at the frame of `record.PC`:
  - `log/slog` and `SlogHandler` internal frames are naturally excluded;
  - **Full `-trimpath` compatibility**: under `go build -trimpath`, `runtime.GOROOT()` is empty so GOROOT-prefix filtering alone cannot filter `log/slog` frames; anchoring at `record.PC` guarantees a clean stack trace starting from user code even in `-trimpath` binaries;
  - Standard filters continue to apply, including `GOROOT` filtering (when available), custom `StFilter`, `glog` internal path filtering, and brief stack mode (`GF_GERROR_STACK_MODE`).
- If a manually constructed `slog.Record` has `record.PC == 0`, it falls back to `logger.GetStack()`.

```go
package main

import (
	"log/slog"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func doWork() {
	ctx := gctx.New()
	slog.InfoContext(ctx, "processing request", slog.String("step", "validate"))
	slog.ErrorContext(ctx, "database query failed", slog.String("table", "users"))
}

func main() {
	logger := glog.New()
	logger.SetLevel(glog.LEVEL_ALL)
	logger.SetFlags(glog.F_TIME_STD | glog.F_FILE_SHORT | glog.F_CALLER_FN)

	slog.SetDefault(slog.New(glog.NewSlogHandler(logger)))
	doWork()
}
```

When executed, the caller function name and line number accurately point to `main.doWork`, and the error `Stack:` begins directly at `main.doWork` without any `log/slog` or `SlogHandler` wrapper frames.

## Related Documentation

- [Logging - Log Level](https://goframe.org/en/docs/core/glog-level)
- [Logging - Handler](https://goframe.org/en/docs/core/glog-handler)
- [Logging - JSON Format](https://goframe.org/en/docs/core/glog-json)
- [Logging - Flags](https://goframe.org/en/docs/core/glog-flags)
- [Logging - Stack Printing](https://goframe.org/en/docs/core/glog-stack)
- [Logging - Context](https://goframe.org/en/docs/core/glog-context)
