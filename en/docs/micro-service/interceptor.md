---
title: "GRPC Interceptor Component"
url: "https://goframe.org/en/docs/micro-service/interceptor"
markdown_url: "https://goframe.org/en/docs/micro-service/interceptor.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to using gRPC interceptors in the GoFrame framework with the grpcx component. Covers chaining unary and streaming interceptors on both server and client sides using grpcx.Server.ChainUnary, grpcx.Server.ChainStream, grpcx.Client.ChainUnary, and grpcx.Client.ChainStream without duplicating built-in interceptors. Documents the full list and default execution order of built-in and optional interceptors, including UnaryLogger and the new v2.10.6 UnaryTimeout server timeout control interceptor with global Timeout and per-method MethodTimeouts."
keywords: ["GoFrame", "GoFrame Framework", "gRPC Interceptor", "Server Interceptor", "Client Interceptor", "grpcx Component", "ChainUnary", "ChainStream", "UnaryLogger", "UnaryTimeout", "MethodTimeouts", "Distributed Tracing", "Error Handling", "Automatic Validation", "Panic Recovery", "UnaryInterceptor", "StreamInterceptor"]
---

# GRPC Interceptor Component

`gRPC` supports interceptors that allow developers to inject custom logic before and after RPC execution, enhancing the flexibility and extensibility of `gRPC` services. Similar to HTTP middleware, interceptors come in unary (Unary Interceptor) and streaming (Stream Interceptor) variants and are commonly used for logging, timeout control, authentication, distributed tracing, and unified error handling.

## Interceptor Usage

### Server

Use `grpcx.Server.ChainUnary` to attach additional unary interceptors and `grpcx.Server.ChainStream` to attach additional streaming interceptors on the server side. Interceptors are executed sequentially in the order they are added:

```go
package main

import (
	"context"

	"google.golang.org/grpc"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
)

// Custom server unary interceptor
func customUnaryServerInterceptor(
	ctx context.Context, req any, info *grpc.UnaryServerInfo, handler grpc.UnaryHandler,
) (any, error) {
	g.Log().Infof(ctx, "server unary invoke: %s", info.FullMethod)
	return handler(ctx, req)
}

// Custom server stream interceptor
func customStreamServerInterceptor(
	srv any, ss grpc.ServerStream, info *grpc.StreamServerInfo, handler grpc.StreamHandler,
) error {
	g.Log().Infof(ss.Context(), "server stream invoke: %s", info.FullMethod)
	return handler(srv, ss)
}

func main() {
	c := grpcx.Server.NewConfig()
	c.Options = append(c.Options,
		grpcx.Server.ChainUnary(
			grpcx.Server.UnaryValidate,
			customUnaryServerInterceptor,
		),
		grpcx.Server.ChainStream(
			customStreamServerInterceptor,
		),
	)
	s := grpcx.Server.New(c)
	// Register your gRPC service controller, e.g., user.Register(s)
	s.Run()
}
```

:::tip
`grpcx.Server.New` automatically prepends its built-in interceptor chains before `c.Options`, so custom interceptors run inside the built-in interceptors. You do not need to manually re-register built-in interceptors.
:::

### Client

Use `grpcx.Client.ChainUnary` to attach additional unary interceptors and `grpcx.Client.ChainStream` to attach additional streaming interceptors on the client side for custom logic before and after RPC calls (such as injecting auth tokens or recording custom metrics):

```go
package main

import (
	"context"

	"google.golang.org/grpc"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
)

// Custom client unary interceptor
func customUnaryClientInterceptor(
	ctx context.Context, method string, req, reply any,
	cc *grpc.ClientConn, invoker grpc.UnaryInvoker, opts ...grpc.CallOption,
) error {
	g.Log().Infof(ctx, "client unary call: %s", method)
	return invoker(ctx, method, req, reply, cc, opts...)
}

// Custom client stream interceptor
func customStreamClientInterceptor(
	ctx context.Context, desc *grpc.StreamDesc, cc *grpc.ClientConn,
	method string, streamer grpc.Streamer, opts ...grpc.CallOption,
) (grpc.ClientStream, error) {
	g.Log().Infof(ctx, "client stream call: %s", method)
	return streamer(ctx, desc, cc, method, opts...)
}

func main() {
	conn := grpcx.Client.MustNewGrpcClientConn(
		"demo",
		grpcx.Client.ChainUnary(customUnaryClientInterceptor),
		grpcx.Client.ChainStream(customStreamClientInterceptor),
	)
	defer conn.Close()
}
```

:::warning Avoid Duplicating Built-in Client Interceptors
`grpcx.Client.NewGrpcClientConn` and `grpcx.Client.MustNewGrpcClientConn` already register `grpcx.Client.UnaryTracing`, `grpcx.Client.UnaryError`, and `grpcx.Client.StreamTracing` by default. Do not pass these built-in interceptors again via `grpcx.Client.ChainUnary` or `grpcx.Client.ChainStream`, or they will execute twice (for example, creating duplicate tracing spans).
:::

## Interceptor List

The `grpcx` component provides a set of commonly used interceptors, most of which are built-in and enabled by default while others can be added on demand.

