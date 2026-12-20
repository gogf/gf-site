---
title: "Logging - Handler"
url: "https://goframe.org/en/docs/core/glog-handler"
markdown_url: "https://goframe.org/en/docs/core/glog-handler.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to the middleware-style Handler feature in the GoFrame glog component. Covers Handler and HandlerInput definitions along with ValuesContent, String, and Next methods, custom JSON and Graylog handler examples, global default handlers, built-in HandlerJson (including v2.10.3 flat JSON output, top-level CtxKeys promotion, CtxStr deprecation, and reserved key protection), HandlerStructure, and the log/slog bridge SlogHandler."
keywords: ["GoFrame", "GoFrame framework", "logging component", "glog", "Handler", "HandlerInput", "ValuesContent", "SetHandlers", "SetDefaultHandler", "GetDefaultHandler", "HandlerJson", "HandlerStructure", "SlogHandler", "flat JSON", "structured logging", "middleware", "ELK"]
---

# Logging - Handler

Starting from version `v2.0`, the `glog` component provides a powerful, extensible `Handler` feature for customizable log processing. `Handler` follows a middleware design pattern, allowing developers to register multiple handlers on a logger or completely override the default log formatting and output pipeline.

## Definitions

### `Handler` Function Type

```go
// Handler is function handler for custom logging content outputs.
type Handler func(ctx context.Context, in *HandlerInput)
```

The second parameter `in` is a pointer to `HandlerInput`, allowing any handler to inspect or modify its exported fields before passing execution to the next handler in the chain.

### `HandlerInput` Struct Definition

```go
// HandlerInput is the input parameter struct for logging Handler.
//
// The logging content is consisted in:
// TimeFormat [LevelFormat] {TraceId} {CtxStr} Prefix CallerFunc CallerPath Content Values Stack
//
// The header in the logging content is:
// TimeFormat [LevelFormat] {TraceId} {CtxStr} Prefix CallerFunc CallerPath
type HandlerInput struct {
	Logger      *Logger       // Current Logger object.
	Buffer      *bytes.Buffer // Buffer for logging content outputs.
	Time        time.Time     // (ReadOnly) Logging time, which is the time that logging triggers.
	TimeFormat  string        // Formatted time string for output, e.g. "2006-01-02T15:04:05.000Z07:00".
	Color       int           // (ReadOnly) Using color constant value, like COLOR_RED, COLOR_BLUE, etc.
	Level       int           // (ReadOnly) Using level, like LEVEL_INFO, LEVEL_ERRO, etc.
	LevelFormat string        // Formatted level string for output, like "DEBU", "ERRO", etc.
	CallerFunc  string        // The source function name that calls logging, only available if F_CALLER_FN set.
	CallerPath  string        // The source file path and its line number that calls logging, only available if F_FILE_SHORT or F_FILE_LONG set.
	CtxStr      string        // The retrieved context value string from context, only available if Config.CtxKeys configured.
	TraceId     string        // Trace id, only available if OpenTelemetry is enabled, or else it's an empty string.
	Prefix      string        // Custom prefix string in logging content header part (takes no effect if HeaderPrint is disabled).
	Content     string        // Custom logging content for logging (empty by default unless set by a Handler).
	Values      []any         // The passed un-formatted values array to logger.
	Stack       string        // Stack string produced by logger, only available if Config.StStatus configured.
	IsAsync     bool          // IsAsync marks it is in asynchronous logging.
}
```

Developers have **two ways** to customize log output via a `Handler`:

- Modify fields on `HandlerInput` and call `in.Next(ctx)`; the default output logic formats and prints the fields of `HandlerInput` as a standard text log line.
- Write the custom-formatted log entry directly into `in.Buffer` and call `in.Next(ctx)`; when the final output step sees that `in.Buffer` is non-empty, it outputs `in.Buffer` directly and skips the default text assembly.

### `HandlerInput` Methods

`*HandlerInput` provides three exported methods for inspecting formatted log content and advancing the middleware pipeline:

| Method Signature | Description |
| --- | --- |
| `in.ValuesContent() string` | Converts and joins all arguments in `in.Values` into a single string using `gconv.String`. Note: arguments passed to `Debug`/`Info`/`Error` etc. are stored in `in.Values` rather than `in.Content`, so custom handlers should call `in.ValuesContent()` to read the log message body |
| `in.String(withColor ...bool) string` | Returns the log entry formatted by the default handler; the optional `withColor` flag controls whether ANSI color codes are included (`false` by default) |
| `in.Next(ctx context.Context)` | Calls the next `Handler` in the middleware chain; after all user handlers finish, it invokes the internal `doFinalPrint` step to emit the log |

### Registering Handlers on a `Logger`

```go
// Register one or more handlers on a specific Logger instance
func (l *Logger) SetHandlers(handlers ...Handler)

// Register one or more handlers on the package-level default logger
func SetHandlers(handlers ...Handler)
```

## Usage Examples

Below are two examples demonstrating pre-processing and post-processing middleware handlers.

### Example 1: Custom `JSON` Log Formatter

This example uses a pre-processing handler that reads `in.ValuesContent()` and `in.Stack`, marshals them into a custom JSON struct, and writes the result into `in.Buffer`.

```go
package main

import (
	"context"
	"encoding/json"
	"os"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/text/gstr"
)

// JsonOutputsForLogger is for JSON marshaling in sequence.
type JsonOutputsForLogger struct {
	Time    string `json:"time"`
	Level   string `json:"level"`
	Content string `json:"content"`
	Stack   string `json:"stack,omitempty"`
}

// LoggingJsonHandler is an example handler for logging JSON format content.
var LoggingJsonHandler glog.Handler = func(ctx context.Context, in *glog.HandlerInput) {
	jsonForLogger := JsonOutputsForLogger{
		Time:    in.TimeFormat,
		Level:   gstr.Trim(in.LevelFormat, "[]"),
		Content: gstr.Trim(in.ValuesContent()),
		Stack:   in.Stack,
	}
	jsonBytes, err := json.Marshal(jsonForLogger)
	if err != nil {
		_, _ = os.Stderr.WriteString(err.Error())
		return
	}
	in.Buffer.Write(jsonBytes)
	in.Buffer.WriteString("\n")
	in.Next(ctx)
}

func main() {
	g.Log().SetHandlers(LoggingJsonHandler)
	ctx := context.TODO()
	g.Log().Debug(ctx, "Debugging...")
	g.Log().Warning(ctx, "It is warning info")
	g.Log().Error(ctx, "Error occurs, please have a check")
}
```

As shown above, writing to `in.Buffer` gives full control over the final log output. If `in.Buffer` remains empty after all pre-processing handlers finish, `in.Next(ctx)` falls back to the default log formatter. Executing this example outputs:

```json
{"time":"2026-07-02T11:03:25.438+08:00","level":"DEBU","content":"Debugging..."}
{"time":"2026-07-02T11:03:25.438+08:00","level":"WARN","content":"It is warning info"}
{"time":"2026-07-02T11:03:25.438+08:00","level":"ERRO","content":"Error occurs, please have a check","stack":"1.  main.main\n    /path/to/demo/main.go:44\n"}
```

### Example 2: Forwarding Logs to a Third-Party Collector

This example uses a post-processing handler: it first calls `in.Next(ctx)` to complete normal logging (which also populates `in.Buffer` with the final rendered log line), and then forwards `in.Buffer.String()` to a remote `Graylog` service without affecting stdout or file output.

> `Graylog` is a centralized log management solution comparable to `ELK`, supporting log ingestion, search, and visualization dashboards. This example uses a third-party `Graylog` client library.

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
	gelf "github.com/robertkowalski/graylog-golang"
)

