---
title: "服务注册发现-组件配置"
url: "https://goframe.org/docs/micro-service/registry-discovery-components"
markdown_url: "https://goframe.org/docs/micro-service/registry-discovery-components.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2026-12-18"
updated: "2026-12-18"
description: "全面介绍 GoFrame v2.10.6 官方提供的 6 个服务注册发现组件（consul、nacos、etcd、polaris、zookeeper、file）的初始化方法、函数式配置项、鉴权方式、健康检查与租约保活机制以及生产环境注意事项。同时系统说明 gsvc.LocalService 的默认路径规则、环境变量与命令行覆盖配置，以及标准元数据常量（protocol、insecure、weight）的使用方式，帮助开发者根据业务场景正确集成与调优微服务注册中心。"
keywords: ["GoFrame", "GoFrame框架", "服务注册发现", "gsvc", "contrib/registry", "consul", "nacos", "etcd", "polaris", "zookeeper", "file", "微服务架构", "TTL健康检查", "租约保活", "服务元数据", "环境变量配置", "函数式选项"]
---

# 服务注册发现-组件配置

## 基本介绍

在 [服务注册发现](https://goframe.org/docs/micro-service/registry-discovery) 中我们了解了 `gsvc` 的接口设计与基础示例。实际工程落地时，不同团队会选用不同的注册中心基础设施。`GoFrame` 官方在 `contrib/registry` 目录下维护了 6 个标准实现，均实现了 `gsvc.Registry` 接口，既可通过 `gsvc.SetRegistry` 用于 `HTTP`（`ghttp` / `gclient`），也可通过 `grpcx.Resolver.Register` 用于 `gRPC`（`grpcx`）。

### 官方组件一览

| 组件 | Go 模块路径 | 初始化入口 | 默认地址 / 路径 | 保活 / 健康检查机制 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| `consul` | `github.com/gogf/gf/contrib/registry/consul/v2` | `consul.New(opts ...Option) (gsvc.Registry, error)` | `127.0.0.1:8500` | TTL 主动上报（`DefaultTTL = 20s`，每 `10s` 续期） | HashiCorp 生态、多数据中心服务治理 |
| `nacos` | `github.com/gogf/gf/contrib/registry/nacos/v2` | `nacos.New` / `NewWithConfig` / `NewWithClient` | 默认端口 `8848`，命名空间 `public` | 临时实例（`Ephemeral: true`）SDK 自动心跳 | 阿里云 / Spring Cloud 混合微服务体系 |
| `etcd` | `github.com/gogf/gf/contrib/registry/etcd/v2` | `etcd.New` / `NewWithClient` | 需显式传入 | Lease 租约保活（默认 `10s`），断线自动重注册 | 云原生 / Kubernetes 技术栈、高一致性场景 |
| `polaris` | `github.com/gogf/gf/contrib/registry/polaris/v2` | `polaris.New` / `NewWithConfig` | 通过 `polaris-go` 配置传入 | 同步注册并由 SDK 自动上报心跳（需显式配置 `WithTTL`） | 腾讯云 / 北极星服务治理平台 |
| `zookeeper` | `github.com/gogf/gf/contrib/registry/zookeeper/v2` | `zookeeper.New(address []string, opts ...Option)` | 根路径 `/microservices` | 临时节点（`zk.FlagEphemeral`），会话变化自动重建 | 存量 Hadoop / Dubbo / ZooKeeper 集群 |
| `file` | `github.com/gogf/gf/contrib/registry/file/v2` | `file.New(path string)` | 需显式传入本地目录 | 定时更新文件 `UpdateAt`（每 `10s`，超时 `20s` 清理） | **仅用于本地单机测试与开发调试** |

:::tip
对于 `gRPC` 服务，请将下方各示例中的 `gsvc.SetRegistry(registry)` 替换为 `grpcx.Resolver.Register(registry)`（模块 `github.com/gogf/gf/contrib/rpc/grpcx/v2`）。
:::

## `Consul`

`consul` 注册中心组件自 `GoFrame v2.9` 起正式内置支持，底层基于 `github.com/hashicorp/consul/api` 实现，提供 TTL 健康检查、ACL Token 鉴权、健康状态过滤与服务变更监听能力。

### 安装

```bash
go get -u github.com/gogf/gf/contrib/registry/consul/v2
```

### 初始化签名与配置项

```go
func New(opts ...Option) (gsvc.Registry, error)
```

:::warning
与其他大部分注册中心组件的 `New` 方法在出错时直接 `panic` 不同，`consul.New` 返回 `(gsvc.Registry, error)`，调用方必须显式检查 `err`。
:::

| 配置项 / 常量 / 方法 | 类型 / 默认值 | 说明 |
| --- | --- | --- |
| `consul.WithAddress(address string)` | 默认 `"127.0.0.1:8500"` | 设置 `Consul Agent` 地址 |
| `consul.WithToken(token string)` | 默认空字符串 | 设置 `Consul` 的 ACL 访问令牌（`config.Token`） |
| `consul.DefaultTTL` | `20 * time.Second` | 服务注册 TTL 检查超时时间；同时配置 `DeregisterCriticalServiceAfter: "1m"` |
| `consul.DefaultHealthCheckInterval` | `10 * time.Second` | 后台协程调用 `PassTTL` 续期的心跳间隔 |
| `(*consul.Registry).GetAddress() string` | 并发安全方法 | 返回当前配置的 `Consul` 地址（需将 `gsvc.Registry` 类型断言为 `*consul.Registry` 后调用） |

### 机制说明与注意事项

- **实例注册结构**：注册时取服务的首个端点 `endpoints[0]`，生成服务实例 ID 格式为 `<name>-<version>-<host>:<port>`，将版本号写入 `Tags` 和 `Meta["version"]`，并将服务元数据序列化为 JSON 写入 `Meta["metadata"]`。
- **内置 TTL 健康检查**：注册完成后立即调用一次 `PassTTL` 标记健康，并在后台启动定时器每隔 `DefaultHealthCheckInterval`（`10s`）续期；若首次 `PassTTL` 失败，组件会自动回滚注销该实例。
- **健康过滤**：`Search` 与 `Watch` 均只返回 `api.HealthPassing` 状态的健康实例。

### 使用示例

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/consul/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	registry, err := consul.New(
		consul.WithAddress("127.0.0.1:8500"),
		consul.WithToken("your-consul-acl-token"),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	gsvc.SetRegistry(registry)

	// 如需获取实际配置的 Consul 地址，可进行类型断言
	if r, ok := registry.(*consul.Registry); ok {
		g.Log().Infof(ctx, "consul registry address: %s", r.GetAddress())
	}

	s := g.Server("hello.svc")
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello Consul")
	})
	s.Run()
}
```

## `Nacos`

`nacos` 注册中心组件在 `GoFrame v2.10.6` 中已将底层 SDK 升级至 `github.com/nacos-group/nacos-sdk-go/v2 v2.3.6`，并提供线程安全的函数式选项（`Option`）配置模式。

### 安装

```bash
go get -u github.com/gogf/gf/contrib/registry/nacos/v2
```

### 初始化签名

`nacos` 组件提供 3 种构造方式，覆盖从快速接入到精细化生产配置的场景：

```go
// 1. 便捷构造：address 支持逗号分隔的多节点（如 "127.0.0.1:8848,127.0.0.2:8848"）
// 未指定端口时默认 8848，NamespaceId 默认为 "public"；失败时 panic
func New(address string, opts ...constant.ClientOption) *Registry

