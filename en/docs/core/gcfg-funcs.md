---
title: "Configuration - Methods"
url: "https://goframe.org/en/docs/core/gcfg-funcs"
markdown_url: "https://goframe.org/en/docs/core/gcfg-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive reference of GoFrame gcfg package constructors and common methods, including New, NewWithAdapter, Instance, Available, Get/MustGet, v2.10.1 GetEffective/MustGetEffective with 12-Factor override priority, priority difference warnings for GetWithEnv/GetWithCmd, Data/MustData, and GetAdapter/SetAdapter with accurate signatures and runnable examples."
keywords: ["GoFrame", "GoFrame Framework", "Configuration Management", "gcfg", "GetEffective", "MustGetEffective", "GetWithEnv", "MustGetWithEnv", "GetWithCmd", "MustGetWithCmd", "Available", "New", "NewWithAdapter", "Instance", "Data", "GetAdapter", "SetAdapter", "12-Factor", "Config Priority"]
---

# Configuration - Methods

:::tip
The method list below is verified against `GoFrame v2.10.6`. For the complete API reference, please refer to the package documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcfg).
:::

## Constructors and Singleton Access

The `gcfg` package provides three package-level functions for creating or retrieving `*gcfg.Config` instances:

```go
// Create an independent Config object backed by the default AdapterFile
func New() (*Config, error)

// Create an independent Config object backed by a custom Adapter
func NewWithAdapter(adapter Adapter) *Config

// Retrieve a named Config singleton (defaults to DefaultInstanceName, i.e., "config")
// g.Cfg(name...) calls this function directly under the hood
func Instance(name ...string) *Config
```

Example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// 1. Retrieve the global default singleton (equivalent to g.Cfg())
	defaultCfg := gcfg.Instance()
	fmt.Println("default available:", defaultCfg.Available(ctx))

	// 2. Create an independent Config using the default file adapter
	fileCfg, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	fmt.Println("fileCfg created:", fileCfg != nil)

	// 3. Create an independent Config with a custom adapter
	adapter, err := gcfg.NewAdapterContent(`{"app":{"name":"demo"}}`)
	if err != nil {
		panic(err)
	}
	contentCfg := gcfg.NewWithAdapter(adapter)
	fmt.Println("app.name:", contentCfg.MustGet(ctx, "app.name"))
}
```

## `Available`

- Description: `Available` checks whether the underlying configuration service or resource is available without returning an `error`, making it convenient to probe availability before calling `Get` or `MustGet`. For the default `AdapterFile`, it returns `true` when custom content has been set or the target configuration file exists (optional `resource` specifies a specific filename or resource identifier), and `false` otherwise.
- Signature:

```go
func (c *Config) Available(ctx context.Context, resource ...string) (ok bool)
```

- Example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	adapter, err := gcfg.NewAdapterContent(`{"server":{"address":":8000"}}`)
	if err != nil {
		panic(err)
	}
	c := gcfg.NewWithAdapter(adapter)
	if c.Available(ctx) {
		fmt.Println("address:", c.MustGet(ctx, "server.address"))
	}
}
```

## `GetEffective` and `MustGetEffective` (`v2.10.1+`)

- Description: Introduced in `v2.10.1` (`#4673`), `GetEffective` and `MustGetEffective` follow the **12-Factor App** standard configuration override precedence, allowing runtime overrides via command-line flags or environment variables without modifying configuration files.
- Priority order (highest to lowest):
  1. **Command-line arguments**: Lowercase dot-separated format, e.g., `--gf.package.variable=value` (`pattern` is normalized to lowercase with `_` replaced by `.`). Internally checks option presence via `command.ContainsOpt`, so **even an explicitly passed empty string (e.g., `--server.address=`) overrides lower-priority sources**.
  2. **Environment variables**: Uppercase underscore-separated format, e.g., `GF_PACKAGE_VARIABLE` (`pattern` is normalized to uppercase with `.` replaced by `_`). Internally checks `genv.Get(...) != nil`, so even an empty environment variable overrides the config file and default value when defined.
  3. **Configuration file (`Adapter`)**: Queries `c.Get` using the normalized lowercase dot-separated key; if the config file is missing (`gcode.CodeNotFound`), it ignores the error and falls back to the default value, while other errors are returned.
  4. **Default value `def`**: Returns `def[0]` if none of the above sources has a value, or `nil` if `def` is omitted.
- `MustGetEffective` behaves identically to `GetEffective`, returning `*gvar.Var` directly and panicking on any non-`CodeNotFound` error.
- Signatures:

```go
func (c *Config) GetEffective(ctx context.Context, pattern string, def ...any) (*gvar.Var, error)
func (c *Config) MustGetEffective(ctx context.Context, pattern string, def ...any) *gvar.Var
```

