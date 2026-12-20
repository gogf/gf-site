---
title: "Configuration - Interface"
url: "https://goframe.org/en/docs/core/gcfg-interface"
markdown_url: "https://goframe.org/en/docs/core/gcfg-interface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration / 配置管理-接口化设计"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed overview of the interface-oriented architecture of GoFrame gcfg, covering the core Adapter interface (Available, Get, Data) and the WatcherAdapter extension interface (AddWatcher, RemoveWatcher, GetWatcherNames, IsWatching). Summarizes built-in adapters and all five official contrib/config adapters (Apollo, Consul, Kubernetes ConfigMap, Nacos, and Polaris) with setup links."
keywords: ["GoFrame", "GoFrame framework", "configuration management", "gcfg", "interface design", "Adapter", "WatcherAdapter", "SetAdapter", "GetAdapter", "NewWithAdapter", "config center", "Apollo", "Consul", "Kubernetes", "ConfigMap", "kubecm", "Nacos", "Polaris", "hot reload"]
---

# Configuration - Interface

The `gcfg` component adopts an interface-oriented design to achieve high flexibility and extensibility. Out of the box, `GoFrame` provides `AdapterFile` (local file system) and `AdapterContent` (in-memory content string). In addition, the official community repository `contrib/config` provides five remote configuration center and container orchestration adapters: `Apollo`, `Consul`, `Kubernetes ConfigMap (kubecm)`, `Nacos`, and `Polaris`. You can also implement `Adapter` (and optionally `WatcherAdapter`) to integrate any custom configuration source.

## Interface Definition

Source code: [https://github.com/gogf/gf/blob/master/os/gcfg/gcfg\_adaper.go](https://github.com/gogf/gf/blob/master/os/gcfg/gcfg_adaper.go)

### Core `Adapter` Interface

```go
// Adapter is the interface for configuration retrieving.
type Adapter interface {
	// Available checks and returns the backend configuration service is available.
	// The optional parameter `resource` specifies certain configuration resource.
	//
	// Note that this function does not return error as it just does simply check for
	// backend configuration service.
	Available(ctx context.Context, resource ...string) (ok bool)

	// Get retrieves and returns value by specified `pattern` in current resource.
	// Pattern like:
	// "x.y.z" for map item.
	// "x.0.y" for slice item.
	Get(ctx context.Context, pattern string) (value any, err error)

	// Data retrieves and returns all configuration data in current resource as map.
	// Note that this function may lead lots of memory usage if configuration data is too large,
	// you can implement this function if necessary.
	Data(ctx context.Context) (data map[string]any, err error)
}
```

### `WatcherAdapter` Extension Interface

To support reactive change notifications and hot reloading, `gcfg` also defines the optional `WatcherAdapter` extension interface (together with the `WatcherFunc` callback type) in the same file:

```go
// WatcherFunc is the callback function type for configuration watchers.
type WatcherFunc = func(context.Context)

// WatcherAdapter is the interface for configuration watcher.
type WatcherAdapter interface {
	// AddWatcher adds a watcher function for specified `pattern` and `resource`.
	AddWatcher(name string, fn WatcherFunc)
	// RemoveWatcher removes the watcher function for specified `pattern` and `resource`.
	RemoveWatcher(name string)
	// GetWatcherNames returns all watcher names.
	GetWatcherNames() []string
	// IsWatching checks and returns whether the specified `pattern` is watching.
	IsWatching(name string) bool
}
```

Adapters implementing `WatcherAdapter` support direct change callbacks (see [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher)) as well as strongly-typed hot-reload binding via `gcfg.Loader[T]` (see [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader)). Both built-in adapters (`AdapterFile`, `AdapterContent`) and all five official `contrib/config` adapters implement `WatcherAdapter`.

## Official Adapters

| Adapter | Source / Go Module Path | Target Scenario | `WatcherAdapter` Support | Documentation |
| --- | --- | --- | --- | --- |
| `AdapterFile` | Built-in (`os/gcfg`) | Local file system and `gres` resource manager (default) | Supported | [Configuration - AdapterFile](https://goframe.org/en/docs/core/gcfg-interface-adapter-file) |
| `AdapterContent` | Built-in (`os/gcfg`) | In-memory configuration strings, embedded configs, unit tests | Supported | [Configuration - AdapterContent](https://goframe.org/en/docs/core/gcfg-interface-adapter-content) |
| `apollo` | `github.com/gogf/gf/contrib/config/apollo/v2` | Apollo Config Center (supports multiple namespaces) | Supported (`Watch: true` required) | [Source](https://github.com/gogf/gf/tree/master/contrib/config/apollo) / [Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib) |
| `consul` | `github.com/gogf/gf/contrib/config/consul/v2` | HashiCorp Consul KV store | Supported (`Watch: true` required) | [Source](https://github.com/gogf/gf/tree/master/contrib/config/consul) / [Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib) |
| `kubecm` | `github.com/gogf/gf/contrib/config/kubecm/v2` | Kubernetes `ConfigMap` (in-cluster & out-of-cluster) | Supported (`Watch: true` required) | [Source](https://github.com/gogf/gf/tree/master/contrib/config/kubecm) / [Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib) |
| `nacos` | `github.com/gogf/gf/contrib/config/nacos/v2` | Alibaba Nacos Config Center | Supported (`Watch: true` required) | [Source](https://github.com/gogf/gf/tree/master/contrib/config/nacos) / [Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib) |
| `polaris` | `github.com/gogf/gf/contrib/config/polaris/v2` | Tencent Polaris Config Center | Supported (`Watch: true` required) | [Source](https://github.com/gogf/gf/tree/master/contrib/config/polaris) / [Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib) |

:::tip Complete Config Center Guide
For installation, top-level `boot` package initialization, full configuration options, `Watch: true` setup, and `GetAdapterCtx` metadata across all five official config center adapters, see [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib). For an end-to-end microservice walkthrough, see [Service Configuration](https://goframe.org/en/docs/micro-service/config-service).
:::

## Setting Interface Implementation

You can replace the adapter on an existing `Config` object using `SetAdapter`, or create a new `Config` object directly with `gcfg.NewWithAdapter`:

```go
// NewWithAdapter creates and returns a Config object with given adapter.
func NewWithAdapter(adapter Adapter) *Config

// SetAdapter sets the adapter of the current Config object.
func (c *Config) SetAdapter(adapter Adapter)
```

## Retrieving Interface Implementation

You can retrieve the active adapter of a `Config` object using `GetAdapter` (commonly type-asserted to `*gcfg.AdapterFile` or `gcfg.WatcherAdapter`):

```go
// GetAdapter returns the adapter of the current Config object.
func (c *Config) GetAdapter() Adapter
```

## Related Documentation

- [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib)
- [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher)
- [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader)
- [Service Configuration](https://goframe.org/en/docs/micro-service/config-service)

## Directory Index

- [Configuration - AdapterFile](https://goframe.org/en/docs/core/gcfg-interface-adapter-file.md): Comprehensive guide to AdapterFile in the GoFrame gcfg component, the default file-based configuration management…
- [Configuration - AdapterContent](https://goframe.org/en/docs/core/gcfg-interface-adapter-content.md): A detailed guide to AdapterContent in GoFrame gcfg, an in-memory configuration adapter supporting YAML, JSON, TOML, XML…
- [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib.md): A comprehensive reference for all five official community config center adapters in GoFrame contrib/config (apollo,…
