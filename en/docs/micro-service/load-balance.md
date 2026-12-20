---
title: "Service Load Balancing"
url: "https://goframe.org/en/docs/micro-service/load-balance"
markdown_url: "https://goframe.org/en/docs/micro-service/load-balance.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-18"
description: "In-depth guide to client-side load balancing with the GoFrame gsel component. Maps all four built-in strategies (default RoundRobin, Random, LeastConnection, and Weight) to their exact net/gsel builder constructors and grpcx.Balancer options. Explains both global policy configuration via gsel.SetBuilder and per-client overrides via client.SetBuilder, demonstrates setting node weights through gsvc.MDWeight metadata, and provides complete HTTP and gRPC multi-instance examples."
keywords: ["GoFrame", "GoFrame Framework", "load balancing", "gsel component", "RoundRobin", "Random", "LeastConnection", "Weight", "gsvc.MDWeight", "SetBuilder", "grpcx.Balancer", "HTTP service", "gRPC service", "custom strategy", "client-side load balancing", "microservices"]
---

# Service Load Balancing

## Introduction

Client-side load balancing distributes outgoing requests evenly across multiple backend service instances. `GoFrame` provides a decoupled, flexible, and extensible load balancing package managed by `gsel`. It defines standard interfaces (`gsel.Builder` and `gsel.Selector`), ships with four built-in strategies, and works seamlessly with [Service Registry and Discovery](https://goframe.org/en/docs/micro-service/registry-discovery) (`gsvc`). Developers can also implement custom load balancing strategies against these interfaces.

## Strategy List

`gsel` provides four built-in load balancing strategies, with `RoundRobin` (`gsel.NewBuilderRoundRobin()`) as the global default:

| Strategy | `net/gsel` Builder (`HTTP` / Global) | `grpcx.Balancer` Option (`gRPC`) | Policy Name (`Name()`) | Description |
| --- | --- | --- | --- | --- |
| `RoundRobin` (Default) | `gsel.NewBuilderRoundRobin()` | `grpcx.Balancer.WithRoundRobin()` | `BalancerRoundRobin` | Cycles sequentially through available service instances. |
| `Random` | `gsel.NewBuilderRandom()` | `grpcx.Balancer.WithRandom()` | `BalancerRandom` | Randomly picks an available service instance. |
| `LeastConnection` | `gsel.NewBuilderLeastConnection()` | `grpcx.Balancer.WithLeastConnection()` | `BalancerLeastConnection` | Picks the service instance with the fewest active connections. |
| `Weight` | `gsel.NewBuilderWeight()` | `grpcx.Balancer.WithWeight()` | `BalancerWeight` | Routes requests proportionally to the integer weight stored in `gsvc.MDWeight` (`"weight"`) service metadata. |

:::tip Custom Load Balancing Strategies
To implement a custom strategy, implement the `gsel.Builder` and `gsel.Selector` interfaces:
- **HTTP clients**: apply globally via `gsel.SetBuilder(myBuilder)` or per client instance via `client.SetBuilder(myBuilder)`;
- **gRPC clients**: register once via `grpcx.Balancer.Register(myBuilder)`, then select it per connection with `grpcx.Balancer.WithName(myBuilder.Name())`.
:::

## Configuring the `Weight` Strategy

When using the `Weight` strategy (`gsel.NewBuilderWeight()` or `grpcx.Balancer.WithWeight()`), the weight selector reads the integer weight from each node's service metadata key `gsvc.MDWeight` (`"weight"`) and performs weighted random selection across nodes.

:::warning Positive Weight Required on All Nodes
If a service instance omits `gsvc.MDWeight` (or sets it `<= 0`), its effective weight is `0` and the node will not be included in the weighted candidate pool. If no instance has a positive weight, the selector cannot pick any node.
:::

### Setting Node Weight on a `gRPC` Server

`grpcx.GrpcServer` provides `Service(services ...gsvc.Service)` so you can attach custom service metadata (including `gsvc.MDWeight`) before calling `Run()`:

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/net/gsvc"

	"main/controller" // Example module path
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	s := grpcx.Server.New()
	// Bind service metadata with weight (e.g., 10 for instance A, 30 for instance B)
	s.Service(&gsvc.LocalService{
		Name: "demo",
		Metadata: gsvc.Metadata{
			gsvc.MDWeight: 10,
		},
	})
	controller.Register(s)
	s.Run()
}
```

On the gRPC client, enable weighted balancing with `grpcx.Balancer.WithWeight()`:

```go
conn := grpcx.Client.MustNewGrpcClientConn("demo", grpcx.Balancer.WithWeight())
```

### Registering Weighted Metadata via `gsvc.Register` (e.g., `HTTP` Services)

When registering a service manually through `gsvc.Register` (for example, assigning different weights to `HTTP` service instances), populate `gsvc.MDWeight` in `gsvc.LocalService.Metadata` (see [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components) for all metadata constants):

```go
service := &gsvc.LocalService{
	Name:      "hello.svc",
	Endpoints: gsvc.NewEndpoints("10.0.1.20:8000"),
	Metadata: gsvc.Metadata{
		gsvc.MDProtocol: "http",
		gsvc.MDInsecure: true,
		gsvc.MDWeight:   10,
	},
}
registered, err := gsvc.Register(ctx, service)
if err != nil {
	g.Log().Fatal(ctx, err)
}
defer func() {
	_ = gsvc.Deregister(ctx, registered)
}()
```

## Usage Examples

### `HTTP`

`server.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
)

