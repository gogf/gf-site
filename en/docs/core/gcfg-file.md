---
title: "Configuration - File"
url: "https://goframe.org/en/docs/core/gcfg-file"
markdown_url: "https://goframe.org/en/docs/core/gcfg-file.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to GoFrame gcfg default file-system adapter AdapterFile supporting TOML, YAML (YML), JSON, INI, XML, and PROPERTIES. Covers default file and path overrides via CLI flags and environment variables, full search priority across gres and local directories, public methods (SetViolenceCheck, Set, Clear, Dump, GetPaths, GetFilePath), and caching with automatic file-watcher recovery."
keywords: ["GoFrame", "GoFrame framework", "gcfg", "configuration management", "file configuration", "AdapterFile", "auto detect update", "directory configuration", "search priority", "gres", "SetViolenceCheck", "GetPaths", "GetFilePath", "GF_GCFG_FILE", "GF_GCFG_PATH", "multi-format support", "hierarchical access", "caching mechanism", "hot reload"]
---

# Configuration - File

The `gcfg` component uses an interface-based design, with `AdapterFile` as the default file-system implementation. Supported data file formats include `TOML/YAML(YML)/JSON/INI/XML/PROPERTIES`, allowing developers to choose whichever configuration file format fits their project best.

## Configuration File

### Default Configuration File

We recommend obtaining the configuration object via the singleton pattern. The singleton automatically searches configuration files across the supported extensions `toml/yaml/yml/json/ini/xml/properties`. By default, it locates and caches `config.toml/yaml/yml/json/ini/xml/properties`, automatically refreshing its cache whenever the file is modified externally.

To use a custom file name or format, call `SetFileName` (e.g., `default.yaml`, `default.json`, `default.xml`). For example, to read the `database` section from `default.yaml`:

```go
// Set the default configuration file to default.yaml
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetFileName("default.yaml")

// Subsequent reads will fetch content from default.yaml
g.Cfg().Get(ctx, "database")
```

### Default File Modification

:::tip
The configured file value can be either a file name or a complete absolute file path.
:::

You can change the default configuration file name in three ways:

1. Call the `SetFileName` method on `AdapterFile`;
2. Pass the command-line startup flag `--gf.gcfg.file`;
3. Set the environment variable `GF_GCFG_FILE`.

Assuming the executable is `./main`, you can change the default configuration file name (on `Linux` / `macOS`) as follows:

1. **Through Singleton Pattern**

```go
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetFileName("default.yaml")
```

2. **Through Command-Line Startup Parameter**

```shell
./main --gf.gcfg.file=config.prod.toml
```

3. **Through Environment Variable (commonly used in containers)**
   - Pass the environment variable inline at startup (**do NOT place a semicolon `;`** between the assignment and `./main`, otherwise the variable is not exported to the child process):

     ```shell
     GF_GCFG_FILE=config.prod.toml ./main
     ```

     Or export it explicitly first:

     ```shell
     export GF_GCFG_FILE=config.prod.toml
     ./main
     ```

   - Set the environment variable in Go code via the `genv` module:

     ```go
     genv.Set("GF_GCFG_FILE", "config.prod.toml")
     ```

     :::warning Initialization Timing Requirement
     `GF_GCFG_FILE` is read only when `AdapterFile` is first constructed (i.e., when `g.Cfg()` is initialized for the first time). Therefore, calling `genv.Set` **must happen before `g.Cfg()` is first initialized** (for example, inside an `init()` package imported at the very top of `main.go`). If `g.Cfg()` has already been initialized, call `SetFileName` directly instead.
     :::

## Configuration Directory

### Directory Configuration Method

The `gcfg` configuration manager supports flexible multi-directory auto-searching. Calling `SetPath` replaces the search directory list with a **single** directory path (and clears the cache). We recommend using `AddPath` to append multiple search directories; the manager searches them in registration order and stops at the first match. If no matching configuration file exists in any search directory, an error is returned.

### Default Search Priority and Directories

When `AdapterFile` resolves a configuration file (note that in-memory content configured via `SetContent` has the highest overall priority and bypasses file lookups), it searches in the following priority order:

1. **Resource Manager `gres` (highest file search priority)**:
   If static resources are bundled and loaded via `gres` (`!gres.IsEmpty()`), `AdapterFile` searches the resource manager first, trying path prefixes `""`, `"/"`, `"config/"`, `"config"`, `"/config"`, `"/config/"`, `"manifest/config/"`, `"manifest/config"`, `"/manifest/config"`, and `"/manifest/config/"` (both directly and combined with `searchPaths`).