// 2. 完整配置构造：自动校验 Config（ServerConfigs、ClientConfig 必填），支持函数式 Option
func NewWithConfig(ctx context.Context, config Config, opts ...Option) (*Registry, error)

// 3. 复用已有 SDK 客户端构造：适合在多个模块间共享 naming_client.INamingClient
func NewWithClient(client naming_client.INamingClient, opts ...Option) *Registry
```

其中 `nacos.Config` 结构定义如下：

```go
type Config struct {
	ServerConfigs []constant.ServerConfig `v:"required"` // Nacos 服务端节点列表
	ClientConfig  *constant.ClientConfig  `v:"required"` // Nacos 客户端配置（命名空间、鉴权、日志目录等）
}
```

### 函数式配置项（推荐）

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `nacos.WithClusterName(clusterName string)` | `"DEFAULT"` | 设置服务所属集群名称 |
| `nacos.WithGroupName(groupName string)` | `"DEFAULT_GROUP"` | 设置服务所属分组名称 |
| `nacos.WithDefaultEndpoint(endpoint string)` | `""` | 覆盖注册时的服务端点（格式 `<ip>:<port>`）。非空时替换 `service.GetEndpoints()`，适用于容器 / NAT 网络下对外宣告地址与本地监听地址不一致的场景 |
| `nacos.WithDefaultMetadata(metadata map[string]string)` | 空 `map` | 设置注册时合并的默认元数据。内部会在创建时拷贝 `map`，避免调用方后续修改引发并发数据竞争；与服务原有元数据存在同名键时，默认元数据优先生效 |

:::warning
早期的链式修改方法 `SetClusterName`、`SetGroupName`、`SetDefaultEndpoint` 与 `SetDefaultMetadata` **已标记为 Deprecated（废弃）**。在并发调用 `Register` 时修改实例字段存在数据竞争风险，请统一改用 `NewWithConfig` / `NewWithClient` 配合上述 `With*` 函数式选项进行初始化配置。
:::

### 机制说明

- 注册时通过 `BatchRegisterInstance` 批量注册实例，默认参数为 `Weight: 100`、`Enable: true`、`Healthy: true`、`Ephemeral: true`（临时实例，由 Nacos SDK 自动维护心跳）。
- 发现时调用 `SelectInstances` 且固定 `HealthyOnly: true`，仅返回健康实例；`Watch` 基于 Nacos `Subscribe` 订阅推送机制实现。

### 使用示例

#### 便捷方式（适合本地开发或默认分组）

```go
package main

