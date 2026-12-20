---
title: "Logging"
url: "https://goframe.org/en/docs/web/senior-logging"
markdown_url: "https://goframe.org/en/docs/web/senior-logging.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to GoFrame HTTP Server log management covering all ServerConfig logging attributes (including LogLevel, defaults, and method availability), the auto-enabling behavior of SetLogPath, YAML configuration, access log and v2.10.6 error log formats (seconds-based duration and business error code triplet), custom logging, and Server logs vs. glog business logs."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "Server Log Management", "access log", "error log", "LogPath", "LogLevel", "LogStdout", "ErrorStack", "ErrorLogPattern", "AccessLogPattern", "Log Configuration", "Log Format", "Custom Log Handling", "glog"]
---

# Logging

The `GoFrame` framework provides comprehensive `Server` log management capabilities, including `access log` and `error log`. Using a configuration file is recommended for unified management.

## Log Configuration

### Configuration Object

Please refer to the API documentation:

[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)

### Configuration Attributes

All log-related attributes in `ServerConfig` are as follows:

```go
Logger           *glog.Logger `json:"logger"`           // Logger directly specifies the logger for server.
LogPath          string       `json:"logPath"`          // LogPath specifies the directory for storing logging files.
LogLevel         string       `json:"logLevel"`         // LogLevel specifies the logging level for logger.
LogStdout        bool         `json:"logStdout"`        // LogStdout specifies whether printing logging content to stdout.
ErrorStack       bool         `json:"errorStack"`       // ErrorStack specifies whether logging stack information when error.
ErrorLogEnabled  bool         `json:"errorLogEnabled"`  // ErrorLogEnabled enables error logging content to files.
ErrorLogPattern  string       `json:"errorLogPattern"`  // ErrorLogPattern specifies the error log file pattern like: error-{Ymd}.log
AccessLogEnabled bool         `json:"accessLogEnabled"` // AccessLogEnabled enables access logging content to files.
AccessLogPattern string       `json:"accessLogPattern"` // AccessLogPattern specifies the access log file pattern like: access-{Ymd}.log
```

Summary of default values and corresponding `Server` methods:

| Attribute | Type | Default | `Server` Methods | Description |
| --- | --- | --- | --- | --- |
| `Logger` | `*glog.Logger` | `glog.New()` | `SetLogger` / `Logger` | Custom logger instance for the server |
| `LogPath` | `string` | `""` | `SetLogPath` / `GetLogPath` | Directory for log files; files are not written when empty |
| `LogLevel` | `string` | `"all"` | `SetLogLevel` | Logging level filter (e.g., `"all"`, `"dev"`, `"prod"`, `"error"`) |
| `LogStdout` | `bool` | `true` | `SetLogStdout` | Whether to print server logs to standard output (stdout) |
| `ErrorStack` | `bool` | `true` | `SetErrorStack` | Whether to include error stack traces in error logs |
| `ErrorLogEnabled` | `bool` | `true` | `SetErrorLogEnabled` / `IsErrorLogEnabled` | Whether error logging is enabled |
| `ErrorLogPattern` | `string` | `"error-{Ymd}.log"` | No standalone `Set*` method | Error log file name pattern; set via config file, `SetConfig`, or `SetConfigWithMap` |
| `AccessLogEnabled` | `bool` | `false` | `SetAccessLogEnabled` / `IsAccessLogEnabled` | Whether access logging is enabled |
| `AccessLogPattern` | `string` | `"access-{Ymd}.log"` | No standalone `Set*` method | Access log file name pattern; set via config file, `SetConfig`, or `SetConfigWithMap` |

Key points:

1. By default, `LogPath` is empty, so logs are only written to stdout rather than files. By default, `ErrorLogEnabled` is `true`, `AccessLogEnabled` is `false`, and `LogLevel` is `"all"`.
2. Most options can be configured via `Server.Set*` methods, except **`ErrorLogPattern` and `AccessLogPattern`, which do not have standalone `Set*` methods**—configure them via the config file, `s.SetConfig(...)`, or `s.SetConfigWithMap(...)`.
3. `Logger` lets you supply a custom `*glog.Logger` instance to reuse custom handlers, formatters, or rotation settings.
4. `LogPath` specifies the output directory; log files are created only when `LogPath` is non-empty.
5. `ErrorLogPattern` and `AccessLogPattern` define the log file naming templates, defaulting to `error-{Ymd}.log` and `access-{Ymd}.log` (e.g., `error-20260420.log`, `access-20260420.log`).

:::warning
**Behavior Difference Between `s.SetLogPath(path)` and Config Files**:

Calling `s.SetLogPath(path)` in Go code **automatically sets both `ErrorLogEnabled = true` and `AccessLogEnabled = true`**. In contrast, setting only `logPath` in `config.yaml` (or via `SetConfig` / `SetConfigWithMap`) leaves `accessLogEnabled` at its default (`false`) unless explicitly enabled. If you call `s.SetLogPath(path)` and do not want access logs, explicitly call `s.SetAccessLogEnabled(false)` afterward.
:::

### Configuration File

Using a configuration file is the recommended way to manage server and logging settings. Example in `yaml`:

```yaml
server:
  logPath:          "/var/log/gf-demos/server"
  logLevel:         "all"
  logStdout:        false
  errorStack:       true
  errorLogEnabled:  true
  errorLogPattern:  "error.{Ymd}.log"
  accessLogEnabled: true
  accessLogPattern: "access.{Ymd}.log"
```

When `Server` starts, it automatically loads the `server` (or `httpserver`) configuration node from the default `config.yaml`.

### Configuration Methods

Logging options can also be configured programmatically via `Server`'s `Set*`, `SetConfig`, and `SetConfigWithMap` methods. See [Configuration](https://goframe.org/en/docs/web/server-config) for details.

## Log Format

### Request Log (`Access Log`)

Example access log:

```text
2026-04-20 18:11:57.344 200 "GET http 127.0.0.1:8199 /log/access HTTP/1.1" 0.120, 127.0.0.1, "", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
```

Format breakdown:

```text
Timestamp (millisecond precision) HTTP Status Code "Method Scheme Host RequestURI Protocol" Duration (seconds), ClientIP, "Referer", "UserAgent"
```

Where `Scheme` is `http` or `https`, and `Protocol` is typically `HTTP/1.0`, `HTTP/1.1`, or `HTTP/2.0`.

:::warning
The `Duration` recorded in logs is in **`seconds`** (formatted as `%.3f`, millisecond precision). In most cases you will see `0.xxx` seconds, indicating sub-second latency.
:::

### Error Log (`Error Log`)

Example error log:

```text
2026-04-20 20:10:56.484 500 "GET http 127.0.0.1:8199 /log/error HTTP/1.1" 0.210, 127.0.0.1, "", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36", 68, "Internal Panic", ""
Stack:
1. exception recovered: OMG
   1).  main.main.func1
        /path/to/main.go:10
```

Format breakdown:

```text
Timestamp (millisecond precision) HTTP Status Code "Method Scheme Host RequestURI Protocol" Duration (seconds), ClientIP, "Referer", "UserAgent", BusinessErrorCode, "ErrorCodeMessage", "ErrorCodeDetail"
Stack:
<Error stack trace>
```

Format details:

1. The internal error logger disables level-prefix printing (no `[ERRO]` tag), and there is no comma between the HTTP status code (`500`) and the quoted request line.
2. Request duration is formatted in **seconds** (`%.3f`), consistent with the access log.
3. Three trailing fields extracted via `gerror.Code(err)` are appended: `code.Code()`, `"code.Message()"`, and `"code.Detail()"` (newlines in `code.Detail()` are flattened to spaces).
4. When `ErrorStack` is enabled and the error contains a stack trace, a `Stack:` section is appended on the following lines (with internal framework frames filtered out). When `ErrorStack` is disabled or the error has no stack trace, `, ` followed by `err.Error()` is appended on the same line instead.

:::tip
Any `panic` raised during request handling is automatically recovered by `Server` and recorded in the error log (with HTTP status `500` and error code `gcode.CodeInternalPanic`, i.e., `68`). In standard routes and business code, returning an `error` for unified middleware handling is generally preferred over panicking.
:::

## Custom Log Handling

Developers can customize `Server` request and audit logging in two ways:

1. Pass a custom `*glog.Logger` via `ServerConfig.Logger` or `s.SetLogger(...)` (e.g., with a custom `Handler` for JSON structured logging or external log shipping).
2. Intercept requests uniformly via middleware to log request context, parameters, responses, and latency; see [Middleware - Intro](https://goframe.org/en/docs/web/router-middleware-intro). To package reusable logging middleware and companion routes across services, see [Server Plugin Development](https://goframe.org/en/docs/web/senior-plugin).

## `Server` Logs and Business Logs

This is a common `FAQ`.

The logs described in this page are `Server`-level logs, analogous to access and error logs produced by `Nginx`, `Apache`, or `Tomcat`. They are written automatically by `ghttp.Server` in a fixed format during the HTTP request lifecycle, rather than directly by application business logic.

`GoFrame` separately provides the `glog` logging component for **business logs**. Using `g.Log()`, application code has full control over log content, levels, formats, and destinations, and automatically loads the `logger` configuration node from your config file. See [Logging](https://goframe.org/en/docs/core/glog) for details.
