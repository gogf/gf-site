---
title: "Object Management-g"
url: "https://goframe.org/en/docs/components/frame-g"
markdown_url: "https://goframe.org/en/docs/components/frame-g.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / 框架管理"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete component reference for the GoFrame frame/g facade package. Covers core type aliases built on Go any (g.Var, g.Ctx, g.Meta, g.Map*, g.List*, g.Slice*, g.Array*), all 16 core component entry points distinguishing singletons from newly allocated objects, all 15 utility shortcuts (g.Go, g.NewVar, g.Wait, g.Listen, g.RequestFromCtx, g.Dump*, g.Throw/Try/TryCatch, g.IsNil/IsEmpty), and concurrency-safety rules for g.SetDebug."
keywords: ["GoFrame", "GoFrame Framework", "frame/g", "Object Management", "Type Aliases", "g.Map", "g.Var", "g.Meta", "g.Server", "g.DB", "g.Redis", "g.Client", "g.Go", "g.Dump", "g.TryCatch", "g.SetDebug", "Singleton"]
---

# Object Management-g

## Basic Introduction

The `g` package (`github.com/gogf/gf/v2/frame/g`) is `GoFrame`'s primary **facade package**, bringing together frequently used type aliases, core component accessors, everyday utility shortcuts, and the framework internal debug toggle under the concise `g.*` namespace.

