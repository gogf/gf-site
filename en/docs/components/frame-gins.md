---
title: "Instance Management-gins"
url: "https://goframe.org/en/docs/components/frame-gins"
markdown_url: "https://goframe.org/en/docs/components/frame-gins.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / 框架管理"
published: "2026-12-18"
updated: "2026-12-18"
description: "Comprehensive guide to GoFrame frame/gins singleton container and automatic configuration wiring layer. Covers all 9 exported functions (Config, Database, HttpClient, I18n, Log, Redis, Resource, Server, View), highlights how singleton gins.HttpClient differs from g.Client(), explains sharded concurrency-safe caching keys in internal/instance, case-insensitive config matching, sub-logger injection, and CodeMissingConfiguration panic behavior."
keywords: ["GoFrame", "GoFrame Framework", "gins", "Instance Management", "Singleton Container", "internal/instance", "Auto Configuration", "gins.Database", "gins.Redis", "gins.Server", "gins.HttpClient", "gins.Log", "gins.View", "gins.Config", "CodeMissingConfiguration", "Go"]
---

# Instance Management-gins

## Basic Introduction

The `gins` package (`github.com/gogf/gf/v2/frame/gins`) is `GoFrame`'s core **singleton instance container and automatic configuration wiring layer**.

In `GoFrame`'s layered architecture, underlying components (`gcfg`, `gdb`, `gredis`, `glog`, `ghttp`, `gview`, `gi18n`, `gres`) are decoupled and can be instantiated independently. Sitting right above them, `gins` fulfills two primary responsibilities:

1. **Concurrency-Safe Singleton Management**: Caches core component instances by name or group so connection pools, loggers, and configuration managers are initialized only once.
2. **Automatic Configuration Wiring on First Initialization**: On first lookup, reads the corresponding configuration section from `gins.Config()` using case-insensitive matching and injects both component settings and sub-logger settings automatically.

The `frame/g` facade delegates `g.Config`, `g.DB`, `g.I18n`, `g.Log`, `g.Redis`, `g.Resource`, `g.Server`, and `g.View` directly to `gins`. In addition, `gins` exposes `gins.HttpClient`, a named singleton HTTP client not exposed through `g`.

## Usage

