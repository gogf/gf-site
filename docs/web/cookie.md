---
title: "Cookie"
url: "https://goframe.org/docs/web/cookie"
markdown_url: "https://goframe.org/docs/web/cookie.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发"
published: "2024-10-21"
updated: "2026-12-21"
description: "详细介绍在GoFrame框架中使用ghttp.Cookie进行HTTP Cookie读写与会话管理的完整方法，涵盖Get、Set、SetCookie、SetHttpCookie、Remove及SessionId相关API签名与使用示例，说明CookieOptions（SameSite、Secure、HttpOnly）安全属性及ServerConfig全局Cookie配置项，并演示如何配置随浏览器会话过期的Cookie。"
keywords: ["Cookie", "GoFrame", "GoFrame框架", "ghttp", "SessionId", "gfsessionid", "CookieOptions", "SameSite", "Secure", "HttpOnly", "SetCookie", "SetHttpCookie", "HTTP Server", "ServerConfig", "会话管理", "Web开发"]
---

# Cookie

## 基本介绍

接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Cookie](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Cookie)

常用方法与结构体定义：

```go
type Cookie
    func GetCookie(r *Request) *Cookie
    func (c *Cookie) Contains(key string) bool
    func (c *Cookie) Flush()
    func (c *Cookie) Get(key string, def ...string) *gvar.Var
    func (c *Cookie) GetSessionId() string
    func (c *Cookie) Map() map[string]string
    func (c *Cookie) Remove(key string)
    func (c *Cookie) RemoveCookie(key, domain, path string)
    func (c *Cookie) Set(key, value string)
    func (c *Cookie) SetCookie(key, value, domain, path string, maxAge time.Duration, options ...CookieOptions)
    func (c *Cookie) SetHttpCookie(httpCookie *http.Cookie)
    func (c *Cookie) SetSessionId(id string)

// CookieOptions 为 Cookie 提供安全相关属性配置
type CookieOptions struct {
    SameSite http.SameSite // Cookie SameSite 属性
    Secure   bool          // Cookie Secure 属性，仅在通过 HTTPS 提供服务时启用
    HttpOnly bool          // Cookie HttpOnly 属性
}
```

任何时候都可以通过 `*ghttp.Request` 对象获取到当前请求对应的 `Cookie` 对象。因为 `Cookie` 和 `Session` 都与当前请求会话相关，所以它们都是 `ghttp.Request` 的公开成员对象（`r.Cookie` / `r.Session`）。在 `GoFrame v2` 的规范路由控制器中，也可以通过 `g.RequestFromCtx(ctx).Cookie` 获取当前请求的 `Cookie` 对象。`Cookie` 对象不需要手动 `Close`，请求流程结束后，`HTTP Server` 会自动将其内容刷新（`Flush`）到响应头中。

注意事项：

- `Cookie.Get(key string, def ...string) *gvar.Var` 返回 `*gvar.Var` 泛型对象，便于直接调用 `.String()`、`.Int()`、`.Bool()` 等方法进行类型转换。当键不存在且未传入默认值 `def` 时返回 `nil`（对 `nil` 的 `*gvar.Var` 调用 `.String()` 等转换方法会安全返回对应类型的零值）。
- `Cookie.Set(key, value string)` 会使用当前 `Server` 配置中的默认域名（`cookieDomain`）、路径（`cookiePath`）、过期时间（`cookieMaxAge`，默认 `365d`）以及安全选项（`cookieSameSite`、`cookieSecure`、`cookieHttpOnly`）。

此外，`Cookie` 中封装了两个 `SessionId` 相关的方法：

1. `Cookie.GetSessionId()` 用于获取当前请求 `Cookie` 中提交的 `SessionId`，每个会话的 `SessionId` 是唯一的，若客户端未携带则可能返回空字符串。
2. `Cookie.SetSessionId(id string)` 用于自定义设置 `SessionId` 到 `Cookie` 中返回给客户端（通常是浏览器）存储，有效期使用 `ServerConfig.SessionCookieMaxAge`（默认 `24h`），并自动继承 `Server` 的全局 `Cookie` 域名、路径与安全选项配置。

:::tip
默认的 `SessionId` 在 `Cookie` 中的存储键名为 `gfsessionid`（可通过 `ServerConfig.SessionIdName` 或 `s.SetSessionIdName(...)` 自定义修改）。
:::

