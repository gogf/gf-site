---
title: "Logging"
url: "https://goframe.org/en/docs/core/glog"
markdown_url: "https://goframe.org/en/docs/core/glog.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "An overview of the high-performance glog logging module in the GoFrame framework, covering basic usage, the ILogger interface, default logger management, and singleton mode. Supports file output, log levels, color printing, chaining operations, asynchronous output, stack traces, distributed tracing, custom handlers (JSON and structured output), log rotation, and Go standard library log/slog integration (SlogHandler)."
keywords: ["GoFrame", "GoFrame framework", "glog", "logging component", "log management", "high performance", "ILogger", "DefaultLogger", "SlogHandler", "NewSlogHandler", "HandlerStructure", "HandlerJson", "log level", "chaining operations", "asynchronous output", "log rotation", "singleton pattern"]
---

# Logging

`glog` is a universal high-performance log management module that provides powerful and easy-to-use log management functions and is one of the core components of the `GoFrame` development framework.

## Introduction

**Usage:**

```go
import "github.com/gogf/gf/v2/os/glog"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/glog](https://pkg.go.dev/github.com/gogf/gf/v2/os/glog)

**Brief Description:**

1. The `glog` module has a fixed log file name format `*.log`, using `.log` as the fixed log file name suffix.
2. `glog` supports file output, log levels, log categorization, debug management, call tracing, chaining operations, structured output, log rotation, and Go standard library `log/slog` bridging, among many other rich features.
3. You can use `glog.New` to create custom `glog.Logger` instances, use `glog.DefaultLogger()` / `glog.SetDefaultLogger` to access or replace the package-level default logger, or use `g.Log()` singletons and `glog` package methods for everyday logging.
4. When using package methods to modify module configuration, note that any `glog.Set*` setting methods will take effect **globally**.
5. The default log content format is `time [level] content newline`, where `time` defaults to `2006-01-02T15:04:05.000Z07:00` (millisecond precision with timezone offset), `level` is optional, `content` is the caller input, and `newline` is optional (some methods automatically append a newline). Example log output: `2026-01-05T12:00:01.568+08:00 [ERRO] An error occurred`.
6. `Print*`/`Debug*`/`Info*` methods output log content to standard output (`stdout`), and to prevent log interleaving, `Notice*`/`Warning*`/`Error*`/`Critical*`/`Panic*`/`Fatal*` methods also output to standard output (`stdout`).
7. The `Panic*` methods trigger a `panic` after outputting the log message.
8. The `Fatal*` methods terminate the process after outputting the log message with exit status code `1` (normal exit status code is `0`). Even when asynchronous output is enabled, `Fatal*` is always printed synchronously to prevent losing fatal logs; see [Logging - Asynchronous Output](https://goframe.org/en/docs/core/glog-async).

## Features

The `glog` component has the following notable features:

- Easy to use with powerful functionality
- Supports configuration management with GoFrame's unified configuration component; see [Logging - Configuration](https://goframe.org/en/docs/core/glog-config)
- Supports log levels; see [Logging - Log Level](https://goframe.org/en/docs/core/glog-level)
- Supports color printing; see [Logging - Color Printing](https://goframe.org/en/docs/core/glog-color)
- Supports chaining operations; see [Logging - Chaining Operations](https://goframe.org/en/docs/core/glog-chaining)
- Supports specifying output log files and directories; see [Logging - File Directory](https://goframe.org/en/docs/core/glog-file-folder)
- Supports distributed tracing and context propagation; see [Logging - Context](https://goframe.org/en/docs/core/glog-context)
- Supports asynchronous output (with synchronous output guaranteed for `Fatal*`); see [Logging - Asynchronous Output](https://goframe.org/en/docs/core/glog-async)
- Supports stack trace printing; see [Logging - Stack Printing](https://goframe.org/en/docs/core/glog-stack)
- Supports debug information toggle; see [Logging - Debug Info](https://goframe.org/en/docs/core/glog-debug)
- Supports custom `Writer` output interfaces; see [Logging - Writer Interface](https://goframe.org/en/docs/core/glog-writer)
- Supports custom middleware-style log `Handler` processing and the built-in structured log handler `HandlerStructure`; see [Logging - Handler](https://goframe.org/en/docs/core/glog-handler)
- Supports custom `CtxKeys` context keys
- Supports `JSON` format printing (`HandlerJson`); see [Logging - JSON Format](https://goframe.org/en/docs/core/glog-json)
- Supports the `Flags` feature; see [Logging - Flags](https://goframe.org/en/docs/core/glog-flags)
- Supports the `Rotate` log rotation feature; see [Logging - Rotation](https://goframe.org/en/docs/core/glog-rotate)
- Supports Go standard library `log/slog` bridge integration (`glog.NewSlogHandler` / `glog.SlogHandler`, `v2.10.5+`); see [Logging - Slog Integration](https://goframe.org/en/docs/core/glog-slog)

## `ILogger` Interface and Default Logger

### `ILogger` Common Logging Interface

`glog` defines a universal logging interface `glog.ILogger`, which `*glog.Logger` implements in full. When designing for dependency injection or mocking loggers in unit tests, you can program against `glog.ILogger`:

```go
// ILogger is the API interface for logger.
type ILogger interface {
	Print(ctx context.Context, v ...any)
	Printf(ctx context.Context, format string, v ...any)
	Debug(ctx context.Context, v ...any)
	Debugf(ctx context.Context, format string, v ...any)
	Info(ctx context.Context, v ...any)
	Infof(ctx context.Context, format string, v ...any)
	Notice(ctx context.Context, v ...any)
	Noticef(ctx context.Context, format string, v ...any)
	Warning(ctx context.Context, v ...any)
	Warningf(ctx context.Context, format string, v ...any)
	Error(ctx context.Context, v ...any)
	Errorf(ctx context.Context, format string, v ...any)
	Critical(ctx context.Context, v ...any)
	Criticalf(ctx context.Context, format string, v ...any)
	Panic(ctx context.Context, v ...any)
	Panicf(ctx context.Context, format string, v ...any)
	Fatal(ctx context.Context, v ...any)
	Fatalf(ctx context.Context, format string, v ...any)
}
```

### Default Logger and Standard Library `log/slog` Bridge

The `glog` package provides functions to retrieve or replace its package-level default logger:

```go
// DefaultLogger returns the default logger.
func DefaultLogger() *Logger

