---
title: "服务注册发现"
url: "https://goframe.org/docs/micro-service/registry-discovery"
markdown_url: "https://goframe.org/docs/micro-service/registry-discovery.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-12-21"
description: "全面介绍 GoFrame 框架微服务架构中服务注册发现组件 gsvc 的接口设计与使用方法。系统涵盖官方维护的全部 6 个注册中心实现（file、etcd、polaris、zookeeper、consul、nacos），重点说明 consul.New 的错误返回与函数式选项、nacos 升级至 SDK v2.3.6 后新增的并发安全 With* 选项及废弃的 Set* 方法，以及 etcd 的鉴权地址格式与 Option 配置。同时讲解 gsvc 服务键环境变量覆盖规则、gclient 默认禁用服务发现的显式开启方式（SetDiscovery 与链式 Discovery），以及 HTTP 与 gRPC 完整实战示例。"
keywords: ["GoFrame", "GoFrame框架", "服务注册", "服务发现", "微服务架构", "gsvc组件", "etcd", "zookeeper", "polaris", "consul", "nacos", "file", "gclient服务发现", "函数式选项", "环境变量配置", "服务治理"]
---

# 服务注册发现

## 基本介绍

`GoFrame` 框架提供了服务注册发现组件，由 `gsvc` 组件负责管理。该组件采用接口化设计，定义了服务注册发现的标准接口（`gsvc.Registry`、`gsvc.Registrar`、`gsvc.Discovery`），具体实现由官方社区组件提供。开发者可以在 [https://github.com/gogf/gf/tree/master/contrib/registry](https://github.com/gogf/gf/tree/master/contrib/registry) 中找到多种注册发现实现，包括 `etcd`、`consul`、`nacos`、`polaris`、`zookeeper` 与 `file`，也可以根据 `gsvc` 接口定义实现自定义注册中心。

:::tip 各注册中心完整配置参考
本文侧重介绍 `gsvc` 核心概念、常用组件初始化差异以及 `HTTP` / `gRPC` 使用示例。如需查看全部 6 个官方注册中心组件的完整构造签名、配置项、健康检查/保活机制与生产实践，请参考：[服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components)。
:::

## 组件启用

服务注册发现组件采用插件化设计，只有在引入具体的接口实现并设置全局注册中心后才会启用。例如，使用 `etcd` 实现注册发现的方式如下：

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/net/gsvc"
)