import (
	"github.com/nacos-group/nacos-sdk-go/v2/common/constant"

	"github.com/gogf/gf/contrib/registry/nacos/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
)

func main() {
	gsvc.SetRegistry(nacos.New(
		"127.0.0.1:8848",
		constant.WithNamespaceId("public"),
		constant.WithUsername("nacos"),
		constant.WithPassword("nacos"),
		constant.WithNotLoadCacheAtStart(true),
	))

	s := g.Server("hello.svc")
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello Nacos")
	})
	s.Run()
}
```

#### 生产推荐方式（`NewWithConfig` + 函数式选项）

```go
package main

import (
	"github.com/nacos-group/nacos-sdk-go/v2/common/constant"

	"github.com/gogf/gf/contrib/registry/nacos/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	serverConfigs := []constant.ServerConfig{
		*constant.NewServerConfig("10.0.0.10", 8848),
		*constant.NewServerConfig("10.0.0.11", 8848),
	}
	clientConfig := constant.NewClientConfig(
		constant.WithNamespaceId("prod-namespace-id"),
		constant.WithUsername("nacos"),
		constant.WithPassword("your-password"),
		constant.WithTimeoutMs(5000),
		constant.WithNotLoadCacheAtStart(true),
		constant.WithLogDir("/tmp/nacos/log"),
		constant.WithCacheDir("/tmp/nacos/cache"),
	)

	registry, err := nacos.NewWithConfig(
		ctx,
		nacos.Config{
			ServerConfigs: serverConfigs,
			ClientConfig:  clientConfig,
		},
		nacos.WithClusterName("SH-CLUSTER"),
		nacos.WithGroupName("ORDER_GROUP"),
		nacos.WithDefaultEndpoint("10.0.1.25:8000"),
		nacos.WithDefaultMetadata(map[string]string{
			"env":    "prod",
			"region": "cn-shanghai",
		}),
	)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	gsvc.SetRegistry(registry)

	s := g.Server("hello.svc")
	s.SetAddr(":8000")
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello Nacos Prod")
	})
	s.Run()
}
```

## `etcd`

`etcd` 注册中心组件基于 `go.etcd.io/etcd/client/v3` 实现，通过租约（Lease）与 `KeepAlive` 自动维持服务在线状态，并在租约意外断开时自动执行指数/随机退避重试注册。

### 安装

```bash
go get -u github.com/gogf/gf/contrib/registry/etcd/v2
```

### 初始化签名与地址格式

```go
// 1. 通过地址字符串创建（支持多节点与账号密码鉴权），创建失败时 panic
func New(address string, option ...Option) *Registry

