---
title: "Debug Mode"
url: "https://goframe.org/en/docs/core/debugging"
markdown_url: "https://goframe.org/en/docs/core/debugging.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame internal debug mode (internal/intlog), explaining how to enable [INTE] diagnostic logs to stdout via CLI flag --gf.debug, environment variable GF_DEBUG, or g.SetDebug during startup. Covers v2 OpenTelemetry {traceID} correlation and automatic Caller Stack output for internal errors, and clearly contrasts framework debug mode against application release mode in util/gmode."
keywords: ["GoFrame", "GoFrame Framework", "Debug Mode", "intlog", "INTE Log", "GF_DEBUG", "gf.debug", "g.SetDebug", "TraceID", "Caller Stack", "OpenTelemetry", "Environment Variables", "Command Line Arguments", "Standard Output", "gmode", "Running Mode"]
---

# Debug Mode

## Introduction

Internal `GoFrame` components emit diagnostic logs at key execution points—such as database connection setup, configuration file loading and watching, OS signal handling, and internal error fallbacks—via `internal/intlog`. Debug mode is disabled by default so it adds zero overhead in production, and can be enabled on demand when diagnosing framework behavior.

When enabled, internal diagnostic logs are written directly to **terminal standard output (`stdout`)** with the `[INTE]` prefix, millisecond-precision timestamp, and caller source `filename:line`. In `GoFrame v2`, `internal/intlog/intlog.go` also provides:

1. **Automatic `OpenTelemetry` Trace ID (`{traceID}`)**: When `ctx` contains a valid `trace.SpanContext` (`spanCtx.TraceID().IsValid()`), `intlog` automatically inserts `{traceID}` right after `filename:line`, correlating framework diagnostic events with distributed traces.
2. **Automatic `Caller Stack:` on internal errors**: When internal framework code logs errors via `intlog.Error`, `intlog.Errorf`, or `intlog.ErrorFunc`, `intlog` automatically appends a filtered `Caller Stack:` trace beneath the message.

### Output Examples

Standard `[INTE]` diagnostic output and trace-correlated output with `{traceID}`:

```text
2026-03-10 15:24:52.954 [INTE] gdb_driver_wrapper_db.go:34 open new connection:{"host":"127.0.0.1","port":"3306","user":"root","pass":"12345678","name":"test","type":"mysql","link":"","role":"master","debug":false,"charset":"utf8mb4","protocol":"tcp"}
2026-03-10 15:24:53.012 [INTE] gdb_driver_wrapper_db.go:34 {4bf92f3577b34da6a3ce929d0e0e4736} open new connection:{"host":"127.0.0.1","port":"3306","user":"root","pass":"12345678","name":"test","type":"mysql","link":"","role":"master","debug":false,"charset":"utf8mb4","protocol":"tcp"}
```

Internal error output produced by `intlog.Error*` with automatic `Caller Stack:`:

```text
2026-03-10 15:25:10.421 [INTE] gcfg_adapter_file.go:180 failed listen config file event[/app/manifest/config/config.yaml]: no such file or directory
Caller Stack:
1. github.com/gogf/gf/v2/os/gcfg.(*AdapterFile).addMonitor
    .../os/gcfg/gcfg_adapter_file.go:180
...
```

## Enabling Debug Mode

At package initialization, `internal/utils/utils_debug.go` reads `command.GetOptWithEnv("gf.debug")` (CLI flags take precedence over environment variables; any non-empty value other than `"0"` or `"false"` enables debug mode). You can toggle debug mode in three ways:

1. **Command-line startup flag**: `--gf.debug=true` (or `--gf.debug=1`).
2. **Environment variable**: `GF_DEBUG=true` (or `GF_DEBUG=1`).
3. **Programmatic toggle**: Call `g.SetDebug(true)` during application startup initialization (such as in `main.go` or `internal/cmd` before spawning concurrent goroutines; see [Object Management-g](https://goframe.org/en/docs/components/frame-g)).

:::warning Concurrency Safety Warning
`g.SetDebug(enabled bool)` is **NOT concurrency-safe**—it mutates an unlocked package-level boolean flag. Only call it during application startup initialization; toggling it concurrently at runtime will cause a `DATA RACE`.
:::

:::tip
Many `GoFrame` runtime options follow the same **CLI flag + environment variable** convention (such as `gf.gcfg.file` / `GF_GCFG_FILE` and `gf.gmode` / `GF_GMODE`), where CLI flags always take precedence over environment variables.
:::

:::info
`[INTE]` diagnostic messages from debug mode are written exclusively to **standard output (`stdout`)** and are not routed to `glog` log files.
:::

## Difference from Running Mode (`util/gmode`)

:::important Do Not Confuse `gf.debug` with `gf.gmode`
**Framework Debug Mode** (`--gf.debug` / `GF_DEBUG` / `g.SetDebug`) and **Application Running Mode** (`--gf.gmode` / `GF_GMODE` / `gmode.IsDevelop()`) serve completely different purposes and are **independent of each other**:

| Aspect | Framework Debug Mode (`g.SetDebug`) | Application Running Mode (`util/gmode`) |
| --- | --- | --- |
| **Purpose** | Controls whether internal framework packages print `[INTE]` diagnostic logs to `stdout` | Identifies the application deployment environment (`develop` / `testing` / `staging` / `product`) |
| **CLI Flag** | `--gf.debug=true` | `--gf.gmode=develop` |
| **Environment Variable** | `GF_DEBUG=true` | `GF_GMODE=develop` |
| **Code API** | `g.SetDebug(enabled bool)` | `gmode.Set*` / `gmode.Mode()` / `gmode.IsDevelop()` etc. |
| **Default Behavior** | Disabled (`false`) by default | Auto-detected by source file existence (`develop` with local source, `product` for deployed binaries) |
| **Coupling** | Independent: `gmode.IsDevelop() == true` does **not** automatically enable `gf.debug` | Independent: `gf.debug` can be toggled on or off in any running mode |

For full usage and auto-detection precedence rules, see [Running Mode-gmode](https://goframe.org/en/docs/components/util-gmode).
:::

## Usage Examples

### Enable Debug Mode via Environment Variables

In `GoLand IDE`, add `GF_DEBUG=true` to your run configuration template (similarly, you can set `GF_DEBUG=true` in `Docker` / `Kubernetes` container environments when troubleshooting):

![](https://goframe.org/markdown/ea1f4c4aa8ca8da50174f8240c34912a.png)

![](https://goframe.org/markdown/a4c6819caeacadf867d8ca621372cb8f.png)

### Enable Debug Mode via Command-Line Parameters

Pass `--gf.debug=true` or `--gf.debug=1` when starting your binary:

```bash
$ ./app --gf.debug=true
```

```bash
$ ./app --gf.debug true
```

Or:

```bash
$ ./app --gf.debug=1
```

```bash
$ ./app --gf.debug 1
```

![](https://goframe.org/markdown/38ed97756a955abfab1df56acaea5b07.png)

### Enable Debug Mode Programmatically During Startup

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	// Set only during startup initialization; never mutate concurrently at runtime
	g.SetDebug(true)

	ctx := gctx.New()
	g.Log().Info(ctx, "application started with framework debug enabled")
}
```
