---
title: "Configuration - Loader"
url: "https://goframe.org/en/docs/core/gcfg-loader"
markdown_url: "https://goframe.org/en/docs/core/gcfg-loader.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2026-01-27"
updated: "2026-12-18"
description: "A detailed guide to GoFrame gcfg generic configuration loader Loader[T] introduced in v2.10.0, providing Spring Boot @ConfigurationProperties-like strongly-typed struct binding, automatic hot-reload watching, chainable callbacks, custom converters, and error handling. Covers complete API method signatures, default values with SetReuseTargetStruct, and integration with local files and remote config center adapters."
keywords: ["GoFrame", "GoFrame framework", "configuration management", "gcfg", "Loader", "config loader", "auto binding", "config watching", "type safety", "generic config", "hot reload", "WatcherAdapter", "SetReuseTargetStruct", "OnChange", "SetConverter", "MustLoadAndWatch", "Spring Boot", "ConfigurationProperties"]
---

# Configuration - Loader

`Loader` is a universal configuration manager provided by the `gcfg` component, available starting from version `v2.10.0`. It provides configuration loading, monitoring, updating, and management functionality similar to `Spring Boot`'s `@ConfigurationProperties`.

## Features

- **Generic Support**: Uses `Go` generics to provide type-safe configuration binding
- **Configuration Loading**: Loads data from configuration sources and automatically binds it to structs
- **Configuration Monitoring**: Automatically monitors configuration changes and updates in real time (built on the `WatcherAdapter` interface)
- **Custom Converters**: Supports custom data conversion functions
- **Callback Handling**: Supports callback functions for configuration changes
- **Error Handling**: Provides flexible error handling mechanisms
- **Method Chaining**: `OnChange`, `SetConverter`, `SetWatchErrorHandler`, and `SetReuseTargetStruct` all return `*Loader[T]` for fluent chaining

## Basic Usage

### Method 1: Using Global Configuration Object

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

type AppConfig struct {
	Name     string       `json:"name"`
	Version  string       `json:"version"`
	Server   ServerConfig `json:"server"`
	Database DBConfig     `json:"database"`
}

type ServerConfig struct {
	Host string `json:"host"`
	Port int    `json:"port"`
}

type DBConfig struct {
	Host     string `json:"host"`
	Port     int    `json:"port"`
	Username string `json:"username"`
	Password string `json:"password"`
}

func main() {
	ctx := gctx.New()

	// Create Loader instance using global configuration
	loader := gcfg.NewLoader[AppConfig](g.Cfg(), "")

	// Load and watch configuration
	loader.MustLoadAndWatch(ctx, "app-config-watcher")

	// Get configuration
	config := loader.Get()
	fmt.Printf("Application Name: %s\n", config.Name)
	fmt.Printf("Server Address: %s:%d\n", config.Server.Host, config.Server.Port)
}
```

### Method 2: Using Independent Configuration Adapter

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

type AppConfig struct {
	Name    string       `json:"name"`
	Version string       `json:"version"`
	Server  ServerConfig `json:"server"`
}

type ServerConfig struct {
	Host string `json:"host"`
	Port int    `json:"port"`
}

func main() {
	ctx := gctx.New()

	// Create independent configuration file adapter
	adapter, err := gcfg.NewAdapterFile("config.yaml")
	if err != nil {
		panic(err)
	}

	// Use adapter to create Loader
	loader := gcfg.NewLoaderWithAdapter[AppConfig](adapter, "")

	// Load and watch configuration
	loader.MustLoadAndWatch(ctx, "app-watcher")

	// Get configuration
	config := loader.Get()
	fmt.Printf("Application: %s v%s\n", config.Name, config.Version)
}
```

:::tip Working with Remote Config Centers
When using an official remote config center adapter (`apollo`, `consul`, `kubecm`, `nacos`, `polaris`), make sure to explicitly set `Watch: true` during adapter initialization; otherwise remote updates will not trigger `Loader` hot reloads. See [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib) for details.
:::

## Configuration File Example

Here is an example of the configuration file `config.yaml`:

```yaml
name: "MyApp"
version: "1.0.0"
server:
  host: "127.0.0.1"
  port: 8080
database:
  host: "localhost"
  port: 3306
  username: "root"
  password: "123456"
```

## Advanced Features

### Monitoring Specific Configuration Keys

If you only want to monitor a specific section of the configuration file, specify the `propertyKey` parameter:

```go
// Only monitor and load the server configuration section
loader := gcfg.NewLoader[ServerConfig](g.Cfg(), "server")
loader.MustLoadAndWatch(ctx, "server-watcher")

config := loader.Get()
fmt.Printf("Server Configuration: %s:%d\n", config.Host, config.Port)
```

Corresponding configuration file:

```yaml
server:
  host: "127.0.0.1"
  port: 8080
database:
  host: "localhost"
  port: 3306
```

### Configuration Change Callback

When configuration is loaded or updated, you can execute custom logic through a callback function (`OnChange` returns `*Loader[T]` for method chaining):