// 2. 通过已构造的 *etcd3.Client 创建（适合需要 TLS 证书、复杂密码或自定义 gRPC DialOptions 的场景）
func NewWithClient(client *etcd3.Client, option ...Option) *Registry
```

`etcd.New` 的 `address` 参数支持以下格式：

- **单节点**：`"127.0.0.1:2379"`
- **多节点集群**：`"10.0.0.1:2379,10.0.0.2:2379,10.0.0.3:2379"`
- **携带鉴权凭据**：`"127.0.0.1:2379@username:password"` 或 `"10.0.0.1:2379,10.0.0.2:2379@username:password"`

:::note
使用 `address` 字符串内联传递 `@username:password` 时，用户名与密码内部不能包含英文冒号 `:`，否则解析会触发参数错误 `panic`。如果密码中包含 `:`，或生产环境需要开启 TLS 双向认证，请直接构造 `*clientv3.Client` 并使用 `etcd.NewWithClient`。
:::

### `etcd.Option` 配置项说明

```go
type Option struct {
	Logger           glog.ILogger
	KeepaliveTTL     time.Duration
	DialTimeout      time.Duration
	AutoSyncInterval time.Duration
	DialOptions      []grpc.DialOption
}
```

| 字段 / 常量 | 默认值 | 说明 |
| --- | --- | --- |
| `Logger` | `g.Log()` | 内部用于输出注册、续期与重试日志的日志对象 |
| `KeepaliveTTL` | `etcd.DefaultKeepAliveTTL`（`10 * time.Second`） | `etcd` 租约 TTL 时长；服务实例故障后将在约一个 TTL 周期后自动摘除 |
| `DialTimeout` | `etcd.DefaultDialTimeout`（`5 * time.Second`） | 连接及 `Watch` / 租约申请超时时间（`New` 与 `NewWithClient` 均支持） |
| `AutoSyncInterval` | `0`（不自动同步） | 定期向 `etcd` 集群同步最新成员端点列表的间隔。默认关闭以避免容器 / NAT / 代理环境下同步到不可达的集群内部 `Peer` 地址 |
| `DialOptions` | `nil` | `Option` 结构体中的预留字段；当前 `etcd.New` 未将其透传到 `clientv3.Config`，如需自定义 `grpc.DialOption` 或 TLS，请使用 `etcd.NewWithClient` |

### 使用示例

#### 多节点鉴权 + `Option` 配置

```go
package main

import (
	"time"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
)

func main() {
	registry := etcd.New(
		"10.0.0.1:2379,10.0.0.2:2379@root:secret123",
		etcd.Option{
			Logger:           g.Log(),
			KeepaliveTTL:     15 * time.Second,
			DialTimeout:      5 * time.Second,
			AutoSyncInterval: 30 * time.Second,
		},
	)
	gsvc.SetRegistry(registry)

	s := g.Server("hello.svc")
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello etcd")
	})
	s.Run()
}
```

#### 使用 `NewWithClient` 自定义 `TLS` / 客户端配置

```go
package main

import (
	"crypto/tls"
	"time"

	etcd3 "go.etcd.io/etcd/client/v3"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	client, err := etcd3.New(etcd3.Config{
		Endpoints:   []string{"10.0.0.1:2379", "10.0.0.2:2379"},
		Username:    "root",
		Password:    "pass:with:colon",
		DialTimeout: 5 * time.Second,
		TLS: &tls.Config{
			MinVersion: tls.VersionTLS12,
		},
	})
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer client.Close()

	registry := etcd.NewWithClient(client, etcd.Option{
		KeepaliveTTL: 10 * time.Second,
		DialTimeout:  5 * time.Second,
	})
	gsvc.SetRegistry(registry)
}
```

## `Polaris`

`polaris` 注册中心组件基于腾讯开源的 `github.com/polarismesh/polaris-go` 实现，提供服务注册、实例健康发现、监听及心跳上报能力。

### 安装

```bash
go get -u github.com/gogf/gf/contrib/registry/polaris/v2
```

### 初始化签名

```go
// 1. 传入已初始化的 ProviderAPI 与 ConsumerAPI
func New(provider polaris.ProviderAPI, consumer polaris.ConsumerAPI, opts ...Option) gsvc.Registry