### Priority Comparison with `GetWithEnv` and `GetWithCmd`

| Method | Resolution Priority (High -> Low) | Command-Line Check Semantics | Recommended Use Case |
| --- | --- | --- | --- |
| `GetEffective` / `MustGetEffective` | **Command-line > Environment > Config file > Default** | `command.ContainsOpt` (supports empty-string override) | 12-Factor / containerized / Kubernetes deployments where env vars or CLI flags must **override** config files (Recommended) |
| `GetWithEnv` / `MustGetWithEnv` | **Config file > Environment > Default** | N/A | Config file is primary; fall back to environment variables only when the key is absent from config |
| `GetWithCmd` / `MustGetWithCmd` | **Config file > Command-line > Default** | `command.GetOpt != ""` (requires non-empty string) | Config file is primary; fall back to CLI flags only when the key is absent from config |

- Example:

```go
package main

import (
	"fmt"
	"os"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gcmd"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/genv"
)

func main() {
	var (
		ctx = gctx.New()
		key = `server.address`
	)

	// Prepare configuration file content
	adapter, err := gcfg.NewAdapterContent(`{"server":{"address":"127.0.0.1:8000"}}`)
	if err != nil {
		panic(err)
	}
	c := gcfg.NewWithAdapter(adapter)

	// 1. Only config file is set -> reads from config file
	fmt.Println("from config:", c.MustGetEffective(ctx, key, ":9000"))

	// 2. Environment variable set -> overrides config file (uppercase underscore pattern also works)
	_ = genv.Set(`SERVER_ADDRESS`, `0.0.0.0:8080`)
	defer func() { _ = genv.Remove(`SERVER_ADDRESS`) }()
	fmt.Println("from env:", c.MustGetEffective(ctx, `SERVER_ADDRESS`, ":9000"))

	// 3. Command-line flag set -> overrides both env var and config file
	gcmd.Init(append(os.Args, `--server.address=0.0.0.0:9090`)...)
	v, err := c.GetEffective(ctx, key, ":9000")
	if err != nil {
		panic(err)
	}
	fmt.Println("from cmd:", v)

	// 4. Absent from all sources -> returns default value
	fmt.Println("from default:", c.MustGetEffective(ctx, `server.timeout`, 30))
}
```

Output:

```text
from config: 127.0.0.1:8000
from env: 0.0.0.0:8080
from cmd: 0.0.0.0:9090
from default: 30
```

## `GetWithEnv`

- Description:
  - `GetWithEnv` **first reads from the configuration object (`Adapter`)**. Only when the configuration key is not found (`value == nil`, or the config file is absent with `gcode.CodeNotFound`) does it fall back to reading the environment variable, and finally to `def` if neither exists.
  - Key normalization rules:
    - When querying the config file (`v2.10.3+`): `pattern` is converted to lowercase and `_` is replaced with `.` (e.g., `SERVER_ADDRESS` -> `server.address`).
    - When querying environment variables: `pattern` is converted to uppercase and `.` is replaced with `_` (e.g., `env.test` -> `ENV_TEST`).

:::warning Priority Difference Warning
Since `v2.10.0` (`#4647`) restored the default priority behavior, `GetWithEnv` and `MustGetWithEnv` treat the **configuration file (`Adapter`) as the highest priority**, using environment variables strictly as a fallback when the key is missing from configuration. If the key exists in the configuration file, setting an environment variable with the same name will **not** override it.

If you need environment variables to **override** configuration file values, you must use **`GetEffective` / `MustGetEffective`**.
:::

- Signature:

```go
func (c *Config) GetWithEnv(ctx context.Context, pattern string, def ...any) (*gvar.Var, error)
```

- Example:

```go
func ExampleConfig_GetWithEnv() {
	var (
		key = `env.test`
		ctx = gctx.New()
	)
	v, err := g.Cfg().GetWithEnv(ctx, key)
	if err != nil {
		panic(err)
	}
	fmt.Printf("env:%s\n", v)
	if err = genv.Set(`ENV_TEST`, "gf"); err != nil {
		panic(err)
	}
	v, err = g.Cfg().GetWithEnv(ctx, key)
	if err != nil {
		panic(err)
	}
	fmt.Printf("env:%s", v)

	// Output:
	// env:
	// env:gf
}
```

## `MustGetWithEnv`

- Description: `MustGetWithEnv` shares the exact behavior and priority of `GetWithEnv`, returning `*gvar.Var` directly and panicking if any non-`CodeNotFound` error occurs internally.
- Signature:

```go
func (c *Config) MustGetWithEnv(ctx context.Context, pattern string, def ...any) *gvar.Var
```

- Example:

```go
func ExampleConfig_MustGetWithEnv() {
	var (
		key = `env.test`
		ctx = gctx.New()
	)
	v := g.Cfg().MustGetWithEnv(ctx, key)

	fmt.Printf("env:%s\n", v)
	if err := genv.Set(`ENV_TEST`, "gf"); err != nil {
		panic(err)
	}
	v = g.Cfg().MustGetWithEnv(ctx, key)

	fmt.Printf("env:%s", v)

	// Output:
	// env:
	// env:gf
}
```

## `GetWithCmd`

- Description:
  - Similar to `GetWithEnv`, `GetWithCmd` **first reads from the configuration object (`Adapter`)**. Only when the configuration key is not found (`value == nil`, or `gcode.CodeNotFound`) does it fall back to command-line options, and finally to `def`.
  - Key normalization rules: Both configuration lookups and command-line option lookups convert `pattern` to lowercase and replace `_` with `.` (e.g., `CMD_TEST` -> `cmd.test`, matching `--cmd.test=value`).

:::warning Priority and Empty-Value Check Warning
1. **Priority**: Since `v2.10.0` (`#4647`) restored the default behavior, `GetWithCmd` and `MustGetWithCmd` treat the **configuration file as the highest priority**; command-line arguments act only as a fallback and will **not** override values already present in the configuration file. To let command-line arguments override configuration files, use **`GetEffective` / `MustGetEffective`**.
2. **Empty-value handling**: `GetWithCmd` checks `command.GetOpt(cmdKey) != ""` (requiring a non-empty string), whereas `GetEffective` checks `command.ContainsOpt(cmdKey)` (detecting option presence even when the value is an empty string).
:::

- Signature:

```go
func (c *Config) GetWithCmd(ctx context.Context, pattern string, def ...any) (*gvar.Var, error)
```

- Example:

```go
func ExampleConfig_GetWithCmd() {
	var (
		key = `cmd.test`
		ctx = gctx.New()
	)
	v, err := g.Cfg().GetWithCmd(ctx, key)
	if err != nil {
		panic(err)
	}
	fmt.Printf("cmd:%s\n", v)
	// Re-Initialize custom command arguments.
	os.Args = append(os.Args, fmt.Sprintf(`--%s=yes`, key))
	gcmd.Init(os.Args...)
	// Retrieve the configuration and command option again.
	v, err = g.Cfg().GetWithCmd(ctx, key)
	if err != nil {
		panic(err)
	}
	fmt.Printf("cmd:%s", v)

	// Output:
	// cmd:
	// cmd:yes
}
```

## `MustGetWithCmd`

- Description: `MustGetWithCmd` shares the exact behavior and priority of `GetWithCmd`, returning `*gvar.Var` directly and panicking if any non-`CodeNotFound` error occurs internally.
- Signature:

```go
func (c *Config) MustGetWithCmd(ctx context.Context, pattern string, def ...any) *gvar.Var
```

- Example:

```go
func ExampleConfig_MustGetWithCmd() {
	var (
		key = `cmd.test`
		ctx = gctx.New()
	)
	v := g.Cfg().MustGetWithCmd(ctx, key)

	fmt.Printf("cmd:%s\n", v)
	// Re-Initialize custom command arguments.
	os.Args = append(os.Args, fmt.Sprintf(`--%s=yes`, key))
	gcmd.Init(os.Args...)
	// Retrieve the configuration and command option again.
	v = g.Cfg().MustGetWithCmd(ctx, key)

	fmt.Printf("cmd:%s", v)

	// Output:
	// cmd:
	// cmd:yes
}
```

## `Data`

- Description: `Data` retrieves all configuration data from the configuration object and returns it as `map[string]any`.
- Signature:

```go
func (c *Config) Data(ctx context.Context) (data map[string]any, err error)
```

- Example:

```go
func ExampleConfig_Data() {
	ctx := gctx.New()
	content := `
v1    = 1
v2    = "true"
v3    = "off"
v4    = "1.23"
array = [1,2,3]
[redis]
      disk  = "127.0.0.1:6379,0"
      cache = "127.0.0.1:6379,1"
`
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	c.GetAdapter().(*gcfg.AdapterFile).SetContent(content)
	defer c.GetAdapter().(*gcfg.AdapterFile).ClearContent()

	data, err := c.Data(ctx)
	if err != nil {
		panic(err)
	}
	fmt.Println(data)

	// Output:
	// map[array:[1 2 3] redis:map[cache:127.0.0.1:6379,1 disk:127.0.0.1:6379,0] v1:1 v2:true v3:off v4:1.23]
}
```

## `MustData`

- Description: `MustData` retrieves all configuration data as `map[string]any`, panicking directly if an error occurs internally.
- Signature:

```go
func (c *Config) MustData(ctx context.Context) map[string]any
```

- Example:

```go
func ExampleConfig_MustData() {
	ctx := gctx.New()
	content := `
v1    = 1
v2    = "true"
v3    = "off"
v4    = "1.23"
array = [1,2,3]
[redis]
      disk  = "127.0.0.1:6379,0"
      cache = "127.0.0.1:6379,1"
`
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	c.GetAdapter().(*gcfg.AdapterFile).SetContent(content)
	defer c.GetAdapter().(*gcfg.AdapterFile).ClearContent()

	data := c.MustData(ctx)
	fmt.Println(data)

	// Output:
	// map[array:[1 2 3] redis:map[cache:127.0.0.1:6379,1 disk:127.0.0.1:6379,0] v1:1 v2:true v3:off v4:1.23]
}
```

## `Get`

- Description: `Get` retrieves configuration data by hierarchical `pattern` and returns a generic `*gvar.Var`. Passing `""` or `"."` returns all configuration data. If the key is not found (`nil`) and `def` is provided, `def[0]` is returned.
- Signature:

```go
func (c *Config) Get(ctx context.Context, pattern string, def ...any) (*gvar.Var, error)
```

- Example:

```go
func ExampleConfig_Get() {
	ctx := gctx.New()
	content := `
v1    = 1
v2    = "true"
v3    = "off"
v4    = "1.23"
array = [1,2,3]
[redis]
      disk  = "127.0.0.1:6379,0"
      cache = "127.0.0.1:6379,1"
`
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	c.GetAdapter().(*gcfg.AdapterFile).SetContent(content)
	defer c.GetAdapter().(*gcfg.AdapterFile).ClearContent()

	data, err := c.Get(ctx, "redis")
	if err != nil {
		panic(err)
	}
	fmt.Println(data)

	// Output:
	// {"cache":"127.0.0.1:6379,1","disk":"127.0.0.1:6379,0"}
}
```

## `MustGet`

- Description: `MustGet` behaves like `Get`, returning only `*gvar.Var`. If the configuration file does not exist or any other error occurs, it panics directly—check `Available` first or handle panics appropriately.
- Signature:

```go
func (c *Config) MustGet(ctx context.Context, pattern string, def ...any) *gvar.Var
```

- Example:

```go
func ExampleConfig_MustGet() {
	ctx := gctx.New()
	content := `
v1    = 1
v2    = "true"
v3    = "off"
v4    = "1.23"
array = [1,2,3]
[redis]
      disk  = "127.0.0.1:6379,0"
      cache = "127.0.0.1:6379,1"
`
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}
	c.GetAdapter().(*gcfg.AdapterFile).SetContent(content)
	defer c.GetAdapter().(*gcfg.AdapterFile).ClearContent()

	data := c.MustGet(ctx, "redis")
	fmt.Println(data)

	// Output:
	// {"cache":"127.0.0.1:6379,1","disk":"127.0.0.1:6379,0"}
}
```

## `GetAdapter`

- Description: `GetAdapter` retrieves the active underlying `gcfg.Adapter` instance (a newly created `Config` uses `*gcfg.AdapterFile` with default filename `gcfg.DefaultConfigFileName`, i.e., `"config"`). For details on adapters, see [Configuration - Interface](https://goframe.org/en/docs/core/gcfg-interface).
- Signature:

```go
func (c *Config) GetAdapter() Adapter
```

- Example:

```go
func ExampleConfig_GetAdapter() {
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}

	adapter := c.GetAdapter()
	fmt.Printf("%T\n", adapter)
	if fileAdapter, ok := adapter.(*gcfg.AdapterFile); ok {
		fmt.Println(fileAdapter.GetFileName())
	}

	// Output:
	// *gcfg.AdapterFile
	// config
}
```

## `SetAdapter`

- Description: `SetAdapter` replaces the underlying adapter implementation of the current `Config` object—for example, switching to in-memory `AdapterContent` or remote configuration center adapters such as `Apollo`, `Nacos`, `Consul`, `Polaris`, or `Kubernetes ConfigMap` (see [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib)).
- Signature:

```go
func (c *Config) SetAdapter(adapter Adapter)
```

- Example:

```go
func ExampleConfig_SetAdapter() {
	ctx := gctx.New()
	c, err := gcfg.New()
	if err != nil {
		panic(err)
	}

	adapter, err := gcfg.NewAdapterContent(`{"app":{"env":"prod"}}`)
	if err != nil {
		panic(err)
	}
	c.SetAdapter(adapter)
	fmt.Printf("%T\n", c.GetAdapter())
	fmt.Println(c.MustGet(ctx, "app.env"))

	// Output:
	// *gcfg.AdapterContent
	// prod
}
```
