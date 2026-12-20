---
title: "Objects"
url: "https://goframe.org/en/docs/core/g"
markdown_url: "https://goframe.org/en/docs/core/g.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame object management via the frame/g facade module. Covers core type aliases built on Go any (Var, Ctx, Meta, Map*, List*, Slice*, Array*), all 16 core component entry points distinguishing singletons from freshly created instances (g.Client, g.TCPServer/UDPServer, g.DB interface, g.Model/ModelRaw, and g.Cfg named-file lookup rules), plus all 16 top-level utility shortcuts and the g.SetDebug internal diagnostic switch."
keywords: ["GoFrame", "GoFrame Framework", "Object Management", "frame/g", "Data Types", "g.Meta", "g.Map", "g.Client", "g.Server", "g.TCPServer", "g.UDPServer", "g.DB", "g.Model", "g.ModelRaw", "g.Cfg", "g.Config", "g.Resource", "g.Go", "g.Dump", "g.SetDebug"]
---

# Objects

`GoFrame` encapsulates frequently used type aliases, core component accessors, everyday utility helpers, and the framework debug toggle in the `frame/g` facade package under the concise `g.*` namespace.

For the complete component reference and runnable usage examples, also see [Object Management-g](https://goframe.org/en/docs/components/frame-g) and the underlying singleton container [Instance Management-gins](https://goframe.org/en/docs/components/frame-gins).

:::tip
`g` is a tightly coupled convenience package designed for maximum productivity when working with common types and framework objects. Importing `frame/g` pulls in common core packages together; if you are building a minimal standalone library and want the smallest dependency tree, import individual packages directly instead.
:::

**Usage:**

```go
import "github.com/gogf/gf/v2/frame/g"
```

## Data Types

`frame/g/g.go` defines convenient Go type aliases (`=`) built on `any`—fully interchangeable with their underlying Go types with zero conversion overhead:

```go
type (
	Var  = gvar.Var        // Var is a universal variable interface, like generics.
	Ctx  = context.Context // Ctx is alias of frequently-used type context.Context.
	Meta = gmeta.Meta      // Meta is alias of frequently-used type gmeta.Meta.
)

type (
	Map        = map[string]any    // Map is alias of frequently-used map type map[string]any.
	MapAnyAny  = map[any]any       // MapAnyAny is alias of frequently-used map type map[any]any.
	MapAnyStr  = map[any]string    // MapAnyStr is alias of frequently-used map type map[any]string.
	MapAnyInt  = map[any]int       // MapAnyInt is alias of frequently-used map type map[any]int.
	MapStrAny  = map[string]any    // MapStrAny is alias of frequently-used map type map[string]any.
	MapStrStr  = map[string]string // MapStrStr is alias of frequently-used map type map[string]string.
	MapStrInt  = map[string]int    // MapStrInt is alias of frequently-used map type map[string]int.
	MapIntAny  = map[int]any       // MapIntAny is alias of frequently-used map type map[int]any.
	MapIntStr  = map[int]string    // MapIntStr is alias of frequently-used map type map[int]string.
	MapIntInt  = map[int]int       // MapIntInt is alias of frequently-used map type map[int]int.
	MapAnyBool = map[any]bool      // MapAnyBool is alias of frequently-used map type map[any]bool.
	MapStrBool = map[string]bool   // MapStrBool is alias of frequently-used map type map[string]bool.
	MapIntBool = map[int]bool      // MapIntBool is alias of frequently-used map type map[int]bool.
)

type (
	List        = []Map        // List is alias of frequently-used slice type []Map.
	ListAnyAny  = []MapAnyAny  // ListAnyAny is alias of frequently-used slice type []MapAnyAny.
	ListAnyStr  = []MapAnyStr  // ListAnyStr is alias of frequently-used slice type []MapAnyStr.
	ListAnyInt  = []MapAnyInt  // ListAnyInt is alias of frequently-used slice type []MapAnyInt.
	ListStrAny  = []MapStrAny  // ListStrAny is alias of frequently-used slice type []MapStrAny.
	ListStrStr  = []MapStrStr  // ListStrStr is alias of frequently-used slice type []MapStrStr.
	ListStrInt  = []MapStrInt  // ListStrInt is alias of frequently-used slice type []MapStrInt.
	ListIntAny  = []MapIntAny  // ListIntAny is alias of frequently-used slice type []MapIntAny.
	ListIntStr  = []MapIntStr  // ListIntStr is alias of frequently-used slice type []MapIntStr.
	ListIntInt  = []MapIntInt  // ListIntInt is alias of frequently-used slice type []MapIntInt.
	ListAnyBool = []MapAnyBool // ListAnyBool is alias of frequently-used slice type []MapAnyBool.
	ListStrBool = []MapStrBool // ListStrBool is alias of frequently-used slice type []MapStrBool.
	ListIntBool = []MapIntBool // ListIntBool is alias of frequently-used slice type []MapIntBool.
)

type (
	Slice    = []any    // Slice is alias of frequently-used slice type []any.
	SliceAny = []any    // SliceAny is alias of frequently-used slice type []any.
	SliceStr = []string // SliceStr is alias of frequently-used slice type []string.
	SliceInt = []int    // SliceInt is alias of frequently-used slice type []int.
)

type (
	Array    = []any    // Array is alias of frequently-used slice type []any.
	ArrayAny = []any    // ArrayAny is alias of frequently-used slice type []any.
	ArrayStr = []string // ArrayStr is alias of frequently-used slice type []string.
	ArrayInt = []int    // ArrayInt is alias of frequently-used slice type []int.
)
```

## Common Objects

`frame/g/g_object.go` exports `16` core component entry points. Most components are managed via the **singleton pattern** by instance name and automatically load their matching configuration node on first initialization (see each component's documentation for configuration schemas). By contrast, `Client()` and `Validator()` allocate a fresh instance on every call.

:::info
Note: At runtime, looking up a singleton through `g` reads from an internal concurrency-safe map protected by read/write locks. In the vast majority of business applications this overhead is negligible; on extremely hot paths, you may store the retrieved singleton reference in a package or struct field to avoid repeated map lookups.
:::

### `HTTP` Client Object (New Each Call)

```go
func Client() *gclient.Client
```

Calls `gclient.New()` and returns a brand-new independent `*gclient.Client` on every invocation. If you need a named singleton client, use `gins.HttpClient(name...)`.

### `Validator` Object (New Each Call)

```go
func Validator() *gvalid.Validator
```

Calls `gvalid.New()` and returns a brand-new independent validation manager on every invocation.

### (Singleton) Configuration Management Object

```go
func Config(name ...string) *gcfg.Config
func Cfg(name ...string) *gcfg.Config // Shorthand alias for Config
```

Backed by `gcfg.AdapterFile` by default, this singleton automatically searches supported file extensions (`toml/yaml/yml/json/ini/xml/properties`), caches parsed configuration in memory, and reloads automatically when the file changes on disk.

- **Default instance `g.Cfg()` / `g.Config()`**: Uses instance name `"config"` (can be overridden via CLI `--gf.gcfg.file` or environment variable `GF_GCFG_FILE`) and searches:
  - `config`, `config.toml`, `config.yaml`, `config.yml`, `config.json`, `config.ini`, `config.xml`, `config.properties`
- **Named instance `g.Cfg("redis")` / `g.Config("redis")`**: When a non-default instance name is supplied, `gcfg.Instance` calls `adapterFile.SetFileName(instanceName)` directly, binding the instance to that file name (e.g., `"redis"`) and searching:
  - `redis`, `redis.toml`, `redis.yaml`, `redis.yml`, `redis.json`, `redis.ini`, `redis.xml`, `redis.properties`

:::warning Named Instances Do Not Fall Back to `config.toml`
In `GoFrame v2`, if no matching `redis` or `redis.{toml,yaml,yml,json,ini,xml,properties}` file exists in the resource manager or configured search paths, `g.Cfg("redis")` **does NOT fall back to `config.toml`**. Reading from it returns a `gcode.CodeNotFound` error, and `g.Cfg("redis").Available(ctx)` returns `false`.
:::

### (Singleton) Log Management Object

```go
func Log(name ...string) *glog.Logger
```

Automatically reads the `logger` configuration node (supporting named sub-nodes `logger.<name>`) from the default configuration file and initializes the logger singleton once.

### (Singleton) Template Engine Object

```go
func View(name ...string) *gview.View
```

Automatically reads the `viewer` configuration node (supporting named sub-nodes `viewer.<name>`) from the default configuration file and initializes the template engine singleton once.

### (Singleton) `WEB Server`

```go
func Server(name ...any) *ghttp.Server
```

Automatically reads the `server` configuration node—and also supports the `httpserver` node (`server` is checked first, falling back to `httpserver`, with `<node>.<name>` multi-instance configuration)—and initializes the `Server` singleton once.

### (Singleton) `TCP Server`

```go
func TCPServer(name ...any) *gtcp.Server
```

Delegates to `gtcp.GetServer(name...)` to retrieve or create a named `TCP Server` singleton.

### (Singleton) `UDP Server`

```go
func UDPServer(name ...any) *gudp.Server
```

Delegates to `gudp.GetServer(name...)` to retrieve or create a named `UDP Server` singleton.

### (Singleton) Database `ORM` Object and `Model` Shortcuts

```go
func DB(name ...string) gdb.DB
```

Returns the `gdb.DB` **interface**, automatically loading the `database` configuration node (default group `default`) and initializing the singleton once.

In addition, `g` provides two shortcuts for creating `*gdb.Model` objects on the **default database group (`default`)**:

```go
func Model(tableNameOrStruct ...any) *gdb.Model
func ModelRaw(rawSql string, args ...any) *gdb.Model
```

- `g.Model(tableNameOrStruct ...any)` delegates to `g.DB().Model(tableNameOrStruct...)`. Arguments specify table name(s), table + alias, or a struct/entity (for example, `g.Model("user")`, `g.Model("user", "u")`, `g.Model("user u, user_detail ud")`). **Note: the second argument is a table alias, NOT a database group name.** To query a non-default database group, use `g.DB("groupName").Model("user")`.
- `g.ModelRaw(rawSql string, args ...any)` delegates to `g.DB().Raw(rawSql, args...)`, creating a `*gdb.Model` directly from a raw SQL statement and prepared arguments.

### (Singleton) `Redis` Client Object

```go
func Redis(name ...string) *gredis.Redis
```

Automatically reads the `redis` configuration node (default group `default`) and initializes the Redis singleton once. Make sure you have blank-imported the community Redis adapter `_ "github.com/gogf/gf/contrib/nosql/redis/v2"`.

### (Singleton) Resource Management Object

```go
func Resource(name ...string) *gres.Resource
func Res(name ...string) *gres.Resource // Shorthand alias for Resource
```

Returns a named static resource manager singleton. See [Resource](https://goframe.org/en/docs/core/gres).

### (Singleton) Internationalization Management Object

```go
func I18n(name ...string) *gi18n.Manager
```

Returns a named i18n manager singleton. See [I18N](https://goframe.org/en/docs/core/gi18n).

## Common Utility Functions and Debug Toggle

Beyond the `16` component entry points above, `frame/g/g_func.go` and `frame/g/g_setting.go` expose `16` high-frequency top-level helpers covering panic-safe goroutines, dynamic variables, server/signal waiting, formatted dumping, exception handling, nil/empty checks, and internal debug logging control:

| Function Signature | Delegates To | Description |
| --- | --- | --- |
| `Go(ctx context.Context, goroutineFunc func(ctx context.Context), recoverFunc func(ctx context.Context, exception error))` | `gutil.Go` | Spawns an async goroutine with panic recovery (passing `nil` for `recoverFunc` safely swallows panics in the child goroutine). |
| `NewVar(i any, safe ...bool) *Var` | `gvar.New` | Creates a universal `*g.Var`; pass `safe = true` for concurrency safety. |
| `Wait()` | `ghttp.Wait` | Blocks until all running `HTTP Server` instances shut down; useful in multi-server setups. |
| `Listen()` | `gproc.Listen` | Blocks to listen for OS shutdown signals and execute registered graceful-shutdown handlers. |
| `RequestFromCtx(ctx context.Context) *ghttp.Request` | `ghttp.RequestFromCtx` | Retrieves the `*ghttp.Request` stored in `ctx` (or `nil` if absent). |
| `Dump(values ...any)` | `gutil.Dump` | Prints one or more values to `stdout` in a readable indented format without type names. |
| `DumpTo(writer io.Writer, value any, option gutil.DumpOption)` | `gutil.DumpTo` | Writes formatted output to a custom `io.Writer` using `gutil.DumpOption`. |
| `DumpWithType(values ...any)` | `gutil.DumpWithType` | Like `Dump`, while also printing Go type names alongside values. |
| `DumpWithOption(value any, option gutil.DumpOption)` | `gutil.DumpWithOption` | Prints formatted output to `stdout` with custom `gutil.DumpOption` settings. |
| `DumpJson(value any)` | `gutil.DumpJson` | Pretty-prints JSON content to `stdout`. |
| `Throw(exception any)` | `gutil.Throw` | Throws an exception (via `panic`) that can be caught by `Try` or `TryCatch`. |
| `Try(ctx context.Context, try func(ctx context.Context)) (err error)` | `gutil.Try` | Executes `try` with `recover` protection, returning any caught exception as an `error` (or `nil`). |
| `TryCatch(ctx context.Context, try func(ctx context.Context), catch func(ctx context.Context, exception error))` | `gutil.TryCatch` | Executes `try` and passes any caught exception to `catch` as an `error`. |
| `IsNil(value any, traceSource ...bool) bool` | `empty.IsNil` | Checks whether `value` is `nil` (including `typed nil`), optionally tracing pointer chains when `traceSource = true`. |
| `IsEmpty(value any, traceSource ...bool) bool` | `empty.IsEmpty` | Checks whether `value` is empty (`0`, `nil`, `false`, `""`, or empty slice/map/chan), with optional pointer-chain tracing. |
| `SetDebug(enabled bool)` | `utils.SetDebugEnabled` | Programmatically toggles framework internal `[INTE]` debug logs. **Not concurrency-safe**—call only during startup initialization. |

:::tip Further Reading
- Full API reference with runnable examples: [Object Management-g](https://goframe.org/en/docs/components/frame-g)
- Framework internal debug logging and `g.SetDebug`: [Debug Mode](https://goframe.org/en/docs/core/debugging)
- Application deployment environment mode (independent from `g.SetDebug`): [Running Mode-gmode](https://goframe.org/en/docs/components/util-gmode)
:::
