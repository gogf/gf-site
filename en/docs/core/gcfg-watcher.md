---
title: "Configuration - Watcher Callback"
url: "https://goframe.org/en/docs/core/gcfg-watcher"
markdown_url: "https://goframe.org/en/docs/core/gcfg-watcher.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2025-12-02"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame gcfg configuration watcher callbacks, covering the complete WatcherAdapter interface (including WatcherFunc and IsWatching), the WatcherRegistry helper, adapter support status and the mandatory Watch: true prerequisite for all five remote config centers, all OperationType and ContextKey constants, and reading change metadata via AdapterFileCtx, AdapterContentCtx, and Apollo/Consul/Kubecm/Nacos/Polaris adapter contexts."
keywords: ["GoFrame", "GoFrame Framework", "Configuration Management", "gcfg", "WatcherAdapter", "WatcherFunc", "WatcherRegistry", "IsWatching", "OperationType", "AdapterFileCtx", "AdapterContentCtx", "GetAdapterCtx", "Configuration Watcher", "Hot Reload", "Apollo", "Consul", "Kubecm", "Nacos", "Polaris"]
---

# Configuration - Watcher Callback

## Introduction

Starting from version `v2.9.5`, the `gcfg` component introduces the `WatcherAdapter` interface (extended in `v2.10.0` with the `WatcherFunc` type alias and the `IsWatching` method) to provide a unified callback mechanism for watching configuration changes across adapters. Whenever local configuration files are written, created, removed, renamed, or have permissions changed, when configuration is updated programmatically, or when a remote configuration center pushes an update, all registered watchers are notified asynchronously.

With this flexible watcher mechanism and rich `context` metadata, applications can dynamically react to configuration changes at runtime without restarting.

## Interface Definition and Core Types

### `WatcherAdapter` and `WatcherFunc`

