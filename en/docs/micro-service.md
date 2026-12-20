---
title: "Microservice Development"
url: "https://goframe.org/en/docs/micro-service"
markdown_url: "https://goframe.org/en/docs/micro-service.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive overview of microservice development capabilities in the GoFrame framework. Covers core microservice concepts, loosely coupled componentized design, official service registry and discovery backends (etcd, consul, nacos, polaris, zookeeper, file), explicit service discovery setup for gclient, and built-in distributed tracing. Includes end-to-end HTTP and gRPC server/client examples covering protobuf definitions, configuration, controller implementation, service startup, and RPC invocation."
keywords: ["GoFrame", "GoFrame Framework", "Microservice", "HTTP Protocol", "gRPC Protocol", "Componentization", "Service Discovery", "Service Registry", "Registry Component", "Distributed Tracing", "protobuf", "Development Tutorial", "gsvc", "grpcx", "gclient", "SetDiscovery", "template-mono"]
---

# Microservice Development

## Introduction

Since `v2.4`, the `GoFrame` framework has provided comprehensive support for microservice development and continues to enhance its microservice components, CLI toolchain, multi-service mono-repo scaffold (`template-mono`), and tutorials through `v2.10.6` (requiring `Go >= 1.25.0`), helping engineering teams adopt microservice architectures efficiently.

Before starting, we recommend reviewing [Preparation](https://goframe.org/en/docs/micro-service/prepare-environment) to set up `Go`, `protoc`, and the `GoFrame CLI`, and reading [Project Structure](https://goframe.org/en/docs/micro-service/structure) to learn the standardized directory layout and mono-repo workflow (`gf init -m`).

## Simple Examples

`GoFrame`'s microservice components follow a loosely coupled, protocol-agnostic design that supports most microservice communication protocols. In the official documentation, we demonstrate microservice development using both `HTTP` and `gRPC`. Because `HTTP Web` development already has its own dedicated chapters, the rest of this microservice section focuses primarily on `gRPC`.

### `HTTP` Microservice Example

Example repository: [https://github.com/gogf/examples/tree/main/registry/file](https://github.com/gogf/examples/tree/main/registry/file)

#### `server.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/file/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	gsvc.SetRegistry(file.New(gfile.Temp("gsvc")))

	s := g.Server(`hello.svc`)
	s.BindHandler("/", func(r *ghttp.Request) {
		g.Log().Info(r.Context(), `request received`)
		r.Response.Write(`Hello world`)
	})
	s.Run()
}
```

As shown above, an `HTTP` microservice server is nearly identical to a standard `Web Server`, with one extra line at the top:

```go
gsvc.SetRegistry(file.New(gfile.Temp("gsvc")))
```

This line registers the service registry and discovery implementation used by the current process. Here, `file.New(gfile.Temp("gsvc"))` is a local filesystem-based registry where `gfile.Temp("gsvc")` specifies the directory storing service files (for example, `/tmp/gsvc` on `Linux` / `macOS`).

:::warning
The filesystem-based registry is intended only for local single-machine development and testing; it does not support cross-node communication.
:::

In production environments, use a distributed service registry and discovery backend such as `etcd`, `consul`, `nacos`, `polaris`, or `zookeeper`. Official implementations are maintained in `GoFrame`'s community component repository (`contrib/registry`). For configuration details, see [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components).

We also assign the server the name `hello.svc`, which serves as its unique microservice identifier. When a registry is configured, the `HTTP Server` automatically registers its listening address (`IP` and port) upon startup so other services can discover and call it by name.

#### `client.go`

```go
package main

import (
	"time"

	"github.com/gogf/gf/contrib/registry/file/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	gsvc.SetRegistry(file.New(gfile.Temp("gsvc")))

	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())

	for i := 0; i < 10; i++ {
		ctx := gctx.New()
		res, err := client.Get(ctx, `http://hello.svc/`)
		if err != nil {
			panic(err)
		}
		g.Log().Debug(ctx, res.ReadAllString())
		_ = res.Close()
		time.Sleep(time.Second)
	}
}
```

:::important
Starting from `GoFrame v2.9`, `g.Client()` (which internally calls `gclient.NewWithHttpClient`) initializes `discovery` to `nil` by default so that ordinary outbound `HTTP` requests do not incur unnecessary registry lookups. Therefore, an `HTTP` microservice client **must explicitly call `client.SetDiscovery(gsvc.GetRegistry())` or use the chainable method `g.Client().Discovery(gsvc.GetRegistry())`** to enable service discovery; otherwise, requesting `http://hello.svc/` skips service discovery and fails with a `DNS` resolution error.
:::

