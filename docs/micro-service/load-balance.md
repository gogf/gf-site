---
title: "服务负载均衡"
url: "https://goframe.org/docs/micro-service/load-balance"
markdown_url: "https://goframe.org/docs/micro-service/load-balance.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "深入讲解 GoFrame 框架中客户端负载均衡组件 gsel 的使用方法与策略配置。完整对照四大内置策略（默认 RoundRobin 轮询、Random 随机、LeastConnection 最小连接数、Weight 权重）对应的 net/gsel 构建器函数与 grpcx.Balancer 选项。详细介绍 HTTP 客户端全局策略 gsel.SetBuilder 与实例级策略 client.SetBuilder 的配置方式，演示如何通过服务元数据 gsvc.MDWeight 为节点设置权重，并提供 HTTP 与 gRPC 多实例实战示例，帮助开发者构建高可用微服务架构。"
keywords: ["GoFrame", "GoFrame框架", "负载均衡", "gsel组件", "RoundRobin", "Random", "LeastConnection", "Weight", "gsvc.MDWeight", "SetBuilder", "grpcx.Balancer", "HTTP服务", "gRPC服务", "自定义策略", "客户端负载均衡", "微服务架构"]
---

# 服务负载均衡

## 基本介绍

负载均衡组件应用于客户端，用于将请求合理分配到多个服务实例上。`GoFrame` 框架提供了解耦化设计、灵活性高、扩展性强的客户端负载均衡组件，由 `gsel` 组件负责管理。该组件定义了负载均衡的标准接口（`gsel.Builder`、`gsel.Selector`），内置多种常用策略实现，并与 [服务注册发现](https://goframe.org/docs/micro-service/registry-discovery)（`gsvc`）无缝协作。开发者也可以根据接口定义实现自定义负载均衡策略。

## 策略列表

`gsel` 组件内置了 4 种常用负载均衡策略，默认全局策略为 `RoundRobin`（`gsel.NewBuilderRoundRobin()`）：

| 策略名称 | `net/gsel` 构建器（`HTTP` / 全局） | `grpcx.Balancer` 选项（`gRPC`） | 策略名（`Name()`） | 策略描述 |
| --- | --- | --- | --- | --- |
| `RoundRobin`（默认） | `gsel.NewBuilderRoundRobin()` | `grpcx.Balancer.WithRoundRobin()` | `BalancerRoundRobin` | 轮询访问策略，按顺序循环选择服务实例。 |
| `Random` | `gsel.NewBuilderRandom()` | `grpcx.Balancer.WithRandom()` | `BalancerRandom` | 随机访问策略，从可用服务列表中随机选择一个实例。 |
| `LeastConnection` | `gsel.NewBuilderLeastConnection()` | `grpcx.Balancer.WithLeastConnection()` | `BalancerLeastConnection` | 最小连接数策略，选择当前活跃连接数最少的服务实例。 |
| `Weight` | `gsel.NewBuilderWeight()` | `grpcx.Balancer.WithWeight()` | `BalancerWeight` | 权重访问策略，按服务元数据 `gsvc.MDWeight`（`"weight"`）的整数权重比例分配请求。 |

:::tip 自定义负载均衡策略
如需实现自定义策略，可实现 `gsel.Builder` 与 `gsel.Selector` 接口：
- **HTTP 客户端**：通过 `gsel.SetBuilder(myBuilder)`（全局）或 `client.SetBuilder(myBuilder)`（实例级）启用；
- **gRPC 客户端**：先调用 `grpcx.Balancer.Register(myBuilder)` 注册，再在建连时传入 `grpcx.Balancer.WithName(myBuilder.Name())`。
:::

## 权重策略配置（`Weight`）

当客户端使用 `Weight` 权重策略（`gsel.NewBuilderWeight()` 或 `grpcx.Balancer.WithWeight()`）时，底层权重选择器会读取每个服务节点元数据中的 `gsvc.MDWeight`（键名为 `"weight"`）整数值，并按各节点的权重值比例进行随机加权路由。

:::warning 必须为所有节点设置大于 `0` 的权重
如果服务端注册时未设置 `gsvc.MDWeight`（或其值 `<= 0`），节点权重会被解析为 `0`，该节点不会被加入加权候选列表；若所有服务实例均未设置正整数权重，选择器将无法选出任何节点。
:::

### 在 `gRPC` 服务端设置节点权重

`grpcx.GrpcServer` 提供了 `Service(services ...gsvc.Service)` 方法，可在启动前自定义服务元数据（包括 `gsvc.MDWeight`）：

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/net/gsvc"

	"main/controller" // 示例模块路径
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	s := grpcx.Server.New()
	// 为当前实例绑定服务元数据并设置权重（例如实例 A 设为 10，实例 B 设为 30）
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

客户端建连时传入 `grpcx.Balancer.WithWeight()` 即可启用权重负载均衡：

```go
conn := grpcx.Client.MustNewGrpcClientConn("demo", grpcx.Balancer.WithWeight())
```

### 通过 `gsvc.Register` 自定义权重元数据（如 `HTTP` 服务）

如果使用 `gsvc.Register` 手动注册服务实例（例如需要为 `HTTP` 服务节点配置不同权重），可在 `gsvc.LocalService.Metadata` 中写入 `gsvc.MDWeight`（更多元数据常量参见 [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components)）：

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

## 使用示例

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

在 `HTTP` 客户端中，支持**全局默认策略**与**客户端实例级策略**两种设置方式：

- **全局设置**：调用 `gsel.SetBuilder(...)`（例如 `gsel.SetBuilder(gsel.NewBuilderRoundRobin())`），之后新建的 `g.Client()`（以及未显式指定策略的 `grpcx` 客户端）都会默认使用该策略；
- **客户端实例级设置**：调用 `client.SetBuilder(builder gsel.Builder)`，仅为当前 `gclient.Client` 实例指定独立的负载均衡策略。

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

	// 方式一：设置全局默认负载均衡策略（不调用时默认即为 RoundRobin）
	gsel.SetBuilder(gsel.NewBuilderRoundRobin())

	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())

	// 方式二（可选）：针对当前 client 实例单独覆盖负载均衡策略
	// client.SetBuilder(gsel.NewBuilderRandom())

	for i := 0; i < 10; i++ {
		ctx := gctx.New()
		res := client.GetContent(ctx, `http://hello.svc/`)
		g.Log().Info(ctx, res)
	}
}
```

:::note
`gclient` 在首次请求某个服务前缀时会使用当前客户端的 `builder` 创建并缓存对应的 `Selector`；因此在调用 `client.SetBuilder(...)` 时，请确保在向该服务发起首次请求之前完成设置。
:::

分别启动两个服务端，并执行客户端。

`server1` 终端输出：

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

`server2` 终端输出：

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

客户端终端输出：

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

完整可运行示例代码请参考：[https://github.com/gogf/examples/tree/main/grpc/balancer](https://github.com/gogf/examples/tree/main/grpc/balancer)

`server.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	"main/controller" // 示例模块路径，参考 https://github.com/gogf/examples/tree/main/grpc/balancer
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

	"main/protobuf" // 示例模块路径，参考 https://github.com/gogf/examples/tree/main/grpc/balancer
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

其中的 `grpcx.Balancer.WithRandom()` 表示为当前连接启用随机请求策略（如果不显式传入 `grpcx.Balancer.With*` 选项，则默认使用全局 `gsel.GetBuilder()` 对应的策略，默认为 `RoundRobin`）。启动两个 `server.go` 服务端，然后运行 `client.go` 客户端，查看服务端的请求日志：

`server1` 终端输出：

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

`server2` 终端输出：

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

客户端终端输出：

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

## 相关文档

- [服务注册发现](https://goframe.org/docs/micro-service/registry-discovery)
- [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components)
- [拦截器组件](https://goframe.org/docs/micro-service/interceptor)