Source file: [https://github.com/gogf/gf/blob/master/os/gcfg/gcfg\_adaper.go](https://github.com/gogf/gf/blob/master/os/gcfg/gcfg_adaper.go)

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

Method reference:

| Method | Description |
| --- | --- |
| `AddWatcher(name string, fn WatcherFunc)` | Registers a watcher callback under `name` (overwrites any existing callback with the same name) |
| `RemoveWatcher(name string)` | Removes the watcher registered under `name` |
| `GetWatcherNames() []string` | Returns the names of all currently registered watchers |
| `IsWatching(name string) bool` | Reports whether a watcher with the given `name` is currently registered |

### `WatcherRegistry` Helper

Source file: `os/gcfg/gcfg_watcher_registry.go`

`gcfg` provides a concurrency-safe helper type `WatcherRegistry` that is shared by all official adapters. If you are implementing a custom `WatcherAdapter`, you can embed or compose `WatcherRegistry` directly:

```go
// Create a new WatcherRegistry instance
func NewWatcherRegistry() *WatcherRegistry

// Register a watcher callback
func (r *WatcherRegistry) Add(name string, fn WatcherFunc)

// Remove a watcher by name
func (r *WatcherRegistry) Remove(name string)

// Return all registered watcher names
func (r *WatcherRegistry) GetNames() []string

// Check whether a watcher with the specified name is registered
func (r *WatcherRegistry) IsWatching(name string) bool

// Notify all registered watchers: each callback runs in its own goroutine with panic recovery
func (r *WatcherRegistry) Notify(ctx context.Context)
```

## Adapter Support Status

| Adapter Name | Supports Watcher Callback | Prerequisite and Trigger Notes |
| --- | --- | --- |
| `AdapterFile` | Supported | Automatically registers `gfsnotify` watching after a local file is first loaded (`Get`/`Data`); also triggers immediately on `Set`, `Clear`, `SetContent`, `RemoveContent`, and `ClearContent` |
| `AdapterContent` | Supported | Triggers immediately when `SetContent` updates the content |
| `apollo` | Supported | **Must explicitly set `Watch: true` in `apollo.Config`** (registers change listener in `New`) |
| `consul` | Supported | **Must explicitly set `Watch: true` in `consul.Config`** (starts async `watch.Plan` in `New`) |
| `kubecm` | Supported | **Must explicitly set `Watch: true` in `kubecm.Config`** (starts async ConfigMap watch after first `Get`/`Data`) |
| `nacos` | Supported | **Must explicitly set `Watch: true` in `nacos.Config`** (calls `ListenConfig` in `New`) |
| `polaris` | Supported | **Must explicitly set `Watch: true` in `polaris.Config`** (starts change channel listener after first `Get`/`Data`) |

:::warning `Watch: true` Is Required for Remote Config Center Adapters
For all five remote configuration center adapters (`polaris`, `nacos`, `apollo`, `consul`, `kubecm`), `Config.Watch` defaults to `false`. Unless you explicitly set **`Watch: true`** in their `Config` struct, remote change watching is disabled and callbacks registered via `AddWatcher` will **not** be triggered on remote updates.

For complete installation and initialization examples of all five remote adapters, see [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib).
:::

### Main Features

1. **File Monitoring and Recovery**: `AdapterFile` automatically monitors local configuration files via `gfsnotify` (write, create, remove, rename, chmod) and supports automatic watcher re-arming after atomic file replacement or load errors.
2. **Programmatic Triggers**: Calling `Set`, `SetContent`, `Clear`, etc. also triggers registered watcher callbacks.
3. **Concurrency Safe**: `WatcherRegistry` uses a concurrency-safe map so adding, removing, listing, checking, and notifying watchers are all safe for concurrent use.
4. **Goroutine Isolation and Panic Protection**: `Notify` runs every callback in an independent `goroutine` with `recover()` so a panic in one watcher never crashes the application or affects other watchers.

## Context Keys and Operation Type Constants

Source file: `os/gcfg/gcfg_ctx_keys.go`

Watcher callbacks receive a `context.Context` populated with metadata describing the configuration change. Standard keys and operation types defined by `gcfg`:

### Context Key Constants (`gctx.StrKey`)

| Constant | Key Value | Description |
| --- | --- | --- |
| `gcfg.ContextKeyFileName` | `"fileName"` | Configuration file name |
| `gcfg.ContextKeyFilePath` | `"filePath"` | Absolute path of the configuration file |
| `gcfg.ContextKeyFileType` | `"fileType"` | Configuration file extension/type (e.g., `toml`, `yaml`) |
| `gcfg.ContextKeyOperation` | `"operation"` | Change operation type (value of type `gcfg.OperationType`) |
| `gcfg.ContextKeyKey` | `"key"` | Modified configuration key (e.g., `pattern` passed to `AdapterFile.Set`) |
| `gcfg.ContextKeyValue` | `"value"` | Modified configuration value (e.g., `value` passed to `AdapterFile.Set`) |
| `gcfg.ContextKeyContent` | `"content"` | Newly set or updated configuration content |

### Operation Type Constants (`gcfg.OperationType`)

`type OperationType string` defines all 8 standard operation constants:

| Constant | Value | Typical Trigger |
| --- | --- | --- |
| `gcfg.OperationSet` | `"set"` | `AdapterFile.Set`, `AdapterFile.SetContent`, `AdapterContent.SetContent` |
| `gcfg.OperationWrite` | `"write"` | Local config file modified (`gfsnotify` write event) |
| `gcfg.OperationRename` | `"rename"` | Local config file renamed (`gfsnotify` rename event) |
| `gcfg.OperationRemove` | `"remove"` | Local config file deleted (`gfsnotify` remove event) or `AdapterFile.RemoveContent` |
| `gcfg.OperationCreate` | `"create"` | Local config file created or recreated (`gfsnotify` create event / watcher re-arm) |
| `gcfg.OperationChmod` | `"chmod"` | Local config file permissions changed (`gfsnotify` chmod event) |
| `gcfg.OperationClear` | `"clear"` | `AdapterFile.Clear` or `AdapterFile.ClearContent` |
| `gcfg.OperationUpdate` | `"update"` | Remote configuration update (`apollo`, `consul`, `kubecm`, `nacos`, `polaris`) |

## Usage

### 1. Using Watcher with `AdapterFile`

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gcfg"
)

