---
title: "SameSite设置"
url: "https://goframe.org/docs/web/senior-same-site"
markdown_url: "https://goframe.org/docs/web/senior-same-site.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架HTTP服务器中配置Cookie SameSite跨站安全属性的三种完整方式，涵盖全局ServerConfig配置项（cookieSameSite、cookieSecure、cookieHttpOnly，自动作用于普通业务Cookie与框架默认Session Cookie）、单次写入使用r.Cookie.SetCookie配合ghttp.CookieOptions，以及底层r.Cookie.SetHttpCookie用法，同时说明不同策略模式的行为差异、跨协议跨站判定规则与SameSite=None必须搭配Secure与HTTPS安全访问的浏览器前提要求。"
keywords: ["SameSite设置", "GoFrame", "GoFrame框架", "ghttp", "Cookie", "CookieOptions", "ServerConfig", "cookieSameSite", "cookieSecure", "cookieHttpOnly", "SetCookie", "SetHttpCookie", "HTTPS", "Secure", "HttpOnly", "跨站请求", "Chrome89", "CSRF防护"]
---

# SameSite设置

## `SameSite` 介绍

`Cookie` 的 `SameSite` 属性用于控制浏览器在跨站请求中是否自动携带 `Cookie`，是防御 `CSRF`（跨站请求伪造）攻击和跨站信息泄露的重要安全机制。

`Go` 标准库 `net/http` 与 `GoFrame` 的 `ServerConfig.CookieSameSite` 对应关系如下：

| `ServerConfig.CookieSameSite` | Go 标准库常量 | 行为说明 |
| --- | --- | --- |
| `""` / `"default"` | `http.SameSiteDefaultMode` | 不显式输出 `SameSite` 属性，采用浏览器默认策略（现代浏览器通常默认为 `Lax`）。 |
| `"lax"` | `http.SameSiteLaxMode` | 允许安全的顶级跨站导航请求（如 `GET` 链接跳转）携带 `Cookie`，阻止跨站子请求（如 `POST` 表单、图片、`AJAX`）携带。 |
| `"strict"` | `http.SameSiteStrictMode` | 最严格模式，仅允许完全同站请求携带 `Cookie`，任何跨站场景均不发送。 |
| `"none"` | `http.SameSiteNoneMode` | 允许所有跨站请求携带 `Cookie`；**必须同时设置 `Secure: true` 且通过 `HTTPS` 访问**。 |

:::note
`Server.GetCookieSameSite()` 对配置值采用**小写精确匹配**（`"lax"`、`"none"`、`"strict"`），其他值或空字符串均回退为 `http.SameSiteDefaultMode`。
:::

### 参考文档