// 2. 通过 polaris-go 的 config.Configuration 创建（内部自动创建 ProviderAPI 与 ConsumerAPI，出错时 panic）
func NewWithConfig(conf config.Configuration, opts ...Option) gsvc.Registry
```

### 函数式配置项说明

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `polaris.WithNamespace(namespace string)` | `gsvc.DefaultNamespace`（`"default"`） | 北极星命名空间名称 |
| `polaris.WithServiceToken(serviceToken string)` | `""` | 北极星服务访问令牌（开启鉴权时必填） |
| `polaris.WithProtocol(protocol string)` | `nil` | 服务协议；默认 `nil` 表示遵循服务自身配置 |
| `polaris.WithWeight(weight int)` | `100` | 实例权重，有效范围 `0` 至 `10000` |
| `polaris.WithHealthy(healthy bool)` | `true` | 注册实例初始健康状态 |
| `polaris.WithIsolate(isolate bool)` | `false` | 注册实例初始隔离状态 |
| `polaris.WithTTL(TTL int)` | `0` | 心跳超时时间（单位：**秒**）。**启用心跳上报时必须显式设置** |
| `polaris.WithTimeout(timeout time.Duration)` | `0` | 单次请求超时时间（为 `0` 时采用全局配置）；总超时为 `(1 + RetryCount) * Timeout` |
| `polaris.WithRetryCount(retryCount int)` | `0` | 请求重试次数（为 `0` 时采用全局配置） |
| `polaris.WithLogger(logger glog.ILogger)` | `g.Log()` | 组件日志对象 |

:::caution
在 `Polaris` 服务端开启实例心跳健康检查的场景下，必须显式传入 `polaris.WithTTL(ttl)`（建议 `ttl >= 2`，例如 `polaris.WithTTL(10)`）。由于默认 `TTL` 为 `0`，若不显式设置，服务端会拒绝注册并返回错误码 `ErrorCode-400141`。
:::

### 机制说明

- `polaris` 组件会将 `gsvc.Service` 的前缀路径分隔符 `/` 转换为 `-` 作为北极星服务名（例如 `/service/default/default/hello.svc/latest` 映射为 `service-default-default-hello.svc-latest`）。
- 注册调用 `provider.RegisterInstance` 同步注册实例，并由 `polaris-go` SDK 自动开启后台心跳上报；`Register` 返回的自定义 `*polaris.Service` 中保存了 `InstanceID`，供优雅停机注销使用。

### 使用示例

```go
package main

import (
	"time"

	"github.com/polarismesh/polaris-go/pkg/config"

	"github.com/gogf/gf/contrib/registry/polaris/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
)

