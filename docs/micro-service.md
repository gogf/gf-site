---
title: "微服务开发"
url: "https://goframe.org/docs/micro-service"
markdown_url: "https://goframe.org/docs/micro-service.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架的微服务开发能力与特性。系统讲解微服务的基本概念、低耦合组件化设计思想、服务注册与发现机制（支持etcd、consul、nacos、polaris、zookeeper、file）、gclient显式开启服务发现的方法，以及内置的分布式链路跟踪能力。通过HTTP和gRPC两个完整的实战示例，演示服务端和客户端的开发流程，涵盖protobuf协议定义、服务注册配置、接口实现、服务启动和客户端调用等关键环节，帮助开发团队快速构建GoFrame微服务架构。"
keywords: ["GoFrame", "GoFrame框架", "微服务", "HTTP协议", "gRPC协议", "组件化", "服务发现", "服务注册", "注册中心", "链路跟踪", "protobuf", "开发教程", "gsvc", "grpcx", "gclient", "SetDiscovery", "template-mono"]
---

# 微服务开发

## 基本介绍

`GoFrame` 框架自 `v2.4` 版本起全面支持微服务模式开发，并在后续版本（当前基准 `v2.10.6`，要求 `Go >= 1.25.0`）中持续完善微服务组件、开发工具、多服务大仓脚手架（`template-mono`）与开发教程，帮助开发团队快速实现微服务架构落地。