// SetDefaultLogger sets the default logger for package glog.
// Note that there might be concurrent safety issues if called
// from different goroutines; call it during application startup.
func SetDefaultLogger(l *Logger)
```

Starting from `GoFrame v2.10.5`, if your application needs to capture logs emitted via Go's standard library `log/slog` (including third-party libraries), you can create a `glog.SlogHandler` bridge with `glog.NewSlogHandler` to forward all `slog` records into `g.Log()` or any `*glog.Logger` (defaults to `glog.DefaultLogger()` when omitted). See [Logging - Slog Integration](https://goframe.org/en/docs/core/glog-slog) for details.

## Singleton Object

The log component supports the singleton pattern, using `g.Log(singleton name)` to obtain different singleton log management objects. The purpose of providing singleton objects is to allow different log management objects with different configurations to be used for different business scenarios. It is recommended to use `g.Log()` to obtain singleton objects for logging operations; this method automatically reads the configuration file and initializes the singleton object once.

## Differences between `glog.Print` and `g.Log().Print`

- `glog` is the package name of the log component, while `g.Log()` returns a singleton instance of the log component.
- The `g.Log()` singleton is managed by the `g` object management package and automatically loads logger configuration during initialization, making it convenient and recommended for most engineering scenarios.
- `glog` can be used as a standalone component, outputting logs to the terminal by default. You can also configure it globally via package-level configuration methods or create independent logger instances via `glog.New`.

:::tip
**User**: Why are there two ways to print logs? Which method should I use?

**Answer**:

Since each component of the framework is **decoupled**, the framework **can be used as an independent utility library**. For example, if a project only needs logging, you can directly use the `glog` package methods without pulling in other components. In full engineering projects, however, using standalone utility packages can be verbose because it requires manual configuration and initialization (often leading to boilerplate wrappers). Therefore, the framework also provides a **coupled package** `g` that pre-wires commonly used components. `g.Log()` automatically reads and initializes configuration following engineering conventions and provides singleton management, greatly simplifying logging in applications. For more details, refer to [Objects](https://goframe.org/en/docs/core/g).
:::

## Documentation

## Directory Index

- [Logging - Configuration](https://goframe.org/en/docs/core/glog-config.md): A comprehensive guide to configuring the GoFrame glog logging component via configuration files and programmatic APIs.…
- [Logging - Log Level](https://goframe.org/en/docs/core/glog-level.md): A comprehensive guide to log level management in the GoFrame glog component, covering all log level constants (includin…
- [Logging - File Directory](https://goframe.org/en/docs/core/glog-file-folder.md): Learn how to configure log file naming patterns and output directories in GoFrame glog. Customize log filenames with…
- [Logging - Chaining Operations](https://goframe.org/en/docs/core/glog-chaining.md): A detailed guide to chaining operations in the GoFrame glog component, listing full signatures and usage for Expose, To…
- [Logging - Color Printing](https://goframe.org/en/docs/core/glog-color.md): A detailed guide to color printing in the GoFrame glog component, explaining how leveled logs default to colored…
- [Logging - Context](https://goframe.org/en/docs/core/glog-context.md): A detailed guide to context-aware logging with the GoFrame glog component, where ctx is a mandatory first parameter…
- [Logging - Handler](https://goframe.org/en/docs/core/glog-handler.md): A detailed guide to the middleware-style Handler feature in the GoFrame glog component. Covers Handler and HandlerInput…
- [Logging - JSON Format](https://goframe.org/en/docs/core/glog-json.md): A detailed guide to outputting JSON-formatted logs with the GoFrame glog component. Highlights the built-in…
- [Logging - Asynchronous Output](https://goframe.org/en/docs/core/glog-async.md): Learn how to use asynchronous logging in the GoFrame glog component, backed by a single-worker grpool to reduce…
- [Logging - Stack Printing](https://goframe.org/en/docs/core/glog-stack.md): A detailed guide to stack trace printing in the GoFrame glog component. Clarifies that only Error*, Critical*, Panic*,…
- [Logging - Debug Info](https://goframe.org/en/docs/core/glog-debug.md): Learn how to record and control debug logs using Debug and Debugf in the GoFrame glog component for development and…
- [Logging - Writer Interface](https://goframe.org/en/docs/core/glog-writer.md): A comprehensive guide to customizing log output using the io.Writer interface in the GoFrame glog module. Explains the…
- [Logging - Flags](https://goframe.org/en/docs/core/glog-flags.md): A comprehensive guide to the Flags feature of the GoFrame glog component. Covers all exported flag constants including…
- [Logging - Rotation](https://goframe.org/en/docs/core/glog-rotate.md): A detailed guide to the Rotate log rotation feature of the glog component in GoFrame, covering size-based rotation (Rot…
- [Logging - Slog Integration](https://goframe.org/en/docs/core/glog-slog.md): A detailed guide to glog.SlogHandler and glog.NewSlogHandler introduced in GoFrame v2.10.5 for bridging Go standard…
- [Logging - FAQ](https://goframe.org/en/docs/core/glog-faq.md): Frequently asked questions when using the GoFrame logging component. Explains how to print the stack trace of an error…