func main() {
	// Create file configuration adapter
	adapter, err := gcfg.NewAdapterFile("config.toml")
	if err != nil {
		panic(err)
	}

	// Register watcher
	adapter.AddWatcher("my-watcher", func(ctx context.Context) {
		fileCtx := gcfg.GetAdapterFileCtx(ctx)

		fmt.Printf("Operation: %s\n", fileCtx.GetOperation())
		fmt.Printf("FileName: %s, FileType: %s, FilePath: %s\n",
			fileCtx.GetFileName(), fileCtx.GetFileType(), fileCtx.GetFilePath())

		switch fileCtx.GetOperation() {
		case gcfg.OperationWrite:
			fmt.Println("Configuration file was modified")
		case gcfg.OperationSet:
			if fileCtx.GetKey() != "" {
				fmt.Printf("Config key %s was set to %v\n", fileCtx.GetKey(), fileCtx.GetValue())
			} else if fileCtx.GetContent() != nil {
				fmt.Printf("Custom config content updated: %s\n", fileCtx.GetContent().String())
			}
		case gcfg.OperationClear:
			fmt.Println("Configuration cache was cleared")
		}
	})

	// Check watching status and list registered watchers
	fmt.Println("IsWatching:", adapter.IsWatching("my-watcher"))
	fmt.Println("Watchers:", adapter.GetWatcherNames())

	// Setting content or keys triggers the watcher callback
	adapter.SetContent(`key = "old-value"`, "config.toml")
	_ = adapter.Set("key", "new-value")

	time.Sleep(100 * time.Millisecond)

	// Remove watcher
	adapter.RemoveWatcher("my-watcher")
}
```

:::tip
For local disk configuration files, `AdapterFile` uses lazy loading: the underlying `gfsnotify` watch is registered when the file is first loaded by `Get` or `Data`. If you want disk file changes to trigger watchers immediately after startup, trigger an initial read (such as `_, _ = config.Data(ctx)`) after registering your watcher.
:::

### 2. Using Watcher with `AdapterContent`

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gcfg"
)

func main() {
	// Create content adapter
	adapter, err := gcfg.NewAdapterContent(`{"key": "value"}`)
	if err != nil {
		panic(err)
	}

	// Add watcher
	adapter.AddWatcher("content-watcher", func(ctx context.Context) {
		contentCtx := gcfg.GetAdapterContentCtx(ctx)
		fmt.Printf("Operation: %s, New Content: %s\n",
			contentCtx.GetOperation(), contentCtx.GetContent())
	})

	// Setting new content triggers the watcher
	if err = adapter.SetContent(`{"key": "new-value"}`); err != nil {
		panic(err)
	}
	time.Sleep(100 * time.Millisecond)
}
```

### 3. Using with a `gcfg.Config` Instance

```go
// Get configuration instance (backed by AdapterFile, AdapterContent, or any config center adapter)
config := g.Cfg()

// Assert that the underlying adapter implements WatcherAdapter
if adapter, ok := config.GetAdapter().(gcfg.WatcherAdapter); ok {
	if !adapter.IsWatching("config-watcher") {
		adapter.AddWatcher("config-watcher", func(ctx context.Context) {
			fmt.Println("Configuration has changed")
		})
	}
}
```

## Adapter Watcher Context Reference

Each adapter wraps change metadata into `context.Context` via its dedicated `*AdapterCtx` helper type. Inside a watcher callback, call the corresponding `GetAdapter*Ctx(ctx)` function to read metadata safely.

