---
title: "Service Registry and Discovery - Component Configuration"
url: "https://goframe.org/en/docs/micro-service/registry-discovery-components"
markdown_url: "https://goframe.org/en/docs/micro-service/registry-discovery-components.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive configuration guide for all 6 official service registry and discovery components in GoFrame v2.10.6 (consul, nacos, etcd, polaris, zookeeper, and file), covering initialization signatures, functional options, authentication, health checks, lease keepalive, and production best practices. Also explains gsvc.LocalService key conventions, environment variable and CLI flag overrides, and standard metadata constants (protocol, insecure, weight)."
keywords: ["GoFrame", "GoFrame framework", "service registry", "service discovery", "gsvc", "contrib/registry", "consul", "nacos", "etcd", "polaris", "zookeeper", "file", "microservices", "TTL health check", "lease keepalive", "service metadata", "functional options"]
---

# Service Registry and Discovery - Component Configuration

## Introduction

In [Service Registry and Discovery](https://goframe.org/en/docs/micro-service/registry-discovery), we covered the interface design of `gsvc` and basic examples. In real-world production architectures, teams adopt different registry backends depending on their infrastructure. `GoFrame` officially maintains 6 implementations under `contrib/registry`, all implementing the `gsvc.Registry` interface. They work seamlessly with `HTTP` (`ghttp` / `gclient`) via `gsvc.SetRegistry`, and with `gRPC` (`grpcx`) via `grpcx.Resolver.Register`.

### Official Components Overview

| Component | Go Module Path | Constructors | Default Address / Path | Keepalive / Health Check | Recommended Use Case |
| --- | --- | --- | --- | --- | --- |
| `consul` | `github.com/gogf/gf/contrib/registry/consul/v2` | `consul.New(opts ...Option) (gsvc.Registry, error)` | `127.0.0.1:8500` | Active TTL check (`DefaultTTL = 20s`, renewed every `10s`) | HashiCorp ecosystem, multi-datacenter service governance |
| `nacos` | `github.com/gogf/gf/contrib/registry/nacos/v2` | `nacos.New` / `NewWithConfig` / `NewWithClient` | Port `8848`, namespace `public` | Ephemeral instances (`Ephemeral: true`), automatic SDK heartbeat | Alibaba Cloud / hybrid Spring Cloud microservice stacks |
| `etcd` | `github.com/gogf/gf/contrib/registry/etcd/v2` | `etcd.New` / `NewWithClient` | Must be specified | Lease keepalive (default `10s`) with automatic re-registration on disconnect | Cloud-native / Kubernetes environments, strong consistency |
| `polaris` | `github.com/gogf/gf/contrib/registry/polaris/v2` | `polaris.New` / `NewWithConfig` | Provided via `polaris-go` config | Synchronous registration with SDK heartbeat (requires explicit `WithTTL`) | Tencent Cloud / PolarisMesh service governance |
| `zookeeper` | `github.com/gogf/gf/contrib/registry/zookeeper/v2` | `zookeeper.New(address []string, opts ...Option)` | Root path `/microservices` | Ephemeral znodes (`zk.FlagEphemeral`), auto re-created on session change | Existing Hadoop / Dubbo / ZooKeeper clusters |
| `file` | `github.com/gogf/gf/contrib/registry/file/v2` | `file.New(path string)` | Local directory path required | Periodic `UpdateAt` refresh (every `10s`, expired after `20s`) | **Local single-machine testing and development only** |

:::tip
For `gRPC` services, replace `gsvc.SetRegistry(registry)` in the examples below with `grpcx.Resolver.Register(registry)` (from `github.com/gogf/gf/contrib/rpc/grpcx/v2`).
:::

## `Consul`

Introduced in `GoFrame v2.9`, the `consul` registry component is built on `github.com/hashicorp/consul/api` and supports TTL health checks, ACL token authentication, health-status filtering, and service watching.

### Installation

```bash
go get -u github.com/gogf/gf/contrib/registry/consul/v2
```

### Constructor Signature and Options

```go
func New(opts ...Option) (gsvc.Registry, error)
```

:::warning
Unlike most other registry components whose `New` constructors `panic` on failure, `consul.New` returns `(gsvc.Registry, error)`. Always check `err` explicitly.
:::

| Option / Constant / Method | Type / Default | Description |
| --- | --- | --- |
| `consul.WithAddress(address string)` | Default `"127.0.0.1:8500"` | Sets the `Consul Agent` address |
| `consul.WithToken(token string)` | Default `""` | Sets the `Consul` ACL access token (`config.Token`) |
| `consul.DefaultTTL` | `20 * time.Second` | TTL threshold for service health checks; paired with `DeregisterCriticalServiceAfter: "1m"` |
| `consul.DefaultHealthCheckInterval` | `10 * time.Second` | Interval at which the background goroutine calls `PassTTL` to renew the check |
| `(*consul.Registry).GetAddress() string` | Thread-safe method | Returns the configured `Consul` address (requires type-asserting `gsvc.Registry` to `*consul.Registry`) |

### Behavior and Notes

- **Instance registration**: Registers the first endpoint `endpoints[0]` with service ID format `<name>-<version>-<host>:<port>`, attaches the version in both `Tags` and `Meta["version"]`, and JSON-marshals service metadata into `Meta["metadata"]`.
- **Built-in TTL health check**: Immediately calls `PassTTL` after registration and launches a background goroutine renewing every `DefaultHealthCheckInterval` (`10s`). If the initial `PassTTL` fails, the component automatically deregisters the instance.
- **Health filtering**: Both `Search` and `Watch` only return healthy instances whose aggregated check status is `api.HealthPassing`.

### Usage Example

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

	// Type-assert to *consul.Registry if you need to inspect the configured address.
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

In `GoFrame v2.10.6`, the `nacos` registry component upgrades its underlying SDK to `github.com/nacos-group/nacos-sdk-go/v2 v2.3.6` and provides thread-safe functional options (`Option`) for configuration.

### Installation

```bash
go get -u github.com/gogf/gf/contrib/registry/nacos/v2
```

### Constructors

The `nacos` component offers 3 constructors covering quick startup through full production configuration:

```go
// 1. Shorthand constructor: address accepts comma-separated nodes (e.g., "127.0.0.1:8848,127.0.0.2:8848").
// Port defaults to 8848 if omitted/zero, NamespaceId defaults to "public". Panics on error.
func New(address string, opts ...constant.ClientOption) *Registry

// 2. Full configuration constructor: validates Config (ServerConfigs and ClientConfig required)
// and accepts functional Option values.
func NewWithConfig(ctx context.Context, config Config, opts ...Option) (*Registry, error)

// 3. Existing SDK client constructor: reuses a pre-created naming_client.INamingClient.
func NewWithClient(client naming_client.INamingClient, opts ...Option) *Registry
```

The `nacos.Config` struct is defined as:

```go
type Config struct {
	ServerConfigs []constant.ServerConfig `v:"required"` // List of Nacos server nodes
	ClientConfig  *constant.ClientConfig  `v:"required"` // Nacos client config (namespace, auth, log dir, etc.)
}
```

### Functional Options (Recommended)

| Option | Default | Description |
| --- | --- | --- |
| `nacos.WithClusterName(clusterName string)` | `"DEFAULT"` | Sets the Nacos cluster name |
| `nacos.WithGroupName(groupName string)` | `"DEFAULT_GROUP"` | Sets the Nacos group name |
| `nacos.WithDefaultEndpoint(endpoint string)` | `""` | Overrides the registered endpoint (format `<ip>:<port>`) when non-empty. Useful in container or NAT environments where the advertised address differs from the local listen address |
| `nacos.WithDefaultMetadata(metadata map[string]string)` | Empty `map` | Sets default metadata merged into every registered service. Internally copies the map on creation so subsequent caller mutations cannot race with `Register`; keys in default metadata take precedence over matching keys in service metadata |

:::warning
The legacy setter methods `SetClusterName`, `SetGroupName`, `SetDefaultEndpoint`, and `SetDefaultMetadata` are **deprecated** because mutating `Registry` fields concurrently with `Register` is not race-safe. Always pass the `With*` functional options to `NewWithConfig` or `NewWithClient` instead.
:::

### Behavior

- Registration uses `BatchRegisterInstance` with `Weight: 100`, `Enable: true`, `Healthy: true`, and `Ephemeral: true` (ephemeral instances automatically maintained by the Nacos SDK heartbeat).
- Discovery queries `SelectInstances` with `HealthyOnly: true`, returning only healthy instances; `Watch` is powered by Nacos `Subscribe` push notifications.

### Usage Examples

#### Quick Start (Local Development or Default Group)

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

#### Production Configuration (`NewWithConfig` + Functional Options)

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

The `etcd` registry component is built on `go.etcd.io/etcd/client/v3`, maintaining service liveness via etcd leases and `KeepAlive`, and automatically retrying registration with randomized backoff if the keepalive stream closes unexpectedly.

### Installation

```bash
go get -u github.com/gogf/gf/contrib/registry/etcd/v2
```

### Constructors and Address Format

```go
// 1. Create from address string (supports multiple endpoints and inline credentials); panics on error.
func New(address string, option ...Option) *Registry

// 2. Create from an existing *etcd3.Client (recommended for TLS, special-character passwords, or custom gRPC DialOptions).
func NewWithClient(client *etcd3.Client, option ...Option) *Registry
```

The `address` argument of `etcd.New` supports the following formats:

- **Single node**: `"127.0.0.1:2379"`
- **Multi-node cluster**: `"10.0.0.1:2379,10.0.0.2:2379,10.0.0.3:2379"`
- **With authentication**: `"127.0.0.1:2379@username:password"` or `"10.0.0.1:2379,10.0.0.2:2379@username:password"`

:::note
When passing inline `@username:password` credentials in `address`, neither the username nor the password may contain a colon `:`, otherwise parsing panics with an invalid parameter error. If your password contains `:` or you need TLS/mTLS, build `*clientv3.Client` yourself and pass it to `etcd.NewWithClient`.
:::

### `etcd.Option` Reference

```go
type Option struct {
	Logger           glog.ILogger
	KeepaliveTTL     time.Duration
	DialTimeout      time.Duration
	AutoSyncInterval time.Duration
	DialOptions      []grpc.DialOption
}
```

| Field / Constant | Default | Description |
| --- | --- | --- |
| `Logger` | `g.Log()` | Logger used for registration, keepalive, and retry messages |
| `KeepaliveTTL` | `etcd.DefaultKeepAliveTTL` (`10 * time.Second`) | Lease TTL duration; failed instances are automatically removed after the lease expires |
| `DialTimeout` | `etcd.DefaultDialTimeout` (`5 * time.Second`) | Timeout for connecting, granting leases, and watching (honored by both `New` and `NewWithClient`) |
| `AutoSyncInterval` | `0` (disabled) | Interval for syncing the latest cluster member endpoints. Disabled by default to prevent syncing unreachable internal peer addresses in Docker, NAT, or proxy setups |
| `DialOptions` | `nil` | Reserved field on `Option`; `etcd.New` does not currently forward it to `clientv3.Config`. Use `etcd.NewWithClient` when custom `grpc.DialOption` or TLS settings are required |

### Usage Examples

#### Multi-node with Auth and `Option`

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

#### Custom TLS / Client via `NewWithClient`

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

The `polaris` registry component is built on Tencent's open-source `github.com/polarismesh/polaris-go` SDK, supporting service registration, healthy instance discovery, watching, and heartbeat reporting.

### Installation

```bash
go get -u github.com/gogf/gf/contrib/registry/polaris/v2
```

### Constructors

```go
// 1. Construct using existing ProviderAPI and ConsumerAPI instances.
func New(provider polaris.ProviderAPI, consumer polaris.ConsumerAPI, opts ...Option) gsvc.Registry

// 2. Construct from polaris-go config.Configuration (creates ProviderAPI & ConsumerAPI internally; panics on error).
func NewWithConfig(conf config.Configuration, opts ...Option) gsvc.Registry
```

### Functional Options Reference

| Option | Default | Description |
| --- | --- | --- |
| `polaris.WithNamespace(namespace string)` | `gsvc.DefaultNamespace` (`"default"`) | Polaris namespace name |
| `polaris.WithServiceToken(serviceToken string)` | `""` | Polaris service access token (required when authentication is enabled) |
| `polaris.WithProtocol(protocol string)` | `nil` | Service protocol; `nil` falls back to the service configuration |
| `polaris.WithWeight(weight int)` | `100` | Instance weight, valid range `0` to `10000` |
| `polaris.WithHealthy(healthy bool)` | `true` | Initial healthy status of the registered instance |
| `polaris.WithIsolate(isolate bool)` | `false` | Initial isolated status of the registered instance |
| `polaris.WithTTL(TTL int)` | `0` | Heartbeat TTL timeout in **seconds**. **Required when heartbeat reporting is enabled** |
| `polaris.WithTimeout(timeout time.Duration)` | `0` | Single-query timeout (`0` uses global config); total timeout is `(1 + RetryCount) * Timeout` |
| `polaris.WithRetryCount(retryCount int)` | `0` | Retry count (`0` uses global config) |
| `polaris.WithLogger(logger glog.ILogger)` | `g.Log()` | Logger instance for the component |

:::caution
When heartbeat reporting is enabled on the `Polaris` server, you **must** set `polaris.WithTTL(ttl)` explicitly (recommended value `>= 2`, e.g., `polaris.WithTTL(10)`). Because the default `TTL` is `0`, omitting it causes the Polaris server to reject registration with `ErrorCode-400141`.
:::

### Behavior

- The `polaris` component replaces `/` separators in `gsvc.Service.GetPrefix()` with `-` when naming services in Polaris (for example, `/service/default/default/hello.svc/latest` becomes `service-default-default-hello.svc-latest`).
- Registration calls `provider.RegisterInstance` synchronously and delegates ongoing heartbeat reporting to `polaris-go`. The returned `*polaris.Service` stores the assigned `InstanceID` for graceful deregistration.

### Usage Example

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

	// Explicitly set TTL in seconds (recommended >= 2) to avoid Polaris ErrorCode-400141.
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

The `zookeeper` registry component is built on `github.com/go-zookeeper/zk`, managing service lifecycles through ephemeral znodes with automatic re-registration on session recovery and `singleflight` request coalescing during discovery.

### Installation

```bash
go get -u github.com/gogf/gf/contrib/registry/zookeeper/v2
```

### Constructor and Options

```go
// address is the list of ZooKeeper server endpoints; connects with a 120s session timeout and panics on error.
func New(address []string, opts ...Option) *Registry
```

| Option | Default | Description |
| --- | --- | --- |
| `zookeeper.WithRootPath(path string)` | `"/microservices"` | Sets the root ZNode path for registered services |
| `zookeeper.WithDigestACL(user string, password string)` | None (defaults to `zk.WorldACL(zk.PermAll)`) | Configures Digest ACL (`zk.DigestACL(zk.PermAll, user, password)`) when creating znodes |

### Behavior

- Creates an ephemeral znode (`zk.FlagEphemeral`) at `<rootPath>/<service-prefix>/<endpoint>` storing the JSON-serialized `{Key, Value}` payload.
- Runs a background ticker every second to watch `conn.SessionID()`; if the ZooKeeper session changes after a reconnect, it automatically recreates the ephemeral znode.
- Coalesces concurrent `Search` calls for the same prefix via `golang.org/x/sync/singleflight`, reducing read load on ZooKeeper.

### Usage Example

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

## `File` (Single-Machine Testing Only)

The `file` registry component requires no external middleware and stores service registrations in a local filesystem directory, making it convenient for unit tests and local multi-process debugging.

### Installation

```bash
go get -u github.com/gogf/gf/contrib/registry/file/v2
```

### Constructor

```go
// path is the local directory used to store service files; it is created automatically if missing.
func New(path string) gsvc.Registry
```

### How It Works

- **File mapping**: Each service instance is stored as a file under `path`, with `/` replaced by `#` and `:` replaced by `-` in the filename, and JSON-encoded metadata as the file body.
- **Heartbeat and TTL cleanup**: Registration writes an `UpdateAt` timestamp into metadata and refreshes it every `10s` via `gtimer`. During discovery, files whose `UpdateAt` is older than `20s` are treated as expired and automatically deleted.
- **Change notifications**: `Watch` monitors the directory via `gfsnotify`.

:::danger
The `file` registry relies solely on a local filesystem directory and cannot share state across hosts. **Never use it in production or multi-host deployments.**
:::

### Usage Example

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

## `gsvc.LocalService` Environment Variables and Metadata

Regardless of which registry backend you choose, `GoFrame` represents service identity, endpoints, and metadata uniformly through `gsvc.Service` (default implementation: `gsvc.LocalService`).

### Service Key Format and Environment Overrides

`gsvc.LocalService.GetKey()` produces a standardized service key:

```text
/<Head>/<Deployment>/<Namespace>/<Name>/<Version>/<Endpoints>
```

For example: `/service/default/default/hello.svc/latest/10.0.0.1:8000`. Whenever any field on `LocalService` is empty, the framework populates it via `gcmd.GetOptWithEnv` in order of precedence: CLI flag -> environment variable -> default value:

| Field | `gsvc` Constant (Literal) | CLI Flag | Environment Variable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `Head` | `gsvc.EnvPrefix` (`"GF_GSVC_PREFIX"`) | `--gf.gsvc.prefix` | `GF_GSVC_PREFIX` | `gsvc.DefaultHead` (`"service"`) | Service key prefix |
| `Deployment` | `gsvc.EnvDeployment` (`"GF_GSVC_DEPLOYMENT"`) | `--gf.gsvc.deployment` | `GF_GSVC_DEPLOYMENT` | `gsvc.DefaultDeployment` (`"default"`) | Deployment environment (e.g., `dev`, `staging`, `prod`) |
| `Namespace` | `gsvc.EnvNamespace` (`"GF_GSVC_NAMESPACE"`) | `--gf.gsvc.namespace` | `GF_GSVC_NAMESPACE` | `gsvc.DefaultNamespace` (`"default"`) | Service namespace for isolation within the same environment |
| `Name` | `gsvc.EnvName` (`"GF_GSVC_Name"`) | `--gf.gsvc.name` | `GF_GSVC_NAME` | `""` | Service name |
| `Version` | `gsvc.EnvVersion` (`"GF_GSVC_VERSION"`) | `--gf.gsvc.version` | `GF_GSVC_VERSION` | `gsvc.DefaultVersion` (`"latest"`) | Service version (e.g., `v1.0.0`, `v2.1.0`) |

:::note
Although the `gsvc.EnvName` constant in source code has the literal value `"GF_GSVC_Name"`, `gcmd.GetOptWithEnv` normalizes environment variable lookups to uppercase and CLI flags to lowercase dot notation. Always set `GF_GSVC_NAME` in the OS environment or pass `--gf.gsvc.name` on the command line.
:::

Examples of setting deployment, namespace, and version at startup:

```bash
# Option 1: via environment variables
export GF_GSVC_DEPLOYMENT=prod
export GF_GSVC_NAMESPACE=order
export GF_GSVC_VERSION=v1.2.0
./app

# Option 2: via CLI flags (takes precedence over environment variables)
./app --gf.gsvc.deployment=staging --gf.gsvc.namespace=order --gf.gsvc.version=v1.2.0-rc1
```

### Standard Metadata Constants (`gsvc.Metadata`)

`gsvc` defines 3 standard metadata key constants used across `ghttp`, `grpcx`, and `gsel` (load balancing):

| Constant | Key | Value Type | Description |
| --- | --- | --- | --- |
| `gsvc.MDProtocol` | `"protocol"` | `string` | Communication protocol such as `"http"`, `"https"`, `"grpc"`, or `"tcp"` (defaults to `gsvc.DefaultProtocol` = `"http"`) |
| `gsvc.MDInsecure` | `"insecure"` | `bool` | Marks plaintext (non-TLS) transport; automatically set to `true` by `ghttp.Server` when HTTPS is disabled |
| `gsvc.MDWeight` | `"weight"` | `int` | Instance weight consumed by the weighted selector `gsel.NewBuilderWeight()` in [Service Load Balancing](https://goframe.org/en/docs/micro-service/load-balance) |

Example of manually constructing and registering a `gsvc.LocalService` with metadata:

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

	// Search service instances filtered by metadata.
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