## 基本使用示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	s := g.Server()
	s.BindHandler("/cookie", func(r *ghttp.Request) {
		datetime := r.Cookie.Get("datetime")
		r.Cookie.Set("datetime", gtime.Datetime())
		r.Response.Write("datetime:", datetime)
	})
	s.SetPort(8199)
	s.Run()
}
```

运行后访问 [http://127.0.0.1:8199/cookie](http://127.0.0.1:8199/cookie) 并多次刷新页面，可以看到页面显示的上一次记录时间在不断更新。

在 `GoFrame v2` 规范路由（`func(ctx context.Context, req *Req) (res *Res, err error)`）中，可以通过 `g.RequestFromCtx(ctx)` 获取 `*ghttp.Request` 后操作 `Cookie`：

```go
r := g.RequestFromCtx(ctx)
token := r.Cookie.Get("token").String()
r.Cookie.Set("token", "example-token")
```

## `Cookie` 安全选项与全局配置

### 单个 `Cookie` 设置安全属性

通过 `SetCookie` 的可选参数 `options ...CookieOptions`，可以在写入单个 `Cookie` 时精细控制 `SameSite`、`Secure` 与 `HttpOnly` 属性：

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
	s.BindHandler("/set", func(r *ghttp.Request) {
		r.Cookie.SetCookie(
			"token",
			"abcdef123456",
			"",
			"/",
			24*time.Hour,
			ghttp.CookieOptions{
				SameSite: http.SameSiteLaxMode,
				Secure:   true,
				HttpOnly: true,
			},
		)
		r.Response.Write("ok")
	})
	s.SetPort(8199)
	s.Run()
}
```

如果需要更细粒度地控制标准库 `*http.Cookie` 的所有字段（如 `RawExpires`、`MaxAge`、`Partitioned` 等），也可以直接调用 `r.Cookie.SetHttpCookie(&http.Cookie{...})`。更多跨站 `SameSite` 说明请参考 [SameSite设置](https://goframe.org/docs/web/senior-same-site)。

### 全局 `ServerConfig` Cookie 配置

如果希望所有通过 `r.Cookie.Set(...)` 和 `r.Cookie.SetSessionId(...)` 写入的 `Cookie` 统一生效，可以在 `Server` 配置文件或 `SetConfigWithMap` 中配置全局 `Cookie` 参数：

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `cookieMaxAge` | `time.Duration` | `365d` | 默认 `Cookie` 有效期 |
| `cookiePath` | `string` | `"/"` | 默认 `Cookie` 有效路径，同时影响 `SessionId` Cookie |
| `cookieDomain` | `string` | `""` | 默认 `Cookie` 有效域名，为空时默认当前请求域名，同时影响 `SessionId` Cookie |
| `cookieSameSite` | `string` | `""` | 全局 `SameSite` 策略，可选值：`"lax"`、`"none"`、`"strict"`（区分小写），为空使用默认模式，同时影响 `SessionId` Cookie |
| `cookieSecure` | `bool` | `false` | 是否仅允许在 `HTTPS` 连接下传输 `Cookie`，同时影响 `SessionId` Cookie（默认 `false` 以兼容纯 `HTTP` 部署，生产 `HTTPS` 环境建议开启） |
| `cookieHttpOnly` | `bool` | `false` | 是否禁止前端 `JavaScript` 访问 `Cookie`，同时影响 `SessionId` Cookie |

YAML 配置文件示例：

```yaml
server:
  address:        ":8199"
  cookieMaxAge:   "7d"
  cookiePath:     "/"
  cookieDomain:   ""
  cookieSameSite: "lax"
  cookieSecure:   true
  cookieHttpOnly: true
```

代码配置示例（`cookieSameSite`、`cookieSecure`、`cookieHttpOnly` 未提供单独的 `Set*` 方法，需通过 `SetConfig`、`SetConfigWithMap` 或配置文件设置）：

```go
s := g.Server()
_ = s.SetConfigWithMap(g.Map{
	"cookieSameSite": "lax",
	"cookieSecure":   true,
	"cookieHttpOnly": true,
})
```

更多服务配置细节请参考 [服务配置](https://goframe.org/docs/web/server-config) 章节。

## `Cookie` 会话过期

`Cookie` 的默认有效期是 `1` 年（`365d`）。如果我们期望 `Cookie` 随着用户的浏览器会话关闭而自动过期，像这样：

![](https://goframe.org/markdown/6aca8ffefa9db267e2a4ecf1423ba6be.png)

那么仅需要通过 `SetCookie` 来设置 `Cookie` 键值对，并将 `maxAge` 参数设置为 `0` 即可：

```go
r.Cookie.SetCookie("MyCookieKey", "MyCookieValue", "", "/", 0)
```

同理，如果希望 `SessionId` 对应的 `Cookie` 随浏览器会话过期，可以将配置项 `sessionCookieMaxAge` 设置为 `"0"`（或调用 `s.SetSessionCookieMaxAge(0)`）。
