---
title: "Server Plugin Development"
url: "https://goframe.org/en/docs/web/senior-plugin"
markdown_url: "https://goframe.org/en/docs/web/senior-plugin.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Advanced Features"
published: "2026-12-18"
updated: "2026-12-18"
description: "An in-depth guide to GoFrame's native HTTP Server plugin mechanism in net/ghttp. Explains the ghttp.Plugin interface (Name, Author, Version, Description, Install, Remove) and Server.Plugin registration, details exact Install timing during Server.Start before final route binding and Remove cleanup lifecycle across Server.Shutdown and ghttp.Wait (enhanced in v2.9.0) with idempotency best practices, and provides a complete runnable plugin example."
keywords: ["GoFrame", "GoFrame Framework", "ghttp", "Server Plugin", "Plugin", "ghttp.Plugin", "Server.Plugin", "Install", "Remove", "Server.Start", "Server.Shutdown", "ghttp.Wait", "Lifecycle", "Extensible Architecture", "Route Extension", "Middleware Packaging"]
---

# Server Plugin Development

## Introduction

When building medium-to-large web services or shared platform modules (such as health-check probes, audit suites, metrics endpoints, admin panels, or authentication modules), a reusable capability often needs more than a single middleware—it requires **registering routes, global middlewares, hooks, custom status handlers, and managing background goroutines or external connections across startup and graceful shutdown**.

`GoFrame`'s `net/ghttp` package natively supports server plugins via the `ghttp.Plugin` interface and `s.Plugin(...)` registration method, letting you package these capabilities into self-contained, reusable modules wired directly into `Server`'s startup and shutdown lifecycle.

## Interface Definition & Registration

### `ghttp.Plugin` Interface

```go
type Plugin interface {
	Name() string            // Returns the name of the plugin
	Author() string          // Returns the author of the plugin
	Version() string         // Returns the version of the plugin, e.g., "v1.0.0"
	Description() string     // Returns a short description of the plugin
	Install(s *Server) error // Installs the plugin BEFORE the server starts listening
	Remove() error           // Removes the plugin and cleans up resources on shutdown
}
```

Method reference:

| Method | Description |
| --- | --- |
| `Name() string` | Unique plugin name, also logged during shutdown (`remove plugin: <Name>`) |
| `Author() string` | Plugin author or maintaining team |
| `Version() string` | Semantic version string (e.g., `"v1.0.0"`) |
| `Description() string` | Brief summary of what the plugin provides |
| `Install(s *Server) error` | Installation entry point receiving `*ghttp.Server`, where you can register routes, router groups, middlewares, hooks, status handlers, and start background workers |
| `Remove() error` | Cleanup hook invoked on shutdown to stop goroutines, flush buffers, close file handles, or disconnect external clients |

### Registering Plugins

```go
// Register one or more plugins on the server (installed and removed in registration order)
func (s *Server) Plugin(plugin ...Plugin)
```

Call `s.Plugin(...)` **before** `s.Start()` or `s.Run()`. You can pass multiple plugins in one call or invoke `s.Plugin(...)` multiple times.

## Lifecycle & Execution Timing

Understanding exactly when `Install` and `Remove` run inside `ghttp.Server` is key to writing reliable plugins.

```mermaid
flowchart TD
    A["s.Plugin(p1, p2)"] --> B["s.Start() / s.Run()"]
    B --> C["Initialize Swagger/OpenAPI, 1st handlePreBindItems, Session, PProf"]
    C --> D["Run p.Install(s) in registration order"]
    D --> E{"Install returned error?"}
    E -- "Yes" --> F["Logger.Fatalf terminates process"]
    E -- "No" --> G["2nd handlePreBindItems (finalizes group routes added by plugins)"]
    G --> H["Validate non-empty routes & start listening"]
    H --> I["Shutdown signal / s.Shutdown()"]
    I --> J["Run p.Remove() in registration order"]
    J --> K["Deregister service & shut down underlying HTTP servers"]
```

### 1. Installation Phase: `Install(s *Server) error`

Inside `s.Start()`, execution proceeds in this order:

1. `Swagger`/`OpenAPI` routes, the first pass of `s.handlePreBindItems(ctx)`, process initialization, `SessionManager`, `PProf`, and default `Handler` setup complete first;
2. **Next, `p.Install(s)` is called sequentially for every registered plugin**;
   - If any plugin returns a non-`nil` error, `s.Start()` calls `s.Logger().Fatalf(ctx, "%+v", err)` and terminates startup;
3. **Immediately afterward, `s.Start()` executes a second pass of `s.handlePreBindItems(ctx)`**;
   - This guarantees that any lazy-bound router groups registered inside `Install(s)` via `s.Group(...)` or `s.Domain(...).Group(...)` are finalized cleanly before the server opens its listening socket;
4. Finally, the server verifies that routes or static serving are configured and starts listening.

Consequently, `Install(s)` can safely use any `*ghttp.Server` registration API:
- `s.Group(...)` / `s.Domain(...).Group(...)` (group and strict routes)
- `s.BindHandler(...)` / `s.BindObject(...)`
- `s.Use(...)` / `s.BindMiddleware(...)`
- `s.BindHookHandler(...)`
- `s.BindStatusHandler(...)`

### 2. Cleanup Phase: `Remove() error`