2. **Default Local File System Search Directories**:
   When no exclusive directory is set via `gf.gcfg.path` / `GF_GCFG_PATH`, `NewAdapterFile` automatically registers the following directories in order, checking each directory's root, `config/`, and `manifest/config` subdirectories:
   1. **Current working directory `gfile.Pwd()` and its `config`, `manifest/config` subdirectories**: for example, if the working directory is `/home/www`:
      - `/home/www`
      - `/home/www/config`
      - `/home/www/manifest/config`
   2. **Current `main` source package directory `gfile.MainPkgPath()` and its `config`, `manifest/config` subdirectories** (effective only in a source development environment when the directory exists): for example, if the `main` package is at `/home/john/workspace/gf-app`:
      - `/home/john/workspace/gf-app`
      - `/home/john/workspace/gf-app/config`
      - `/home/john/workspace/gf-app/manifest/config`
   3. **Current executable binary directory `gfile.SelfDir()` and its `config`, `manifest/config` subdirectories**: for example, if the binary resides in `/tmp`:
      - `/tmp`
      - `/tmp/config`
      - `/tmp/manifest/config`
3. **Direct File Path Fallback**:
   If no file is found in `gres` or the search directories, and `fileNameOrPath` itself points to an existing local file, `gfile.RealPath` is used to locate it directly.

### Default Directory Modification

:::warning
The parameter specified here must be a directory path, not a file path.
:::

You can restrict configuration file searching to a single directory in three ways:

1. Call the `SetPath` method on `AdapterFile`;
2. Pass the command-line startup flag `--gf.gcfg.path`;
3. Set the environment variable `GF_GCFG_PATH`.

Assuming the executable is `./main`, you can change the search directory (on `Linux` / `macOS`) as follows:

1. **Through Singleton Pattern**

```go
g.Cfg().GetAdapter().(*gcfg.AdapterFile).SetPath("/opt/config")
```

2. **Through Command-Line Startup Parameter**

```shell
./main --gf.gcfg.path=/opt/config/
```

3. **Through Environment Variable (commonly used in containers)**
   - Pass the environment variable inline at startup (**do NOT place a semicolon `;`** between the assignment and `./main`):

     ```shell
     GF_GCFG_PATH=/opt/config/ ./main
     ```

     Or export it explicitly first:

     ```shell
     export GF_GCFG_PATH=/opt/config/
     ./main
     ```

   - Set the environment variable in Go code via the `genv` module:

     ```go
     genv.Set("GF_GCFG_PATH", "/opt/config")
     ```

     :::warning Initialization Timing Requirement
     Just like `GF_GCFG_FILE`, setting `GF_GCFG_PATH` via `genv.Set` **must execute before `g.Cfg()` is first initialized**. If `g.Cfg()` is already initialized, call `SetPath` or `AddPath` directly.
     :::

## Content Configuration

`AdapterFile` also supports configuring raw in-memory content directly instead of reading from disk, which is useful for programmatic overrides or testing:

```go
func (a *AdapterFile) SetContent(content string, fileNameOrPath ...string)
func (a *AdapterFile) GetContent(fileNameOrPath ...string) string
func (a *AdapterFile) RemoveContent(fileNameOrPath ...string)
func (a *AdapterFile) ClearContent()
```

This content configuration takes effect globally and has higher priority than disk files or `gres` embedded files. For example, if you call `SetContent("v = 1", "config.toml")` while a `config.toml` file also exists on disk, only the content set via `SetContent` will be used and the disk file will be ignored. Calling `SetContent`, `RemoveContent`, or `ClearContent` also notifies registered `WatcherAdapter` listeners.

## Common Public Methods

In addition to file name, path, and content management methods, `AdapterFile` exposes several useful control and diagnostic methods (typically accessed via `adapter := g.Cfg().GetAdapter().(*gcfg.AdapterFile)`):

| Method Signature | Description |
| --- | --- |
| `SetViolenceCheck(check bool)` | Enables or disables hierarchical conflict checking (required when key names themselves contain the `.` separator). Defaults to `false`; enabling it incurs extra overhead and calls `Clear()` to flush the cache. Avoid `.` in key names whenever possible |
| `Set(pattern string, value any) error` | Updates a configuration value in memory at runtime using hierarchical `pattern` (`.`-delimited by default) and notifies `WatcherAdapter` listeners (`OperationSet`). Note: runtime updates only affect the in-memory cache and will be overwritten if the underlying file changes and reloads |
| `Clear()` | Clears all cached parsed configuration files in memory, forcing the next read to reload from disk, and notifies `WatcherAdapter` listeners (`OperationClear`) |
| `Dump()` | Prints the currently parsed configuration content to stdout in a human-readable format for debugging |
| `GetPaths() []string` | Returns the slice of directory paths currently configured on `AdapterFile` |
| `GetFilePath(fileNameOrPath ...string) (filePath string, err error)` | Resolves and returns the absolute file path (or `gres` resource path) for the specified file name (or default file name if omitted). Automatically tries `toml/yaml/yml/json/ini/xml/properties` when no supported suffix is present; returns `gcode.CodeNotFound` listing searched paths on failure |

