---
title: "Configuration - Object"
url: "https://goframe.org/en/docs/core/gcfg-cfg"
markdown_url: "https://goframe.org/en/docs/core/gcfg-cfg.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Configuration"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to acquiring and using configuration management objects in GoFrame via g.Cfg() and gcfg.Instance() singletons, covering dot-delimited hierarchical access, automatic extension-based file lookup and hot-reload caching, and the exact file resolution and error behavior when using named singletons in multi-file setups."
keywords: ["GoFrame", "GoFrame Framework", "Configuration Management", "gcfg", "Global Configuration", "Singleton Pattern", "g.Cfg", "gcfg.Instance", "MySQL Database", "Configuration Reading", "Auto Search", "Multi-File Config", "Available", "CodeNotFound", "Hierarchical Access"]
---

# Configuration - Object

We recommend using the singleton pattern to obtain configuration management objects. You can conveniently access the default global configuration singleton via `g.Cfg()`, or use the `gcfg` package independently via `gcfg.Instance()` (`g.Cfg(name...)` delegates directly to `gcfg.Instance(name...)`).

## Using `g.Cfg`

Let's look at an example demonstrating how to read global configuration data. Global configuration is shared across framework components and is consistently accessed via `g.Cfg()`. Below is a default global configuration file (such as `config.yaml`) containing the template engine directory setting and a `MySQL` database cluster configuration (one `master` and one `slave` node).

Configuration example:

```yaml
viewpath: "/home/www/templates/"
database:
  default:
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    role: "master"
  - link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    role: "slave"
```

Code example:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	v1, err := g.Cfg().Get(ctx, "viewpath")
	if err != nil {
		panic(err)
	}
	fmt.Println(v1)

	v2, err := g.Cfg().Get(ctx, "database.default.0.role")
	if err != nil {
		panic(err)
	}
	fmt.Println(v2)
}
```

The example above reads `viewpath` and the `role` of the `0`-th database node. Output after execution:

```text
/home/www/templates/
master
```

As shown, `g.Cfg()` returns the global default configuration manager singleton. Configuration entries can be accessed hierarchically using `.` (array indices start at `0`). The pattern `database.default.0.role` reads the `role` field of the `0`-th server in the `default` cluster under `database`.

## Using `gcfg.Instance`

You can also use the `gcfg` package independently without importing `g`, retrieving the singleton via `gcfg.Instance()`:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gcfg"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	fmt.Println(gcfg.Instance().MustGet(ctx, "viewpath"))
	fmt.Println(gcfg.Instance().MustGet(ctx, "database.default.0.role"))
}
```

## Auto Search Feature

By default, singletons created by `gcfg.Instance()` (and `g.Cfg()`) use `AdapterFile` and automatically search for configuration files in the following extension priority order:

`toml` -> `yaml` -> `yml` -> `json` -> `ini` -> `xml` -> `properties`

- **Default singleton (`g.Cfg()` / `g.Cfg("config")` / `gcfg.Instance()`)**: Uses `gcfg.DefaultInstanceName` (`"config"`), automatically searches for `config.toml/yaml/yml/json/ini/xml/properties` (customizable via environment variable `GF_GCFG_FILE` or CLI flag `--gf.gcfg.file`), caches the parsed content in memory, and refreshes the cache automatically when the local file changes.
- **Named singletons (multi-file scenarios)**: To simplify working with multiple configuration files, when a non-default instance name is passed (`name != ""` and `name != "config"`), `gcfg.Instance(name)` **unconditionally calls `adapterFile.SetFileName(name)`**. For example, `g.Cfg("redis")` searches for `redis` and `redis.toml/yaml/yml/json/ini/xml/properties`, loading and caching the file in memory once found.

:::warning Named Singletons Do Not Fall Back to the Default Config File
When using a custom singleton name (such as `g.Cfg("redis")` or `gcfg.Instance("redis")`), if no matching file (`redis.toml/yaml/yml/json/ini/xml/properties`) exists and no custom content was set via `SetContent`, it will **never fall back to the default configuration file (`config.toml` / `config.*`)**:

- Calling `Get` or `Data` returns an `error` with code `gcode.CodeNotFound`;
- Calling `MustGet` or `MustData` directly triggers a `panic`.

Before reading from a named singleton, check availability with `Available(ctx)` or explicitly handle the error returned by `Get`:

```go
ctx := gctx.New()
if g.Cfg("redis").Available(ctx) {
	fmt.Println(g.Cfg("redis").MustGet(ctx, "default.address"))
}
```
:::
