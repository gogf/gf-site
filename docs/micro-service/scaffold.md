---
title: "脚手架模块"
url: "https://goframe.org/docs/micro-service/scaffold"
markdown_url: "https://goframe.org/docs/micro-service/scaffold.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 GoFrame v2.10.6 框架 grpcx 脚手架组件的全部核心模块与导出方法，包括 Server 服务端生命周期管理与监听地址查询、Client 客户端连接创建（含服务名与直连地址自动区分及 grpc.NewClient 机制）、Ctx 上下文的 Incoming/Outgoing 元数据传递、Balancer 负载均衡策略（随机、轮询、加权、最少连接及自定义注册）与 Resolver 服务注册发现（含 Register 与 New 方法说明），帮助开发者快速构建和管理生产级 gRPC 微服务应用。"
keywords: ["GoFrame", "GoFrame框架", "微服务", "gRPC", "grpcx", "脚手架", "服务端", "客户端", "GrpcServer", "NewGrpcClientConn", "ChainUnary", "ChainStream", "上下文", "负载均衡", "Balancer", "注册发现", "Resolver", "etcd"]
---

# 脚手架模块

`GoFrame` 框架包含多个微服务组件，并提供了易用的 `gRPC` 脚手架模块和工具。脚手架由 `grpcx` 社区包实现：[https://github.com/gogf/gf/tree/master/contrib/rpc/grpcx](https://github.com/gogf/gf/tree/master/contrib/rpc/grpcx)，包含 `Server`、`Client`、`Ctx`、`Balancer`、`Resolver` 五大核心子模块。

## 服务端 - `Server`

服务端由 `grpcx.Server` 模块维护，用于实现 `*grpcx.GrpcServer` 服务端对象的创建、配置加载、服务注册及生命周期管理。完整示例：[https://github.com/gogf/examples/blob/main/grpc/basic/server/server.go](https://github.com/gogf/examples/blob/main/grpc/basic/server/server.go)

服务端的创建通常结合配置文件一起使用，关于服务端配置文件及超时控制说明请参考章节：[服务端配置](https://goframe.org/docs/micro-service/config)。

### 常用方法一览

| 模块 / 对象 | 方法签名 | 说明 |
| --- | --- | --- |
| `grpcx.Server` | `New(conf ...*GrpcServerConfig) *GrpcServer` | 创建 `gRPC` 服务端实例；默认内置 `UnaryTracing`、`UnaryLogger`、`UnaryTimeout`、`UnaryRecover`、`UnaryAllowNilRes`、`UnaryError` 及 `StreamTracing` 拦截器，未自定义注册中心时自动回退为本地文件注册中心 |
| `grpcx.Server` | `NewConfig() *GrpcServerConfig` | 创建带默认值的服务端配置对象，并自动加载配置文件中的 `grpc`（及 `grpc.logger`）节点 |
| `grpcx.Server` | `ChainUnary(interceptors ...grpc.UnaryServerInterceptor) grpc.ServerOption` | 组合多个服务端一元拦截器为 `grpc.ServerOption`，配合 `config.Options` 使用 |
| `grpcx.Server` | `ChainStream(interceptors ...grpc.StreamServerInterceptor) grpc.ServerOption` | 组合多个服务端流式拦截器为 `grpc.ServerOption`，配合 `config.Options` 使用 |
| `*GrpcServer` | `Service(services ...gsvc.Service)` | 绑定需要自动注册的服务列表；若未手动调用，启动时默认按 `config.Name` 注册单个服务 |
| `*GrpcServer` | `Run()` | 以**阻塞**方式启动监听、注册服务，并监听系统退出信号自动完成服务注销与优雅停机 |
| `*GrpcServer` | `Start()` | 以**非阻塞**方式在后台协程启动服务，通常与 `Wait()` / `Stop()` 配合用于单元测试或多服务并行启动 |
| `*GrpcServer` | `Wait()` | 与 `Start()` 配套使用，阻塞当前协程直至服务退出 |
| `*GrpcServer` | `Stop()` | 注销所有已注册的服务，并调用底层 `s.Server.GracefulStop()` 优雅停止服务 |
| `*GrpcServer` | `Logger() *glog.Logger` | 返回当前服务端绑定的日志对象 |
| `*GrpcServer` | `GetConfig() *GrpcServerConfig` | 返回当前服务端的配置对象 |
| `*GrpcServer` | `GetListenedAddress() string` | 返回当前服务端实际监听的地址（在配置 `:0` 随机端口时会自动替换为真实端口） |
| `*GrpcServer` | `GetListenedPort() int` | 返回当前服务端实际监听的端口号；服务尚未开始监听时返回 `-1` |

### 使用示例

基础阻塞式启动（以下示例工程 `go.mod` 模块名为 `main`）：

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

非阻塞启动并获取随机监听端口（常用于集成测试或进程内管理多服务）：

```go
c := grpcx.Server.NewConfig()
c.Address = "127.0.0.1:0"
s := grpcx.Server.New(c)
controller.Register(s)

s.Start()
defer s.Stop()
// 获取实际分配的监听端口与地址
// port := s.GetListenedPort()
// addr := s.GetListenedAddress()
s.Wait()
```

## 客户端 - `Client`

客户端由 `grpcx.Client` 模块维护，用于实现 `gRPC` 客户端连接对象的创建与管理。完整示例：[https://github.com/gogf/examples/blob/main/grpc/basic/client/client.go](https://github.com/gogf/examples/blob/main/grpc/basic/client/client.go)

### 常用方法一览

| 方法签名 | 说明 |
| --- | --- |
| `NewGrpcClientConn(serviceNameOrAddress string, opts ...grpc.DialOption) (*grpc.ClientConn, error)` | 创建并返回 `*grpc.ClientConn` 连接，出错时返回 `error`（生产代码推荐使用） |
| `MustNewGrpcClientConn(serviceNameOrAddress string, opts ...grpc.DialOption) *grpc.ClientConn` | 与 `NewGrpcClientConn` 功能相同，出错时直接 `panic` |
| `DefaultGrpcDialOptions() []grpc.DialOption` | 返回默认拨号选项，包含全局默认负载均衡策略（`gsel.GetBuilder().Name()`）和非加密传输凭证（`insecure.NewCredentials()`） |
| `ChainUnary(interceptors ...grpc.UnaryClientInterceptor) grpc.DialOption` | 组合客户端一元拦截器链（从左到右执行） |
| `ChainStream(interceptors ...grpc.StreamClientInterceptor) grpc.DialOption` | 组合客户端流式拦截器链（从左到右执行） |

:::info 寻址规则与底层建连说明
1. **服务名与直连地址自动区分**：`NewGrpcClientConn` / `MustNewGrpcClientConn` 根据传入的 `serviceNameOrAddress` 是否包含端口分隔符 `:` 自动判断寻址方式：
   - **不包含 `:`**（如 `"demo"`）：视为微服务名称，自动拼接为 `service://...` 目标 URI，通过已注册的 `Resolver` 服务发现机制解析并动态监听后端节点；
   - **包含 `:`**（如 `"127.0.0.1:8000"`）：视为直连地址，校验 `host:port` 格式合法性后直接连接目标地址（注意不可省略 `host`，如 `":8000"` 将返回无效参数错误）。
2. **默认内置拦截器**：客户端连接会自动附加 `UnaryTracing`、`UnaryError` 和 `StreamTracing` 拦截器；用户传入的自定义 `opts` 会在 `DefaultGrpcDialOptions()` 之后追加，可按需覆盖负载均衡策略或传输安全凭证（如 TLS）。
3. **底层采用 `grpc.NewClient`**：`grpcx.Client` 底层基于新版 `google.golang.org/grpc` 的 `grpc.NewClient` 创建连接，默认采用非阻塞惰性建连，实际网络连接在首次发起 RPC 调用或主动触发连接时建立。
:::

### 使用示例

在微服务架构中，大部分场景下服务间的访问使用服务名称而非固定地址：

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

如需在生产环境中显式处理建连错误或直连指定地址：

```go
conn, err := grpcx.Client.NewGrpcClientConn("127.0.0.1:8000")
if err != nil {
	g.Log().Error(ctx, err)
	return
}
defer conn.Close()
```

:::warning 常见问题
**是否需要保存复用创建的 `Client` / `*grpc.ClientConn` 对象？**

每个 `*grpc.ClientConn` 连接对象底层维护了面向目标服务的长连接与多路复用通道。在应用中应当将该连接及生成的 `Client` 对象保存下来全局复用，而不是每次请求都重新创建，这样可以显著提高并发性能、降低资源占用并减轻 `GC` 压力。
:::

## 上下文 - `Ctx`

上下文由 `grpcx.Ctx` 模块维护，用于实现客户端与服务端之间、服务与服务之间的自定义 `gRPC Metadata` 数据传递。完整示例：[https://github.com/gogf/examples/tree/main/grpc/ctx](https://github.com/gogf/examples/tree/main/grpc/ctx)

包含以下常用方法：

```go
func (c Ctx) NewIncoming(ctx context.Context, data ...g.Map) context.Context
func (c Ctx) NewOutgoing(ctx context.Context, data ...g.Map) context.Context
func (c Ctx) IncomingToOutgoing(ctx context.Context, keys ...string) context.Context
func (c Ctx) IncomingMap(ctx context.Context) *gmap.Map
func (c Ctx) OutgoingMap(ctx context.Context) *gmap.Map
func (c Ctx) SetIncoming(ctx context.Context, data g.Map) context.Context
func (c Ctx) SetOutgoing(ctx context.Context, data g.Map) context.Context
```

其中 `Outgoing` 用于客户端，表示将要传递给服务端的自定义数据，一般为 `Key-Value` 键值对组成的 `g.Map` 数据格式。`Incoming` 用于服务端，表示服务端接收到的客户端提交数据。框架相关的一些内嵌信息也会写入到 `Incoming` 键值对中，例如链路跟踪信息（`traceparent`）、客户端版本信息等。多跳调用时可使用 `IncomingToOutgoing` 将上游传入的指定（或全部）元数据透传给下游服务。

使用示例：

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

执行后，服务端输出：

```bash
$ go run server.go
2023-03-15 19:28:45.331 [DEBU] set default registry using file registry as no custom registry set, path: /tmp/gsvc
2023-03-15 19:28:45.331 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:51707 Metadata:map[protocol:grpc]}
2023-03-15 19:28:45.332 [INFO] pid[83753]: grpc server started listening on [:51707]
2023-03-15 19:28:54.093 [INFO] {d049db1a39944c1711bd9f37d58a88f9} incoming data: map[:authority:service/default/default/demo/latest/ content-type:application/grpc traceparent:00-d049db1a39944c1711bd9f37d58a88f9-adbd2ba657ffea45-01 user-agent:grpc-go/1.49.0 userid:1000 username:john]
2023-03-15 19:28:54.093 {d049db1a39944c1711bd9f37d58a88f9} /protobuf.Greeter/SayHello, 0.049ms, name:"World", message:"Hello World"
```

客户端输出：

```bash
$ go run client.go
2023-03-15 19:28:54.087 [INFO] {d049db1a39944c1711bd9f37d58a88f9} outgoing data: map[userid:1000 username:john]
2023-03-15 19:28:54.089 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:51707","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 19:28:54.093 [DEBU] {d049db1a39944c1711bd9f37d58a88f9} Response: Hello World
```

## 负载均衡 - `Balancer`

负载均衡由 `grpcx.Balancer` 模块维护，用于实现当服务端存在多个实例节点时，客户端根据指定策略路由请求。当客户端未显式指定负载均衡策略时，默认使用全局 `gsel.GetBuilder()`（默认为轮询策略 `BalancerRoundRobin`）。完整示例：[https://github.com/gogf/examples/tree/main/grpc/balancer](https://github.com/gogf/examples/tree/main/grpc/balancer)，关于负载均衡原理与自定义算法的详细介绍请参考章节：[服务负载均衡](https://goframe.org/docs/micro-service/load-balance)。

### 常用方法一览

`grpcx.Balancer` 在包初始化时已自动向 `gRPC` 注册了 `Random`、`Weight`、`RoundRobin`、`LeastConnection` 四种内置策略，提供以下导出方法：

| 方法签名 | 说明 |
| --- | --- |
| `WithRandom() grpc.DialOption` | 启用**随机**负载均衡策略 |
| `WithRoundRobin() grpc.DialOption` | 启用**轮询**负载均衡策略（全局默认策略） |
| `WithWeight() grpc.DialOption` | 启用**加权**负载均衡策略（基于节点元数据中的权重配置） |
| `WithLeastConnection() grpc.DialOption` | 启用**最少连接**负载均衡策略 |
| `WithName(name string) grpc.DialOption` | 按策略名称指定已注册的负载均衡器（底层通过 `grpc.WithDefaultServiceConfig` 设置 `loadBalancingPolicy`） |
| `Register(builders ...gsel.Builder)` | 将自定义的 `gsel.Builder` 注册为 `gRPC` 负载均衡策略（开启 `HealthCheck: true`），注册后可通过 `WithName(builder.Name())` 使用 |

### 使用示例

以下使用**随机策略**作为示例。使用随机策略时，各个服务端实例接收到的请求数分布不一定绝对均等，但从概率角度能够实现负载分散。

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

其中的 `grpcx.Balancer.WithRandom()` 表示使用随机请求策略；也可以替换为 `grpcx.Balancer.WithRoundRobin()`、`grpcx.Balancer.WithWeight()` 或 `grpcx.Balancer.WithLeastConnection()`。

启动两个 `server.go` 服务端，随后运行 `client.go` 客户端，查看服务端的请求日志：

`server1` 终端输出：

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

`server2` 终端输出：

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

可以看到，客户端发送了 `10` 次请求，两个服务端分别接收到了 `4` 次和 `6` 次请求，请求的负载分布呈随机特征。

## 注册发现 - `Resolver`

注册发现由 `grpcx.Resolver` 模块维护，用于 `gRPC` 服务名称解析与注册中心接入。`grpcx` 组件在未自定义注册中心时，默认回退使用本地文件系统实现注册发现，仅用于单机测试；生产环境应接入分布式注册中心（如 `etcd`、`consul`、`nacos`、`polaris`、`zookeeper`，详见 [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components)）。完整示例：[https://github.com/gogf/examples/tree/main/grpc/resolver](https://github.com/gogf/examples/tree/main/grpc/resolver)

### 常用方法一览

| 方法签名 | 说明 |
| --- | --- |
| `Register(registry gsvc.Registry)` | 注册默认服务注册发现中心。底层会**同时调用 `gsvc.SetRegistry(registry)` 设置框架全局注册中心**，并向 `gRPC` 注册对应的 `resolver.Builder`（传入 `nil` 将触发 `panic`） |
| `New(discovery gsvc.Discovery) resolver.Builder` | 基于指定的 `gsvc.Discovery` 实例构造独立的 `gRPC` `resolver.Builder`，可配合 `grpc.WithResolvers(...)` 为单个客户端连接指定独立的服务发现源，而不修改全局注册中心 |

### 使用示例

以下以 `etcd` 作为注册中心进行演示：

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

其中的 `grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))` 会将 `etcd` 同时注册为框架全局服务注册中心（内部调用 `gsvc.SetRegistry`）和 `gRPC` 默认名称解析器。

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

如果某个客户端需要独立连接另一套注册中心（不覆盖全局 `gsvc` 注册中心），可以使用 `grpcx.Resolver.New`：

```go
customDiscovery := etcd.New("10.0.0.10:2379")
conn, err := grpcx.Client.NewGrpcClientConn(
	"demo",
	grpc.WithResolvers(grpcx.Resolver.New(customDiscovery)),
)
```

启动 `etcd`：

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

运行 `server.go`：

```bash
$ go run server.go
2023-03-15 20:02:19.472 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:55066 Metadata:map[protocol:grpc]}
2023-03-15 20:02:19.516 [DEBU] etcd put success with key "/service/default/default/demo/latest/10.35.12.81:55066", value "{"protocol":"grpc"}", lease "7587869265929863945"
2023-03-15 20:02:19.516 [INFO] pid[92040]: grpc server started listening on [:55066]
2023-03-15 20:02:29.310 {88c4c04e0e964c17dddec53b1adb54f7} /protobuf.Greeter/SayHello, 0.001ms, name:"World", message:"Hello World"
```

运行 `client.go`：

```bash
$ go run client.go
2023-03-15 20:02:29.297 [DEBU] Watch key "/service/default/default/demo/latest/"
2023-03-15 20:02:29.307 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:55066","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 20:02:29.308 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:55066","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 20:02:29.310 [DEBU] {88c4c04e0e964c17dddec53b1adb54f7} Response: Hello World
```