```go
loader := gcfg.NewLoader[AppConfig](g.Cfg(), "").
	OnChange(func(updated AppConfig) error {
		fmt.Printf("Configuration updated, new application name: %s\n", updated.Name)

		// Additional logic can be executed here, such as:
		// - Reconnect to database
		// - Update cache
		// - Notify other services

		return nil
	})

// Load and watch
loader.MustLoadAndWatch(ctx, "my-watcher")
```

:::note Invocation Timing
`OnChange` is invoked after every successful `Load`, including both the initial `Load` / `MustLoad` / `MustLoadAndWatch` call and subsequent reloads triggered by watchers.
:::

### Custom Converter

If you need to perform custom processing on configuration data, configure a custom converter via `SetConverter` (requires importing `github.com/gogf/gf/v2/util/gconv`):

```go
loader := gcfg.NewLoader[AppConfig](g.Cfg(), "").
	SetConverter(func(data any, target *AppConfig) error {
		// Custom conversion logic
		// For example: decrypt encrypted configuration items, format special fields, etc.

		// Use default conversion
		if err := gconv.Scan(data, target); err != nil {
			return err
		}

		// Additional processing
		if target.Server.Port == 0 {
			target.Server.Port = 8080 // Set default port
		}

		return nil
	})

loader.MustLoadAndWatch(ctx, "custom-converter-watcher")
```

### Error Handling

During monitoring, if configuration reloading fails, you can handle errors via `SetWatchErrorHandler`:

```go
loader := gcfg.NewLoader[AppConfig](g.Cfg(), "").
	SetWatchErrorHandler(func(ctx context.Context, err error) {
		g.Log().Errorf(ctx, "Configuration loading failed: %v", err)
		// Can send alert notifications, etc.
	})

loader.MustLoadAndWatch(ctx, "error-handler-watcher")
```

### Using Default Values

You can pass a struct pre-populated with default values when creating a `Loader`, together with `SetReuseTargetStruct(true)`:

```go
// Create configuration struct with default values
defaultConfig := &AppConfig{
	Name:    "DefaultApp",
	Version: "0.0.1",
	Server: ServerConfig{
		Host: "0.0.0.0",
		Port: 8080,
	},
}

// Create Loader with default configuration
// SetReuseTargetStruct(true): overlays loaded values onto defaultConfig instead of creating a fresh zero-valued struct
// Note: avoid empty YAML nodes (e.g., "appConfig:\n  server:" with no fields), which can zero out default values
loader := gcfg.NewLoader(g.Cfg(), "appConfig", defaultConfig).SetReuseTargetStruct(true)
loader.MustLoad(ctx)

// Fields omitted from the configuration file retain their default values
config := loader.Get()
```

:::note About `SetReuseTargetStruct` Default Value
Ever since `Loader` was introduced in `v2.10.0`, `SetReuseTargetStruct` has defaulted to `false` (to prevent data races with previously returned pointers from `GetPointer()`, each `Load` allocates a fresh zero-valued struct and replaces the internal pointer). Therefore, when passing a `targetStruct` containing default values, you must explicitly call `SetReuseTargetStruct(true)` for the defaults to take effect. When struct reuse is enabled, prefer reading snapshots via `Get()` rather than holding pointers from `GetPointer()` across concurrent reloads.
:::

## API Reference

### `NewLoader`

Creates a new `Loader` instance.

```go
func NewLoader[T any](config *Config, propertyKey string, targetStruct ...*T) *Loader[T]
```

**Parameters:**
- `config`: Configuration instance
- `propertyKey`: Configuration key to monitor (use `""` or `"."` to monitor all configurations)
- `targetStruct`: Optional target struct pointer (for setting default values; use together with `SetReuseTargetStruct(true)`)

### `NewLoaderWithAdapter`

Creates a `Loader` instance using an adapter.

```go
func NewLoaderWithAdapter[T any](adapter Adapter, propertyKey string, targetStruct ...*T) *Loader[T]
```

### `Load`

Loads data from the configuration source and binds it to the struct.

```go
func (l *Loader[T]) Load(ctx context.Context) error
```

### `MustLoad`

Similar to `Load`, but panics on error.

```go
func (l *Loader[T]) MustLoad(ctx context.Context)
```

### `Watch`

Starts monitoring configuration changes and automatically updates the struct. Requires the underlying adapter to implement `WatcherAdapter` and `name` to be non-empty.

```go
func (l *Loader[T]) Watch(ctx context.Context, name string) error
```

### `MustWatch`

Similar to `Watch`, but panics on error.

```go
func (l *Loader[T]) MustWatch(ctx context.Context, name string)
```

### `MustLoadAndWatch`

Convenience method that executes both `MustLoad` and `MustWatch`.

```go
func (l *Loader[T]) MustLoadAndWatch(ctx context.Context, name string)
```

### `Get`

Returns the current configuration struct (concurrency-safe value copy).

```go
func (l *Loader[T]) Get() T
```

### `GetPointer`

