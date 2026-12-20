---
title: "Configuration - Methods"
url: "https://goframe.org/en/docs/web/server-config-funcs"
markdown_url: "https://goframe.org/en/docs/web/server-config-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Server Configuration"
published: "2024-11-24"
updated: "2026-12-18"
description: "A guide to configuring GoFrame HTTP Server programmatically via Go methods. Covers ServerConfig, SetConfig, SetConfigWithMap versus ConfigFromMap (including readable byte-size string conversion), ServerConfig fields without dedicated Set* methods (such as AutoDecodingBodyDisabled added in v2.10.6 and Cookie security options), and configuring the server logger via s.Logger().SetConfigWithMap."
keywords: ["GoFrame", "GoFrame Framework", "Server Configuration", "SetConfig", "SetConfigWithMap", "ConfigFromMap", "ServerConfig", "AutoDecodingBodyDisabled", "CookieSameSite", "Logger Configuration", "Configuration Methods", "ghttp", "HTTP Server", "Server Settings", "Size String"]
---

# Configuration - Methods

## Configuration Object

Configuration object definition: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)

## Configuration Methods

Method list: [https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Server](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Server)

Brief overview:

1. Configure options in batch via `SetConfig` or `SetConfigWithMap`.
2. Configure individual common options via `Server`'s `Set*` / `Enable*` / `Add*` methods.
3. Note that configuration cannot be modified after the `Server` calls `Start` / `Run` to ensure concurrency safety.

:::note
Not every field in `ServerConfig` has a dedicated `Set*` method. The following fields do **not** have standalone `Set*` methods and must be set via `SetConfig`, `SetConfigWithMap`, or a configuration file:

- `AutoDecodingBodyDisabled` (**added in `v2.10.6`**, disables implicit JSON/XML body sniffing when `Content-Type` does not declare JSON/XML)
- `CookieSameSite`, `CookieSecure`, `CookieHttpOnly` (global Cookie security attributes)
- `ErrorLogPattern`, `AccessLogPattern` (error and access log filename patterns)
- `SessionPath` (file-based session storage directory; in code you can alternatively call `s.SetSessionStorage(gsession.NewStorageFile(path, ttl))`)
- `PProfEnabled`, `PProfPattern` (no `SetPProfEnabled`/`SetPProfPattern` methods; in code you can call `s.EnablePProf(pattern...)` directly, or configure them via `SetConfig`/`SetConfigWithMap`/config file)
:::

### `SetConfigWithMap` Method

Use `SetConfigWithMap` to set or update specific `Server` options via `Key-Value` pairs while keeping all unspecified options at their current (or default) values. Keys correspond to `ServerConfig` struct field names, are case-insensitive, and support `-`, `_`, or space word separators. See [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct) for matching details.

Simple example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	s := g.Server()
	_ = s.SetConfigWithMap(g.Map{
		"Address":    ":8000",
		"ServerRoot": "/var/www/MyServerRoot",
	})
	s.Run()
}
```

The key `ServerRoot` can equally be written as `serverRoot`, `server-root`, `server_root`, or `server root`, and the same applies to all other properties.

A more complete example (including readable size strings, Cookie security flags, and `autoDecodingBodyDisabled` added in `v2.10.6`):

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	s := g.Server()
	_ = s.SetConfigWithMap(g.Map{
		"address":                  ":8000",
		"serverRoot":               "/var/www/Server",
		"indexFiles":               g.Slice{"index.html", "main.html"},
		"accessLogEnabled":         true,
		"errorLogEnabled":          true,
		"pprofEnabled":             true,
		"logPath":                  "/var/log/ServerLog",
		"sessionIdName":            "MySessionId",
		"sessionPath":              "/tmp/MySessionStoragePath",
		"sessionMaxAge":            24 * time.Hour,
		"cookieSameSite":           "lax",
		"cookieSecure":             true,
		"cookieHttpOnly":           true,
		"maxHeaderBytes":           "20KB",
		"clientMaxBodySize":        "200MB",
		"formParsingMemory":        "10MB",
		"dumpRouterMap":            false,
		"autoDecodingBodyDisabled": true,
	})
	s.Run()
}
```

:::tip
**Difference between `SetConfigWithMap` and `ConfigFromMap` for size strings**:

- `s.SetConfigWithMap(m)` automatically converts `MaxHeaderBytes`, `ClientMaxBodySize`, and `FormParsingMemory` via `gfile.StrToSize`, so human-readable size strings like `"20KB"`, `"200MB"`, `"10MB"`, or `"512kb"` work out of the box.
- `ghttp.ConfigFromMap(m)` converts the map directly via `gconv.Struct(m, &config)` and does **not** parse size unit strings; pass integer byte counts (such as `200 * 1024 * 1024`) when using `ConfigFromMap`.
:::

### `SetConfig` Method

You can also start from `ghttp.NewConfig()`, modify the fields you need, and pass the struct to `s.SetConfig(cfg)`:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	cfg := ghttp.NewConfig()
	cfg.Address = ":8000"
	cfg.CookieSameSite = "lax"
	cfg.CookieSecure = true
	cfg.CookieHttpOnly = true
	cfg.AutoDecodingBodyDisabled = true
	_ = s.SetConfig(cfg)
	s.Run()
}
```

### Configuring the `Server` Logger in Code

While configuration files automatically parse the nested `server.logger` node into the server's logger, `s.SetConfigWithMap(...)` in Go code does not parse a nested `"logger"` map. To configure the server's internal logger (rotation, file pattern, stdout color, etc.) in code, call `s.Logger().SetConfigWithMap(...)` directly (or replace it with `s.SetLogger(customLogger)`):

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	s := g.Server()
	s.SetPort(8000)
	_ = s.Logger().SetConfigWithMap(g.Map{
		"path":                 "/var/log/server",
		"file":                 "{Y-m-d}.log",
		"stdout":               false,
		"rotateSize":           "100M",
		"rotateBackupLimit":    10,
		"rotateBackupExpire":   "60d",
		"rotateBackupCompress": 9,
	})
	s.Run()
}
```
