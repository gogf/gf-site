---
title: "Service Configuration"
url: "https://goframe.org/en/docs/micro-service/config-service"
markdown_url: "https://goframe.org/en/docs/micro-service/config-service.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Microservices"
category: "Microservices"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to microservice configuration management in GoFrame using gcfg and all five official community config center adapters (Polaris, Nacos, Apollo, Kubernetes ConfigMap, and Consul). Covers top-level boot package initialization, Config fields including nacos.OnConfigChange, Apollo comma-separated multi-namespace reading and watching, kubecm in-pod and kubeconfig modes, native multi-format parsing via gjson.LoadContent, unified WatcherAdapter and GetAdapterCtx metadata APIs, and an end-to-end Polaris walkthrough."
keywords: ["GoFrame", "GoFrame Framework", "configuration management", "microservices", "Polaris", "Apollo", "Nacos", "Consul", "Kubernetes", "ConfigMap", "kubecm", "config center", "dynamic configuration", "WatcherAdapter", "GetAdapterCtx", "OnConfigChange", "hot reload"]
---

# Service Configuration

## Introduction

The `GoFrame` framework provides a decoupled, interface-oriented configuration management component (`gcfg`) that integrates smoothly with third-party configuration centers. By default, `gcfg` uses local filesystem files, while the official community repository provides five remote configuration center and container orchestration adapters at [https://github.com/gogf/gf/tree/master/contrib/config](https://github.com/gogf/gf/tree/master/contrib/config): `Polaris`, `Nacos`, `Apollo`, `Consul`, and `Kubernetes ConfigMap` (`kubecm`).

:::tip Complete Adapter Reference
This page covers microservice integration conventions, key configuration differences across all five adapters, dynamic configuration watching, and an end-to-end `Polaris` walkthrough. For full field-by-field reference tables and hot-reload integration with the generic `gcfg.Loader[T]`, see [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib).
:::

## Common Components

| Component | Go Module Path | Documentation | Key Capabilities & Use Cases |
| --- | --- | --- | --- |
| `file` | Built-in (`gcfg`) | [Configuration - File](https://goframe.org/en/docs/core/gcfg-file) | Default implementation backed by local files |
| `polaris` | `github.com/gogf/gf/contrib/config/polaris/v2` | [contrib/config/polaris](https://github.com/gogf/gf/tree/master/contrib/config/polaris) | Tencent Polaris config center with multi-format parsing and channel watch |
| `nacos` | `github.com/gogf/gf/contrib/config/nacos/v2` | [contrib/config/nacos](https://github.com/gogf/gf/tree/master/contrib/config/nacos) | Alibaba Nacos config center with `OnConfigChange` callback and multi-format parsing |
| `apollo` | `github.com/gogf/gf/contrib/config/apollo/v2` | [contrib/config/apollo](https://github.com/gogf/gf/tree/master/contrib/config/apollo) | Apollo config center with comma-separated multi-namespace merging and watching |
| `kubecm` | `github.com/gogf/gf/contrib/config/kubecm/v2` | [contrib/config/kubecm](https://github.com/gogf/gf/tree/master/contrib/config/kubecm) | Kubernetes `ConfigMap`, supporting both in-pod zero-config and external `kubeconfig` |
| `consul` | `github.com/gogf/gf/contrib/config/consul/v2` | [contrib/config/consul](https://github.com/gogf/gf/tree/master/contrib/config/consul) | HashiCorp Consul KV with asynchronous `watch.Plan` watching |

For more components, refer to [https://github.com/gogf/gf/tree/master/contrib/config](https://github.com/gogf/gf/tree/master/contrib/config).

:::info Native Multi-Format Configuration Parsing
The `polaris`, `nacos`, `consul`, and `kubecm` adapters all parse remote content through `gjson.LoadContent`, giving you **out-of-the-box support for `YAML`, `TOML`, `JSON`, `INI`, `Properties`, `XML`, and other formats** automatically without declaring a format type. The `apollo` adapter reads key-value entries across namespaces via `agollo` into `*gjson.Json` for unified `g.Cfg()` access.
:::

## Component Activation and Top-Level `boot` Initialization

Configuration center adapters are activated via package initialization. Because configuration is a foundational layer read during initialization by database, logging, registry, and other components, you should place the adapter setup in a dedicated package (such as `boot`) and blank-import it at the **very top** of `main.go` so the default configuration adapter is replaced before any other component initializes.

Using `Polaris` as an example (documentation: [https://github.com/gogf/gf/tree/master/contrib/config/polaris](https://github.com/gogf/gf/tree/master/contrib/config/polaris)):

`boot/boot.go`

```go
package boot

import (
	"github.com/gogf/gf/contrib/config/polaris/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func init() {
	var (
		ctx       = gctx.GetInitCtx()
		namespace = "default"
		fileGroup = "TestGroup"
		fileName  = "config.yaml"
		path      = "manifest/config/polaris.yaml"
		logDir    = "/tmp/polaris/log"
	)
	// Create a Polaris client that implements gcfg.Adapter and gcfg.WatcherAdapter.
	adapter, err := polaris.New(ctx, polaris.Config{
		Namespace: namespace,
		FileGroup: fileGroup,
		FileName:  fileName,
		Path:      path,
		LogDir:    logDir,
		Watch:     true,
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	// Replace the adapter of the default configuration instance.
	g.Cfg().SetAdapter(adapter)
}
```

`polaris.Config` fields:

| Field | Type | Required | Default / Description |
| --- | --- | --- | --- |
| `Namespace` | `string` | Yes (`v:"required"`) | Target namespace in `Polaris` (e.g., `"default"`). |
| `FileGroup` | `string` | Yes (`v:"required"`) | Configuration file group in `Polaris`. |
| `FileName` | `string` | Yes (`v:"required"`) | Configuration file name to read from `Polaris` (e.g., `"config.yaml"`). |
| `Path` | `string` | Yes (`v:"required"`) | Local `Polaris` client configuration file path (server addresses, local cache dir, etc.). |
| `LogDir` | `string` | No | Log directory for the `Polaris` SDK; defaults to `"/tmp/polaris/log"` when empty. |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to watch remote updates, refresh local cache, and notify `WatcherAdapter`. |

Example `manifest/config/polaris.yaml`:

```yaml
global:
  serverConnector:
    addresses:
      - 127.0.0.1:8091
config:
  configConnector:
    addresses:
      - 127.0.0.1:8093
consumer:
  localCache:
    persistDir: "/tmp/polaris/backup"
```

Next, import the `boot` package at the top of `main.go` before all other packages:

```go
package main

import (
	// Keep at the very top so the default configuration adapter is replaced first.
	_ "main/boot"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var ctx = gctx.GetInitCtx()

	// Check availability.
	g.Dump(g.Cfg().Available(ctx))

	// Retrieve all key-value configurations.
	g.Dump(g.Cfg().Data(ctx))

	// Retrieve a specific value by key.
	g.Dump(g.Cfg().MustGet(ctx, "server.address"))
}
```

Note the top-level blank import statement:

```go
_ "main/boot"
```

## Other Official Config Center Adapters

The remaining four official adapters follow the same top-level `boot` package pattern (`g.Cfg().SetAdapter(adapter)`), and each `New(ctx, config)` automatically validates `v:"required"` fields.

### 1. `Nacos`

Module path: `github.com/gogf/gf/contrib/config/nacos/v2`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `ServerConfigs` | `[]constant.ServerConfig` | Yes | Nacos server node list |
| `ClientConfig` | `constant.ClientConfig` | Yes | Nacos client settings (namespace, cache/log dirs, credentials, etc.) |
| `ConfigParam` | `vo.ConfigParam` | Yes | Target config selector (`DataId`, `Group`, etc.) |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to invoke `ListenConfig` for remote updates |
| `OnConfigChange` | `func(namespace, group, dataId, data string)` | No | Custom callback invoked asynchronously in a separate goroutine whenever `Watch: true` and the config changes |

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
			g.Log().Infof(ctx, "nacos config updated: ns=%s group=%s dataId=%s", namespace, group, dataId)
		},
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

### 2. `Apollo`

Module path: `github.com/gogf/gf/contrib/config/apollo/v2`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `AppID` | `string` | Yes | Apollo application ID |
| `IP` | `string` | Yes | Apollo Config Service URL (e.g., `http://localhost:8080`) |
| `Cluster` | `string` | Yes | Apollo cluster name (e.g., `default`) |
| `NamespaceName` | `string` | No | Namespace name, defaulting to `"application"`. Supports comma-separated multiple namespaces (e.g., `"application,common.yaml"`), merging reads and watching changes across all listed namespaces |
| `IsBackupConfig` | `bool` | No | Whether to back up remote configs locally |
| `BackupConfigPath` | `string` | No | Local backup file path |
| `Secret` | `string` | No | Apollo access secret |
| `SyncServerTimeout` | `int` | No | Sync server timeout |
| `MustStart` | `bool` | No | Whether startup must fail if initial fetch fails |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to register change listeners and refresh cached config |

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
		NamespaceName: "application,common.yaml", // Comma-separated multi-namespace reading & watching
		Watch:         true,
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

### 3. `Kubernetes ConfigMap` (`kubecm`)

Module path: `github.com/gogf/gf/contrib/config/kubecm/v2`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `ConfigMap` | `string` | Yes | `ConfigMap` resource name |
| `DataItem` | `string` | Yes | Key inside `ConfigMap.data` (e.g., `"config.yaml"`) |
| `Namespace` | `string` | No | Target namespace; auto-detected via `kubecm.Namespace()` inside a Pod when empty |
| `RestConfig` | `*rest.Config` | No | Custom `rest.Config`; defaults to `kubecm.NewDefaultKubeConfig(ctx)` when both `KubeClient` and `RestConfig` are nil |
| `KubeClient` | `*kubernetes.Clientset` | No | Custom Kubernetes clientset; out-of-cluster apps can build one with `kubecm.NewKubeClientFromPath` |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to watch `watch.Modified` events on the `ConfigMap` |

`kubecm` supports both **in-pod zero-config** and **out-of-cluster `kubeconfig`** initialization (you can also call `kubecm.NewKubeConfigFromPath(ctx, path)` to obtain and customize a `*rest.Config` before passing `RestConfig`):

```go
package boot

import (
	"github.com/gogf/gf/contrib/config/kubecm/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func init() {
	ctx := gctx.GetInitCtx()

	// Mode 1: Running inside a Kubernetes Pod (auto-detects Namespace and in-cluster client)
	adapter, err := kubecm.New(ctx, kubecm.Config{
		ConfigMap: "app-configmap",
		DataItem:  "config.yaml",
		Watch:     true,
	})

	// Mode 2: Running outside the cluster for local dev/debugging using kubeconfig
	// kubeClient, err := kubecm.NewKubeClientFromPath(ctx, "/Users/demo/.kube/config")
	// if err != nil {
	// 	g.Log().Fatalf(ctx, `%+v`, err)
	// }
	// adapter, err := kubecm.New(ctx, kubecm.Config{
	// 	ConfigMap:  "app-configmap",
	// 	DataItem:   "config.yaml",
	// 	Namespace:  "default",
	// 	KubeClient: kubeClient,
	// 	Watch:      true,
	// })

	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

### 4. `Consul`

Module path: `github.com/gogf/gf/contrib/config/consul/v2`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `ConsulConfig` | `api.Config` | Yes | `github.com/hashicorp/consul/api` client configuration (`Address`, `Scheme`, `Datacenter`, `Token`, etc.) |
| `Path` | `string` | Yes | Key path in Consul KV store (e.g., `"server/config.yaml"`) |
| `Watch` | `bool` | No | Defaults to `false`; set `true` to run an asynchronous `watch.Parse` plan |
| `Logger` | `glog.ILogger` | No | Custom logger (defaults to `glog.New()`) for async watch error reporting |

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
	consulCfg.Datacenter = "dc1"
	consulCfg.Token = "your-consul-token"

	adapter, err := consul.New(ctx, consul.Config{
		ConsulConfig: *consulCfg,
		Path:         "server/config.yaml",
		Watch:        true,
		Logger:       g.Log(),
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Cfg().SetAdapter(adapter)
}
```

## Dynamic Configuration Watching (`WatcherAdapter` and `GetAdapterCtx`)

All five official remote configuration adapters (`polaris`, `nacos`, `apollo`, `kubecm`, `consul`) implement `gcfg.WatcherAdapter`, providing a unified API for managing watchers:

- `AddWatcher(name string, fn gcfg.WatcherFunc)`: registers a watcher callback;
- `RemoveWatcher(name string)`: removes a watcher by name;
- `GetWatcherNames() []string`: lists all registered watcher names;
- `IsWatching(name string) bool`: checks whether a watcher with the given name is registered.

:::warning `Watch: true` Is Mandatory
`Config.Watch` defaults to `false` on all five adapters. If you do not explicitly set `Watch: true`, remote updates will not trigger `WatcherAdapter` callbacks (or `gcfg.Loader[T]` hot reloads). For `polaris` and `kubecm`, the background watch goroutine starts lazily on the first `Get` or `Data` call.
:::

When a remote update triggers a `WatcherFunc`, each adapter injects change metadata into `ctx`, readable via that package's `GetAdapterCtx(ctx)`:

| Adapter | Extractor Function | Available Metadata Methods | `GetContent()` Type |
| --- | --- | --- | --- |
| `apollo` | `apollo.GetAdapterCtx(ctx)` | `GetOperation()`, `GetNamespace()`, `GetAppId()`, `GetCluster()`, `GetContent()` | `*gjson.Json` |
| `consul` | `consul.GetAdapterCtx(ctx)` | `GetOperation()`, `GetPath()`, `GetContent()` | `*gjson.Json` |
| `kubecm` | `kubecm.GetAdapterCtx(ctx)` | `GetOperation()`, `GetNamespace()`, `GetConfigMap()`, `GetDataItem()`, `GetContent()` | `*gjson.Json` |
| `nacos` | `nacos.GetAdapterCtx(ctx)` | `GetOperation()`, `GetNamespace()`, `GetGroup()`, `GetDataId()`, `GetContent()` | `string` |
| `polaris` | `polaris.GetAdapterCtx(ctx)` | `GetOperation()`, `GetNamespace()`, `GetFileGroup()`, `GetFileName()`, `GetContent()` | `string` |

Example watcher using `polaris`:

```go
if watcher, ok := g.Cfg().GetAdapter().(gcfg.WatcherAdapter); ok {
	watcher.AddWatcher("polaris-reload", func(cbCtx context.Context) {
		pCtx := polaris.GetAdapterCtx(cbCtx)
		g.Log().Infof(
			cbCtx,
			"config changed: op=%s ns=%s group=%s file=%s",
			pCtx.GetOperation(),
			pCtx.GetNamespace(),
			pCtx.GetFileGroup(),
			pCtx.GetFileName(),
		)
	})
}
```

For full watcher details, context keys, and generic typed hot-reloading, see [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher) and [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader).

## End-to-End `Polaris` Walkthrough

Complete runnable example: [https://github.com/gogf/examples/tree/main/config/polaris](https://github.com/gogf/examples/tree/main/config/polaris)

### Run `Polaris`

```bash
docker run -d --name polaris -p 8080:8080 -p 8090:8090 -p 8091:8091 -p 8093:8093 loads/polaris-server-standalone:1.11.2
```

### Run the Example

```bash
$ go run main.go
true
{}
"failed to update local value: config file is empty"
panic: failed to update local value: config file is empty

goroutine 1 [running]:
github.com/gogf/gf/v2/os/gcfg.(*Config).MustGet(...)
        .../os/gcfg/gcfg.go:167
main.main()
        .../config/polaris/main.go:20
```

As shown above, `MustGet` fails because the specified namespace, file group, and config file have not yet been created in `Polaris`. Because `MustGet` panics on error, it terminates immediately when configuration loading fails.

Next, add test configuration data in the `Polaris` console and run again.

### Add Test Data

Log in to [http://127.0.0.1:8080/#/login](http://127.0.0.1:8080/#/login) (default username `polaris`, password `polaris`):

![](https://goframe.org/markdown/b6aa368b0594187558a778aa54a428a2.png)

![](https://goframe.org/markdown/acaecb43af69ec5f149e1fbe8f74dc4b.png)

### Run the Example Again

```bash
$ go run main.go
true
{
    "server": {
        "openapiPath": "/api.json",
        "swaggerPath": "/swagger",
        "address":     ":8199",
    },
}
<nil>
":8199"
```

The configuration data from `Polaris` is now retrieved properly.

## Related Documentation

- [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib)
- [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher)
- [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader)
- [Service Registry and Discovery](https://goframe.org/en/docs/micro-service/registry-discovery)