func main() {
	gsvc.SetRegistry(etcd.New(`127.0.0.1:2379`))

	// ...
}
```

## 常用组件

| 组件名称 | Go 模块路径 | 文档说明 | 备注 |
| --- | --- | --- | --- |
| `file` | `github.com/gogf/gf/contrib/registry/file/v2` | [contrib/registry/file](https://github.com/gogf/gf/tree/master/contrib/registry/file) | 仅用于单机测试，严禁用于生产环境 |
| `etcd` | `github.com/gogf/gf/contrib/registry/etcd/v2` | [contrib/registry/etcd](https://github.com/gogf/gf/tree/master/contrib/registry/etcd) | 支持多节点、内联鉴权、`Option` 及 `NewWithClient` |
| `polaris` | `github.com/gogf/gf/contrib/registry/polaris/v2` | [contrib/registry/polaris](https://github.com/gogf/gf/tree/master/contrib/registry/polaris) | 心跳模式下需显式配置 `WithTTL` |
| `zookeeper` | `github.com/gogf/gf/contrib/registry/zookeeper/v2` | [contrib/registry/zookeeper](https://github.com/gogf/gf/tree/master/contrib/registry/zookeeper) | 支持 `WithRootPath` 与 `WithDigestACL` |
| `consul` | `github.com/gogf/gf/contrib/registry/consul/v2` | [contrib/registry/consul](https://github.com/gogf/gf/tree/master/contrib/registry/consul) | `v2.9` 新增，`New` 返回 `(gsvc.Registry, error)` |
| `nacos` | `github.com/gogf/gf/contrib/registry/nacos/v2` | [contrib/registry/nacos](https://github.com/gogf/gf/tree/master/contrib/registry/nacos) | `v2.10.6` 升级 SDK 至 `v2.3.6`，支持并发安全 `Option` 模式 |

更多组件及详细参数说明，请参考 [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components) 或仓库 [https://github.com/gogf/gf/tree/master/contrib/registry](https://github.com/gogf/gf/tree/master/contrib/registry)。

### 常用注册中心初始化差异与新特性

不同注册中心组件的构造方式与特性存在差异，接入时请重点注意以下几点：

#### 1. `Consul`（`v2.9` 新增）

`consul.New(opts ...Option) (gsvc.Registry, error)` 返回双值（包含 `error`），与其他多数注册中心出错时直接 `panic` 不同，调用方需要显式检查错误。支持 `consul.WithAddress`（默认 `"127.0.0.1:8500"`）与 `consul.WithToken` 函数式选项，内置 TTL 健康检查（`DefaultTTL = 20s`，每 `10s` 自动续期）：

```go
registry, err := consul.New(
	consul.WithAddress("127.0.0.1:8500"),
	consul.WithToken("your-consul-acl-token"),
)
if err != nil {
	g.Log().Fatal(ctx, err)
}
gsvc.SetRegistry(registry)
```

#### 2. `Nacos`（SDK `v2.3.6` 与并发安全 `Option` 模式）

`nacos` 注册中心组件已将底层 SDK 升级至 `github.com/nacos-group/nacos-sdk-go/v2 v2.3.6`，并在 `NewWithConfig` / `NewWithClient` 中新增了并发安全的函数式选项（`Option`）：

- `nacos.WithClusterName(clusterName string)`：设置集群名称（默认 `"DEFAULT"`）；
- `nacos.WithGroupName(groupName string)`：设置分组名称（默认 `"DEFAULT_GROUP"`）；
- `nacos.WithDefaultEndpoint(endpoint string)`：覆盖注册时的默认服务端点（适用于容器/NAT 环境下宣告地址与监听地址不一致的场景）；
- `nacos.WithDefaultMetadata(metadata map[string]string)`：设置注册时合并的默认元数据（内部会深拷贝 `map`，避免并发读写竞争）。

:::warning 废弃 API 提示
原链式修改方法 `SetClusterName`、`SetGroupName`、`SetDefaultEndpoint` 和 `SetDefaultMetadata` 均已标记为 **`Deprecated`**（在并发调用 `Register` 时存在数据竞争风险）。请统一改用 `nacos.NewWithConfig` 或 `nacos.NewWithClient` 配合上述 `With*` 函数式选项进行初始化。
:::

```go
registry, err := nacos.NewWithConfig(
	ctx,
	nacos.Config{
		ServerConfigs: []constant.ServerConfig{
			*constant.NewServerConfig("127.0.0.1", 8848),
		},
		ClientConfig: constant.NewClientConfig(
			constant.WithNamespaceId("public"),
			constant.WithNotLoadCacheAtStart(true),
		),
	},
	nacos.WithClusterName("DEFAULT"),
	nacos.WithGroupName("DEFAULT_GROUP"),
	nacos.WithDefaultEndpoint("10.0.1.20:8000"),
	nacos.WithDefaultMetadata(map[string]string{
		"env": "prod",
	}),
)
if err != nil {
	g.Log().Fatal(ctx, err)
}
gsvc.SetRegistry(registry)
```

#### 3. `etcd`（内联鉴权、`Option` 与 `NewWithClient`）

`etcd.New` 支持单节点、多节点逗号分隔，以及 `ip:port@username:password` 格式的内联账号密码认证，并可通过 `etcd.Option` 定制 `Logger`、`KeepaliveTTL`（默认 `10s`）、`DialTimeout`（默认 `5s`）和 `AutoSyncInterval`（默认 `0`）。当需要开启 TLS 或密码包含 `:` 时，可自行构造 `*clientv3.Client` 并通过 `etcd.NewWithClient` 创建：

```go
registry := etcd.New(
	"127.0.0.1:2379,127.0.0.2:2379@root:secret123",
	etcd.Option{
		Logger:           g.Log(),
		KeepaliveTTL:     15 * time.Second,
		DialTimeout:      5 * time.Second,
		AutoSyncInterval: 30 * time.Second,
	},
)
gsvc.SetRegistry(registry)
```

## 环境变量与服务键配置

`gsvc.LocalService` 生成的标准服务键格式为：

```text
/<Head>/<Deployment>/<Namespace>/<Name>/<Version>/<Endpoints>
```

例如：`/service/default/default/hello.svc/latest/10.0.0.1:8000`。当 `LocalService` 中对应属性为空时，框架会通过 `gcmd.GetOptWithEnv` 自动按「命令行参数优先、环境变量其次、默认值兜底」的顺序读取：

| 字段 | `gsvc` 常量（常量值） | 命令行参数 | 环境变量 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `Head` | `gsvc.EnvPrefix`（`"GF_GSVC_PREFIX"`） | `--gf.gsvc.prefix` | `GF_GSVC_PREFIX` | `"service"` | 服务键前缀 |
| `Deployment` | `gsvc.EnvDeployment`（`"GF_GSVC_DEPLOYMENT"`） | `--gf.gsvc.deployment` | `GF_GSVC_DEPLOYMENT` | `"default"` | 部署环境标识（如 `dev`、`prod`） |
| `Namespace` | `gsvc.EnvNamespace`（`"GF_GSVC_NAMESPACE"`） | `--gf.gsvc.namespace` | `GF_GSVC_NAMESPACE` | `"default"` | 服务命名空间 |
| `Name` | `gsvc.EnvName`（`"GF_GSVC_Name"`） | `--gf.gsvc.name` | `GF_GSVC_NAME` | `""` | 服务名称 |
| `Version` | `gsvc.EnvVersion`（`"GF_GSVC_VERSION"`） | `--gf.gsvc.version` | `GF_GSVC_VERSION` | `"latest"` | 服务版本号（如 `v1.0.0`） |

:::note
源码中常量 `gsvc.EnvName` 的字面值为 `"GF_GSVC_Name"`，但在运行时 `gcmd.GetOptWithEnv` 会自动将环境变量名转为全大写、命令行参数转为全小写点分格式，因此实际部署时请设置环境变量 `GF_GSVC_NAME` 或命令行参数 `--gf.gsvc.name`。关于服务元数据常量（`gsvc.MDProtocol`、`gsvc.MDInsecure`、`gsvc.MDWeight`）及自定义服务注册方式，详见 [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components)。
:::

## 使用示例

### `HTTP`

可以使用 `gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))` 设置使用 `etcd` 作为注册发现的实现。其中 `etcd.New` 通过社区组件创建一个 `gsvc.Registry` 接口实现对象，然后通过 `gsvc.SetRegistry` 将其设置为全局默认注册发现组件。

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

:::warning `gclient` 默认禁用服务发现，必须显式开启
为了避免全局注册中心影响普通的域名或 `IP:PORT` HTTP 请求，`gclient.Client` 在初始化时默认将服务发现设置为 `nil`（`discovery: nil`）。即使已调用 `gsvc.SetRegistry(...)`，客户端在请求微服务地址前也**必须显式开启服务发现**，支持两种方式：

- **客户端实例级**：`client.SetDiscovery(gsvc.GetRegistry())`，对该 `client` 实例发起的所有请求生效；
- **单次请求链式调用**：`g.Client().Discovery(gsvc.GetRegistry()).GetContent(ctx, "http://hello.svc/")`，仅对当前链式调用生效（内部会克隆客户端实例）。

反之，如果某个 `client` 已开启服务发现，但某次请求需要直连外部域名或 `IP:PORT`，也可以通过 `client.Discovery(nil)` 临时关闭该次请求的服务发现，或通过 `client.SetDiscovery(nil)` 关闭整个实例的服务发现。
:::

`client.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	gsvc.SetRegistry(etcd.New(`127.0.0.1:2379`))

	ctx := gctx.New()

	// 方式一：客户端实例级启用服务发现
	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())
	res := client.GetContent(ctx, `http://hello.svc/`)
	g.Log().Info(ctx, res)

	// 方式二：链式方法按请求启用服务发现
	res2 := g.Client().Discovery(gsvc.GetRegistry()).GetContent(ctx, `http://hello.svc/`)
	g.Log().Info(ctx, res2)
}
```

执行后，服务端输出：

```bash
$ go run server.go
2023-03-15 20:55:56.256 [INFO] pid[3358]: http server started listening on [:60700]
2023-03-15 20:55:56.256 [INFO] openapi specification is disabled
2023-03-15 20:55:56.256 [DEBU] service register: &{Head: Deployment: Namespace: Name:hello.svc Version: Endpoints:10.35.12.81:60700 Metadata:map[insecure:true protocol:http]}
2023-03-15 20:55:56.297 [DEBU] etcd put success with key "/service/default/default/hello.svc/latest/10.35.12.81:60700", value "{"insecure":true,"protocol":"http"}", lease "7587869265945813002"

   SERVER   | DOMAIN  | ADDRESS | METHOD | ROUTE |                             HANDLER                             |    MIDDLEWARE
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  hello.svc | default | :60700  | ALL    | /     | main.main.func1                                                 |
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------
  hello.svc | default | :60700  | ALL    | /*    | github.com/gogf/gf/v2/net/ghttp.internalMiddlewareServerTracing | GLOBAL MIDDLEWARE
------------|---------|---------|--------|-------|-----------------------------------------------------------------|--------------------

2023-03-15 20:56:45.739 [INFO] {880eaa8104994c17ffb384495cd4c613} request received
```

客户端输出：

```bash
$ go run client.go
2023-03-15 20:56:45.739 [INFO] {880eaa8104994c17ffb384495cd4c613} Hello world
```

### `gRPC`

:::warning
对于 `gRPC` 协议，必须使用 `grpcx.Resolver.Register` 方法来设置服务注册发现组件。当服务端在 `config.yaml` 中没有设置 `grpc.name` 时，默认服务名称为 `default`。此外，自 `v2.10.7` 起，服务名称禁止包含 `/` 分隔符，否则服务端初始化/注册会 `panic`，客户端连接会返回 `gcode.CodeInvalidParameter` 错误。
:::

完整可运行示例代码请参考：[https://github.com/gogf/examples/tree/main/registry/etcd](https://github.com/gogf/examples/tree/main/registry/etcd)

`server.go`

代码中的 `etcd.New` 通过社区组件创建一个 `gsvc.Registry` 接口实现对象，然后通过 `grpcx.Resolver.Register` 设置为全局的 `gRPC` 注册发现组件：

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	"main/grpc/controller" // 示例模块路径，参考 https://github.com/gogf/examples/tree/main/registry/etcd
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	s := grpcx.Server.New()
	controller.Register(s)
	s.Run()
}
```

`config.yaml`

服务端默认的配置文件：

```yaml
grpc:
  name:             "demo"  # 服务名称
  address:          ":8000" # 自定义服务监听地址
  logPath:          "./log" # 日志存储目录路径
  logStdout:        true    # 日志是否输出到终端
  errorLogEnabled:  true    # 是否开启错误日志记录
  accessLogEnabled: true    # 是否开启访问日志记录
  errorStack:       true    # 当产生错误时，是否记录错误堆栈
```

`client.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"main/grpc/protobuf" // 示例模块路径，参考 https://github.com/gogf/examples/tree/main/registry/etcd
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	var (
		ctx    = gctx.New()
		conn   = grpcx.Client.MustNewGrpcClientConn("demo")
		client = protobuf.NewGreeterClient(conn)
	)
	defer conn.Close()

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
2023-03-15 21:06:57.204 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:61978 Metadata:map[protocol:grpc]}
2023-03-15 21:06:57.257 [DEBU] etcd put success with key "/service/default/default/demo/latest/10.35.12.81:61978", value "{"protocol":"grpc"}", lease "7587869265945813015"
2023-03-15 21:06:57.257 [INFO] pid[5786]: grpc server started listening on [:61978]
2023-03-15 21:07:04.955 {08f0aead94994c1731591d2b653ddc18} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
```

客户端输出：

```bash
$ go run client.go
2023-03-15 21:07:04.950 [DEBU] Watch key "/service/default/default/demo/latest/"
2023-03-15 21:07:04.952 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:61978","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 21:07:04.953 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:61978","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 21:07:04.955 [DEBU] {08f0aead94994c1731591d2b653ddc18} Response: Hello World
```

## 相关文档

- [服务注册发现-组件配置](https://goframe.org/docs/micro-service/registry-discovery-components)
- [服务负载均衡](https://goframe.org/docs/micro-service/load-balance)
- [服务端配置](https://goframe.org/docs/micro-service/config)