After creating an `HTTP Client` with `g.Client()` and explicitly attaching the discovery component, the client can invoke `http://hello.svc/` using the server's registered service name `hello.svc`. The built-in client discovery middleware queries and watches instance endpoints from the registry and uses the load balancer to select a target node for each request.

If you want to enable discovery on a cloned client instance without mutating the original client, use the chainable method:

```go
client := g.Client().Discovery(gsvc.GetRegistry())
```

#### Execution Results

Start `server.go` first, then run `client.go` to invoke the service by its service name.

Client output:

```bash
$ go run client.go
2023-03-14 20:22:10.006 [DEBU] {8054f3a48c484c1760fb416bb3df20a4} Hello world
2023-03-14 20:22:11.007 [DEBU] {6831cae08c484c1761fb416b9d4df851} Hello world
2023-03-14 20:22:12.008 [DEBU] {9035761c8d484c1762fb416b1e648b81} Hello world
2023-03-14 20:22:13.011 [DEBU] {a05a32588d484c1763fb416bc19ff667} Hello world
2023-03-14 20:22:14.012 [DEBU] {40fdea938d484c1764fb416b8459fc43} Hello world
2023-03-14 20:22:15.014 [DEBU] {686c9acf8d484c1765fb416b3697d369} Hello world
2023-03-14 20:22:16.015 [DEBU] {906a470b8e484c1766fb416b85b9867e} Hello world
2023-03-14 20:22:17.017 [DEBU] {28c7fd468e484c1767fb416b86e5557f} Hello world
2023-03-14 20:22:18.018 [DEBU] {90d2ad828e484c1768fb416bfcde738f} Hello world
2023-03-14 20:22:19.019 [DEBU] {d05559be8e484c1769fb416baad06f23} Hello world
```

Server output:

```bash
$ go run server.go
2023-03-14 20:20:06.364 [INFO] pid[96421]: http server started listening on [:61589]
2023-03-14 20:20:06.364 [INFO] openapi specification is disabled
2023-03-14 20:20:06.364 [DEBU] service register: &{Head: Deployment: Namespace: Name:hello.svc Version: Endpoints:10.35.12.81:61589 Metadata:map[insecure:true protocol:http]}

   SERVER   | DOMAIN  | ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  hello.svc | default | :61589  | ALL    | /     | main.main.func1                                                 |
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  hello.svc | default | :61589  | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------

2023-03-14 20:22:10.006 [INFO] {8054f3a48c484c1760fb416bb3df20a4} request received
2023-03-14 20:22:11.007 [INFO] {6831cae08c484c1761fb416b9d4df851} request received
2023-03-14 20:22:12.008 [INFO] {9035761c8d484c1762fb416b1e648b81} request received
2023-03-14 20:22:13.010 [INFO] {a05a32588d484c1763fb416bc19ff667} request received
2023-03-14 20:22:14.012 [INFO] {40fdea938d484c1764fb416b8459fc43} request received
2023-03-14 20:22:15.013 [INFO] {686c9acf8d484c1765fb416b3697d369} request received
2023-03-14 20:22:16.015 [INFO] {906a470b8e484c1766fb416b85b9867e} request received
2023-03-14 20:22:17.016 [INFO] {28c7fd468e484c1767fb416b86e5557f} request received
2023-03-14 20:22:18.017 [INFO] {90d2ad828e484c1768fb416bfcde738f} request received
2023-03-14 20:22:19.019 [INFO] {d05559be8e484c1769fb416baad06f23} request received
```

### `gRPC` Microservice Example