var grayLogClient = gelf.New(gelf.Config{
	GraylogPort:     80,
	GraylogHostname: "graylog-host.com",
	Connection:      "wan",
	MaxChunkSizeWan: 42,
	MaxChunkSizeLan: 1337,
})

// LoggingGrayLogHandler is an example handler for logging content to remote GrayLog service.
var LoggingGrayLogHandler glog.Handler = func(ctx context.Context, in *glog.HandlerInput) {
	in.Next(ctx)
	grayLogClient.Log(in.Buffer.String())
}

func main() {
	g.Log().SetHandlers(LoggingGrayLogHandler)
	ctx := context.TODO()
	g.Log().Debug(ctx, "Debugging...")
	g.Log().Warning(ctx, "It is warning info")
	g.Log().Error(ctx, "Error occurs, please have a check")
	glog.Print(ctx, "test log")
}
```

## Global Default `Handler`

By default, loggers have no custom `Handler` configured. Starting from version `v2.1`, you can configure a global default `Handler` that applies to every logger without its own `SetHandlers` configuration, including package-level `glog.*` logging calls.

Use the following two functions to set and retrieve the global default `Handler`:

```go
// SetDefaultHandler sets default handler for package.
func SetDefaultHandler(handler Handler)

// GetDefaultHandler returns the default handler of package.
func GetDefaultHandler() Handler
```

Note that setting the global default handler is not concurrency-safe and should be executed once at application startup before concurrent logging begins.

Example: emit all application logs as single-line JSON entries for easy collection by log shippers:

```go
package main

import (
	"context"
	"encoding/json"
	"os"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/text/gstr"
)

// JsonOutputsForLogger is for JSON marshaling in sequence.
type JsonOutputsForLogger struct {
	Time    string `json:"time"`
	Level   string `json:"level"`
	Content string `json:"content"`
}

// LoggingJsonHandler is an example handler for logging JSON format content.
var LoggingJsonHandler glog.Handler = func(ctx context.Context, in *glog.HandlerInput) {
	jsonForLogger := JsonOutputsForLogger{
		Time:    in.TimeFormat,
		Level:   gstr.Trim(in.LevelFormat, "[]"),
		Content: gstr.Trim(in.ValuesContent()),
	}
	jsonBytes, err := json.Marshal(jsonForLogger)
	if err != nil {
		_, _ = os.Stderr.WriteString(err.Error())
		return
	}
	in.Buffer.Write(jsonBytes)
	in.Buffer.WriteString("\n")
	in.Next(ctx)
}

func main() {
	ctx := context.TODO()
	glog.SetDefaultHandler(LoggingJsonHandler)

	g.Log().Debug(ctx, "Debugging...")
	glog.Warning(ctx, "It is warning info")
	glog.Error(ctx, "Error occurs, please have a check")
}
```

After execution, the terminal output is:

```json
{"time":"2026-07-02T10:51:50.235+08:00","level":"DEBU","content":"Debugging..."}
{"time":"2026-07-02T10:51:50.235+08:00","level":"WARN","content":"It is warning info"}
{"time":"2026-07-02T10:51:50.235+08:00","level":"ERRO","content":"Error occurs, please have a check"}
```

## Built-in General Handlers

`glog` ships with built-in general-purpose handlers for common structured logging formats out of the box.

### `HandlerJson`

`glog.HandlerJson` outputs each log entry as a single-line JSON string (`JSONL` format) ready for direct ingestion into `Elasticsearch` (`ELK`), `Loki`, `LTS`, and similar log platforms.

:::tip Flat JSON Output (`GoFrame v2.10.3+`)
Starting from `GoFrame v2.10.3` (PR `#4791`), `glog.HandlerJson` outputs flat top-level JSON fields with collision protection:

1. **Top-level `CtxKeys` promotion**: iterates over `in.Logger.GetCtxKeys()` and writes each non-nil value retrieved from `ctx` directly as an individual top-level JSON field (e.g., `"Env":"prod"`, `"ClientIP":"1.2.3.4"`).
2. **`CtxStr` field is `Deprecated`**: the legacy concatenated `"CtxStr"` field is still emitted when non-empty for backward compatibility, but is marked `Deprecated` in the source code and will be removed in the next major version. Query the individual top-level context fields instead.
3. **Automatic flattening of JSON object content**: when the merged message content (`in.Content` + `in.ValuesContent()`) is a valid JSON object (for example, passing a `g.Map`, a Go struct, or a JSON object string), its key-value pairs are automatically flattened into top-level JSON fields (and `"Content"` is omitted). Plain-text messages continue to be emitted under `"Content"`.
4. **Reserved-key and context-key protection**: to prevent log payloads from spoofing or overwriting core metadata, the following 9 reserved keys are skipped during both `CtxKeys` extraction and content flattening:
   `Time`, `TraceId`, `CtxStr`, `Level`, `CallerFunc`, `CallerPath`, `Prefix`, `Content`, `Stack`.
   In addition, when flattening JSON object content, any key that already exists in the output (such as a field already populated from `CtxKeys`) is skipped so context values cannot be overwritten by log payloads.
:::

Usage example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	logger := glog.New()
	logger.SetHandlers(glog.HandlerJson)
	logger.SetCtxKeys("Env", "ClientIP")

	ctx := context.Background()
	ctx = context.WithValue(ctx, "Env", "prod")
	ctx = context.WithValue(ctx, "ClientIP", "1.2.3.4")

	// 1. Plain-text content is emitted under the "Content" field
	logger.Debug(ctx, "Debugging...")
	// 2. JSON object content (map/struct) is flattened to top-level fields;
	// reserved keys (Level) and existing context keys (Env) are protected
	logger.Info(ctx, g.Map{
		"uid":   100,
		"name":  "john",
		"Level": "spoofed",
		"Env":   "spoofed",
	})
	// 3. Error logs automatically include the "Stack" field
	logger.Error(ctx, "Error occurs, please have a check")
}
```

After execution, the terminal output is:

```json
{"ClientIP":"1.2.3.4","Content":"Debugging...","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"DEBU","Time":"2026-07-02T20:04:04.725+08:00"}
{"ClientIP":"1.2.3.4","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"INFO","Time":"2026-07-02T20:04:04.725+08:00","name":"john","uid":100}
{"ClientIP":"1.2.3.4","Content":"Error occurs, please have a check","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"ERRO","Stack":"1.  main.main\n    /path/to/demo/main.go:29\n","Time":"2026-07-02T20:04:04.725+08:00"}
```

For more JSON logging patterns, see [Logging - JSON Format](https://goframe.org/en/docs/core/glog-json).

### `HandlerStructure`

`glog.HandlerStructure` formats logs as structured `key=value` text consistent with Go's standard library `log/slog` `TextHandler`. For best results, adopt key-value arguments consistently across your application logs. Usage example:

```go
package main

import (
	"context"
	"net"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	glog.SetDefaultHandler(glog.HandlerStructure)

	g.Log().Info(ctx, "caution", "name", "admin")
	glog.Error(ctx, "oops", net.ErrClosed, "status", 500)
}
```

After execution, the terminal output is:

```text
Time=2026-07-02T21:00:08.671+08:00 Level=INFO Content=caution name=admin
Time=2026-07-02T21:00:08.671+08:00 Level=ERRO oops="use of closed network connection" status=500 Stack="1.  main.main\n    /path/to/demo/main.go:16\n"
```

## Standard Library `log/slog` Bridge (`SlogHandler`)

Starting from `GoFrame v2.10.5`, `os/glog` also provides a native `log/slog.Handler` bridge via `glog.SlogHandler` and `glog.NewSlogHandler(logger ...*Logger)`. It routes standard library and third-party `slog` records into `glog` and works seamlessly with `HandlerStructure`, `HandlerJson`, and custom `glog.Handler` pipelines. For details, refer to [Logging - Slog Integration](https://goframe.org/en/docs/core/glog-slog).