| Interceptor | Side | Call Type | Built-in | Description |
| --- | --- | --- | --- | --- |
| `grpcx.Client.UnaryTracing` | Client | Unary | Yes | OpenTelemetry distributed tracing support; automatically creates and propagates Trace context. |
| `grpcx.Client.UnaryError` | Client | Unary | Yes | Integrates with `gerror`, converting `gRPC status` errors into `gerror` with error codes. |
| `grpcx.Client.StreamTracing` | Client | Stream | Yes | Distributed tracing support for streaming RPCs (long-lived connections). |
| `grpcx.Server.UnaryTracing` | Server | Unary | Yes | OpenTelemetry distributed tracing support; automatically extracts and propagates Trace context. |
| `(*GrpcServer).UnaryLogger` | Server | Unary | Yes | Built-in server access and error logging interceptor, governed by `AccessLogEnabled`, `ErrorLogEnabled`, `ErrorStack`, and related logger settings. |
| `(*GrpcServer).UnaryTimeout` | Server | Unary | Yes | Added in `v2.10.6`. Built-in server-side unary timeout interceptor driven by `Timeout` and `MethodTimeouts`; passes straight through with zero overhead when no timeout is configured. |
| `grpcx.Server.UnaryRecover` | Server | Unary | Yes | Automatically recovers from handler `panic`s and converts them into `codes.Internal` errors to prevent server crashes. |
| `grpcx.Server.UnaryAllowNilRes` | Server | Unary | Yes | Allows handlers to return `nil` response pointers (converting them to `proto.Message(nil)`) safely. |
| `grpcx.Server.UnaryError` | Server | Unary | Yes | Integrates with `gerror`, converting business `gcode` errors into standard `gRPC status` errors. |
| `grpcx.Server.UnaryValidate` | Server | Unary | No | Automatic struct-tag validation via `g.Validator()` (returns `codes.InvalidArgument` on failure); must be added manually via `ChainUnary`. |
| `grpcx.Server.StreamTracing` | Server | Stream | Yes | Distributed tracing support for streaming RPCs (long-lived connections). |

### Default Execution Order

- **Server built-in unary chain** (outermost to innermost):
  `UnaryTracing` -> `(*GrpcServer).UnaryLogger` -> `(*GrpcServer).UnaryTimeout` -> `UnaryRecover` -> `UnaryAllowNilRes` -> `UnaryError` -> custom unary interceptors added via `c.Options` -> business handler.
- **Server built-in stream chain** (outermost to innermost):
  `StreamTracing` -> custom stream interceptors added via `c.Options` -> business stream handler.
- **Client built-in chains**:
  `NewGrpcClientConn` applies user-supplied `opts` before appending `ChainUnary(UnaryTracing, UnaryError)` and `ChainStream(StreamTracing)`.

## Server Timeout Control (`UnaryTimeout`)

Starting in `GoFrame v2.10.6`, the `grpcx` server includes the built-in `(*GrpcServer).UnaryTimeout` interceptor to cap server-side handling duration for unary RPC requests. It is automatically registered by `grpcx.Server.New` and activates whenever timeout settings are configured via `GrpcServerConfig` or configuration files.

### Configuration Fields

| Struct Field | YAML Key | Type | Description |
| --- | --- | --- | --- |
| `Timeout` | `grpc.timeout` | `time.Duration` | Default maximum handling duration for unary requests on the server; a value `<= 0` disables the limit. |
| `MethodTimeouts` | `grpc.methodTimeouts` | `map[string]time.Duration` | Per-method timeout map keyed by full gRPC method name (e.g., `"/protobuf.Greeter/SayHello"`). Overrides `Timeout` when matched; a value `<= 0` explicitly disables the limit for that method. |

### Usage Example

Configure via `config.yaml` (see [GRPC Server Configuration](https://goframe.org/en/docs/micro-service/config) for all server configuration options):

```yaml
grpc:
  name:    "demo"
  address: ":8000"
  timeout: "5s"
  methodTimeouts:
    "/protobuf.Greeter/SayHello":   "2s"
    "/protobuf.Greeter/LongExport": "0s" # Explicitly disable timeout for this method
```

Or configure directly via `GrpcServerConfig` in Go code:

```go
package main

import (
	"time"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
)

func main() {
	c := grpcx.Server.NewConfig()
	c.Timeout = 5 * time.Second
	c.MethodTimeouts = map[string]time.Duration{
		"/protobuf.Greeter/SayHello":   2 * time.Second,
		"/protobuf.Greeter/LongExport": 0, // Disable timeout for a specific long-running RPC
	}
	s := grpcx.Server.New(c)
	// Register service controllers...
	s.Run()
}
```

### Runtime Behavior and Caveats

1. **Zero-Overhead Pass-Through**: When the effective timeout for a request is `<= 0` (neither global `Timeout` nor a positive `MethodTimeouts` override applies), `UnaryTimeout` calls `handler(ctx, req)` directly without spawning an extra goroutine or timer.
2. **Client Deadline Compatibility**: The interceptor derives the request context via `context.WithTimeout(ctx, timeout)`. If the client already sent a shorter deadline, that shorter deadline still takes effect.
3. **Timely `DeadlineExceeded`**: When a positive timeout applies, the handler runs in a separate goroutine so the server returns `codes.DeadlineExceeded` on time even if the handler blocks and ignores `ctx`.
4. **Cooperative Cancellation**: Cancellation is cooperative—a handler that does not observe `ctx.Done()` continues running in the background until it returns on its own. Always propagate and honor `ctx` in database queries, downstream RPC calls, and long-running loops.
