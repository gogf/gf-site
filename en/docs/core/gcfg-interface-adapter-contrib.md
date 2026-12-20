---
title: "Configuration - Config Center Adapters"
url: "https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib"
markdown_url: "https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration / 配置管理-接口化设计"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive reference for all five official community config center adapters in GoFrame contrib/config (apollo, consul, kubecm, nacos, polaris). Covers module installation paths, top-level boot package initialization, required and optional Config struct fields, multi-namespace and in-pod vs. out-of-pod modes, enabling Watch: true for WatcherAdapter and gcfg.Loader[T] hot reloads, and reading change metadata via GetAdapterCtx."
keywords: ["GoFrame", "GoFrame framework", "configuration management", "gcfg", "config center", "Adapter", "WatcherAdapter", "Apollo", "Consul", "Kubernetes", "ConfigMap", "kubecm", "Nacos", "Polaris", "dynamic configuration", "hot reload", "GetAdapterCtx", "Loader"]
---

# Configuration - Config Center Adapters

## Overview

Built on `gcfg`'s interface-oriented architecture (see [Configuration - Interface](https://goframe.org/en/docs/core/gcfg-interface)), the official GoFrame `contrib/config` repository provides five remote configuration center and container orchestration adapters. All five implement both `gcfg.Adapter` and `gcfg.WatcherAdapter`:

| Adapter | Go Module Path | Target Platform | Watch Activation |
| --- | --- | --- | --- |
| `apollo` | `github.com/gogf/gf/contrib/config/apollo/v2` | Apollo Config Center (supports comma-separated multi-namespace merging and watching) | Registers change listener in `New` when `Watch: true` |
| `consul` | `github.com/gogf/gf/contrib/config/consul/v2` | HashiCorp Consul KV Store | Starts async `watch.Plan` in `New` when `Watch: true` |
| `kubecm` | `github.com/gogf/gf/contrib/config/kubecm/v2` | Kubernetes `ConfigMap` (both in-pod zero-config and out-of-pod `kubeconfig`) | Lazily starts async ConfigMap watch on first `Get`/`Data` when `Watch: true` |
| `nacos` | `github.com/gogf/gf/contrib/config/nacos/v2` | Alibaba Nacos (also supports `OnConfigChange` callback) | Calls `ListenConfig` in `New` when `Watch: true` |
| `polaris` | `github.com/gogf/gf/contrib/config/polaris/v2` | Tencent Polaris Config Center | Lazily starts channel watch on first `Get`/`Data` when `Watch: true` |