func main() {
	conf := config.NewDefaultConfiguration([]string{"127.0.0.1:8091"})

	// 必须显式设置 TTL（单位：秒，建议 >= 2），否则心跳模式下服务端会报 400141
	registry := polaris.NewWithConfig(
		conf,
		polaris.WithNamespace("default"),
		polaris.WithServiceToken("your-polaris-service-token"),
		polaris.WithProtocol("http"),
		polaris.WithWeight(100),
		polaris.WithHealthy(true),
		polaris.WithIsolate(false),
		polaris.WithTTL(10),
		polaris.WithTimeout(3*time.Second),
		polaris.WithRetryCount(2),
		polaris.WithLogger(g.Log()),
	)
	gsvc.SetRegistry(registry)

	s := g.Server("hello.svc")
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello Polaris")
	})
	s.Run()
}
```

## `ZooKeeper`

`zookeeper` 注册中心组件基于 `github.com/go-zookeeper/zk` 实现，通过临时节点（Ephemeral ZNode）管理服务生命周期，并内置会话变更自动重新注册与 `singleflight` 并发查询合并。

### 安装

```bash
go get -u github.com/gogf/gf/contrib/registry/zookeeper/v2
```

### 初始化签名与配置项

```go
// address 为 ZooKeeper 集群节点列表；底层会话超时固定为 120s，连接失败时 panic
func New(address []string, opts ...Option) *Registry
```

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `zookeeper.WithRootPath(path string)` | `"/microservices"` | 设置服务注册数据的根 ZNode 路径 |
| `zookeeper.WithDigestACL(user string, password string)` | 无（默认 `zk.WorldACL(zk.PermAll)`） | 使用 `Digest` 认证模式创建 ZNode 权限控制（`zk.DigestACL(zk.PermAll, user, password)`） |

### 机制说明

- 注册时在 `<rootPath>/<service-prefix>/<endpoint>` 下创建 `zk.FlagEphemeral` 临时节点，节点内容为 `{Key, Value}` 的 JSON 序列化数据。
- 后台协程每秒检查当前 `conn.SessionID()`，若网络抖动导致会话重建且 `SessionID` 变化，自动重新创建临时节点以保持服务在线。
- `Search` 内部使用 `golang.org/x/sync/singleflight` 按服务前缀合并并发读请求，降低对 ZooKeeper 集群的查询压力。

### 使用示例

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/zookeeper/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
)

func main() {
	registry := zookeeper.New(
		[]string{"127.0.0.1:2181"},
		zookeeper.WithRootPath("/goframe-services"),
		zookeeper.WithDigestACL("admin", "secret123"),
	)
	gsvc.SetRegistry(registry)

	s := g.Server("hello.svc")
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello ZooKeeper")
	})
	s.Run()
}
```

## `File`（单机测试专用）

`file` 注册中心组件无需任何外部中间件，直接通过本地文件系统目录存储服务注册信息，非常适合单元测试与本机多进程调试。

### 安装

```bash
go get -u github.com/gogf/gf/contrib/registry/file/v2
```

### 初始化签名

```go
// path 为本地存储目录路径，目录不存在时会自动创建
func New(path string) gsvc.Registry
```

### 工作机制

- **文件映射**：每个服务实例在 `path` 目录下对应一个文件，文件名将服务 Key 中的 `/` 替换为 `#`、将 `:` 替换为 `-`；文件内容为服务元数据的 JSON。
- **心跳与过期清理**：注册时在元数据中写入 `UpdateAt` 时间戳，并通过 `gtimer` 每 `10s` 更新一次；服务发现扫描目录时，若某文件的 `UpdateAt` 超过 `20s` 未更新，则自动判定过期并删除该文件。
- **变更监听**：`Watch` 基于 `gfsnotify` 监听目录中的文件事件通知调用方。

:::danger
`file` 注册中心仅依赖本机磁盘目录，无法跨主机共享服务状态，**严禁用于生产环境或多机分布式部署**。
:::

