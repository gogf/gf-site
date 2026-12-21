---
title: "GRPC Server Configuration"
url: "https://goframe.org/en/docs/micro-service/config"
markdown_url: "https://goframe.org/en/docs/micro-service/config.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-21"
description: "A comprehensive guide to gRPC server configuration in GoFrame v2.10.6. Covers all fields of GrpcServerConfig, default values returned by NewConfig(), batch updates via SetWithMap and MustSetWithMap, and the v2.10.6 server-side unary timeout controls (Timeout, MethodTimeouts, and the built-in UnaryTimeout interceptor) including cooperative cancellation notes. Also includes a complete YAML configuration template, logger extension settings, random port listening, and custom registration endpoints."
keywords: ["GoFrame", "GoFrame Framework", "Configuration Management", "Server Configuration", "GrpcServerConfig", "Timeout", "MethodTimeouts", "UnaryTimeout", "Options", "SetWithMap", "MustSetWithMap", "Log Configuration", "Log Component", "Server Listening", "Error Logging", "Access Logging", "gRPC Service", "Service Registration", "Endpoints"]
---

# GRPC Server Configuration

## Introduction

The `gRPC` server supports both file-based configuration and programmatic configuration. All settings under the `grpc` node of your configuration file are automatically mapped to the `GrpcServerConfig` struct when `grpcx.Server.NewConfig()` (or `grpcx.Server.New()`) is called. The struct definition is as follows:

```go
// GrpcServerConfig is the configuration for server.
type GrpcServerConfig struct {
	// (optional) Name for current service.
	Name string

	// (optional) Single address for server listening, use `:0` or `ip:0` to serve random port.
	Address string

	// (optional) Logger for server.
	Logger *glog.Logger

	// (optional) LogPath specifies the directory for storing logging files.
	LogPath string

	// (optional) LogStdout specifies whether printing logging content to stdout.
	LogStdout bool

	// (optional) ErrorStack specifies whether logging stack information when error.
	ErrorStack bool

	// (optional) ErrorLogEnabled enables error logging content to files.
	ErrorLogEnabled bool

	// (optional) ErrorLogPattern specifies the error log file pattern like: error-{Ymd}.log
	ErrorLogPattern string

	// (optional) AccessLogEnabled enables access logging content to file.
	AccessLogEnabled bool

	// (optional) AccessLogPattern specifies the access log file pattern like: access-{Ymd}.log
	AccessLogPattern string

	// (optional) Endpoints are custom endpoints for service register, it uses Address if empty.
	Endpoints []string

	// (optional) Timeout is the maximum duration for handling a unary request on the server side.
	// The handling context is canceled and the client gets a `DeadlineExceeded` error once it is reached,
	// even if the handler does not honor the context. A client deadline that is shorter still takes effect.
	// Cancellation is cooperative: a handler that ignores the context is not stopped, it keeps running
	// in the background until it returns on its own.
	// It is not limited if the value is not greater than 0.
	Timeout time.Duration

	// (optional) MethodTimeouts specifies the timeout for individual unary methods,
	// the key is the full method name like `/protobuf.Greeter/SayHello`.
	// It overrides `Timeout` for the matched method, and a value not greater than 0 disables the limit for it.
	MethodTimeouts map[string]time.Duration

	// (optional) GRPC Server options.
	Options []grpc.ServerOption
}
```