- [https://web.dev/samesite-cookies-explained/](https://web.dev/samesite-cookies-explained/)
- [https://web.dev/samesite-cookie-recipes/](https://web.dev/samesite-cookie-recipes/)
- [https://web.dev/schemeful-samesite/](https://web.dev/schemeful-samesite/)

### Chrome 89 起协议不同也属于跨站请求

从 `Chrome 89` 开始，浏览器启用了 Schemeful Same-Site 策略，即使域名相同，但协议不同（例如 `http://example.com` 与 `https://example.com`）也会被判定为跨站请求：

- [https://www.chromestatus.com/feature/5096179480133632](https://www.chromestatus.com/feature/5096179480133632)

## 设置方式

`GoFrame` 提供从全局统一配置到单次细粒度控制共三种 `SameSite` 设置方式。

### 方式一：全局 `ServerConfig` 配置（推荐）

`ghttp.ServerConfig` 原生内置了 `cookieSameSite`、`cookieSecure` 和 `cookieHttpOnly` 三个全局安全配置项，配置后会自动作用于：

1. 所有通过 `r.Cookie.Set(key, value)` 写入的业务 `Cookie`；
2. 框架自动维护的默认 `Session Cookie`（通过 `r.Cookie.SetSessionId(id)` 写入，默认键名为 `gfsessionid`）。

#### 通过配置文件设置

在 `config.yaml` 中配置 `server` 节点：

```yaml
server:
  address:        ":8080"
  cookieSameSite: "lax"    # 可选："lax"、"none"、"strict"（区分小写）
  cookieSecure:   true     # 仅通过 HTTPS 传输 Cookie
  cookieHttpOnly: true     # 禁止前端 JavaScript 读取 Cookie
```

#### 通过代码配置

`Server` 提供了读取方法 `GetCookieSameSite()`、`GetCookieSecure()`、`GetCookieHttpOnly()`，未提供单独的 `Set*` 方法，在代码中可通过 `s.SetConfig(...)` 或 `s.SetConfigWithMap(...)` 统一设置：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	_ = s.SetConfigWithMap(g.Map{
		"cookieSameSite": "lax",
		"cookieSecure":   false, // 本地 HTTP 调试可设为 false；生产 HTTPS 环境建议设为 true
		"cookieHttpOnly": true,
	})
	s.BindHandler("/", func(r *ghttp.Request) {
		// 自动继承 ServerConfig 中的 cookieSameSite、cookieSecure、cookieHttpOnly 配置
		r.Cookie.Set("test", "1234")
		r.Response.Write("ok")
	})
	s.SetAddr("127.0.0.1:8080")
	s.Run()
}
```

### 方式二：单次设置使用 `r.Cookie.SetCookie` + `ghttp.CookieOptions`

如需针对单个 `Cookie` 单独指定 `SameSite`、`Secure`、`HttpOnly` 属性，可使用 `r.Cookie.SetCookie` 的可选参数 `ghttp.CookieOptions`：

```go
type CookieOptions struct {
	SameSite http.SameSite // Cookie SameSite 属性
	Secure   bool          // Cookie Secure 属性
	HttpOnly bool          // Cookie HttpOnly 属性
}
```

完整示例：

```go
package main

import (
	"net/http"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Cookie.SetCookie(
			"token",
			"1234",
			"",
			"/",
			24*time.Hour,
			ghttp.CookieOptions{
				SameSite: http.SameSiteNoneMode,
				Secure:   true,
				HttpOnly: true,
			},
		)
		r.Response.Write("ok")
	})
	// SameSite=None 且 Secure=true 需在 HTTPS 服务下生效
	s.EnableHTTPS("certs/server.crt", "certs/server.key")
	s.SetHTTPSAddr("127.0.0.1:8443")
	s.Run()
}
```

### 方式三：底层使用 `r.Cookie.SetHttpCookie`

如果需要完全自定义标准库 `*http.Cookie` 的所有字段（例如 `MaxAge`、`RawExpires`、`Partitioned` 等），可以直接调用 `r.Cookie.SetHttpCookie`：

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Cookie.SetHttpCookie(&http.Cookie{
			Name:     "test",
			Value:    "1234",
			Path:     "/",
			HttpOnly: true,
			Secure:   true,
			SameSite: http.SameSiteNoneMode, // 自定义 SameSite=None，必须配合 Secure: true 与 HTTPS 使用
		})
		r.Response.Write("ok")
	})
	s.EnableHTTPS("certs/server.crt", "certs/server.key")
	s.SetHTTPSAddr("127.0.0.1:8443")
	s.Run()
}
```

:::warning
**HTTPS 前提提示**：现代浏览器（Chrome 80+、Firefox、Safari、Edge 等）严格要求 `SameSite=None` 必须与 `Secure: true` 同时设置，并且服务端必须通过 **`HTTPS`** 协议对外提供服务（或由前置网关/反向代理终止 TLS 后以 HTTPS 对外访问）。

如果在未启用 `HTTPS` 的纯 `HTTP` 地址（如 `http://127.0.0.1:8080`）上返回 `SameSite=None; Secure` 的 `Cookie`，浏览器会直接拒绝保存或拒绝在后续请求中回传该 `Cookie`。
:::

## 相关文档

- [Cookie](https://goframe.org/docs/web/cookie)
- [HTTPS & TLS](https://goframe.org/docs/web/senior-https)
- [CSRF防御设置](https://goframe.org/docs/web/senior-csrf)