Usage example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	adapter := g.Cfg().GetAdapter().(*gcfg.AdapterFile)

	// Inspect current search paths and the resolved config file path
	fmt.Println("search paths:", adapter.GetPaths())
	if filePath, err := adapter.GetFilePath(); err == nil {
		fmt.Println("resolved config file:", filePath)
	}

	// Enable violence check if literal keys contain "." (e.g., "app.feature.v1")
	adapter.SetViolenceCheck(true)

	// Dynamically update an in-memory configuration value (does not modify the file on disk)
	_ = adapter.Set("server.address", ":8080")
	fmt.Println("address:", g.Cfg().MustGet(ctx, "server.address").String())

	// Print parsed configuration content for debugging
	adapter.Dump()

	// Clear cache to force reload on the next read
	adapter.Clear()
}
```

## Hierarchical Access

With the default file system implementation, `gcfg` supports hierarchical configuration access using `.` by default, where `pattern` follows the exact same syntax as [General Codec (gjson)](https://goframe.org/en/docs/components/encoding-gjson). Given the following `config.yaml`:

```yaml
server:
  address:    ":8199"
  serverRoot: "resource/public"

database:
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/focus"
    debug:  true
```

Hierarchical reads work as follows:

```go
// :8199
g.Cfg().Get(ctx, "server.address")

// true
g.Cfg().Get(ctx, "database.default.debug")
```

## Precautions

In `Go`, `map` and `slice` are reference types: mutating a key-value pair or slice element mutates the underlying data structure. For performance reasons, certain `gcfg` getter methods return `map` or `slice` values without performing a deep copy, so mutating the returned value will also modify `gcfg`'s underlying cached data.

For example:

Configuration file (`config.json`):

```json
{"map":{"key":"value"}, "slice":[59,90]}
```

Example code:

```go
var ctx = gctx.New()

m := g.Cfg().MustGet(ctx, "map").Map()
fmt.Println(m)

// Change the key-value pair
m["key"] = "john"

// Underlying cached map is also modified
fmt.Println(g.Cfg().MustGet(ctx, "map").Map())

s := g.Cfg().MustGet(ctx, "slice").Slice()
fmt.Println(s)

// Change the value at index 0
s[0] = 100

// Underlying cached slice is also modified
fmt.Println(g.Cfg().MustGet(ctx, "slice").Slice())

// output:
// map[key:value]
// map[key:john]
// [59 90]
// [100 90]
```

## Detecting Updates

The configuration manager uses a **caching mechanism**: once a configuration file is read for the first time, its parsed content is cached in memory so subsequent reads are served directly from memory. At the same time, `AdapterFile` attaches a `gfsnotify` **auto-detect update watcher** to local files (embedded files loaded from `gres` do not attach filesystem watchers). Whenever the file changes externally, the cache is invalidated immediately and all registered `WatcherAdapter` callbacks and `Loader[T]` instances are notified.

:::info Automatic File Watcher Recovery Since `v2.10.4` (PR `#4923`)
Starting from `GoFrame v2.10.4`, `AdapterFile` improves file-watching resilience in two key scenarios:
- **Retains watch after parse errors**: Even if an edit produces invalid syntax (e.g., broken `YAML`/`JSON`) and causes reload to fail, `AdapterFile` still registers/retains the file watcher. Once the file is fixed, cache invalidation and `WatcherAdapter` / `Loader[T]` callbacks recover automatically without restarting the process.
- **Re-arms watch after atomic replacement or recreation**: When a file is replaced atomically via temp-file + `rename` (common with text editors or container volume swaps) or deleted and recreated, `AdapterFile` automatically re-arms the underlying `gfsnotify` watch (retrying asynchronously up to 100 times at 1ms intervals if the file is momentarily absent), clears stale cache, and emits an `OperationCreate` notification once restored.
:::

## Related Documentation

- [Configuration - Methods](https://goframe.org/en/docs/core/gcfg-funcs)
- [Configuration - Watcher Callback](https://goframe.org/en/docs/core/gcfg-watcher)
- [Configuration - Loader](https://goframe.org/en/docs/core/gcfg-loader)
- [Configuration - AdapterFile](https://goframe.org/en/docs/core/gcfg-interface-adapter-file)
- [Configuration - Config Center Adapters](https://goframe.org/en/docs/core/gcfg-interface-adapter-contrib)