func main() {
	gsvc.SetRegistry(etcd.New(`127.0.0.1:2379`))

	s := g.Server(`hello.svc`)
	s.BindHandler("/", func(r *ghttp.Request) {
		g.Log().Info(r.Context(), `request received`)
		r.Response.Write(`Hello world`)
	})
	s.Run()
}
```

`client.go`

For `HTTP` clients, load balancing strategies can be configured at either the **global level** or the **client instance level**:

- **Global configuration**: call `gsel.SetBuilder(...)` (e.g., `gsel.SetBuilder(gsel.NewBuilderRoundRobin())`), which sets the default strategy for newly created `g.Client()` instances (and `grpcx` clients without an explicit balancer option);
- **Client instance-level configuration**: call `client.SetBuilder(builder gsel.Builder)` to override the strategy for a specific `gclient.Client` instance.

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsel"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	gsvc.SetRegistry(etcd.New(`127.0.0.1:2379`))

	// Approach 1: Set global default load balancing strategy (RoundRobin by default)
	gsel.SetBuilder(gsel.NewBuilderRoundRobin())

	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())

	// Approach 2 (optional): Override load balancing strategy for this client instance
	// client.SetBuilder(gsel.NewBuilderRandom())

	for i := 0; i < 10; i++ {
		ctx := gctx.New()
		res := client.GetContent(ctx, `http://hello.svc/`)
		g.Log().Info(ctx, res)
	}
}
```

:::note
`gclient` builds and caches a `Selector` keyed by service prefix on the first request to that service. Call `client.SetBuilder(...)` before sending requests to the target service.
:::

Start two servers separately and run the client.

`server1` terminal output:

```bash
$ go run server.go
2023-03-15 21:24:08.413 [INFO] pid[10219]: http server started listening on [:63956]
2023-03-15 21:24:08.413 [INFO] openapi specification is disabled
2023-03-15 21:24:08.413 [DEBU] service register: &{Head: Deployment: Namespace: Name:hello.svc Version: Endpoints:10.35.12.81:63956 Metadata:map[insecure:true protocol:http]}
2023-03-15 21:24:08.455 [DEBU] etcd put success with key "/service/default/default/hello.svc/latest/10.35.12.81:63956", value "{"insecure":true,"protocol":"http"}", lease "7587869265945813020"

   SERVER   | DOMAIN  | ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  hello.svc | default | :63956  | ALL    | /     | main.main.func1                                                 |
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  hello.svc | default | :63956  | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------

2023-03-15 21:24:18.357 [INFO] {e05b6049859a4c17d1de5d62eafa5a5f} request received
2023-03-15 21:24:18.358 [INFO] {785e9349859a4c17d3de5d62049e5b51} request received
2023-03-15 21:24:18.360 [INFO] {7076ab49859a4c17d5de5d62aaa64c85} request received
2023-03-15 21:24:18.360 [INFO] {205fb849859a4c17d7de5d62cb2590f4} request received
2023-03-15 21:24:18.361 [INFO] {885fc349859a4c17d9de5d6235937e31} request received
```

`server2` terminal output:

```bash
$ go run server.go
2023-03-15 21:24:10.769 [INFO] pid[10242]: http server started listening on [:63964]
2023-03-15 21:24:10.770 [INFO] openapi specification is disabled
2023-03-15 21:24:10.770 [DEBU] service register: &{Head: Deployment: Namespace: Name:hello.svc Version: Endpoints:10.35.12.81:63964 Metadata:map[insecure:true protocol:http]}
2023-03-15 21:24:10.812 [DEBU] etcd put success with key "/service/default/default/hello.svc/latest/10.35.12.81:63964", value "{"insecure":true,"protocol":"http"}", lease "7587869265945813023"

   SERVER   | DOMAIN  | ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  hello.svc | default | :63964  | ALL    | /     | main.main.func1                                                 |
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  hello.svc | default | :63964  | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------