For conceptual guides on singleton lifecycle and default configuration file discovery, also see [Objects (Core Components)](https://goframe.org/en/docs/core/g) and the underlying singleton container reference [Instance Management-gins](https://goframe.org/en/docs/components/frame-gins).

:::tip
`g` is a **coupled convenience package**: importing `frame/g` pulls in a bundle of common packages (`ghttp`, `gtcp`, `gudp`, `gdb`, `gredis`, `gcfg`, `glog`, `gview`, `gvalid`, etc.), which slightly increases binary size. This is negligible for full-featured applications; if you are authoring a minimal standalone library and want the smallest possible dependency footprint, import the individual decoupled packages directly instead.
:::

## Usage

```go
import "github.com/gogf/gf/v2/frame/g"
```

## API Documentation

[https://pkg.go.dev/github.com/gogf/gf/v2/frame/g](https://pkg.go.dev/github.com/gogf/gf/v2/frame/g)

## Core Type Aliases

`frame/g/g.go` defines convenient Go type aliases (`=`) built on `any`—completely interchangeable with their underlying types with zero runtime conversion overhead:

### Fundamental Aliases

```go
type (
	Var  = gvar.Var        // Universal dynamic variable type
	Ctx  = context.Context // Shorthand alias for context.Context
	Meta = gmeta.Meta      // Struct metadata embedding type
)
```

### `Map*` Aliases

```go
type (
	Map        = map[string]any    // Most common map[string]any alias
	MapAnyAny  = map[any]any
	MapAnyStr  = map[any]string
	MapAnyInt  = map[any]int
	MapStrAny  = map[string]any
	MapStrStr  = map[string]string
	MapStrInt  = map[string]int
	MapIntAny  = map[int]any
	MapIntStr  = map[int]string
	MapIntInt  = map[int]int
	MapAnyBool = map[any]bool
	MapStrBool = map[string]bool
	MapIntBool = map[int]bool
)
```

### `List*` Map-Slice Aliases

```go
type (
	List        = []Map
	ListAnyAny  = []MapAnyAny
	ListAnyStr  = []MapAnyStr
	ListAnyInt  = []MapAnyInt
	ListStrAny  = []MapStrAny
	ListStrStr  = []MapStrStr
	ListStrInt  = []MapStrInt
	ListIntAny  = []MapIntAny
	ListIntStr  = []MapIntStr
	ListIntInt  = []MapIntInt
	ListAnyBool = []MapAnyBool
	ListStrBool = []MapStrBool
	ListIntBool = []MapIntBool
)
```

### `Slice*` and `Array*` Aliases

```go
type (
	Slice    = []any
	SliceAny = []any
	SliceStr = []string
	SliceInt = []int
)

type (
	Array    = []any
	ArrayAny = []any
	ArrayStr = []string
	ArrayInt = []int
)
```

## Core Component Entry Points

`frame/g/g_object.go` exports `16` component accessor functions. **Pay close attention to which functions return managed singletons versus brand-new instances on every call:**

| Function Signature | Lifecycle | Delegates To | Description |
| --- | --- | --- | --- |
| `Server(name ...any) *ghttp.Server` | **Singleton** | `gins.Server(name...)` | Returns a named HTTP server singleton, auto-wired from `server` / `httpserver` config |
| `TCPServer(name ...any) *gtcp.Server` | **Singleton** | `gtcp.GetServer(name...)` | Returns a named TCP server singleton |
| `UDPServer(name ...any) *gudp.Server` | **Singleton** | `gudp.GetServer(name...)` | Returns a named UDP server singleton |
| `Client() *gclient.Client` | **New each call** | `gclient.New()` | Creates a brand-new HTTP client (use `gins.HttpClient` if you need a named singleton) |
| `Validator() *gvalid.Validator` | **New each call** | `gvalid.New()` | Creates a brand-new data validation manager |
| `Config(name ...string) *gcfg.Config` | **Singleton** | `gins.Config(name...)` | Returns a named configuration manager singleton |
| `Cfg(name ...string) *gcfg.Config` | **Singleton** | `Config(name...)` | Shorthand alias for `g.Config` |
| `Log(name ...string) *glog.Logger` | **Singleton** | `gins.Log(name...)` | Returns a named logger singleton, auto-wired from `logger` config |
| `View(name ...string) *gview.View` | **Singleton** | `gins.View(name...)` | Returns a named template engine singleton, auto-wired from `viewer` config |
| `DB(name ...string) gdb.DB` | **Singleton** | `gins.Database(name...)` | Returns a named database ORM singleton (as the `gdb.DB` interface), auto-wired from `database` config |
| `Model(tableNameOrStruct ...any) *gdb.Model` | New chain model | `DB().Model(...)` | Creates a chainable `gdb.Model` on the default database group (`default`) |
| `ModelRaw(rawSql string, args ...any) *gdb.Model` | New chain model | `DB().Raw(...)` | Creates a `gdb.Model` from a raw SQL statement on the default database group (`default`) |
| `Redis(name ...string) *gredis.Redis` | **Singleton** | `gins.Redis(name...)` | Returns a named Redis client singleton, auto-wired from `redis` config |
| `Resource(name ...string) *gres.Resource` | **Singleton** | `gins.Resource(name...)` | Returns a named static resource manager singleton |
| `Res(name ...string) *gres.Resource` | **Singleton** | `Resource(name...)` | Shorthand alias for `g.Resource` |
| `I18n(name ...string) *gi18n.Manager` | **Singleton** | `gins.I18n(name...)` | Returns a named i18n manager singleton |

## Common Utility Shortcuts (15 Functions)

`frame/g/g_func.go` collects `15` high-frequency shortcut helpers covering safe goroutines, dynamic variables, process/server lifecycle, formatted dumping, exception handling, and nil/empty checks:

### Goroutines, Variables, and Lifecycle

| Function Signature | Delegates To | Description |
| --- | --- | --- |
| `Go(ctx context.Context, goroutineFunc func(ctx context.Context), recoverFunc func(ctx context.Context, exception error))` | `gutil.Go` | Launches an asynchronous goroutine with panic recovery. If `recoverFunc` is `nil`, panics inside `goroutineFunc` are swallowed safely; if `recoverFunc` itself panics, that panic propagates. |
| `NewVar(i any, safe ...bool) *Var` | `gvar.New` | Creates a universal `*g.Var`; pass `safe = true` for concurrency safety. |
| `Wait()` | `ghttp.Wait` | Blocks until all running HTTP servers shut down; commonly used when running multiple web servers. |
| `Listen()` | `gproc.Listen` | Listens for OS shutdown signals, invokes registered graceful-shutdown handlers, and blocks until completion. |
| `RequestFromCtx(ctx context.Context) *ghttp.Request` | `ghttp.RequestFromCtx` | Retrieves the `*ghttp.Request` bound to `ctx` (or `nil` if none is present). |

### Human-Readable Dumping (`Dump*`)

| Function Signature | Delegates To | Description |
| --- | --- | --- |
| `Dump(values ...any)` | `gutil.Dump` | Prints one or more values to `stdout` in a readable indented format without type names. |
| `DumpTo(writer io.Writer, value any, option gutil.DumpOption)` | `gutil.DumpTo` | Writes formatted output to a custom `io.Writer` using `gutil.DumpOption` (`WithType`, `ExportedOnly`). |
| `DumpWithType(values ...any)` | `gutil.DumpWithType` | Like `Dump`, but includes Go type information alongside values. |
| `DumpWithOption(value any, option gutil.DumpOption)` | `gutil.DumpWithOption` | Prints a value to `stdout` using custom `gutil.DumpOption` flags. |
| `DumpJson(value any)` | `gutil.DumpJson` | Pretty-prints JSON content to `stdout`. |

### Exception Handling (`Throw` / `Try` / `TryCatch`)

| Function Signature | Delegates To | Description |
| --- | --- | --- |
| `Throw(exception any)` | `gutil.Throw` | Throws an exception (via `panic`) that can be caught by `Try` or `TryCatch`. |
| `Try(ctx context.Context, try func(ctx context.Context)) (err error)` | `gutil.Try` | Executes `try` with `recover` protection, returning any panic as an `error` (or `nil` on success). |
| `TryCatch(ctx context.Context, try func(ctx context.Context), catch func(ctx context.Context, exception error))` | `gutil.TryCatch` | Executes `try` and passes any caught exception as an `error` to `catch` (if `catch` itself panics, the panic is not suppressed). |

### Nil & Empty Checks (`IsNil` / `IsEmpty`)

| Function Signature | Delegates To | Description |
| --- | --- | --- |
| `IsNil(value any, traceSource ...bool) bool` | `empty.IsNil` | Checks whether `value` is `nil`, accurately detecting `typed nil` pointers, interfaces, slices, and maps. Set `traceSource = true` to follow pointer chains to their underlying value. |
| `IsEmpty(value any, traceSource ...bool) bool` | `empty.IsEmpty` | Checks whether `value` is empty (`0`, `nil`, `false`, `""`, or zero-length slices/maps/channels), with optional pointer-chain tracing via `traceSource`. |

:::note
`g.IsNil` and `g.IsEmpty` may rely on reflection for interface and pointer types, introducing minor overhead that is negligible in typical business logic.
:::

## Global Internal Debug Toggle (`g.SetDebug`)

`frame/g/g_setting.go` provides a programmatic toggle for `GoFrame`'s internal diagnostic logging:

```go
func SetDebug(enabled bool)
```

- Calls `utils.SetDebugEnabled(enabled)` to enable or disable `[INTE]` internal framework logs written to `stdout`.
- Corresponds to the CLI flag `--gf.debug=true` and environment variable `GF_DEBUG=true` (see [Debug Mode](https://goframe.org/en/docs/core/debugging)).
- Independent from application release mode ([Running Mode-gmode](https://goframe.org/en/docs/components/util-gmode)): `g.SetDebug` only toggles framework diagnostic logging and does not alter `gmode.Mode()`.

:::warning
**Concurrency Safety**: `g.SetDebug(enabled bool)` is **NOT concurrency-safe**. Call it only during application boot (`init()` or startup in `main()`)—calling it concurrently at runtime causes a `DATA RACE`.
:::

## Comprehensive Usage Examples

### Safe Goroutines, Exception Handling, and Nil/Empty Checks

```go
package main

import (
	"bytes"
	"context"
	"fmt"
	"sync"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/util/gutil"
)

func main() {
	ctx := context.Background()

	// 1. Common type aliases and universal Var
	user := g.Map{
		"id":    1001,
		"name":  "GoFrame",
		"roles": g.SliceStr{"admin", "developer"},
	}
	v := g.NewVar(user["id"])
	fmt.Println("User ID:", v.Int())

	// 2. Formatted variable dumping
	g.Dump(user)
	var buf bytes.Buffer
	g.DumpTo(&buf, user, gutil.DumpOption{WithType: true, ExportedOnly: true})
	fmt.Println(buf.String())

	// 3. Safe async goroutine with g.Go (recovers panic so the process stays alive)
	var wg sync.WaitGroup
	wg.Add(1)
	g.Go(ctx, func(ctx context.Context) {
		g.Throw("background job failed")
	}, func(ctx context.Context, exception error) {
		defer wg.Done()
		fmt.Println("Recovered in g.Go:", exception)
	})
	wg.Wait()

	// 4. Try / TryCatch exception handling
	err := g.Try(ctx, func(ctx context.Context) {
		g.Throw("something went wrong")
	})
	fmt.Println("Try error:", err)

	g.TryCatch(ctx, func(ctx context.Context) {
		g.Throw("catchable exception")
	}, func(ctx context.Context, exception error) {
		fmt.Println("TryCatch caught:", exception)
	})

	// 5. IsNil / IsEmpty (accurately detects typed nil)
	var p *int
	fmt.Println("IsNil(typed nil):", g.IsNil(p))    // true
	fmt.Println("IsEmpty(empty):  ", g.IsEmpty("")) // true
}
```

### Using `g.Server` and `g.RequestFromCtx` in an `HTTP` Service

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func handlePing(ctx context.Context) string {
	// Retrieve the active HTTP request from context inside deeper service layers
	if r := g.RequestFromCtx(ctx); r != nil {
		return "pong from " + r.URL.Path
	}
	return "pong"
}

func main() {
	s := g.Server()
	s.BindHandler("/ping", func(r *ghttp.Request) {
		r.Response.Write(handlePing(r.Context()))
	})
	s.SetPort(8000)
	s.Run()
}
```

## Related Documentation

- [Objects (Core Components)](https://goframe.org/en/docs/core/g)
- [Instance Management-gins](https://goframe.org/en/docs/components/frame-gins)
- [Debug Mode](https://goframe.org/en/docs/core/debugging)
- [Utility Functions](https://goframe.org/en/docs/components/util-gutil)
- [Running Mode-gmode](https://goframe.org/en/docs/components/util-gmode)