```go
import "github.com/gogf/gf/v2/frame/gins"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/frame/gins](https://pkg.go.dev/github.com/gogf/gf/v2/frame/gins)

## Exported Functions Overview

`frame/gins` exports `9` singleton accessor functions:

| Function Signature | Default Name / Group | Caching Mechanism / Key Pattern | Auto-Read Config Node | Behavior When Config Missing |
| --- | --- | --- | --- | --- |
| `Config(name ...string) *gcfg.Config` | `gcfg.DefaultInstanceName` (`"config"`) | Delegates to `gcfg.Instance(name...)` | Searches matching config file | Returns default config instance without panic |
| `Database(name ...string) gdb.DB` | `gdb.DefaultGroupName` (`"default"`) | `gf.core.component.database.<group>` | `database` (plus sub-logger config) | Panics with `gcode.CodeMissingConfiguration` if unconfigured |
| `HttpClient(name ...any) *gclient.Client` | Empty slice `[]` | `gf.core.component.httpclient.<name>` | Does not read config file; creates via `gclient.New()` | Returns default client singleton |
| `I18n(name ...string) *gi18n.Manager` | `gi18n.DefaultName` (`"default"`) | Delegates to `gi18n.Instance(name...)` | Managed by `gi18n` default lookup paths | Returns default manager instance |
| `Log(name ...string) *glog.Logger` | `glog.DefaultName` (`"default"`) | `gf.core.component.logger.<name>` | `logger.<name>`, fallback to `logger` | Uses default logger settings without panic |
| `Redis(name ...string) *gredis.Redis` | `gredis.DefaultGroupName` (`"default"`) | `gf.core.component.redis.<group>` | `redis.<group>` | Panics when unconfigured or creation fails |
| `Resource(name ...string) *gres.Resource` | `gres.DefaultName` (`"default"`) | Delegates to `gres.Instance(name...)` | Managed by `gres` packed resources | Returns default resource instance |
| `Server(name ...any) *ghttp.Server` | `ghttp.DefaultServerName` (`"default"`) | `gf.core.component.server.<name>` | `server` (fallback `httpserver`), its `<name>` sub-node, and sub-logger | Logs internal message; uses default server config |
| `View(name ...string) *gview.View` | `gview.DefaultName` (`"default"`) | `gf.core.component.viewer.<name>` | `viewer.<name>`, fallback to `viewer` | Uses default view settings without panic |

:::important
**Key Difference Between `gins.HttpClient` and `g.Client()`**:
- `g.Client()` calls `gclient.New()` and allocates a **brand-new `*gclient.Client` instance** on every call.
- `gins.HttpClient(name ...any)` caches and returns a **named singleton `*gclient.Client`** via `internal/instance`, which is useful for sharing baseline configuration (such as a downstream base URL `Prefix`, default timeout, or shared middleware) across packages.
- Because a singleton `*gclient.Client` is shared across goroutines, always call `gins.HttpClient("downstream").Clone()` before setting per-request headers, timeouts, or cookies so you do not mutate shared singleton state concurrently.
:::

## Singleton Caching & Key Rules

### Sharded Concurrency-Safe Store (`internal/instance`)

`Database`, `HttpClient`, `Log`, `Redis`, `Server`, and `View` all rely on `internal/instance.GetOrSetFuncLock` for thread-safe lazy initialization:

- **64 Sharded Buckets**: `internal/instance` maintains `64` independent concurrency-safe `gmap.StrAnyMap` shards (`groupNumber = 64`), distributing keys with `ghash.DJB` to minimize lock contention across different singletons.
- **Read-Lock Fast Path + Double-Checked Init**: `GetOrSetFuncLock` first checks `group.Search(name)` under a read lock for already-initialized instances, acquiring the shard write lock only on the first miss so each key is initialized strictly once.
- **No Expiration**: The store is dedicated to process-lifetime singletons and never evicts entries automatically.

### Internal Key Prefix Constants

`frame/gins/gins.go` defines `6` component key prefixes:

```go
const (
	frameCoreComponentNameViewer     = "gf.core.component.viewer"
	frameCoreComponentNameDatabase   = "gf.core.component.database"
	frameCoreComponentNameHttpClient = "gf.core.component.httpclient"
	frameCoreComponentNameLogger     = "gf.core.component.logger"
	frameCoreComponentNameRedis      = "gf.core.component.redis"
	frameCoreComponentNameServer     = "gf.core.component.server"
)
```

Exact cache key construction rules:

- `Database(name ...string)`: `fmt.Sprintf("gf.core.component.database.%s", group)` (default `group = "default"`)
- `Log(name ...string)`: `fmt.Sprintf("gf.core.component.logger.%s", instanceName)` (default `instanceName = "default"`)
- `Redis(name ...string)`: `fmt.Sprintf("gf.core.component.redis.%s", group)` (default `group = "default"`)
- `View(name ...string)`: `fmt.Sprintf("gf.core.component.viewer.%s", instanceName)` (default `instanceName = "default"`)
- `HttpClient(name ...any)`: `fmt.Sprintf("gf.core.component.httpclient.%v", name)` (formats the variadic slice, e.g., `gf.core.component.httpclient.[]` with no arguments or `gf.core.component.httpclient.[pay]` when `"pay"` is passed)
- `Server(name ...any)`: `fmt.Sprintf("gf.core.component.server.%v", name)` (note: calling `Server()` caches under `gf.core.component.server.[]` while `Server("default")` caches under `gf.core.component.server.[default]`, though both delegate to `ghttp.GetServer("default")` and reference the same `*ghttp.Server`)

## Automatic Configuration Wiring & Sub-Logger Injection

On first initialization, `gins` loads configuration from `gins.Config()` according to these rules:

### 1. Case-Insensitive Config Node Lookup

Every config-aware component (`Database`, `Log`, `Redis`, `Server`, `View`) searches `Config().Data(ctx)` using `gutil.MapPossibleItemByKey`, allowing flexible casing/separator styles such as `database`/`Database`, `logger`/`Logger`, `redis`/`Redis`, `viewer`/`Viewer`, and `server`/`Server`/`httpserver`/`HTTPServer`.

### 2. Instance-Specific Node with Global Fallback

- **`Log(name)`**: Looks up `<loggerNode>.<instanceName>` first, falling back to `<loggerNode>`, and applies it via `logger.SetConfigWithMap`.
- **`View(name)`**: Looks up `<viewerNode>.<instanceName>` first, falling back to `<viewerNode>`, and applies it via `view.SetConfigWithMap`.
- **`Server(name)`**:
  - Matches `server` first, falling back to `httpserver` (`consts.ConfigNodeNameServerSecondary`).
  - Looks up `<serverNode>.<instanceName>` first, falling back to `<serverNode>`, and applies it via `server.SetConfigWithMap`.
  - Sets the default server name if unset, and eagerly initializes the default view instance (`_ = getViewInstance()`) so template rendering works out of the box.

### 3. Automatic Sub-Logger Configuration Injection

- **`Database` Sub-Logger**: After `gdb.NewByGroup` succeeds, `gins` checks `<databaseNode>.logger` first, falling back to `<databaseNode>` itself, and injects the map into `db.GetLogger().(*glog.Logger).SetConfigWithMap(...)`.
- **`Server` Sub-Logger**: Checks `<serverNode>.<instanceName>.logger` first, falling back to `serverConfigMap["logger"]`, and injects it via `server.Logger().SetConfigWithMap(...)`.

### 4. Flexible `Database` Config Formats

`gins.Database` parses the `database` config node into `gdb.ConfigGroup` entries and registers them with `gdb.SetConfigGroup`:

- **Named cluster slices** (e.g., `database.default` as `[]any` for primary/replica clusters).
- **Named single-node maps** (e.g., `database.analytics` as `map[string]any`).
- **Top-level single-node shorthand** (`link` or `host` directly under `database`, registered as group `default`).
- If a group was already configured programmatically (`gdb.GetConfigGroup(group) != nil`), `gins` preserves the existing configuration instead of overwriting it.

## Panic Behavior on Missing Configuration

Unlike `Log`, `View`, and `Server`—which gracefully fall back to defaults when no config file is present—**`Database` and `Redis` require connection settings** and panic when configuration is missing:

### `gins.Database` Panic Cases

1. **No database configuration found**: When no `database` node exists in `Config()` **and** `!gdb.IsConfigured()` (no programmatic `gdb.SetConfig*` call):
   - If the active `Config()` adapter is `*gcfg.AdapterFile` and `GetFilePath()` fails, panics with a `gcode.CodeMissingConfiguration` error wrapping the file lookup error.
   - Otherwise panics directly with `gcode.CodeMissingConfiguration` (`database initialization failed: configuration missing for database node "database"`).
2. **Invalid config or initialization error**: Panics if config struct conversion fails, `gdb.NewByGroup` returns an error (such as an unknown group name), or logger config application fails.

### `gins.Redis` Panic Cases

1. **Unavailable config source**: If the target group is not pre-configured via `gredis.SetConfig` and `Config().Available(ctx)` is `false`, panics with `gcode.CodeMissingConfiguration` (`no configuration found for creating redis client`).
2. **Missing node/group or invalid config**: If `Config()` is available but the `redis` node or requested `group` is missing, `redisConfig` remains `nil` and `gredis.New(redisConfig)` returns an error that causes a panic; errors from `gredis.ConfigFromMap` also panic.

## Usage Examples

### Automatic Wiring from `config.yaml`

Create a default configuration file `config.yaml`:

```yaml
server:
  address: ":8000"
  logger:
    level: "all"
    stdout: true