2023-03-15 21:24:18.357 [INFO] {602d8749859a4c17d2de5d62d515e464} request received
2023-03-15 21:24:18.359 [INFO] {e0ed9b49859a4c17d4de5d628284ae62} request received
2023-03-15 21:24:18.360 [INFO] {e0e0b249859a4c17d6de5d62beda3001} request received
2023-03-15 21:24:18.361 [INFO] {7087bd49859a4c17d8de5d62f892e8aa} request received
2023-03-15 21:24:18.361 [INFO] {e8aec849859a4c17dade5d6247101836} request received
```

Client terminal output:

```bash
$ go run client.go
2023-03-15 21:24:18.357 [INFO] {e05b6049859a4c17d1de5d62eafa5a5f} Hello world
2023-03-15 21:24:18.358 [INFO] {602d8749859a4c17d2de5d62d515e464} Hello world
2023-03-15 21:24:18.358 [INFO] {785e9349859a4c17d3de5d62049e5b51} Hello world
2023-03-15 21:24:18.359 [INFO] {e0ed9b49859a4c17d4de5d628284ae62} Hello world
2023-03-15 21:24:18.360 [INFO] {7076ab49859a4c17d5de5d62aaa64c85} Hello world
2023-03-15 21:24:18.360 [INFO] {e0e0b249859a4c17d6de5d62beda3001} Hello world
2023-03-15 21:24:18.360 [INFO] {205fb849859a4c17d7de5d62cb2590f4} Hello world
2023-03-15 21:24:18.361 [INFO] {7087bd49859a4c17d8de5d62f892e8aa} Hello world
2023-03-15 21:24:18.361 [INFO] {885fc349859a4c17d9de5d6235937e31} Hello world
2023-03-15 21:24:18.361 [INFO] {e8aec849859a4c17dade5d6247101836} Hello world
```

### `gRPC`

Complete runnable example: [https://github.com/gogf/examples/tree/main/grpc/balancer](https://github.com/gogf/examples/tree/main/grpc/balancer)

`server.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	"main/controller" // Example module path; see https://github.com/gogf/examples/tree/main/grpc/balancer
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

	"main/protobuf" // Example module path; see https://github.com/gogf/examples/tree/main/grpc/balancer
)

func main() {
	var (
		ctx    context.Context
		conn   = grpcx.Client.MustNewGrpcClientConn("demo", grpcx.Balancer.WithRandom())
		client = protobuf.NewGreeterClient(conn)
	)
	defer conn.Close()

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

`grpcx.Balancer.WithRandom()` enables the random load balancing policy for this connection (if omitted, the connection uses the global default from `gsel.GetBuilder()`, which defaults to `RoundRobin`). Start two `server.go` instances and run `client.go` to observe request distribution:

`server1` terminal output:

```bash
$ go run server.go
2023-03-15 19:50:44.801 [DEBU] set default registry using file registry as no custom registry set
2023-03-15 19:50:44.802 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:53962 Metadata:map[protocol:grpc]}
2023-03-15 19:50:44.802 [INFO] pid[89290]: grpc server started listening on [:53962]
2023-03-15 19:50:57.282 {7025612f6d954c17c5f335051bf10899} /protobuf.Greeter/SayHello, 0.003ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.283 {60567c2f6d954c17c7f335052ce05185} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.285 {f8d09b2f6d954c17ccf33505dff1a4ea} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.287 {f0fab02f6d954c17cdf33505438b2c80} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
```

`server2` terminal output:

```bash
$ go run server.go
2023-03-15 19:50:51.720 [DEBU] set default registry using file registry as no custom registry set
2023-03-15 19:50:51.721 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:53973 Metadata:map[protocol:grpc]}
2023-03-15 19:50:51.722 [INFO] pid[89351]: grpc server started listening on [:53973]
2023-03-15 19:50:57.280 {b89a0d2f6d954c17c4f33505a046817c} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.282 {28bf732f6d954c17c6f33505adedff5f} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.283 {9876832f6d954c17c8f3350580ed535b} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.284 {684e8b2f6d954c17c9f33505d56e4b05} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.284 {c045912f6d954c17caf3350599006197} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
2023-03-15 19:50:57.284 {500a972f6d954c17cbf33505252b0e01} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
```

Client terminal output:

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

## Related Documentation

- [Service Registry and Discovery](https://goframe.org/en/docs/micro-service/registry-discovery)
- [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components)
- [GRPC Interceptor Component](https://goframe.org/en/docs/micro-service/interceptor)
