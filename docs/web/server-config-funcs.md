---
title: "服务配置-配置方法"
url: "https://goframe.org/docs/web/server-config-funcs"
markdown_url: "https://goframe.org/docs/web/server-config-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 服务配置"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中通过代码方法配置HTTP Server的方式，涵盖ServerConfig对象、SetConfig、SetConfigWithMap与ConfigFromMap的差异（包括可读大小字符串自动转换）、无单独Set*方法的配置字段清单（如v2.10.6新增的AutoDecodingBodyDisabled及Cookie安全选项），以及通过s.Logger().SetConfigWithMap修改服务日志配置的方法。"
keywords: ["GoFrame", "GoFrame框架", "服务配置", "SetConfig", "SetConfigWithMap", "ConfigFromMap", "ServerConfig", "AutoDecodingBodyDisabled", "CookieSameSite", "Logger配置", "配置方法", "ghttp", "HTTP Server", "服务器配置", "字节大小字符串"]
---

# 服务配置-配置方法

## 配置对象

配置对象定义：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)

## 配置方法

方法列表：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Server](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Server)

简要说明：

1. 可以通过 `SetConfig` 或 `SetConfigWithMap` 批量设置配置项。
2. 常用配置也可以通过 `Server` 对象的 `Set*` / `Enable*` / `Add*` 方法单独设置。
3. 需要注意的是，配置项在 `Server` 执行 `Start` / `Run` 之后便不能再修改，以防止产生并发安全问题。

:::note
并非 `ServerConfig` 中的每一个字段都有对应的 `Set*` 方法。以下配置项**没有**独立的 `Set*` 方法，必须通过 `SetConfig`、`SetConfigWithMap` 或配置文件进行设置：

- `AutoDecodingBodyDisabled`（**`v2.10.6` 新增**，控制是否禁用未显式声明 JSON/XML Content-Type 时的请求体自动嗅探解析）
- `CookieSameSite`、`CookieSecure`、`CookieHttpOnly`（全局 Cookie 安全属性）
- `ErrorLogPattern`、`AccessLogPattern`（错误日志与访问日志文件名格式）
- `SessionPath`（文件 Session 存储目录；代码中也可通过 `s.SetSessionStorage(gsession.NewStorageFile(path, ttl))` 自定义）
- `PProfEnabled`、`PProfPattern`（无 `SetPProfEnabled`/`SetPProfPattern` 方法；代码中可直接调用 `s.EnablePProf(pattern...)` 启用，或通过配置结构体/Map/配置文件启用）
:::

### `SetConfigWithMap` 方法

我们可以使用 `SetConfigWithMap` 方法通过 `Key-Value` 键值对来设置或修改 `Server` 的特定配置，其余未指定的配置仍保持当前值（或默认值）。其中 `Key` 的名称对应 `ServerConfig` 结构体中的字段名称，不区分大小写，单词间也支持使用 `-` / `_` / 空格 连接，具体匹配规则可参考 [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct) 章节。

简单示例：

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

其中 `ServerRoot` 的键名也可以使用 `serverRoot`、`server-root`、`server_root`、`server root`，其他配置属性以此类推。

一个较完整的示例（含上传大小字符串、Cookie 安全选项及 `v2.10.6` 新增的 `autoDecodingBodyDisabled`）：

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
**`SetConfigWithMap` 与 `ConfigFromMap` 的大小字符串差异**：

- `s.SetConfigWithMap(m)` 内部会对 `MaxHeaderBytes`、`ClientMaxBodySize`、`FormParsingMemory` 三个字段自动调用 `gfile.StrToSize` 进行单位解析，因此可以直接传入 `"20KB"`、`"200MB"`、`"10MB"`、`"512kb"` 等人类可读的大小字符串。
- `ghttp.ConfigFromMap(m)` 仅直接调用 `gconv.Struct(m, &config)` 转换，**不支持**字符串大小单位自动转换；若使用 `ConfigFromMap`，上述三个字段必须传入整型字节数（例如 `200 * 1024 * 1024`）。
:::

### `SetConfig` 方法

也可以先通过 `ghttp.NewConfig()` 获取默认配置结构体，修改所需字段后再通过 `s.SetConfig(cfg)` 应用：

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

### 代码中配置 `Server` 日志组件

在配置文件中可以通过 `server.logger` 子节点配置服务日志组件的详细参数（如日志滚动切分、文件格式、颜色开关等），但在 Go 代码中 `s.SetConfigWithMap(...)` 不会解析嵌套的 `"logger"` Map。如果需要在代码中修改 `Server` 内置日志组件的配置，请直接调用 `s.Logger().SetConfigWithMap(...)`（或通过 `s.SetLogger(customLogger)` 替换）：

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
