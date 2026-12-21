---
title: "Service Registry and Discovery"
url: "https://goframe.org/en/docs/micro-service/registry-discovery"
markdown_url: "https://goframe.org/en/docs/micro-service/registry-discovery.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-21"
description: "Comprehensive guide to service registry and discovery in the GoFrame microservice framework managed by the gsvc component. Covers all 6 official registry implementations (file, etcd, polaris, zookeeper, consul, and nacos), highlighting consul.New error handling and functional options, nacos SDK v2.3.6 concurrency-safe functional options and deprecated Set* methods, and etcd inline auth and Option configuration. Also explains gsvc environment variable overrides, why gclient disables discovery by default and how to enable it via SetDiscovery or chained Discovery, and complete HTTP and gRPC examples."
keywords: ["GoFrame", "GoFrame framework", "service registry", "service discovery", "microservice architecture", "gsvc component", "etcd", "zookeeper", "polaris", "consul", "nacos", "file", "gclient discovery", "functional options", "environment variables", "service governance"]
---

# Service Registry and Discovery

## Introduction

The `GoFrame` framework provides service registry and discovery capabilities managed by the `gsvc` component. Designed around standard interfaces (`gsvc.Registry`, `gsvc.Registrar`, `gsvc.Discovery`), concrete implementations are supplied by official community packages under [https://github.com/gogf/gf/tree/master/contrib/registry](https://github.com/gogf/gf/tree/master/contrib/registry), including `etcd`, `consul`, `nacos`, `polaris`, `zookeeper`, and `file`. Developers can switch backends seamlessly or implement custom registries against the `gsvc` interfaces.

:::tip Complete Component Configuration Reference
This page focuses on core `gsvc` concepts, initialization differences across major backends, and `HTTP` / `gRPC` usage examples. For complete constructors, configuration options, health check / keepalive mechanics, and production guidelines for all 6 official registries, see [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components).
:::

## Component Activation

Service registry and discovery follows a pluggable design and is only activated after registering a concrete implementation globally. For example, enabling `etcd`:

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

## Common Components

| Component Name | Go Module Path | Documentation | Remarks |
| --- | --- | --- | --- |
| `file` | `github.com/gogf/gf/contrib/registry/file/v2` | [contrib/registry/file](https://github.com/gogf/gf/tree/master/contrib/registry/file) | Single-machine testing only; never use in production |
| `etcd` | `github.com/gogf/gf/contrib/registry/etcd/v2` | [contrib/registry/etcd](https://github.com/gogf/gf/tree/master/contrib/registry/etcd) | Supports multi-node, inline auth, `Option`, and `NewWithClient` |
| `polaris` | `github.com/gogf/gf/contrib/registry/polaris/v2` | [contrib/registry/polaris](https://github.com/gogf/gf/tree/master/contrib/registry/polaris) | Requires explicit `WithTTL` in heartbeat mode |
| `zookeeper` | `github.com/gogf/gf/contrib/registry/zookeeper/v2` | [contrib/registry/zookeeper](https://github.com/gogf/gf/tree/master/contrib/registry/zookeeper) | Supports `WithRootPath` and `WithDigestACL` |
| `consul` | `github.com/gogf/gf/contrib/registry/consul/v2` | [contrib/registry/consul](https://github.com/gogf/gf/tree/master/contrib/registry/consul) | Added in `v2.9`; `New` returns `(gsvc.Registry, error)` |
| `nacos` | `github.com/gogf/gf/contrib/registry/nacos/v2` | [contrib/registry/nacos](https://github.com/gogf/gf/tree/master/contrib/registry/nacos) | SDK upgraded to `v2.3.6` in `v2.10.6`; concurrency-safe `Option` pattern |

For detailed configuration of every component, see [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components) or browse [https://github.com/gogf/gf/tree/master/contrib/registry](https://github.com/gogf/gf/tree/master/contrib/registry).

### Initialization Differences and Key Features

Note the following initialization differences and enhancements across commonly used registry backends:

#### 1. `Consul` (Added in `v2.9`)

Unlike most other registry constructors that panic on failure, `consul.New(opts ...Option) (gsvc.Registry, error)` returns an explicit `error` that callers must check. It supports `consul.WithAddress` (default `"127.0.0.1:8500"`) and `consul.WithToken`, with built-in TTL health checks (`DefaultTTL = 20s`, renewed every `10s`):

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

#### 2. `Nacos` (SDK `v2.3.6` and Concurrency-Safe `Option` Pattern)

The `nacos` registry upgrades its underlying SDK to `github.com/nacos-group/nacos-sdk-go/v2 v2.3.6` and introduces concurrency-safe functional options (`Option`) for `NewWithConfig` and `NewWithClient`:

- `nacos.WithClusterName(clusterName string)`: sets the cluster name (default `"DEFAULT"`);
- `nacos.WithGroupName(groupName string)`: sets the group name (default `"DEFAULT_GROUP"`);
- `nacos.WithDefaultEndpoint(endpoint string)`: overrides the registered service endpoint (useful in container/NAT environments where the advertised address differs from the bind address);
- `nacos.WithDefaultMetadata(metadata map[string]string)`: sets default metadata merged on registration (internally copies the map to prevent concurrent data races).

:::warning Deprecated API Notice
The older setter methods `SetClusterName`, `SetGroupName`, `SetDefaultEndpoint`, and `SetDefaultMetadata` are all marked **`Deprecated`** because mutating registry fields concurrently with `Register` is not goroutine-safe. Use `nacos.NewWithConfig` or `nacos.NewWithClient` with the `With*` functional options instead.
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

#### 3. `etcd` (Inline Auth, `Option`, and `NewWithClient`)

`etcd.New` supports comma-separated multi-node clusters and inline credentials formatted as `ip:port,ip:port@username:password`, plus `etcd.Option` for `Logger`, `KeepaliveTTL` (default `10s`), `DialTimeout` (default `5s`), and `AutoSyncInterval` (default `0`). When TLS is required or credentials contain `:`, build a `*clientv3.Client` directly and pass it to `etcd.NewWithClient`:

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

## Environment Variables and Service Key Configuration

`gsvc.LocalService` formats the standard service registration key as:

```text
/<Head>/<Deployment>/<Namespace>/<Name>/<Version>/<Endpoints>
```

For example: `/service/default/default/hello.svc/latest/10.0.0.1:8000`. When a field on `LocalService` is empty, the framework resolves it via `gcmd.GetOptWithEnv` in order of CLI flag, environment variable, then default value:

| Field | `gsvc` Constant (Value) | CLI Flag | Environment Variable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `Head` | `gsvc.EnvPrefix` (`"GF_GSVC_PREFIX"`) | `--gf.gsvc.prefix` | `GF_GSVC_PREFIX` | `"service"` | Service key prefix |
| `Deployment` | `gsvc.EnvDeployment` (`"GF_GSVC_DEPLOYMENT"`) | `--gf.gsvc.deployment` | `GF_GSVC_DEPLOYMENT` | `"default"` | Deployment environment (e.g., `dev`, `prod`) |
| `Namespace` | `gsvc.EnvNamespace` (`"GF_GSVC_NAMESPACE"`) | `--gf.gsvc.namespace` | `GF_GSVC_NAMESPACE` | `"default"` | Service namespace |
| `Name` | `gsvc.EnvName` (`"GF_GSVC_Name"`) | `--gf.gsvc.name` | `GF_GSVC_NAME` | `""` | Service name |
| `Version` | `gsvc.EnvVersion` (`"GF_GSVC_VERSION"`) | `--gf.gsvc.version` | `GF_GSVC_VERSION` | `"latest"` | Service version (e.g., `v1.0.0`) |

:::note
In source code, the literal value of `gsvc.EnvName` is `"GF_GSVC_Name"`, while `gcmd.GetOptWithEnv` automatically normalizes environment variable lookups to uppercase (`GF_GSVC_NAME`) and CLI flags to lowercase dot notation (`--gf.gsvc.name`). For standard metadata constants (`gsvc.MDProtocol`, `gsvc.MDInsecure`, `gsvc.MDWeight`) and custom `LocalService` registration, see [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components).
:::

## Usage Examples

### `HTTP`

Use `gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))` to configure `etcd` as the global registry and discovery backend. `etcd.New` creates a `gsvc.Registry` implementation and `gsvc.SetRegistry` registers it globally.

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

:::warning `gclient` Disables Service Discovery by Default
To prevent a global registry from interfering with ordinary domain or `IP:PORT` HTTP calls, `gclient.Client` initializes with `discovery: nil` by default. Even after calling `gsvc.SetRegistry(...)`, you **must explicitly enable discovery** on `gclient` before calling logical service names, using either:

- **Instance-level**: `client.SetDiscovery(gsvc.GetRegistry())`, applying to all requests made by that client instance;
- **Per-request chained method**: `g.Client().Discovery(gsvc.GetRegistry()).GetContent(ctx, "http://hello.svc/")`, cloning the client for that request chain only.

Conversely, if a client instance has discovery enabled and you need a specific request to bypass discovery (for example, calling an external URL or direct `IP:PORT`), call `client.Discovery(nil)` for that request or `client.SetDiscovery(nil)` on the instance.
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

	// Approach 1: Enable discovery on a client instance
	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())
	res := client.GetContent(ctx, `http://hello.svc/`)
	g.Log().Info(ctx, res)

	// Approach 2: Enable discovery per request via chained method
	res2 := g.Client().Discovery(gsvc.GetRegistry()).GetContent(ctx, `http://hello.svc/`)
	g.Log().Info(ctx, res2)
}
```

After execution, the server outputs:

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

Client output:

```bash
$ go run client.go
2023-03-15 20:56:45.739 [INFO] {880eaa8104994c17ffb384495cd4c613} Hello world
```

### `gRPC`

:::warning
For the `gRPC` protocol, you must register the registry implementation through `grpcx.Resolver.Register`. On the server side, if `grpc.name` is not set in `config.yaml`, the service name defaults to `default`. Starting from `v2.10.7`, service names must not contain `/`; otherwise server initialization/registration panics and client dialing returns a `gcode.CodeInvalidParameter` error.
:::

Complete runnable example: [https://github.com/gogf/examples/tree/main/registry/etcd](https://github.com/gogf/examples/tree/main/registry/etcd)

`server.go`

`etcd.New` creates the `gsvc.Registry` implementation and `grpcx.Resolver.Register` sets it as the global `gRPC` registry and resolver:

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"

	"main/grpc/controller" // Example module path; see https://github.com/gogf/examples/tree/main/registry/etcd
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	s := grpcx.Server.New()
	controller.Register(s)
	s.Run()
}
```

`config.yaml`

Server configuration file:

```yaml
grpc:
  name:             "demo"  # Service name
  address:          ":8000" # Custom service listening address
  logPath:          "./log" # Log storage directory path
  logStdout:        true    # Whether logs are printed to stdout
  errorLogEnabled:  true    # Whether error logging is enabled
  accessLogEnabled: true    # Whether access logging is enabled
  errorStack:       true    # Whether to record error stack traces
```

`client.go`

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"

	"main/grpc/protobuf" // Example module path; see https://github.com/gogf/examples/tree/main/registry/etcd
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

After execution, the server outputs:

```bash
$ go run server.go
2023-03-15 21:06:57.204 [DEBU] service register: &{Head: Deployment: Namespace: Name:demo Version: Endpoints:10.35.12.81:61978 Metadata:map[protocol:grpc]}
2023-03-15 21:06:57.257 [DEBU] etcd put success with key "/service/default/default/demo/latest/10.35.12.81:61978", value "{"protocol":"grpc"}", lease "7587869265945813015"
2023-03-15 21:06:57.257 [INFO] pid[5786]: grpc server started listening on [:61978]
2023-03-15 21:07:04.955 {08f0aead94994c1731591d2b653ddc18} /protobuf.Greeter/SayHello, 0.002ms, name:"World", message:"Hello World"
```

Client output:

```bash
$ go run client.go
2023-03-15 21:07:04.950 [DEBU] Watch key "/service/default/default/demo/latest/"
2023-03-15 21:07:04.952 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:61978","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 21:07:04.953 [DEBU] client conn updated with addresses [{"Addr":"10.35.12.81:61978","ServerName":"demo","Attributes":{},"BalancerAttributes":null,"Type":0,"Metadata":null}]
2023-03-15 21:07:04.955 [DEBU] {08f0aead94994c1731591d2b653ddc18} Response: Hello World
```

## Related Documentation

- [Service Registry and Discovery - Component Configuration](https://goframe.org/en/docs/micro-service/registry-discovery-components)
- [Service Load Balancing](https://goframe.org/en/docs/micro-service/load-balance)
- [GRPC Server Configuration](https://goframe.org/en/docs/micro-service/config)
