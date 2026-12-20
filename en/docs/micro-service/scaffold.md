---
title: "Scaffold Components"
url: "https://goframe.org/en/docs/micro-service/scaffold"
markdown_url: "https://goframe.org/en/docs/micro-service/scaffold.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to the grpcx scaffold package in GoFrame v2.10.6, covering all five core modules and exported APIs: Server lifecycle management and listened address queries, Client connection creation (including automatic service name vs direct address detection and grpc.NewClient semantics), Ctx Incoming/Outgoing metadata propagation, Balancer strategies (random, round-robin, weight, least connection, and custom registration), and Resolver service discovery (Register and New)."
keywords: ["GoFrame", "GoFrame Framework", "Microservices", "gRPC", "grpcx", "Scaffold", "Server", "Client", "GrpcServer", "NewGrpcClientConn", "ChainUnary", "ChainStream", "Context", "Load Balancing", "Balancer", "Service Discovery", "Resolver", "etcd"]
---

# Scaffold Components

The `GoFrame` framework includes a comprehensive set of microservice components along with an easy-to-use `gRPC` scaffold package. The scaffold is implemented in the `grpcx` community module: [https://github.com/gogf/gf/tree/master/contrib/rpc/grpcx](https://github.com/gogf/gf/tree/master/contrib/rpc/grpcx), organized into five core submodules: `Server`, `Client`, `Ctx`, `Balancer`, and `Resolver`.

## Server - `Server`

The server is managed by `grpcx.Server`, providing creation, configuration loading, automatic service registration, and lifecycle control for `*grpcx.GrpcServer`. Full example: [https://github.com/gogf/examples/blob/main/grpc/basic/server/server.go](https://github.com/gogf/examples/blob/main/grpc/basic/server/server.go)

Server creation is commonly paired with configuration files; for full configuration and unary timeout details, see [GRPC Server Configuration](https://goframe.org/en/docs/micro-service/config).

### Exported APIs

| Module / Type | Method Signature | Description |
| --- | --- | --- |
| `grpcx.Server` | `New(conf ...*GrpcServerConfig) *GrpcServer` | Creates a `gRPC` server instance with built-in `UnaryTracing`, `UnaryLogger`, `UnaryTimeout`, `UnaryRecover`, `UnaryAllowNilRes`, `UnaryError`, and `StreamTracing` interceptors; automatically falls back to the local file registry if no custom registry is set |
| `grpcx.Server` | `NewConfig() *GrpcServerConfig` | Creates a default server configuration and automatically loads the `grpc` (and `grpc.logger`) configuration nodes |
| `grpcx.Server` | `ChainUnary(interceptors ...grpc.UnaryServerInterceptor) grpc.ServerOption` | Chains multiple server unary interceptors into a `grpc.ServerOption` for `config.Options` |
| `grpcx.Server` | `ChainStream(interceptors ...grpc.StreamServerInterceptor) grpc.ServerOption` | Chains multiple server stream interceptors into a `grpc.ServerOption` for `config.Options` |
| `*GrpcServer` | `Service(services ...gsvc.Service)` | Binds a custom list of services to register upon startup; if not called, a single service named `config.Name` is registered automatically |
| `*GrpcServer` | `Run()` | Starts listening and registers services in **blocking** mode, listening for OS shutdown signals to deregister and gracefully stop |
| `*GrpcServer` | `Start()` | Starts the server asynchronously in **non-blocking** mode; typically paired with `Wait()` and `Stop()` in tests or multi-server processes |
| `*GrpcServer` | `Wait()` | Blocks the current goroutine until a server started via `Start()` stops |
| `*GrpcServer` | `Stop()` | Deregisters all registered services and invokes `s.Server.GracefulStop()` |
| `*GrpcServer` | `Logger() *glog.Logger` | Returns the logger instance associated with the server |
| `*GrpcServer` | `GetConfig() *GrpcServerConfig` | Returns the server's configuration object |
| `*GrpcServer` | `GetListenedAddress() string` | Returns the actual listened address (replaces `:0` with the assigned port when using a random port) |
| `*GrpcServer` | `GetListenedPort() int` | Returns the actual listened TCP port, or `-1` if the server has not started listening yet |

### Usage Examples

Basic blocking startup (the example project uses `module main` in `go.mod`):

```go
package main

import (
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	"main/controller"
)

func main() {
	s := grpcx.Server.New()
	controller.Register(s)
	s.Run()
}
```

Non-blocking startup with random port inspection (useful for integration tests or managing multiple servers in one process):

```go
c := grpcx.Server.NewConfig()
c.Address = "127.0.0.1:0"
s := grpcx.Server.New(c)
controller.Register(s)

s.Start()
defer s.Stop()
// Inspect the dynamically allocated port and address
// port := s.GetListenedPort()
// addr := s.GetListenedAddress()
s.Wait()
```

## Client - `Client`

The client is managed by `grpcx.Client`, simplifying creation and configuration of `gRPC` client connections. Full example: [https://github.com/gogf/examples/blob/main/grpc/basic/client/client.go](https://github.com/gogf/examples/blob/main/grpc/basic/client/client.go)

### Exported APIs

| Method Signature | Description |
| --- | --- |
| `NewGrpcClientConn(serviceNameOrAddress string, opts ...grpc.DialOption) (*grpc.ClientConn, error)` | Creates and returns a `*grpc.ClientConn`, returning an `error` on failure (recommended for production code) |
| `MustNewGrpcClientConn(serviceNameOrAddress string, opts ...grpc.DialOption) *grpc.ClientConn` | Same as `NewGrpcClientConn`, but panics if an error occurs |
| `DefaultGrpcDialOptions() []grpc.DialOption` | Returns the default dial options: global default load balancer (`gsel.GetBuilder().Name()`) and insecure transport credentials (`insecure.NewCredentials()`) |
| `ChainUnary(interceptors ...grpc.UnaryClientInterceptor) grpc.DialOption` | Chains multiple client unary interceptors (executed left-to-right) |
| `ChainStream(interceptors ...grpc.StreamClientInterceptor) grpc.DialOption` | Chains multiple client stream interceptors (executed left-to-right) |

:::info Target Resolution and Underlying Connection Mechanics
1. **Automatic service name vs. direct address detection**: `NewGrpcClientConn` and `MustNewGrpcClientConn` inspect whether `serviceNameOrAddress` contains a colon (`:`):
   - **No colon** (e.g., `"demo"`): Treated as a microservice name and translated into a `service://...` URI resolved and watched dynamically via the registered `Resolver`.
   - **Contains a colon** (e.g., `"127.0.0.1:8000"`): Treated as a direct `host:port` endpoint and dialed directly (an empty host such as `":8000"` returns an invalid parameter error).
2. **Built-in client interceptors**: Every connection automatically includes `UnaryTracing`, `UnaryError`, and `StreamTracing`. Custom `opts` are appended after `DefaultGrpcDialOptions()`, allowing you to override load balancing policies or transport credentials (such as TLS).
3. **Built on `grpc.NewClient`**: Internally, `grpcx.Client` uses `grpc.NewClient` (replacing the deprecated `grpc.Dial`), creating connections lazily without blocking until the first RPC call or explicit connect.
:::

### Usage Examples

In microservice architectures, callers typically connect by service name:

```go
package main

import (
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"main/protobuf"
)

func main() {
	var (
		ctx    = gctx.New()
		conn   = grpcx.Client.MustNewGrpcClientConn("demo")
		client = protobuf.NewGreeterClient(conn)
	)
	res, err := client.SayHello(ctx, &protobuf.HelloRequest{Name: "World"})
	if err != nil {
		g.Log().Error(ctx, err)
		return
	}
	g.Log().Debug(ctx, "Response:", res.Message)
}
```

For explicit error handling or direct connection to a fixed address:

```go
conn, err := grpcx.Client.NewGrpcClientConn("127.0.0.1:8000")
if err != nil {
	g.Log().Error(ctx, err)
	return
}
defer conn.Close()
```

:::warning Common Question
**Should created `Client` / `*grpc.ClientConn` objects be saved and reused?**

Yes. Each `*grpc.ClientConn` manages multiplexed long-lived connections to the target service. Store and reuse the connection and generated `Client` across requests instead of recreating them on every call—this improves throughput, reduces resource usage, and lowers `GC` overhead.
:::

## Context - `Ctx`

Context metadata is managed by `grpcx.Ctx`, enabling custom `gRPC Metadata` propagation between clients and servers as well as across downstream services. Full example: [https://github.com/gogf/examples/tree/main/grpc/ctx](https://github.com/gogf/examples/tree/main/grpc/ctx)

Exported methods:

```go
func (c Ctx) NewIncoming(ctx context.Context, data ...g.Map) context.Context
func (c Ctx) NewOutgoing(ctx context.Context, data ...g.Map) context.Context
func (c Ctx) IncomingToOutgoing(ctx context.Context, keys ...string) context.Context
func (c Ctx) IncomingMap(ctx context.Context) *gmap.Map
func (c Ctx) OutgoingMap(ctx context.Context) *gmap.Map
func (c Ctx) SetIncoming(ctx context.Context, data g.Map) context.Context
func (c Ctx) SetOutgoing(ctx context.Context, data g.Map) context.Context
```

`Outgoing` is used on the client side to attach custom key-value pairs (`g.Map`) sent to the server, while `Incoming` is used on the server side to read metadata received from the client. Framework-managed metadata—such as distributed tracing headers (`traceparent`) and client user-agent information—also appears in `Incoming`. For multi-hop RPC chains, use `IncomingToOutgoing` to forward selected (or all) incoming metadata keys to downstream calls.

Example usage:

`server.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	"main/controller"
)

func main() {
	s := grpcx.Server.New()
	controller.Register(s)
	s.Run()
}
```

`controller/helloworld.go`

```go
package controller

import (
	"context"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"

	"main/protobuf"
)

type Controller struct {
	protobuf.UnimplementedGreeterServer
}

func Register(s *grpcx.GrpcServer) {
	protobuf.RegisterGreeterServer(s.Server, &Controller{})
}

// SayHello implements helloworld.GreeterServer
func (s *Controller) SayHello(ctx context.Context, in *protobuf.HelloRequest) (*protobuf.HelloReply, error) {
	m := grpcx.Ctx.IncomingMap(ctx)
	g.Log().Infof(ctx, `incoming data: %v`, m.Map())
	return &protobuf.HelloReply{Message: "Hello " + in.GetName()}, nil
}
```

`client.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"main/protobuf"
)

func main() {
	var (
		conn   = grpcx.Client.MustNewGrpcClientConn("demo")
		client = protobuf.NewGreeterClient(conn)
		ctx    = grpcx.Ctx.NewOutgoing(gctx.New(), g.Map{
			"UserId":   "1000",
			"UserName": "john",
		})
	)
	g.Log().Infof(ctx, `outgoing data: %v`, grpcx.Ctx.OutgoingMap(ctx).Map())
	res, err := client.SayHello(ctx, &protobuf.HelloRequest{Name: "World"})
	if err != nil {
		g.Log().Error(ctx, err)
		return
	}
	g.Log().Debug(ctx, "Response:", res.Message)
}
```

Server output:

```bash
$ go run server.go
2023-03-15 19:28:45.331 [DEBU] set default registry using file registry as no custom registry set, path: /tmp/gsvc
2023-03-15 19:28:45.331 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:51707 Metadata:map[protocol:grpc]}
2023-03-15 19:28:45.332 [INFO] pid[83753]: grpc server started listening on [:51707]
2023-03-15 19:28:54.093 [INFO] {d049db1a39944c1711bd9f37d58a88f9} incoming data: map[:authority:service/default/default/demo/latest/ content-type:application/grpc traceparent:00-d049db1a39944c1711bd9f37d58a88f9-adbd2ba657ffea45-01 user-agent:grpc-go/1.49.0 userid:1000 username:john]
2023-03-15 19:28:54.093 {d049db1a39944c1711bd9f37d58a88f9} /protobuf.Greeter/SayHello, 0.049ms, name:"World", message:"Hello World"
```

Client output:

```bash
$ go run client.go
2023-03-15 19:28:54.087 [INFO] {d049db1a39944c1711bd9f37d58a88f9} outgoing data: map[userid:1000 username:john]
2023-03-15 19:28:54.089 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:51707","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 19:28:54.093 [DEBU] {d049db1a39944c1711bd9f37d58a88f9} Response: Hello World
```

## Load Balancer - `Balancer`

Load balancing is managed by `grpcx.Balancer`, controlling how clients distribute requests across multiple server instances. If no policy is explicitly passed, `grpcx.Client` uses the global `gsel.GetBuilder()` strategy (which defaults to round-robin, `BalancerRoundRobin`). Full example: [https://github.com/gogf/examples/tree/main/grpc/balancer](https://github.com/gogf/examples/tree/main/grpc/balancer). For detailed concepts and custom balancers, see [Service Load Balancing](https://goframe.org/en/docs/micro-service/load-balance).

### Exported APIs

On package initialization, `grpcx.Balancer` automatically registers four built-in strategies (`Random`, `Weight`, `RoundRobin`, `LeastConnection`) with `gRPC` and exposes the following methods:

| Method Signature | Description |
| --- | --- |
| `WithRandom() grpc.DialOption` | Enables **random** load balancing |
| `WithRoundRobin() grpc.DialOption` | Enables **round-robin** load balancing (global default) |
| `WithWeight() grpc.DialOption` | Enables **weighted** load balancing (based on node weight metadata) |
| `WithLeastConnection() grpc.DialOption` | Enables **least-connection** load balancing |
| `WithName(name string) grpc.DialOption` | Selects a registered load balancing policy by name (via `grpc.WithDefaultServiceConfig`) |
| `Register(builders ...gsel.Builder)` | Registers custom `gsel.Builder` implementations as `gRPC` balancers (with `HealthCheck: true`), selectable afterward via `WithName(builder.Name())` |

### Usage Example

Below is an example using the **random strategy**, which distributes requests probabilistically across backend instances.

`server.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	"main/controller"
)

func main() {
	s := grpcx.Server.New()
	controller.Register(s)
	s.Run()
}
```

`client.go`

```go
package main

import (
	"context"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"main/protobuf"
)

func main() {
	var (
		ctx    context.Context
		conn   = grpcx.Client.MustNewGrpcClientConn("demo", grpcx.Balancer.WithRandom())
		client = protobuf.NewGreeterClient(conn)
	)
	for i := 0; i < 10; i++ {
		ctx = gctx.New()
		res, err := client.SayHello(ctx, &protobuf.HelloRequest{Name: "World"})
		if err != nil {
			g.Log().Error(ctx, err)
			return
		}
		g.Log().Debug(ctx, "Response:", res.Message)
	}
}
```

Here `grpcx.Balancer.WithRandom()` selects random load balancing; you can similarly switch to `WithRoundRobin()`, `WithWeight()`, or `WithLeastConnection()`.

Start two `server.go` instances, then run `client.go` and inspect the logs:

`server1` output:

```bash
$ go run server.go
2023-03-15 19:50:44.801 [DEBU] set default registry using file registry as no custom registry set, path: /tmp/gsvc
2023-03-15 19:50:44.802 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:53962 Metadata:map[protocol:grpc]}
2023-03-15 19:50:44.802 [INFO] pid[89290]: grpc server started listening on [:53962]
2023-03-15 19:50:57.282 {7025612f6d954c17c5f335051bf10899} /protobuf.Greeter/SayHello, 0.003ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.283 {60567c2f6d954c17c7f335052ce05185} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.285 {f8d09b2f6d954c17ccf33505dff1a4ea} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.287 {f0fab02f6d954c17cdf33505438b2c80} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
```

`server2` output:

```bash
$ go run server.go
2023-03-15 19:50:51.720 [DEBU] set default registry using file registry as no custom registry set, path: /tmp/gsvc
2023-03-15 19:50:51.721 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:53973 Metadata:map[protocol:grpc]}
2023-03-15 19:50:51.722 [INFO] pid[89351]: grpc server started listening on [:53973]
2023-03-15 19:50:57.280 {b89a0d2f6d954c17c4f33505a046817c} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.282 {28bf732f6d954c17c6f33505adedff5f} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.283 {9876832f6d954c17c8f3350580ed535b} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.284 {684e8b2f6d954c17c9f33505d56e4b05} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.284 {c045912f6d954c17caf3350599006197} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.284 {500a972f6d954c17cbf33505252b0e01} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
```

Client output:

```bash
$ go run client.go
2023-03-15 19:50:57.278 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:53962","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null},{"Addr":"10.35.12.81:53973","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 19:50:57.281 [DEBU] {b89a0d2f6d954c17c4f33505a046817c} Response: Hello World
2023-03-15 19:50:57.282 [DEBU] {7025612f6d954c17c5f335051bf10899} Response: Hello World
2023-03-15 19:50:57.282 [DEBU] {28bf732f6d954c17c6f33505adedff5f} Response: Hello World
2023-03-15 19:50:57.283 [DEBU] {60567c2f6d954c17c7f335052ce05185} Response: Hello World
2023-03-15 19:50:57.283 [DEBU] {9876832f6d954c17c8f3350580ed535b} Response: Hello World
2023-03-15 19:50:57.284 [DEBU] {684e8b2f6d954c17c9f33505d56e4b05} Response: Hello World
2023-03-15 19:50:57.284 [DEBU] {c045912f6d954c17caf3350599006197} Response: Hello World
2023-03-15 19:50:57.285 [DEBU] {500a972f6d954c17cbf33505252b0e01} Response: Hello World
2023-03-15 19:50:57.286 [DEBU] {f8d09b2f6d954c17ccf33505dff1a4ea} Response: Hello World
2023-03-15 19:50:57.287 [DEBU] {f0fab02f6d954c17cdf33505438b2c80} Response: Hello World
```

Out of `10` client requests, the two servers received `4` and `6` requests respectively, demonstrating random distribution.

## Service Discovery - `Resolver`

Service discovery is managed by `grpcx.Resolver`, integrating `GoFrame`'s `gsvc` registry abstraction with `gRPC` name resolution. When no custom registry is configured, `grpcx` falls back to the local filesystem registry for single-machine testing. In production, use a distributed registry backend (`etcd`, `consul`, `nacos`, `polaris`, or `zookeeper`; see [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components)). Full example: [https://github.com/gogf/examples/tree/main/grpc/resolver](https://github.com/gogf/examples/tree/main/grpc/resolver)

### Exported APIs

| Method Signature | Description |
| --- | --- |
| `Register(registry gsvc.Registry)` | Registers the default service registry. Internally, it **also calls `gsvc.SetRegistry(registry)` to set the global `GoFrame` registry** and registers the matching `gRPC` `resolver.Builder` (panics if `registry` is `nil`) |
| `New(discovery gsvc.Discovery) resolver.Builder` | Builds a standalone `gRPC` `resolver.Builder` backed by a specific `gsvc.Discovery` instance; pass it via `grpc.WithResolvers(...)` to customize discovery per client connection without changing the global registry |

### Usage Example

Using `etcd` as the registry backend:

`server.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	"main/controller"
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	s := grpcx.Server.New()
	controller.Register(s)
	s.Run()
}
```

Calling `grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))` configures `etcd` as both the global `gsvc` registry (via `gsvc.SetRegistry`) and the default `gRPC` name resolver.

`client.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"main/protobuf"
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	var (
		ctx    = gctx.New()
		conn   = grpcx.Client.MustNewGrpcClientConn("demo")
		client = protobuf.NewGreeterClient(conn)
	)
	res, err := client.SayHello(ctx, &protobuf.HelloRequest{Name: "World"})
	if err != nil {
		g.Log().Error(ctx, err)
		return
	}
	g.Log().Debug(ctx, "Response:", res.Message)
}
```

If a single client connection needs to discover services from a separate registry without overriding the global `gsvc` registry, use `grpcx.Resolver.New`:

```go
customDiscovery := etcd.New("10.0.0.10:2379")
conn, err := grpcx.Client.NewGrpcClientConn(
	"demo",
	grpc.WithResolvers(grpcx.Resolver.New(customDiscovery)),
)
```

Start `etcd`:

```bash
$ etcd
{"level":"info","ts":"2023-03-15T20:02:50.966+0800","caller":"etcdmain/etcd.go:73","msg":"Running: ","args":["etcd"]}
{"level":"info","ts":"2023-03-15T20:02:50.967+0800","caller":"etcdmain/etcd.go:100","msg":"failed to detect default host","error":"default host not supported on darwin_amd64"}
{"level":"warn","ts":"2023-03-15T20:02:50.967+0800","caller":"etcdmain/etcd.go:105","msg":"'data-dir' was empty; using default","data-dir":"default.etcd"}
{"level":"info","ts":"2023-03-15T20:02:50.967+0800","caller":"etcdmain/etcd.go:116","msg":"server has been already initialized","data-dir":"default.etcd","dir-type":"member"}
{"level":"info","ts":"2023-03-15T20:02:50.967+0800","caller":"embed/etcd.go:124","msg":"configuring peer listeners","listen-peer-urls":["http://localhost:2380"]}
{"level":"info","ts":"2023-03-15T20:02:50.968+0800","caller":"embed/etcd.go:132","msg":"configuring client listeners","listen-client-urls":["http://localhost:2379"]}
...
```

Run `server.go`:

```bash
$ go run server.go
2023-03-15 20:02:19.472 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:55066 Metadata:map[protocol:grpc]}
2023-03-15 20:02:19.516 [DEBU] etcd put success with key "/service/default/default/demo/latest/10.35.12.81:55066", value "{"protocol":"grpc"}", lease "7587869265929863945"
2023-03-15 20:02:19.516 [INFO] pid[92040]: grpc server started listening on [:55066]
2023-03-15 20:02:29.310 {88c4c04e0e964c17dddec53b1adb54f7} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
```

Run `client.go`:

```bash
$ go run client.go
2023-03-15 20:02:29.297 [DEBU] Watch key "/service/default/default/demo/latest/"
2023-03-15 20:02:29.307 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:55066","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 20:02:29.308 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:55066","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 20:02:29.310 [DEBU] {88c4c04e0e964c17dddec53b1adb54f7} Response: Hello World
```