Returns a pointer to the current configuration struct (safe for read-only access; do not mutate the pointed struct).

```go
func (l *Loader[T]) GetPointer() *T
```

### `OnChange`

Sets a callback function invoked on configuration loads and changes. Returns `*Loader[T]` for method chaining.

```go
func (l *Loader[T]) OnChange(fn func(updated T) error) *Loader[T]
```

### `SetConverter`

Sets a custom conversion function. Returns `*Loader[T]` for method chaining.

```go
func (l *Loader[T]) SetConverter(converter func(data any, target *T) error) *Loader[T]
```

### `SetWatchErrorHandler`

Sets an error handler for failed reloads during watching. Returns `*Loader[T]` for method chaining.

```go
func (l *Loader[T]) SetWatchErrorHandler(errorFunc func(ctx context.Context, err error)) *Loader[T]
```

### `SetReuseTargetStruct`

Sets whether to reuse the same target struct across reloads (defaults to `false`, creating a fresh struct each load to avoid data races). Returns `*Loader[T]` for method chaining.

```go
func (l *Loader[T]) SetReuseTargetStruct(reuse bool) *Loader[T]
```

### `StopWatch`

Stops monitoring configuration changes and removes the registered watcher.

```go
func (l *Loader[T]) StopWatch(ctx context.Context) (bool, error)
```

### `IsWatching`

Returns whether configuration changes are currently being monitored.

```go
func (l *Loader[T]) IsWatching() bool
```

## Complete Example

Here is a complete application example demonstrating how to use `Loader` to manage application configuration:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

// AppConfig application configuration
type AppConfig struct {
	App      AppInfo      `json:"app"`
	Server   ServerConfig `json:"server"`
	Database DBConfig     `json:"database"`
	Redis    RedisConfig  `json:"redis"`
}

type AppInfo struct {
	Name    string `json:"name"`
	Version string `json:"version"`
	Debug   bool   `json:"debug"`
}

type ServerConfig struct {
	Host string `json:"host"`
	Port int    `json:"port"`
}

type DBConfig struct {
	Host     string `json:"host"`
	Port     int    `json:"port"`
	Database string `json:"database"`
	Username string `json:"username"`
	Password string `json:"password"`
}

type RedisConfig struct {
	Host     string `json:"host"`
	Port     int    `json:"port"`
	Database int    `json:"database"`
}

func main() {
	ctx := gctx.New()

	// Create Loader with chained callback and error handler
	loader := gcfg.NewLoader[AppConfig](g.Cfg(), "").
		OnChange(func(updated AppConfig) error {
			g.Log().Infof(ctx, "Configuration updated: %s v%s", updated.App.Name, updated.App.Version)
			return nil
		}).
		SetWatchErrorHandler(func(ctx context.Context, err error) {
			g.Log().Errorf(ctx, "Configuration loading failed: %v", err)
		})

	// Load and watch configuration
	loader.MustLoadAndWatch(ctx, "app-config")

	// Get and use configuration
	config := loader.Get()

	fmt.Printf("Application Info:\n")
	fmt.Printf("  Name: %s\n", config.App.Name)
	fmt.Printf("  Version: %s\n", config.App.Version)
	fmt.Printf("  Debug Mode: %v\n", config.App.Debug)

	fmt.Printf("\nServer Configuration:\n")
	fmt.Printf("  Address: %s:%d\n", config.Server.Host, config.Server.Port)

	fmt.Printf("\nDatabase Configuration:\n")
	fmt.Printf("  Address: %s:%d\n", config.Database.Host, config.Database.Port)
	fmt.Printf("  Database: %s\n", config.Database.Database)

	// Keep program running to monitor configuration changes
	select {}
}
```

Corresponding configuration file `config.yaml`:

```yaml
app:
  name: "MyApplication"
  version: "1.0.0"
  debug: true

server:
  host: "0.0.0.0"
  port: 8080

database:
  host: "localhost"
  port: 3306
  database: "mydb"
  username: "root"
  password: "123456"

redis:
  host: "localhost"
  port: 6379
  database: 0
```

## Usage Recommendations

1. **Type Safety**: Using `Loader` provides compile-time type checking, avoiding runtime type conversion errors.
2. **Configuration Monitoring**: Using configuration monitoring in production environments enables hot configuration updates without restarting the application.
3. **Error Handling**: Always set an error handler to ensure timely detection and handling of configuration loading failures.
4. **Configuration Separation**: For complex applications, it is recommended to separate configuration for different modules under different keys and load them independently with `propertyKey`.
5. **Default Values**: When providing default values for critical configuration items, explicitly call `SetReuseTargetStruct(true)` and prefer reading snapshots via `Get()`.
6. **Callback Functions**: Execute necessary resource update operations in configuration change callbacks, such as rebuilding connection pools or clearing caches.

## Related Documentation

- [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher)
- [Configuration - File](https://goframe.org/en/docs/core/gcfg-file)
- [Configuration - Interface](https://goframe.org/en/docs/core/gcfg-interface)
- [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib)