Automatic configuration file loading follows the standard `GoFrame` configuration mechanism. For details, see [Configuration](https://goframe.org/en/docs/core/gcfg).

### Configuration Fields and Default Values

Calling `grpcx.Server.NewConfig()` initializes a `GrpcServerConfig` with default values and, if the configuration component is available (`g.Cfg().Available(ctx)`), automatically overlays values from the `grpc` node (and logger settings from `grpc.logger`). The fields and defaults are summarized below:

| Field | YAML Key | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `Name` | `name` | `string` | `"default"` | Service name used for service registration and discovery (starting from `v2.10.7`, must not contain the `/` separator; otherwise initialization, registration, or client dialing fails) |
| `Address` | `address` | `string` | `":0"` (note) | Listening address (must contain a port); empty in `NewConfig()`, automatically set to `":0"` (random free port) in `Server.New()` when empty |
| `Logger` | `logger` | `*glog.Logger` | `glog.New()` | Logger instance for the server; supports all `glog` options via the `grpc.logger` sub-node |
| `LogPath` | `logPath` | `string` | `""` | Directory path for storing access and error log files |
| `LogStdout` | `logStdout` | `bool` | `true` | Whether to output server logs to stdout |
| `ErrorStack` | `errorStack` | `bool` | `false` | Whether to include error stack traces in error logs |
| `ErrorLogEnabled` | `errorLogEnabled` | `bool` | `true` | Whether to enable error logging |
| `ErrorLogPattern` | `errorLogPattern` | `string` | `"error-{Ymd}.log"` | Filename pattern for error logs |
| `AccessLogEnabled` | `accessLogEnabled` | `bool` | `false` | Whether to enable access logging |
| `AccessLogPattern` | `accessLogPattern` | `string` | `"access-{Ymd}.log"` | Filename pattern for access logs |
| `Endpoints` | `endpoints` | `[]string` | `nil` | Custom service registration endpoints (`ip:port`); derived from `Address` when empty |
| `Timeout` | `timeout` | `time.Duration` | `0` | (Added in `v2.10.6`) Global maximum duration for handling a single `Unary` request on the server side; `<= 0` means unlimited |
| `MethodTimeouts` | `methodTimeouts` | `map[string]time.Duration` | `nil` | (Added in `v2.10.6`) Per-method `Unary` timeouts keyed by full method name (e.g., `"/protobuf.Greeter/SayHello"`), overriding `Timeout` |
| `Options` | Code only | `[]grpc.ServerOption` | `nil` | Custom underlying `gRPC` server options (such as interceptors, message size limits, or TLS credentials); configured in Go code only |

## Configuration Template

Below is a complete `YAML` configuration template covering basic server settings, unary timeout controls, and extended logger configuration:

```yaml
grpc:
  name:             "demo"              # Service name, default is "default"
  address:          ":8000"             # Custom listening address, default is ":0" (random free port)
  logPath:          "./log"             # Directory path for log files
  logStdout:        true                # Whether to output logs to stdout, default is true
  errorLogEnabled:  true                # Whether to enable error logging, default is true
  errorLogPattern:  "error-{Ymd}.log"   # Error log filename pattern, default is "error-{Ymd}.log"
  accessLogEnabled: true                # Whether to enable access logging, default is false
  accessLogPattern: "access-{Ymd}.log"  # Access log filename pattern, default is "access-{Ymd}.log"
  errorStack:       true                # Whether to record error stack traces, default is false
  endpoints:        ["192.168.1.3:8000"] # Custom service registration endpoints
  timeout:          "30s"               # Global Unary request timeout (added in v2.10.6), default is 0 (unlimited)
  methodTimeouts:                       # Per-method Unary timeout overrides (added in v2.10.6)
    "/protobuf.Greeter/SayHello": "5s"  # Set a 5-second timeout for SayHello
    "/protobuf.Greeter/LongTask": "0s"  # Set <= 0 to disable the timeout limit for this method

  # Extended logger configuration (see the Logging component configuration)
  logger:
    path:                  "/var/log/"   # Log file path. Default is empty (disabled, stdout only)
    file:                  "{Y-m-d}.log" # Log filename pattern. Default is "{Y-m-d}.log"
    prefix:                ""            # Prefix for log entries. Default is empty
    level:                 "all"         # Log output level
    stdout:                true          # Whether to also output logs to stdout. Default is true
    rotateSize:            0             # Rotate log files by size. Default is 0 (disabled)
    rotateExpire:          0             # Rotate log files by time interval. Default is 0 (disabled)
    rotateBackupLimit:     0             # Maximum number of rotated backup files to retain. Default is 0 (no backup)
    rotateBackupExpire:    0             # Expiration time for rotated backup files. Default is 0 (no backup)
    rotateBackupCompress:  0             # Compression level for rotated files (0-9). Default is 0 (no compression)
    rotateCheckInterval:   "1h"          # Interval for checking log rotation. Default is 1 hour
```

The `logger` sub-configuration is identical to that of `HTTP Server`, allowing independent management of `gRPC Server` logging. For full details, refer to [Logging - Configuration](https://goframe.org/en/docs/core/glog-config).

## Programmatic Configuration and `SetWithMap`

In addition to automatic configuration file loading, you can obtain a default configuration object via `grpcx.Server.NewConfig()` and customize fields directly in Go code, or batch-update fields using `SetWithMap` / `MustSetWithMap` (which automatically parses duration strings such as `"30s"` and `"5s"` into `time.Duration`):

```go
package main

import (
	"time"

	"google.golang.org/grpc"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	c := grpcx.Server.NewConfig()

	// Approach 1: Set struct fields directly
	c.Name = "demo"
	c.Address = ":8000"
	c.Timeout = 30 * time.Second
	c.MethodTimeouts = map[string]time.Duration{
		"/protobuf.Greeter/SayHello": 5 * time.Second,
		"/protobuf.Greeter/LongTask": 0, // Disable timeout for this method
	}

	// Approach 2: Batch update via SetWithMap / MustSetWithMap (MustSetWithMap panics on error)
	c.MustSetWithMap(g.Map{
		"accessLogEnabled": true,
		"errorStack":       true,
		"timeout":          "30s",
		"methodTimeouts": g.Map{
			"/protobuf.Greeter/SayHello": "5s",
		},
	})

	// Append underlying gRPC ServerOptions (e.g., custom interceptors or message size limits)
	c.Options = append(c.Options,
		grpc.MaxRecvMsgSize(16*1024*1024),
		grpcx.Server.ChainUnary(grpcx.Server.UnaryValidate),
	)

	s := grpcx.Server.New(c)
	// Register service controllers ...
	s.Run()
}
```

## Server-Side `Unary` Timeout Control (`v2.10.6`)

Starting in `GoFrame v2.10.6`, `grpcx` includes a built-in `UnaryTimeout` server interceptor driven by `GrpcServerConfig.Timeout` and `GrpcServerConfig.MethodTimeouts`. It enforces server-side processing time limits even when clients omit a deadline.

### Position in the Built-in Interceptor Chain

When `grpcx.Server.New()` initializes the underlying `grpc.Server`, it registers the default unary interceptor chain in the following order:

```text
UnaryTracing -> UnaryLogger -> UnaryTimeout -> UnaryRecover -> UnaryAllowNilRes -> UnaryError
```

- `UnaryTimeout` is **enabled by default**; simply configure `Timeout` or `MethodTimeouts` without manual registration.
- Because `UnaryTimeout` sits inside `UnaryLogger`, `DeadlineExceeded` errors triggered by a timeout are automatically captured in error logs and distributed traces.
- Because `UnaryTimeout` wraps `UnaryRecover`, handler panics are caught by `UnaryRecover` and converted into `codes.Internal` errors. (Even when `s.UnaryTimeout` is invoked directly without `UnaryRecover`, panics inside the handler goroutine are rethrown in the request goroutine rather than silently lost.)

### Precedence and Behavior Rules

1. **Per-method override**: For each incoming `Unary` RPC, `UnaryTimeout` first looks up `info.FullMethod` (formatted as `/<package>.<Service>/<Method>`, e.g., `"/protobuf.Greeter/SayHello"`) in `MethodTimeouts`:
   - If the key exists, its value overrides the global `Timeout`. Setting it to `<= 0` (such as `0` or `"0s"`) **disables** the timeout specifically for that method.
   - If the key is absent, the global `Timeout` applies.
2. **Unlimited by default**: When the effective timeout is `<= 0` (the default `Timeout` is `0`), `handler(ctx, req)` executes directly with no extra goroutine overhead.
3. **Interaction with client deadlines**: Timeouts are applied via `context.WithTimeout(ctx, timeout)`. If the client specifies a shorter deadline, the shorter client deadline still takes effect.

:::warning Cooperative Cancellation and Scope
1. **Prompt error return with cooperative cancellation**: `UnaryTimeout` runs the downstream `handler` in a separate goroutine with a buffered result channel so that the server cancels `ctx` and immediately returns `codes.DeadlineExceeded` to the client upon timeout—even if the handler ignores `ctx`. However, context cancellation in Go is **cooperative**: a handler that never checks `ctx.Done()` or fails to propagate `ctx` to downstream database/HTTP/RPC calls will keep running in the background until it returns on its own. Always honor and propagate `ctx` in long-running operations to prevent goroutine leaks.
2. **`Unary` RPCs only**: `Timeout` and `MethodTimeouts` apply strictly to unary RPCs and do not affect streaming RPCs.
:::

## Notes

### Service Name Constraints (Since `v2.10.7`)

Starting from `GoFrame v2.10.7`, `grpcx` prohibits service names from containing `gsvc.DefaultSeparator` (`/`) to avoid corrupting registry key paths:

- On the server side, `grpcx.Server.New` and service registration panic if `GrpcServerConfig.Name` or any registered service name contains `/`;
- On the client side, `grpcx.Client.NewGrpcClientConn` returns a `gcode.CodeInvalidParameter` error if the target service name contains `/`.

### Listening Port Configuration

When `address` is not configured, `gRPC Server` listens on all local network interfaces with a **random free port** (default `:0`). If you want to bind to a specific `IP` address while still using a random free port, specify `address` in the `ip:0` format, such as `192.168.1.1:0` or `10.0.1.1:0`.

### Service Registration Endpoints

Registration endpoints are advertised in the registry for service discovery and client access, and can be customized via `endpoints`.

When `endpoints` is empty, `gRPC Server` derives registration addresses from `address`. If `address` is unspecified, uses `0.0.0.0`, or omits the host (such as `:8000`), the server automatically discovers all local intranet `IP` addresses for registration (falling back to all available local `IP` addresses if no intranet `IP` is found). In containerized, NAT, or multi-NIC deployments where specific advertised addresses are required, configure `endpoints` explicitly.