### 使用示例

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

	s := g.Server("hello.svc")
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("Hello File Registry")
	})
	s.Run()
}
```

## `gsvc.LocalService` 环境变量与元数据配置

无论底层选用上述哪一种注册中心，`GoFrame` 均通过 `gsvc.Service`（默认实现为 `gsvc.LocalService`）统一描述服务标识、端点和元数据。

### 服务键结构与环境变量覆盖

`gsvc.LocalService.GetKey()` 生成的标准服务键结构如下：

```text
/<Head>/<Deployment>/<Namespace>/<Name>/<Version>/<Endpoints>
```

例如：`/service/default/default/hello.svc/latest/10.0.0.1:8000`。当 `LocalService` 的字段为空时，框架会通过 `gcmd.GetOptWithEnv` 自动按「命令行参数优先、环境变量其次、默认值兜底」的顺序填充：

| 字段 | `gsvc` 常量（常量值） | 命令行参数 | 环境变量 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `Head` | `gsvc.EnvPrefix`（`"GF_GSVC_PREFIX"`） | `--gf.gsvc.prefix` | `GF_GSVC_PREFIX` | `gsvc.DefaultHead`（`"service"`） | 服务键前缀 |
| `Deployment` | `gsvc.EnvDeployment`（`"GF_GSVC_DEPLOYMENT"`） | `--gf.gsvc.deployment` | `GF_GSVC_DEPLOYMENT` | `gsvc.DefaultDeployment`（`"default"`） | 部署环境标识（如 `dev`、`staging`、`prod`） |
| `Namespace` | `gsvc.EnvNamespace`（`"GF_GSVC_NAMESPACE"`） | `--gf.gsvc.namespace` | `GF_GSVC_NAMESPACE` | `gsvc.DefaultNamespace`（`"default"`） | 服务命名空间，用于同环境隔离 |
| `Name` | `gsvc.EnvName`（`"GF_GSVC_Name"`） | `--gf.gsvc.name` | `GF_GSVC_NAME` | `""` | 服务名称 |
| `Version` | `gsvc.EnvVersion`（`"GF_GSVC_VERSION"`） | `--gf.gsvc.version` | `GF_GSVC_VERSION` | `gsvc.DefaultVersion`（`"latest"`） | 服务版本（如 `v1.0.0`、`v2.1.0`） |

:::note
源码中常量 `gsvc.EnvName` 的字面值为 `"GF_GSVC_Name"`，但 `gcmd.GetOptWithEnv` 内部会自动将环境变量名格式化为全大写、命令行参数格式化为全小写点分格式，因此在操作系统环境中应设置 `GF_GSVC_NAME`，在命令行中应传递 `--gf.gsvc.name`。
:::

通过环境变量或命令行注入部署环境与版本的启动示例：

```bash
# 方式一：通过环境变量设置
export GF_GSVC_DEPLOYMENT=prod
export GF_GSVC_NAMESPACE=order
export GF_GSVC_VERSION=v1.2.0
./app

# 方式二：通过命令行参数覆盖（优先级高于环境变量）
./app --gf.gsvc.deployment=staging --gf.gsvc.namespace=order --gf.gsvc.version=v1.2.0-rc1
```

### 标准元数据常量（`gsvc.Metadata`）

`gsvc` 定义了 3 个核心元数据键常量，用于与 `ghttp`、`grpcx`、`gsel`（负载均衡）等框架组件协同工作：

| 常量 | 键名 | 值类型 | 说明 |
| --- | --- | --- | --- |
| `gsvc.MDProtocol` | `"protocol"` | `string` | 服务通信协议，如 `"http"`、`"https"`、`"grpc"`、`"tcp"`（默认值 `gsvc.DefaultProtocol` 为 `"http"`） |
| `gsvc.MDInsecure` | `"insecure"` | `bool` | 标记是否为非加密明文传输（`ghttp.Server` 在未启用 HTTPS 时会自动写入 `true`） |
| `gsvc.MDWeight` | `"weight"` | `int` | 节点负载均衡权重，配合 [服务负载均衡](https://goframe.org/docs/micro-service/load-balance) 中的加权选择器 `gsel.NewBuilderWeight()` 使用 |

手动构建并注册带元数据的 `gsvc.LocalService` 示例：

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	service := &gsvc.LocalService{
		Deployment: "prod",
		Namespace:  "order",
		Name:       "order.svc",
		Version:    "v1.0.0",
		Endpoints:  gsvc.NewEndpoints("10.0.1.20:8000"),
		Metadata: gsvc.Metadata{
			gsvc.MDProtocol: "http",
			gsvc.MDInsecure: true,
			gsvc.MDWeight:   50,
			"zone":          "cn-east-1a",
		},
	}

	registered, err := gsvc.Register(ctx, service)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer func() {
		_ = gsvc.Deregister(ctx, registered)
	}()

	// 按元数据检索服务实例
	services, err := gsvc.Search(ctx, gsvc.SearchInput{
		Name:    "order.svc",
		Version: "v1.0.0",
		Metadata: gsvc.Metadata{
			gsvc.MDProtocol: "http",
		},
	})
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	g.Log().Infof(ctx, "discovered %d service(s)", len(services))
}
```