:::tip
Since **`GoFrame v2.9.0`** (`#4072`), plugin removal (`p.Remove()`) is invoked inside `s.Shutdown()`, and `s.Run()` automatically calls `s.Shutdown()` when exiting on signal—ensuring single-server deployments execute plugin cleanup cleanly without requiring `ghttp.Wait()`.
:::

Cleanup behavior across startup modes:

- **Single-server mode (`s.Run()` or explicit `s.Shutdown()`)**: `s.Shutdown()` iterates `s.plugins` and invokes `p.Remove()` for each plugin (errors are logged via `Logger().Errorf` without blocking subsequent cleanup).
- **Multi-server mode (`s.Start()` + `ghttp.Wait()`)**: When all servers finish shutting down, `ghttp.Wait()` iterates all servers in `serverMapping` and calls `p.Remove()` on each registered plugin.

:::note
**Best practice: keep `Remove()` idempotent.** If an application calls `s.Shutdown()` alongside `ghttp.Wait()`, `Remove()` may be invoked more than once. Guard teardown logic (such as closing channels or connection pools) with `sync.Once` to prevent double-close panics.
:::

## Complete Example: Health-Check & Request Counter Plugin

The following runnable example implements `HealthPlugin`, registering a route group (`/livez`, `/readyz`), a global request-counting middleware, and a background logger goroutine in `Install`, with idempotent shutdown via `sync.Once` in `Remove`:

```go
package main

import (
	"context"
	"sync"
	"sync/atomic"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// HealthPlugin registers health endpoints, a request counter middleware, and a background worker
type HealthPlugin struct {
	prefix       string
	startedAt    time.Time
	requestCount atomic.Int64
	stopChan     chan struct{}
	removeOnce   sync.Once
}

func NewHealthPlugin(prefix string) *HealthPlugin {
	if prefix == "" {
		prefix = "/health"
	}
	return &HealthPlugin{
		prefix:   prefix,
		stopChan: make(chan struct{}),
	}
}

func (p *HealthPlugin) Name() string        { return "health-plugin" }
func (p *HealthPlugin) Author() string      { return "GoFrame Team" }
func (p *HealthPlugin) Version() string     { return "v1.0.0" }
func (p *HealthPlugin) Description() string { return "Provides /livez, /readyz endpoints and request counter." }

func (p *HealthPlugin) Install(s *ghttp.Server) error {
	p.startedAt = time.Now()

	// 1. Register a global middleware to count incoming requests
	s.Use(func(r *ghttp.Request) {
		p.requestCount.Add(1)
		r.Middleware.Next()
	})

	// 2. Dynamically register health probe routes via a router group
	s.Group(p.prefix, func(group *ghttp.RouterGroup) {
		group.GET("/livez", func(r *ghttp.Request) {
			r.Response.WriteJson(g.Map{
				"status": "ok",
				"uptime": time.Since(p.startedAt).String(),
			})
		})
		group.GET("/readyz", func(r *ghttp.Request) {
			r.Response.WriteJson(g.Map{
				"status":        "ready",
				"request_count": p.requestCount.Load(),
			})
		})
	})

	// 3. Start a background worker stopped gracefully in Remove()
	go func() {
		ticker := time.NewTicker(30 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ticker.C:
				s.Logger().Infof(
					context.Background(),
					"[%s] total requests handled: %d",
					p.Name(), p.requestCount.Load(),
				)
			case <-p.stopChan:
				s.Logger().Infof(context.Background(), "[%s] background worker stopped", p.Name())
				return
			}
		}
	}()

	s.Logger().Infof(context.Background(), "installed plugin: %s (%s)", p.Name(), p.Version())
	return nil
}

func (p *HealthPlugin) Remove() error {
	// Use sync.Once to ensure Remove() is safe even if called multiple times
	p.removeOnce.Do(func() {
		close(p.stopChan)
	})
	return nil
}

func main() {
	s := g.Server()

	// Register custom plugin before Start() or Run()
	s.Plugin(NewHealthPlugin("/ops"))

	// Register regular application routes
	s.BindHandler("/hello", func(r *ghttp.Request) {
		r.Response.Write("hello world")
	})

	s.SetPort(8199)
	s.Run()
}
```

Verify the endpoints once the server is running:

```bash
curl http://127.0.0.1:8199/hello
curl http://127.0.0.1:8199/ops/livez
curl http://127.0.0.1:8199/ops/readyz
```

Pressing `Ctrl+C` triggers graceful shutdown, automatically logging plugin removal and cleanly stopping the background goroutine.

## `Plugin` vs. `Middleware`: When to Use Which

| Aspect | `Middleware` | `Plugin` |
| --- | --- | --- |
| **Scope** | Per-request interception within the HTTP handling pipeline | Full server-wide feature module extension |
| **Route Registration** | None (intercepts existing routes only) | Full access to register routes, groups, domain routes, middlewares, hooks, and status handlers |
| **Lifecycle Hooks** | Invoked per HTTP request | Dedicated `Install(s *Server)` startup hook and `Remove()` shutdown cleanup hook |
| **Typical Use Cases** | Auth checks, CORS, GZIP, JSON validation, latency logging | Health probe suites, observability bundles, embedded admin UIs, shared modules owning background workers or pools |