logger:
  level: "all"
  stdout: true
  order:
    level: "info"
    path: "./logs/order"

database:
  logger:
    level: "all"
    stdout: true
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/app"

redis:
  default:
    address: "127.0.0.1:6379"
    db: 0
  cache:
    address: "127.0.0.1:6379"
    db: 1
```

Retrieve auto-wired singletons by name in Go code:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/gins"
)

func main() {
	ctx := context.Background()

	// Default and named loggers (auto-configured from logger and logger.order)
	defaultLog := gins.Log()
	orderLog := gins.Log("order")
	defaultLog.Info(ctx, "default logger initialized")
	orderLog.Info(ctx, "order logger initialized")

	// Default configuration singleton
	cfg := gins.Config()
	defaultLog.Infof(ctx, "server address: %s", cfg.MustGet(ctx, "server.address").String())

	// Named HTTP server and template engine singletons
	s := gins.Server()
	v := gins.View()
	defaultLog.Infof(ctx, "server=%s, view=%p", s.GetName(), v)
}
```

### Managing Named HTTP Client Singletons with `gins.HttpClient`

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/frame/gins"
)

func init() {
	// Configure shared defaults on a named singleton during boot
	payClient := gins.HttpClient("payment")
	payClient.SetPrefix("https://api.example.com")
	payClient.SetTimeout(5 * time.Second)
}

func main() {
	ctx := context.Background()

	// Same name returns the same singleton instance
	c1 := gins.HttpClient("payment")
	c2 := gins.HttpClient("payment")
	fmt.Printf("gins.HttpClient same instance: %v\n", c1 == c2) // true

	// By contrast, g.Client() allocates a new *gclient.Client every time
	n1 := g.Client()
	n2 := g.Client()
	fmt.Printf("g.Client same instance:        %v\n", n1 == n2) // false

	// Clone before adding per-request headers to avoid mutating shared singleton state
	reqClient := gins.HttpClient("payment").Clone().SetHeader("X-Request-Id", "req-001")
	_ = ctx
	_ = reqClient
}
```

## Important Notes

1. **Hot-Path Caching**: Although `internal/instance` minimizes lock contention via 64 shards and read-lock fast paths, caching retrieved singletons (such as `gins.Database()`, `gins.Redis()`, `gins.Log()`) on service structs or package variables is still good practice in ultra-high-QPS hot paths.
2. **Fail-Fast Startup Validation**: Because `gins.Database()` and `gins.Redis()` panic when configuration is missing, invoke and verify them during application startup (for example, `PingMaster()` or `Do(ctx, "PING")`) so misconfigurations fail immediately rather than on the first user request.
3. **Prefer `g` in Everyday Application Code**: Except when you specifically want named singleton HTTP clients via `gins.HttpClient`, application code typically uses the more concise [Object Management-g](https://goframe.org/en/docs/components/frame-g) facade (`g.DB()`, `g.Redis()`, `g.Log()`, `g.Server()`).

## Related Documentation

- [Object Management-g](https://goframe.org/en/docs/components/frame-g)
- [Objects (Core Components)](https://goframe.org/en/docs/core/g)
- [Configuration-gcfg](https://goframe.org/en/docs/components/os-gcfg)
- [Database ORM-gdb](https://goframe.org/en/docs/components/database-gdb)
- [Redis Client-gredis](https://goframe.org/en/docs/components/database-gredis)