### 1. `AdapterFileCtx` (`os/gcfg/gcfg_adapter_file_ctx.go`)

Retrieve via `fileCtx := gcfg.GetAdapterFileCtx(ctx)` (or construct via `gcfg.NewAdapterFileCtx(ctx...)` / `gcfg.NewAdapterFileCtxWithCtx(ctx)`).

| Getter Method | Return Type | Setter Method | Description |
| --- | --- | --- | --- |
| `GetOperation()` | `gcfg.OperationType` | `WithOperation(OperationType)` | Operation type (`write`/`create`/`remove`/`rename`/`chmod`/`set`/`clear`) |
| `GetFileName()` | `string` | `WithFileName(string)` | Configuration file name |
| `GetFilePath()` | `string` | `WithFilePath(string)` | Absolute file path (populated on file events, `Set`, and `Clear`) |
| `GetFileType()` | `string` | `WithFileType(string)` | File extension (populated on file events, `Set`, and `Clear`) |
| `GetKey()` | `string` | `WithKey(string)` | Configuration key (populated on `AdapterFile.Set`) |
| `GetValue()` | `*gvar.Var` | `WithValue(any)` | Configuration value (populated on `AdapterFile.Set`; returns `nil` if unset) |
| `GetContent()` | `*gvar.Var` | `WithContent(any)` | Configuration content (populated on `AdapterFile.SetContent`; returns `nil` if unset) |

### 2. `AdapterContentCtx` (`os/gcfg/gcfg_adapter_content_ctx.go`)

Retrieve via `contentCtx := gcfg.GetAdapterContentCtx(ctx)` (or construct via `gcfg.NewAdapterContentCtx(ctx...)` / `gcfg.NewAdapterContentCtxWithCtx(ctx)`).

| Getter Method | Return Type | Setter Method | Description |
| --- | --- | --- | --- |
| `GetOperation()` | `gcfg.OperationType` | `WithOperation(OperationType)` | Operation type (`gcfg.OperationSet` on `SetContent`) |
| `GetContent()` | `string` | `WithContent(string)` | Newly set configuration content string |

### 3. Remote Config Center Adapter Contexts (All Five Adapters)

All five official community config center adapters expose `<pkg>.GetAdapterCtx(ctx)`, and emit `gcfg.OperationUpdate` when remote configurations change:

| Adapter | Getter Function & Return Type | Adapter-Specific Context Keys (all inherit `gcfg.ContextKeyOperation` and `gcfg.ContextKeyContent`) | Getter Methods & Return Types |
| --- | --- | --- | --- |
| `nacos` | `nacos.GetAdapterCtx(ctx)` -> `*nacos.NacosAdapterCtx` | `nacos.ContextKeyNamespace`, `nacos.ContextKeyGroup`, `nacos.ContextKeyDataId` | `GetOperation() gcfg.OperationType`, `GetNamespace() string`, `GetGroup() string`, `GetDataId() string`, `GetContent() string` |
| `apollo` | `apollo.GetAdapterCtx(ctx)` -> `*apollo.ApolloAdapterCtx` | `apollo.ContextKeyNamespace`, `apollo.ContextKeyAppId`, `apollo.ContextKeyCluster` | `GetOperation() gcfg.OperationType`, `GetNamespace() string`, `GetAppId() string`, `GetCluster() string`, `GetContent() *gjson.Json` |
| `consul` | `consul.GetAdapterCtx(ctx)` -> `*consul.ConsulAdapterCtx` | `consul.ContextKeyPath` | `GetOperation() gcfg.OperationType`, `GetPath() string`, `GetContent() *gjson.Json` |
| `kubecm` | `kubecm.GetAdapterCtx(ctx)` -> `*kubecm.KubecmAdapterCtx` | `kubecm.ContextKeyNamespace`, `kubecm.ContextKeyConfigMap`, `kubecm.ContextKeyDataItem` | `GetOperation() gcfg.OperationType`, `GetNamespace() string`, `GetConfigMap() string`, `GetDataItem() string`, `GetContent() *gjson.Json` |
| `polaris` | `polaris.GetAdapterCtx(ctx)` -> `*polaris.PolarisAdapterCtx` | `polaris.ContextKeyNamespace`, `polaris.ContextKeyFileGroup` (also reuses `gcfg.ContextKeyFileName`) | `GetOperation() gcfg.OperationType`, `GetNamespace() string`, `GetFileGroup() string`, `GetFileName() string`, `GetContent() string` |

