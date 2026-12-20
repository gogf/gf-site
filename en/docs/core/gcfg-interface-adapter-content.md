---
title: "Configuration - AdapterContent"
url: "https://goframe.org/en/docs/core/gcfg-interface-adapter-content"
markdown_url: "https://goframe.org/en/docs/core/gcfg-interface-adapter-content.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration / 配置管理-接口化设计"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to AdapterContent in GoFrame gcfg, an in-memory configuration adapter supporting YAML, JSON, TOML, XML, INI, and PROPERTIES without external files. Shows how to build a Config object via gcfg.NewAdapterContent and gcfg.NewWithAdapter, and how SetContent dynamically updates configuration while automatically triggering WatcherAdapter callbacks."
keywords: ["GoFrame", "GoFrame framework", "configuration management", "gcfg", "AdapterContent", "NewAdapterContent", "SetContent", "NewWithAdapter", "WatcherAdapter", "AdapterContentCtx", "GetAdapterContentCtx", "configuration content", "in-memory config", "dynamic config", "hot reload", "Golang framework"]
---

# Configuration - AdapterContent

## `AdapterContent`

`AdapterContent` is an in-memory configuration adapter backed by a configuration content string. It implements both `gcfg.Adapter` and `gcfg.WatcherAdapter`, enabling configuration management directly from string content without relying on local configuration files.

It automatically detects and parses multiple formats consistent with `gjson` / `gcfg` (including `YAML`, `JSON`, `TOML`, `XML`, `INI`, and `PROPERTIES`).

```go
// NewAdapterContent creates a content-based adapter with optional initial content.
// If content is omitted, Available(ctx) returns false until SetContent is called with valid content.
func NewAdapterContent(content ...string) (*AdapterContent, error)
```

## Basic Usage Example

For scenarios such as embedded configuration strings, unit tests, database-stored configs, or custom remote loaders where local files are not needed, create an adapter via `gcfg.NewAdapterContent` and wrap it with `gcfg.NewWithAdapter` (or replace the global singleton adapter via `g.Cfg().SetAdapter(adapter)`):

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

const content = `
server:
  address:       ":8888"
  openapiPath:   "/api.json"
  swaggerPath:   "/swagger"
  dumpRouterMap: false

database:
  default:
    link:  "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    debug: true
`

func main() {
	var ctx = gctx.New()
	adapter, err := gcfg.NewAdapterContent(content)
	if err != nil {
		panic(err)
	}
	config := gcfg.NewWithAdapter(adapter)
	fmt.Println(config.MustGet(ctx, "server.address").String())
	fmt.Println(config.MustGet(ctx, "database.default").Map())
}
```

After running, the terminal outputs:

```text
:8888
map[debug:true link:mysql:root:12345678@tcp(127.0.0.1:3306)/test]
```

## Dynamic Updates and Watcher Callbacks (`SetContent`)

`AdapterContent` provides `SetContent` to dynamically update configuration content at runtime:

```go
func (a *AdapterContent) SetContent(content string) error
```

When `SetContent` is called, the adapter parses the new content via `gjson.LoadContent`, atomically updates its internal concurrency-safe cache, and automatically dispatches asynchronous change notifications to all registered `WatcherAdapter` listeners. The callback `ctx` carries `*gcfg.AdapterContentCtx` (with operation `gcfg.OperationSet` and the new raw content string), retrievable via `gcfg.GetAdapterContentCtx(ctx)`.

Because of this, `AdapterContent` also works seamlessly with `gcfg.Loader[T]` for runtime hot reloads:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	adapter, err := gcfg.NewAdapterContent(`{"server": {"address": ":8000"}}`)
	if err != nil {
		panic(err)
	}

	// Register a WatcherAdapter callback to react to SetContent updates
	done := make(chan struct{}, 1)
	adapter.AddWatcher("content-watcher", func(cbCtx context.Context) {
		contentCtx := gcfg.GetAdapterContentCtx(cbCtx)
		fmt.Printf("operation=%s, content=%s\n", contentCtx.GetOperation(), contentCtx.GetContent())
		done <- struct{}{}
	})

	config := gcfg.NewWithAdapter(adapter)
	fmt.Println("before:", config.MustGet(ctx, "server.address").String())

	// Dynamically update configuration content; registered watchers are notified automatically
	if err = adapter.SetContent(`{"server": {"address": ":9000"}}`); err != nil {
		panic(err)
	}
	fmt.Println("after:", config.MustGet(ctx, "server.address").String())

	// Wait for the asynchronous watcher callback to finish
	select {
	case <-done:
	case <-time.After(time.Second):
	}
}
```

After running, the terminal outputs something like:

```text
before: :8000
after: :9000
operation=set, content={"server": {"address": ":9000"}}
```

## Related Documentation

- [Configuration - Interface](https://goframe.org/en/docs/core/gcfg-interface)
- [Configuration - AdapterFile](https://goframe.org/en/docs/core/gcfg-interface-adapter-file)
- [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib)
- [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher)
- [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader)