Example repository: [https://github.com/gogf/examples/tree/main/grpc/basic](https://github.com/gogf/examples/tree/main/grpc/basic)

#### `helloworld.proto`

A key difference between `gRPC` and `HTTP` is that `gRPC` uses `protobuf` to define `API` service contracts and message structures. `Protobuf` is a language-neutral, platform-neutral extensible serialization format that is smaller and faster than `JSON` and `XML`.

```protobuf
syntax = "proto3";

package protobuf;

option go_package = "helloworld/protobuf";

// The greeting service definition.
service Greeter {
  // Sends a greeting
  rpc SayHello (HelloRequest) returns (HelloReply) {}
}

// The request message containing the user's name.
message HelloRequest {
  string name = 1;
}

// The response message containing the greetings
message HelloReply {
  string message = 1;
}
```

Compile the `protobuf` file with the following command (make sure `protoc` and the Go plugins are installed as described in [Preparation](https://goframe.org/en/docs/micro-service/prepare-environment)):

```bash
gf gen pb
```

This generates the Go message definitions and `gRPC` service stubs:

```text
helloworld.pb.go
helloworld_grpc.pb.go
```

#### `controller/helloworld.go`

The controller implements the RPC methods defined in the `proto` file. When following `GoFrame`'s standardized project structure, `gf gen pb` also scaffolds the controller files automatically so you only need to fill in the business logic. (In this example project, `go.mod` uses `module main`; replace `main` with your own Go module path in real projects.)

```go
package controller

import (
	"context"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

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
	return &protobuf.HelloReply{Message: "Hello " + in.GetName()}, nil
}
```

#### `config.yaml`

The server configuration file sets the microservice name to `demo`. The microservice name uniquely identifies the service during inter-service communication. When no listening port is explicitly configured, the server defaults to `:0` and binds to a random available local port—which is typically preferred in microservice architectures where callers discover instances through a registry.

```yaml
grpc:
  name:             "demo"
  logPath:          "./log"
  logStdout:        true
  errorLogEnabled:  true
  accessLogEnabled: true
  errorStack:       true
```

#### `server.go`

The `gRPC` server entry point. If no custom registry is configured, `grpcx` automatically falls back to the local filesystem registry (stored under `gfile.Temp("gsvc")`), which is suitable only for single-machine testing. `controller.Register(s)` registers the service implementation onto the `gRPC` server.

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

#### `client.go`

The `gRPC` client entry point. Pass the target service name (`demo`, matching `grpc.name` in the server configuration) to connect via service discovery, or pass a direct `host:port` address (such as `127.0.0.1:8000`) for direct dialing. If no custom registry is set, `grpcx` likewise defaults to the local filesystem registry for single-machine testing.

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

#### Execution Results

Server output:

Notice the `DEBU` logs detailing service registration. Because no explicit listening port was configured, the server automatically listened on random local port `64517`.

```bash
$ go run server.go
2023-03-14 20:50:58.465 [DEBU] set default registry using file registry as no custom registry set, path: /tmp/gsvc
2023-03-14 20:50:58.466 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:64517 Metadata:map[protocol:grpc]}
2023-03-14 20:50:58.466 [INFO] pid[98982]: grpc server started listening on [:64517]
2023-03-14 20:52:37.059 {9898c809364a4c17da79e47f3e6c3b8f} /protobuf.Greeter/SayHello, 0.003ms, name:"World", message:"Hello World"
```

Client output:

The client discovered the service by name and received the server response. Notice that the distributed tracing `TraceID` (`9898c809364a4c17da79e47f3e6c3b8f`) matches across both the client and server logs, confirming they belong to the same request trace. `GoFrame`'s microservice components enable distributed tracing by default to simplify cross-service observability and troubleshooting.

```bash
$ go run client.go
2023-03-14 20:52:37.060 [DEBU] {9898c809364a4c17da79e47f3e6c3b8f} Response: Hello World
```

## Documentation

## Directory Index

- [Preparation](https://goframe.org/en/docs/micro-service/prepare-environment.md): A complete environment preparation guide for microservice development with GoFrame v2.10.6. Covers the Go >= 1.25.0…
- [Project Structure](https://goframe.org/en/docs/micro-service/structure.md): A detailed guide to project structure and engineering conventions for microservice development in GoFrame v2.10.6.…
- [Scaffold Components](https://goframe.org/en/docs/micro-service/scaffold.md): A complete guide to the grpcx scaffold package in GoFrame v2.10.6, covering all five core modules and exported APIs:…
- [GRPC Server Configuration](https://goframe.org/en/docs/micro-service/config.md): A comprehensive guide to gRPC server configuration in GoFrame v2.10.6. Covers all fields of GrpcServerConfig, default…
- [GRPC Interceptor Component](https://goframe.org/en/docs/micro-service/interceptor.md): Comprehensive guide to using gRPC interceptors in the GoFrame framework with the grpcx component. Covers chaining unary…
- [Service Registry and Discovery](https://goframe.org/en/docs/micro-service/registry-discovery.md): Comprehensive guide to service registry and discovery in the GoFrame microservice framework managed by the gsvc…
- [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components.md): A comprehensive configuration guide for all 6 official service registry and discovery components in GoFrame v2.10.6 (co…
- [Service Load Balancing](https://goframe.org/en/docs/micro-service/load-balance.md): In-depth guide to client-side load balancing with the GoFrame gsel component. Maps all four built-in strategies (defaul…
- [Service Configuration](https://goframe.org/en/docs/micro-service/config-service.md): Comprehensive guide to microservice configuration management in GoFrame using gcfg and all five official community…