:::note
Each `*AdapterCtx` type also provides matching `With*` chainable setters and `NewAdapterCtx(ctx...)` constructors in `contrib/config/<name>/<name>_adapter_ctx.go`.
:::

Callback usage examples for each remote config center (ensure `Watch: true` is configured when creating the adapter):

#### Nacos

```go
if watcher, ok := adapter.(gcfg.WatcherAdapter); ok {
	watcher.AddWatcher("nacos-watcher", func(ctx context.Context) {
		c := nacos.GetAdapterCtx(ctx)
		fmt.Printf("op=%s namespace=%s group=%s dataId=%s content=%s\n",
			c.GetOperation(), c.GetNamespace(), c.GetGroup(), c.GetDataId(), c.GetContent())
	})
}
```

#### Apollo

```go
if watcher, ok := adapter.(gcfg.WatcherAdapter); ok {
	watcher.AddWatcher("apollo-watcher", func(ctx context.Context) {
		c := apollo.GetAdapterCtx(ctx)
		fmt.Printf("op=%s appId=%s cluster=%s namespace=%s content=%s\n",
			c.GetOperation(), c.GetAppId(), c.GetCluster(), c.GetNamespace(), c.GetContent().MustToJsonString())
	})
}
```

#### Consul

```go
if watcher, ok := adapter.(gcfg.WatcherAdapter); ok {
	watcher.AddWatcher("consul-watcher", func(ctx context.Context) {
		c := consul.GetAdapterCtx(ctx)
		fmt.Printf("op=%s path=%s content=%s\n",
			c.GetOperation(), c.GetPath(), c.GetContent().MustToJsonString())
	})
}
```

#### Kubernetes ConfigMap (`kubecm`)

```go
if watcher, ok := adapter.(gcfg.WatcherAdapter); ok {
	watcher.AddWatcher("kubecm-watcher", func(ctx context.Context) {
		c := kubecm.GetAdapterCtx(ctx)
		fmt.Printf("op=%s namespace=%s configMap=%s dataItem=%s content=%s\n",
			c.GetOperation(), c.GetNamespace(), c.GetConfigMap(), c.GetDataItem(), c.GetContent().MustToJsonString())
	})
}
```

#### Polaris

```go
if watcher, ok := adapter.(gcfg.WatcherAdapter); ok {
	watcher.AddWatcher("polaris-watcher", func(ctx context.Context) {
		c := polaris.GetAdapterCtx(ctx)
		fmt.Printf("op=%s namespace=%s fileGroup=%s fileName=%s content=%s\n",
			c.GetOperation(), c.GetNamespace(), c.GetFileGroup(), c.GetFileName(), c.GetContent())
	})
}
```

## Practical Application Scenarios

1. **Dynamic Configuration Updates**: Automatically refresh runtime settings such as rate limits or feature flags when configurations change. For strongly-typed struct binding with automatic reload, see [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader).
2. **Audit Logging**: Record detailed configuration change histories using the operation type, path, namespace, and updated content from `Adapter*Ctx`.
3. **Cross-Component Notifications**: Notify log levels, connection pools, or downstream business modules to reload when configuration updates arrive.
4. **Cache Invalidation**: Clear dependent caches immediately when business rule configurations change to keep state consistent.