:::tip Microservice Guide
For an end-to-end microservice configuration walkthrough using Polaris, see also: [Service Configuration](https://goframe.org/en/docs/micro-service/config-service).
:::

## Installation and Top-Level `boot` Initialization Convention

### Installation

Install the adapter module you need via `go get`:

```bash
go get -u github.com/gogf/gf/contrib/config/apollo/v2
go get -u github.com/gogf/gf/contrib/config/consul/v2
go get -u github.com/gogf/gf/contrib/config/kubecm/v2
go get -u github.com/gogf/gf/contrib/config/nacos/v2
go get -u github.com/gogf/gf/contrib/config/polaris/v2
```

### Dedicated `boot` Package Top-Import Pattern

Because `g.Cfg()` is foundational infrastructure—databases, loggers, caches, and registries may read configuration during package initialization—it is strongly recommended to create a dedicated `boot` package (e.g., `internal/boot`) that replaces the default adapter via `g.Cfg().SetAdapter(adapter)` in `init()`, and blank-import it at the **very top** of `main.go`:

```go
package main

import (
	// Place at the very top so the default g.Cfg() adapter is replaced before any other package initializes
	_ "your-project/internal/boot"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.GetInitCtx()
	g.Dump(g.Cfg().Available(ctx))
	g.Dump(g.Cfg().Data(ctx))
	g.Dump(g.Cfg().MustGet(ctx, "server.address"))
}
```

:::info Automatic Config Validation
Every adapter's `New(ctx context.Context, config Config) (gcfg.Adapter, error)` validates `config` via `g.Validator().Data(config).Run(ctx)`. Missing any field tagged `v:"required"` immediately returns a validation error.
:::

## Adapter Configuration Reference

### 1. Apollo Adapter (`contrib/config/apollo`)

#### `apollo.Config` Fields

| Field | Type | Required | Default / Description |
| --- | --- | --- | --- |
| `AppID` | `string` | Yes (`v:"required"`) | Apollo application ID |
| `IP` | `string` | Yes (`v:"required"`) | Apollo Config Service endpoint (e.g., `http://localhost:8080`) |
| `Cluster` | `string` | Yes (`v:"required"`) | Apollo cluster name (e.g., `default`) |
| `NamespaceName` | `string` | No | Namespace name; defaults to `storage.GetDefaultNamespace()` (`application`). Supports comma-separated multiple namespaces (e.g., `"application,common.yaml"`), merged into the local cache and watched together (PR `#4509`) |
| `IsBackupConfig` | `bool` | No | Whether to back up remote configuration locally |
| `BackupConfigPath` | `string` | No | Local backup file path |
| `Secret` | `string` | No | Apollo access secret |
| `SyncServerTimeout` | `int` | No | Timeout for syncing with Apollo server |
| `MustStart` | `bool` | No | Whether startup must fail if initial config load fails |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to register `AddChangeListener`, refresh in-memory cache, and notify `WatcherAdapter` listeners |

#### Initialization Example

```go
package boot

import (
	"github.com/gogf/gf/contrib/config/apollo/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func init() {
	ctx := gctx.GetInitCtx()
	adapter, err := apollo.New(ctx, apollo.Config{
		AppID:         "SampleApp",
		IP:            "http://localhost:8080",
		Cluster:       "default",
		NamespaceName: "application,common.yaml", // Comma-separated namespaces are merged and watched together
		Watch:         true,
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

### 2. Consul Adapter (`contrib/config/consul`)

#### `consul.Config` Fields

| Field | Type | Required | Default / Description |
| --- | --- | --- | --- |
| `ConsulConfig` | `api.Config` | Yes (`v:"required"`) | `github.com/hashicorp/consul/api` client configuration (`Address`, `Scheme`, `Datacenter`, `Token`, `Transport`, etc.) |
| `Path` | `string` | Yes (`v:"required"`) | Consul KV key path for the configuration content (e.g., `server/config.yaml`) |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to start an asynchronous Consul `key` watch plan inheriting `Datacenter` and `Token` |
| `Logger` | `glog.ILogger` | No | Custom logger interface; defaults to `glog.New()`, used to log errors during async watch updates |

#### Initialization Example

```go
package boot

import (
	"github.com/hashicorp/consul/api"

	"github.com/gogf/gf/contrib/config/consul/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func init() {
	ctx := gctx.GetInitCtx()
	consulCfg := api.DefaultConfig()
	consulCfg.Address = "127.0.0.1:8500"
	consulCfg.Scheme = "http"
	consulCfg.Datacenter = "dc1"
	consulCfg.Token = "your-consul-token"

	adapter, err := consul.New(ctx, consul.Config{
		ConsulConfig: *consulCfg,
		Path:         "server/config.yaml",
		Watch:        true,
		Logger:       g.Log(), // Optional custom logger
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

### 3. Kubernetes ConfigMap Adapter (`contrib/config/kubecm`)

#### `kubecm.Config` Fields

| Field | Type | Required | Default / Description |
| --- | --- | --- | --- |
| `ConfigMap` | `string` | Yes (`v:"required"`) | Kubernetes `ConfigMap` resource name |
| `DataItem` | `string` | Yes (`v:"required"`) | Key name under `ConfigMap.data` (e.g., `config.yaml`) |
| `Namespace` | `string` | No | Namespace of the `ConfigMap`; defaults to the current pod's namespace read via `kubecm.Namespace()` from `/var/run/secrets/kubernetes.io/serviceaccount/namespace` |
| `RestConfig` | `*rest.Config` | No | Custom `k8s.io/client-go/rest.Config`; if both `KubeClient` and `RestConfig` are `nil`, calls `kubecm.NewDefaultKubeConfig(ctx)` automatically |
| `KubeClient` | `*kubernetes.Clientset` | No | Custom Kubernetes client; omit (or use `kubecm.NewDefaultKubeClient(ctx)`) in-pod, or construct via `kubecm.NewKubeClientFromPath(ctx, path)` out-of-pod |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to watch `watch.Modified` events via `CoreV1().ConfigMaps(ns).Watch(...)` after the first read |

Helper functions provided in `contrib/config/kubecm/kubecm_kube.go`:

- `kubecm.Namespace() string`: reads the current pod's ServiceAccount namespace;
- `kubecm.NewDefaultKubeClient(ctx)` / `kubecm.NewDefaultKubeConfig(ctx)`: for in-cluster execution inside a Kubernetes Pod;
- `kubecm.NewKubeClientFromPath(ctx, kubeConfigFilePath)` / `kubecm.NewKubeConfigFromPath(ctx, kubeConfigFilePath)`: for out-of-cluster development/testing using a local `kubeconfig` file;
- `kubecm.NewKubeClientFromConfig(ctx, restConfig)`: creates a `*kubernetes.Clientset` from a custom `*rest.Config`.

#### Mode 1: Running Inside a Pod (Zero Client/Namespace Config)

```go
package boot

import (
	"github.com/gogf/gf/contrib/config/kubecm/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func init() {
	ctx := gctx.GetInitCtx()
	// Inside a Pod, Namespace and KubeClient are auto-detected if omitted
	// (or explicitly pass a client from kubecm.NewDefaultKubeClient(ctx))
	adapter, err := kubecm.New(ctx, kubecm.Config{
		ConfigMap: "app-configmap",
		DataItem:  "config.yaml",
		Watch:     true,
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

#### Mode 2: Running Outside a Cluster (Local Dev/Testing via `kubeconfig`)

```go
package boot

import (
	"github.com/gogf/gf/contrib/config/kubecm/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func init() {
	ctx := gctx.GetInitCtx()
	kubeClient, err := kubecm.NewKubeClientFromPath(ctx, "/Users/demo/.kube/config")
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	adapter, err := kubecm.New(ctx, kubecm.Config{
		ConfigMap:  "app-configmap",
		DataItem:   "config.yaml",
		Namespace:  "default",
		KubeClient: kubeClient,
		Watch:      true,
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

### 4. Nacos Adapter (`contrib/config/nacos`)

#### `nacos.Config` Fields

| Field | Type | Required | Default / Description |
| --- | --- | --- | --- |
| `ServerConfigs` | `[]constant.ServerConfig` | Yes (`v:"required"`) | Nacos server node list (from `github.com/nacos-group/nacos-sdk-go/v2/common/constant`) |
| `ClientConfig` | `constant.ClientConfig` | Yes (`v:"required"`) | Nacos client configuration (`NamespaceId`, `CacheDir`, `LogDir`, `Username`, `Password`, etc.) |
| `ConfigParam` | `vo.ConfigParam` | Yes (`v:"required"`) | Target config identifier (`DataId`, `Group`, etc., from `nacos-sdk-go/v2/vo`) |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to call `ListenConfig` and refresh local cache on remote changes |
| `OnConfigChange` | `func(namespace, group, dataId, data string)` | No | Optional custom callback invoked asynchronously in a goroutine when `Watch: true` and the config changes |

#### Initialization Example

```go
package boot

import (
	"github.com/nacos-group/nacos-sdk-go/v2/common/constant"
	"github.com/nacos-group/nacos-sdk-go/v2/vo"

	"github.com/gogf/gf/contrib/config/nacos/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func init() {
	ctx := gctx.GetInitCtx()
	adapter, err := nacos.New(ctx, nacos.Config{
		ServerConfigs: []constant.ServerConfig{
			{IpAddr: "127.0.0.1", Port: 8848},
		},
		ClientConfig: constant.ClientConfig{
			NamespaceId: "public",
			CacheDir:    "/tmp/nacos/cache",
			LogDir:      "/tmp/nacos/log",
		},
		ConfigParam: vo.ConfigParam{
			DataId: "config.yaml",
			Group:  "DEFAULT_GROUP",
		},
		Watch: true,
		OnConfigChange: func(namespace, group, dataId, data string) {
			g.Log().Infof(ctx, "nacos config changed: ns=%s group=%s dataId=%s", namespace, group, dataId)
		},
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

### 5. Polaris Adapter (`contrib/config/polaris`)

#### `polaris.Config` Fields

| Field | Type | Required | Default / Description |
| --- | --- | --- | --- |
| `Namespace` | `string` | Yes (`v:"required"`) | Polaris namespace (e.g., `default`) |
| `FileGroup` | `string` | Yes (`v:"required"`) | Polaris configuration file group |
| `FileName` | `string` | Yes (`v:"required"`) | Polaris configuration file name (e.g., `config.yaml`) |
| `Path` | `string` | Yes (`v:"required"`) | Path to local Polaris client config file (e.g., `manifest/config/polaris.yaml`) |
| `LogDir` | `string` | No | Polaris SDK log directory; defaults to `"/tmp/polaris/log"` when empty |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to watch changes via `AddChangeListenerWithChannel()` after the first read |

#### Initialization Example

```go
package boot

import (
	"github.com/gogf/gf/contrib/config/polaris/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func init() {
	ctx := gctx.GetInitCtx()
	adapter, err := polaris.New(ctx, polaris.Config{
		Namespace: "default",
		FileGroup: "goframe",
		FileName:  "config.yaml",
		Path:      "manifest/config/polaris.yaml",
		LogDir:    "/tmp/polaris/log", // Defaults to /tmp/polaris/log if empty
		Watch:     true,
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

## Dynamic Watching, Hot Reload, and `AdapterCtx` Metadata

### Explicitly Enabling `Watch: true` Is Required

:::warning Important
Although all five official config center adapters implement `gcfg.WatcherAdapter`, their `Config.Watch` option defaults to **`false`**.

If `Watch: true` is NOT set:
- The adapter does not subscribe to remote push/watch notifications;
- Callbacks registered via `WatcherAdapter.AddWatcher(...)` will **not** fire on remote updates;
- `gcfg.Loader[T]` (`Watch` / `MustLoadAndWatch`) will **not** receive remote hot-reload events.

Note also that `kubecm` and `polaris` lazily start their watch goroutine on the first `Get` or `Data` call (when using `gcfg.Loader[T].MustLoadAndWatch`, `MustLoad` runs first and activates watching immediately).
:::

### Adapter Change Context (`GetAdapterCtx(ctx)`) Reference

Whenever a remote configuration update notifies `WatcherFunc` (`func(ctx context.Context)`), each adapter attaches event metadata to `ctx` (with operation `gcfg.OperationUpdate`). Retrieve the strongly-typed context wrapper via each package's `GetAdapterCtx(ctx)`:

| Adapter | Helper & Return Type | Available Getter Methods |
| --- | --- | --- |
| `apollo` | `apollo.GetAdapterCtx(ctx)` -> `*apollo.ApolloAdapterCtx` | `GetOperation() gcfg.OperationType`, `GetNamespace() string`, `GetAppId() string`, `GetCluster() string`, `GetContent() *gjson.Json` |
| `consul` | `consul.GetAdapterCtx(ctx)` -> `*consul.ConsulAdapterCtx` | `GetOperation() gcfg.OperationType`, `GetPath() string`, `GetContent() *gjson.Json` |
| `kubecm` | `kubecm.GetAdapterCtx(ctx)` -> `*kubecm.KubecmAdapterCtx` | `GetOperation() gcfg.OperationType`, `GetNamespace() string`, `GetConfigMap() string`, `GetDataItem() string`, `GetContent() *gjson.Json` |
| `nacos` | `nacos.GetAdapterCtx(ctx)` -> `*nacos.NacosAdapterCtx` | `GetOperation() gcfg.OperationType`, `GetNamespace() string`, `GetGroup() string`, `GetDataId() string`, `GetContent() string` |
| `polaris` | `polaris.GetAdapterCtx(ctx)` -> `*polaris.PolarisAdapterCtx` | `GetOperation() gcfg.OperationType`, `GetNamespace() string`, `GetFileGroup() string`, `GetFileName() string`, `GetContent() string` |

:::note `GetContent()` Return Type Difference
Note that `GetContent()` returns a parsed `*gjson.Json` for `apollo`, `consul`, and `kubecm`, whereas it returns the raw configuration `string` for `nacos` and `polaris`.
:::

### Hot Reload Example with `WatcherAdapter` and `gcfg.Loader[T]`

The example below shows how to combine a `Watch: true` remote adapter with both `WatcherAdapter` (`GetAdapterCtx`) and the generic `gcfg.Loader[T]` hot-reload manager:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/contrib/config/nacos/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

type AppConfig struct {
	FeatureFlag bool   `json:"featureFlag"`
	RateLimit   int    `json:"rateLimit"`
	WelcomeText string `json:"welcomeText"`
}

func main() {
	ctx := gctx.GetInitCtx()

	// Assuming the nacos adapter was initialized in boot with Watch: true
	// 1. Register a WatcherAdapter callback and inspect change metadata via nacos.GetAdapterCtx(ctx)
	if watcher, ok := g.Cfg().GetAdapter().(gcfg.WatcherAdapter); ok {
		watcher.AddWatcher("audit-watcher", func(cbCtx context.Context) {
			nacosCtx := nacos.GetAdapterCtx(cbCtx)
			fmt.Printf(
				"op=%s ns=%s group=%s dataId=%s len=%d\n",
				nacosCtx.GetOperation(),
				nacosCtx.GetNamespace(),
				nacosCtx.GetGroup(),
				nacosCtx.GetDataId(),
				len(nacosCtx.GetContent()),
			)
		})
	}

	// 2. Bind the "app" section to a strongly-typed struct using gcfg.Loader[T]
	loader := gcfg.NewLoader[AppConfig](g.Cfg(), "app").
		OnChange(func(updated AppConfig) error {
			fmt.Printf("AppConfig reloaded: %+v\n", updated)
			return nil
		})
	loader.MustLoadAndWatch(ctx, "app-config-loader")

	// Concurrency-safe read of the latest config snapshot
	current := loader.Get()
	fmt.Printf("current config: %+v\n", current)
}
```

## Related Documentation

- [Configuration - Interface](https://goframe.org/en/docs/core/gcfg-interface)
- [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher)
- [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader)
- [Service Configuration](https://goframe.org/en/docs/micro-service/config-service)