在开始编码前，建议先阅读 [环境准备](https://goframe.org/docs/micro-service/prepare-environment) 完成 `Go`、`protoc` 及 `GoFrame CLI` 工具链配置，并参考 [工程管理](https://goframe.org/docs/micro-service/structure) 了解标准化微服务目录结构与大仓模式（`gf init -m`）工作流。

## 简单示例

`GoFrame` 的微服务组件采用低耦合和通用化设计，组件化的使用方式支持大部分微服务通信协议。在官方文档中，我们以 `HTTP` 和 `gRPC` 协议为例，介绍微服务的开发以及组件工具的使用。由于 `HTTP Web` 开发已经有完善的独立章节介绍，因此微服务章节后续主要以 `gRPC` 为例进行讲解。

### `HTTP` 微服务示例

示例代码仓库：[https://github.com/gogf/examples/tree/main/registry/file](https://github.com/gogf/examples/tree/main/registry/file)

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

可以看到，一个 `HTTP` 微服务端和普通的 `Web Server` 基本一致，顶部多了一行代码：

```go
gsvc.SetRegistry(file.New(gfile.Temp("gsvc")))
```

这行代码用于启用并配置当前服务使用的服务注册发现组件。该示例中使用的 `file.New(gfile.Temp("gsvc"))` 是基于本地文件系统的服务注册发现组件，其中的 `gfile.Temp("gsvc")` 指定了存放服务信息文件的路径，例如在 `Linux` / `macOS` 系统下指向 `/tmp/gsvc` 目录。

:::warning
基于文件系统的注册发现组件仅适用于本地单机开发和测试，不支持跨节点通信。
:::

在生产环境中，我们需要使用分布式的服务注册发现组件，例如 `etcd`、`consul`、`nacos`、`polaris`、`zookeeper` 等。`GoFrame` 官方社区组件库（`contrib/registry`）已完整提供这些常用注册中心的实现，详细配置方式请参考：[服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components)。

在该示例中，我们为 `Server` 设置了名称 `hello.svc`，这是该服务在微服务架构中的唯一标识。当启用服务注册组件后，`HTTP Server` 在运行时会自动将自己的访问地址（`IP` 和端口）注册到服务注册中心，使其他服务能够通过服务名称发现并访问该服务。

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
自 `GoFrame v2.9` 起，`g.Client()`（底层调用 `gclient.NewWithHttpClient`）默认将 `discovery` 设为 `nil`，不再对所有普通 `HTTP` 请求隐式执行服务发现，以避免常规外部域名请求产生不必要的注册中心查询开销。因此，在 `HTTP` 微服务客户端中，**必须显式调用 `client.SetDiscovery(gsvc.GetRegistry())` 或链式调用 `g.Client().Discovery(gsvc.GetRegistry())`** 开启服务发现；否则请求 `http://hello.svc/` 时将跳过服务发现并直接触发 `DNS` 解析失败。
:::

客户端通过 `g.Client()` 创建 `HTTP Client` 对象并显式绑定服务发现组件后，即可通过 `http://hello.svc/` 地址访问服务端（其中的 `hello.svc` 为服务端绑定的微服务名称）。开启服务发现后，客户端内置的发现中间件会自动向注册中心查询并监听 `hello.svc` 对应的实例地址列表，结合负载均衡器选取目标节点建立连接通信。

若仅需在单次请求链中临时启用，也可以使用链式方法（该方法会克隆客户端实例而不影响原对象）：

```go
client := g.Client().Discovery(gsvc.GetRegistry())
```

#### 执行结果

先执行 `server.go` 启动服务端，再执行 `client.go` 通过服务名称请求服务。

执行后，客户端输出：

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

服务端输出：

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

### `gRPC` 微服务示例

示例代码仓库：[https://github.com/gogf/examples/tree/main/grpc/basic](https://github.com/gogf/examples/tree/main/grpc/basic)

#### `helloworld.proto`

`gRPC` 和 `HTTP` 协议的一个显著区别是，`gRPC` 需要通过 `protobuf` 来定义 `API` 接口和数据结构。`Protobuf` 是一种语言无关、平台无关的可扩展序列化数据结构，相比 `JSON` 和 `XML` 更小更快，是 `gRPC` 的核心特性。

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

以上 `protobuf` 文件通过以下命令执行编译（请提前按 [环境准备](https://goframe.org/docs/micro-service/prepare-environment) 安装 `protoc` 与相关插件）：

```bash
gf gen pb
```

将会生成对应的 `proto go` 数据结构文件以及 `gRPC` 接口文件：

```text
helloworld.pb.go
helloworld_grpc.pb.go
```

#### `controller/helloworld.go`

控制器用于实现 `proto` 文件中定义的接口方法。如果使用框架的标准化工程目录结构，该控制器代码文件也可以由框架的 `gf gen pb` 工具自动生成，开发者只需要填充对应方法的具体实现逻辑即可（以下示例工程 `go.mod` 的模块名为 `main`，实际项目请替换为自己的 `Go Module` 路径）。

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

服务端配置文件，指定了微服务的名称为 `demo`。微服务名称是服务间通信的唯一标识符。当未显式配置服务端的监听端口时，服务端默认以 `:0` 监听一个可用的本地随机空闲端口。在微服务模式下，由于服务间基于注册中心与服务名称通信，服务端端口通常无需固定。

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

`gRPC` 服务端的启动代码。当未显式指定服务端使用的服务注册发现组件时，`grpcx` 会自动回退为基于本地文件系统的注册发现组件（路径为 `gfile.Temp("gsvc")`），该组件仅适用于单机测试。其中的 `controller.Register(s)` 将具体的接口实现注册到 `gRPC` 服务端中。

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

`gRPC` 客户端的调用代码。在创建连接时需要指定目标服务的名称（如 `demo`，对应上方服务端配置文件中的 `grpc.name`），也可以直接传入 `host:port` 地址（如 `127.0.0.1:8000`）进行直连。当未显式指定客户端使用的服务注册发现组件时，`grpcx` 默认同样回退为基于本地文件系统的注册发现组件用于单机测试。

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

#### 执行结果

服务端输出：

可以看到，服务端输出了一些 `DEBU` 级别的调试信息，用于显示服务注册的详细信息。由于没有显式指定服务端的监听端口，这里随机监听了本地端口 `64517`。

```bash
$ go run server.go
2023-03-14 20:50:58.465 [DEBU] set default registry using file registry as no custom registry set, path: /tmp/gsvc
2023-03-14 20:50:58.466 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:64517 Metadata:map[protocol:grpc]}
2023-03-14 20:50:58.466 [INFO] pid[98982]: grpc server started listening on [:64517]
2023-03-14 20:52:37.059 {9898c809364a4c17da79e47f3e6c3b8f} /protobuf.Greeter/SayHello, 0.003ms, name:"World", message:"Hello World"
```

客户端输出：

客户端通过微服务名称访问，并成功接收到了服务端的响应。需要注意的是，客户端和服务端日志中的链路跟踪 ID（`TraceID`）是相同的（`9898c809364a4c17da79e47f3e6c3b8f`），这表明它们属于同一个请求链路。`GoFrame` 框架的微服务特性默认开启了分布式链路跟踪能力，方便开发者进行跨服务请求追踪和问题排查。

```bash
$ go run client.go
2023-03-14 20:52:37.060 [DEBU] {9898c809364a4c17da79e47f3e6c3b8f} Response: Hello World
```

## 相关文档

## 目录导航

- [环境准备](https://goframe.org/docs/micro-service/prepare-environment.md)：介绍GoFrame v2.10.6微服务开发的完整环境准备指南，涵盖Go 1.25.0及以上版本基线要求、macOS与Linux/Windows跨平台安装protoc编译器及protoc-gen-go、protoc-gen-go-grpc…
- [工程管理](https://goframe.org/docs/micro-service/structure.md)：详细介绍GoFrame v2.10.6框架微服务开发的工程管理规范，包括单仓与大仓模式（template-mono）的项目初始化、统一的工程目录结构设计、protobuf协议文件与manifest/protobuf/pbentity目录组…
- [脚手架模块](https://goframe.org/docs/micro-service/scaffold.md)：全面介绍 GoFrame v2.10.6 框架 grpcx 脚手架组件的全部核心模块与导出方法，包括 Server 服务端生命周期管理与监听地址查询、Client 客户端连接创建（含服务名与直连地址自动区分及 grpc.NewClient…
- [服务端配置](https://goframe.org/docs/micro-service/config.md)：详细介绍GoFrame v2.10.6框架gRPC服务端的配置管理方法和最佳实践。系统讲解GrpcServerConfig配置对象的全部字段、NewConfig()各项默认值、SetWithMap与MustSetWithMap批量赋值方式…
- [拦截器组件](https://goframe.org/docs/micro-service/interceptor.md)：详细介绍 GoFrame 框架中 gRPC 拦截器的使用方法和内置拦截器机制。讲解如何在服务端和客户端使用 grpcx.Server.ChainUnary、grpcx.Server.ChainStream、grpcx.Client.Cha…
- [服务注册发现](https://goframe.org/docs/micro-service/registry-discovery.md)：全面介绍 GoFrame 框架微服务架构中服务注册发现组件 gsvc 的接口设计与使用方法。系统涵盖官方维护的全部 6 个注册中心实现（file、etcd、polaris、zookeeper、consul、nacos），重点说明…
- [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components.md)：全面介绍 GoFrame v2.10.6 官方提供的 6 个服务注册发现组件（consul、nacos、etcd、polaris、zookeeper、file）的初始化方法、函数式配置项、鉴权方式、健康检查与租约保活机制以及生产环境注意事…
- [服务负载均衡](https://goframe.org/docs/micro-service/load-balance.md)：深入讲解 GoFrame 框架中客户端负载均衡组件 gsel 的使用方法与策略配置。完整对照四大内置策略（默认 RoundRobin 轮询、Random 随机、LeastConnection 最小连接数、Weight 权重）对应的 net…
- [服务配置管理](https://goframe.org/docs/micro-service/config-service.md)：全面介绍 GoFrame 框架配置管理组件 gcfg 在微服务架构中的应用，系统讲解全部 5 个官方远程配置中心与容器编排适配器（Polaris、Nacos、Apollo、Kubernetes ConfigMap 与 Consul）的…
