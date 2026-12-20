---
title: "CSRF防御设置"
url: "https://goframe.org/docs/web/senior-csrf"
markdown_url: "https://goframe.org/docs/web/senior-csrf.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在GoFrame v2框架中集成社区CSRF防御中间件github.com/gogf/csrf/v2以保护Web应用安全。涵盖v2依赖包安装与导入、csrf.Config配置项与默认值说明、安全方法与状态变更请求的Token校验机制、前端从Cookie读取并在Header或表单中携带Token的对接步骤，以及默认配置与自定义Cookie/SameSite配置的完整可运行代码示例。"
keywords: ["GoFrame", "GoFrame框架", "CSRF防御", "跨站请求伪造", "CSRF攻击", "XSRF", "github.com/gogf/csrf/v2", "Token校验", "CSRF中间件", "SameSite", "Cookie安全", "X-CSRF-Token", "RouterGroup", "ghttp", "Web安全"]
---

# CSRF防御设置

## 基本介绍

**跨站请求伪造**（英语：`Cross-Site Request Forgery`），也被称为 **one-click attack** 或者 **session riding**，通常缩写为 **CSRF** 或者 **XSRF**，是一种挟制用户在当前已登录的 Web 应用程序上执行非本意操作的攻击方法。跟跨站脚本（`XSS`）相比，**XSS** 利用的是用户对指定网站的信任，而 **`CSRF`** 利用的是网站对用户网页浏览器的信任。

## 如何防御

在 `GoFrame` 中，推荐使用社区维护的 `CSRF` 防御中间件包 [github.com/gogf/csrf/v2](https://github.com/gogf/csrf) ，通过 `Token` 校验机制对接口请求进行防护：

- 对于只读安全方法（`GET`、`HEAD`、`OPTIONS`、`TRACE`），中间件不会拦截请求，若 `Cookie` 中尚无 `Token` 则自动生成随机 `Token` 并写入响应 `Cookie`；
- 对于状态变更请求（`POST`、`PUT`、`DELETE`、`PATCH` 等），中间件会优先从请求头（`Header`）中读取 `TokenRequestKey` 对应的 `Token`，若为空则回退从请求参数（`r.GetRequest`，含 `Form`/`Body`/`Query` 等）读取，并与 `Cookie` 中的 `Token` 进行比对；校验失败时直接返回 `403 Forbidden`（`invalid CSRF token`）。

## 使用方式

### 安装与引入插件包

在 GoFrame v2 项目中，必须安装并导入 **`v2` 版本**的 `csrf` 包：

```bash
go get -u github.com/gogf/csrf/v2
```

在 Go 代码中导入：

```go
import "github.com/gogf/csrf/v2"
```

:::warning
GoFrame v2 必须导入 `"github.com/gogf/csrf/v2"`，切勿误用 v1 的 `"github.com/gogf/csrf"`！v1 包返回的中间件签名为 `func(*github.com/gogf/gf/net/ghttp.Request)`，与 GoFrame v2 的 `group.Middleware(...)`（要求 `func(*github.com/gogf/gf/v2/net/ghttp.Request)`）类型不兼容，会导致编译失败。
:::

### 配置项说明

`csrf.New()` 会使用默认配置 `csrf.DefaultCSRFConfig`，也可以通过 `csrf.NewWithCfg(csrf.Config{...})` 进行自定义配置：

| 配置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `Cookie` | `*http.Cookie` | `&http.Cookie{Name: "_csrf"}` | 写入客户端的 `Cookie` 属性配置，其中 `Cookie.Name` 指定存储 `Token` 的 `Cookie` 名称 |
| `ExpireTime` | `time.Duration` | `time.Hour * 24` | `Token` 与对应 `Cookie` 的有效时长 |
| `TokenLength` | `int` | `32` | 随机生成的 `Token` 字符长度 |
| `TokenRequestKey` | `string` | `"X-CSRF-Token"` | 后续请求携带 `Token` 时使用的请求头（`Header`）或请求参数名 |

### 配置接口中间件

```go
s := g.Server()
s.Group("/api.v2", func(group *ghttp.RouterGroup) {
	group.Middleware(csrf.NewWithCfg(csrf.Config{
		Cookie: &http.Cookie{
			Name: "_csrf", // Cookie 中存储 token 的名称
		},
		ExpireTime:      time.Hour * 24,
		TokenLength:     32,
		TokenRequestKey: "X-Token", // 从请求头或请求参数中读取 token 使用的键名
	}))
	group.ALL("/csrf", func(r *ghttp.Request) {
		r.Response.Writeln(r.Method + ": " + r.RequestURI)
	})
})
```

### 前端对接

配置完成后，前端在发送 `POST`/`PUT`/`DELETE` 等状态变更请求前，先从浏览器 `Cookie` 中读取 `_csrf`（即 `Cookie.Name`）的值，然后在发出请求时将其以 `TokenRequestKey` 所指定的名称（如 `X-Token`，默认配置下为 `X-CSRF-Token`）写入请求 `Header` 或表单参数中，即可通过服务端 `Token` 校验。

## 代码示例

### 使用默认配置

```go
package main

import (
	"github.com/gogf/csrf/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(csrf.New())
		group.ALL("/csrf", func(r *ghttp.Request) {
			r.Response.Writeln(r.Method + ": " + r.RequestURI)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

### 使用自定义配置

```go
package main

import (
	"net/http"
	"time"

	"github.com/gogf/csrf/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(csrf.NewWithCfg(csrf.Config{
			Cookie: &http.Cookie{
				Name:     "_csrf",               // Cookie 中存储 token 的名称
				Secure:   true,                  // 仅通过 HTTPS 传输 Cookie
				SameSite: http.SameSiteNoneMode, // 自定义 SameSite 属性（None 模式需配合 Secure: true 使用）
			},
			ExpireTime:      time.Hour * 24,
			TokenLength:     32,
			TokenRequestKey: "X-Token", // 从请求头或请求参数中读取 token 使用的键名
		}))
		group.ALL("/csrf", func(r *ghttp.Request) {
			r.Response.Writeln(r.Method + ": " + r.RequestURI)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

:::tip
如果是在本地 `HTTP`（非 `HTTPS`）环境下测试自定义配置示例，请将 `Cookie.Secure` 设为 `false` 并将 `SameSite` 调整为 `http.SameSiteLaxMode`（或留空），否则浏览器不会在 `HTTP` 请求中保存或回传标记为 `Secure: true` 的 `Cookie`。
:::

## 验证效果

启动服务后，可先通过 `GET` 请求访问 [http://localhost:8199/api.v2/csrf](http://localhost:8199/api.v2/csrf) 获取响应中下发的 `_csrf` `Cookie`，随后再发起 `POST` 请求对比携带与不携带 `Token` 请求头时的响应结果（未携带或不一致将返回 `403 Forbidden`）。
