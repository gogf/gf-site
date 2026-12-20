---
title: "BasicAuth基础认证"
url: "https://goframe.org/docs/web/senior-basic-auth"
markdown_url: "https://goframe.org/docs/web/senior-basic-auth.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2026-12-18"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中ghttp.Request内置的服务端HTTP Basic Auth基础认证方法BasicAuth(user, pass, tips...)。系统说明Authorization请求头解析校验流程、默认realm提示文案与401和403响应状态码返回规则，完整展示在分组路由中间件、HookBeforeServe事件钩子（保护OpenAPI、Swagger或PProf调试端点）以及普通路由处理器中的规范用法，介绍curl命令行与GoFrame HTTPClient客户端调用方式，并给出配合HTTPS加密传输与多账号常量时间校验的安全最佳实践。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "BasicAuth", "HTTP基础认证", "Authorization", "WWW-Authenticate", "401 Unauthorized", "403 Forbidden", "接口鉴权", "中间件鉴权", "Hook鉴权", "Swagger保护", "PProf保护", "HTTPClient BasicAuth", "Web安全"]
---

# BasicAuth基础认证

## 基本介绍

`HTTP Basic Authentication`（HTTP 基础认证，RFC 7617）是 HTTP 协议内置的轻量级身份认证机制：客户端在 `Authorization` 请求头中携带 `Basic <Base64(username:password)>` 凭证，服务端校验通过后才放行请求；未携带或校验失败时，服务端返回 `401 Unauthorized` 状态码与 `WWW-Authenticate` 响应头，触发浏览器弹出原生账号密码登录框。

`GoFrame` 的 `ghttp.Request` 内置了开箱即用的 `BasicAuth` 方法，常用于快速保护内部管理后台、`Swagger/OpenAPI` 文档接口、`PProf` 性能调试端点、运维探针或内部测试页面。

### 方法定义与相关常量

```go
// 校验 HTTP Basic Auth 凭证，认证通过返回 true，失败自动写入 401/403 响应并返回 false
func (r *Request) BasicAuth(user, pass string, tips ...string) bool
```

`net/ghttp` 同步导出了相关的标准 HTTP Header 名称常量：

```go
const (
	HeaderAuthorization   = "Authorization"
	HeaderWwwAuthenticate = "Www-Authenticate"
)
```

参数说明：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `user` | `string` | 是 | 允许通过认证的用户名 |
| `pass` | `string` | 是 | 允许通过认证的密码 |
| `tips` | `...string` | 否 | 可选认证域提示文案，写入 `Www-Authenticate: Basic realm="..."` 中；不传或为空字符串时默认值为 `"Need Login"` |

## 认证流程与状态码规则

调用 `r.BasicAuth(user, pass, tips...)` 时，框架内部按以下规则依次校验 `Authorization` 请求头：

| 请求场景 | HTTP 响应状态码 | 响应头 / 内容 | 返回值 |
| --- | --- | --- | --- |
| 未携带 `Authorization` 请求头 | `401 Unauthorized` | 设置 `Www-Authenticate: Basic realm="<tips或Need Login>"` | `false` |
| `Authorization` 格式非法（无空格分隔、认证方案非 `Basic`、Base64 解码失败或解码后不含 `:`） | `403 Forbidden` | Base64 解码失败时响应体携带解码错误信息 | `false` |
| 用户名或密码与 `user`/`pass` 不匹配 | `401 Unauthorized` | 设置 `Www-Authenticate: Basic realm="<tips或Need Login>"` | `false` |
| 用户名与密码完全匹配 | 正常放行（不修改状态码） | 无 | `true` |

:::warning
`r.BasicAuth(...)` 仅负责写入 `401`/`403` 状态码与响应头并返回 `bool`，**不会自动中断后续逻辑执行**！

- 在**中间件**或**普通路由 Handler** 中，当 `r.BasicAuth(...)` 返回 `false` 时，必须显式 `return`（且不要调用 `r.Middleware.Next()`）；
- 在 **`HookBeforeServe` 钩子**中，必须调用 `r.ExitAll()` 强制终止本次请求的后续路由处理，否则目标路由仍会继续执行。
:::

## 使用示例

### 1. 在分组中间件中保护业务接口（推荐）

通过分组路由中间件可以为指定前缀下的全部路由统一开启 Basic Auth：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareBasicAuth(r *ghttp.Request) {
	if !r.BasicAuth("admin", "123456", "Admin Area") {
		return
	}
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/admin", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareBasicAuth)
		group.GET("/dashboard", func(r *ghttp.Request) {
			r.Response.Write("Welcome to Admin Dashboard!")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

:::tip
若当前分组同时使用了 `ghttp.MiddlewareHandlerResponse`，建议将 `MiddlewareBasicAuth` 注册在 `MiddlewareHandlerResponse` **之前（外层）**，确保未通过认证时直接返回标准 `401`/`403` 响应而不会被统一 JSON 包装中间件二次改写响应体。
:::

### 2. 通过 `HookBeforeServe` 保护 OpenAPI / Swagger 或 PProf

`OpenAPI`、`Swagger`（含静态资源）及 `PProf` 页面均适合通过 `HookBeforeServe` 钩子统一拦截认证，此时需调用 `r.ExitAll()` 终止后续服务流程：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func hookBasicAuth(r *ghttp.Request) {
	if !r.BasicAuth("ops", "s3cr3t!", "Restricted Area") {
		r.ExitAll()
		return
	}
}

func main() {
	s := g.Server()
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.EnablePProf("/debug/pprof")

	// 为 OpenAPI、Swagger 及 PProf 路径统一挂载 Basic Auth 认证钩子
	s.BindHookHandler("/api.json", ghttp.HookBeforeServe, hookBasicAuth)
	s.BindHookHandler("/swagger/*", ghttp.HookBeforeServe, hookBasicAuth)
	s.BindHookHandler("/debug/pprof/*", ghttp.HookBeforeServe, hookBasicAuth)

	s.SetPort(8199)
	s.Run()
}
```

### 3. 在单个路由 Handler 中直接使用

```go
s.BindHandler("/internal/metrics", func(r *ghttp.Request) {
	if !r.BasicAuth("monitor", "pass123", "Metrics") {
		return
	}
	r.Response.Write("metrics ok")
})
```

## 客户端调用与测试

### 使用 `curl` 测试

```bash
# 未携带凭证：返回 401 Unauthorized 及 Www-Authenticate 响应头
curl -i http://127.0.0.1:8199/admin/dashboard

# 携带正确凭证：返回 200 OK
curl -i -u admin:123456 http://127.0.0.1:8199/admin/dashboard
```

### 使用 `GoFrame HTTPClient` 调用

`gclient.Client` 原生支持 `SetBasicAuth` 与链式 `BasicAuth` 方法，自动对用户名密码执行 Base64 编码并写入 `Authorization` 请求头：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()

	// 方式一：链式调用（单次请求生效）
	resp1, err := g.Client().BasicAuth("admin", "123456").Get(ctx, "http://127.0.0.1:8199/admin/dashboard")
	if err != nil {
		panic(err)
	}
	defer resp1.Close()
	fmt.Println("status:", resp1.StatusCode, "body:", resp1.ReadAllString())

	// 方式二：客户端实例级配置
	client := g.Client().SetBasicAuth("admin", "123456")
	fmt.Println("content:", client.GetContent(ctx, "http://127.0.0.1:8199/admin/dashboard"))
}
```

## 安全注意事项与多账号扩展

### 1. 生产环境必须搭配 `HTTPS / TLS`

:::caution
HTTP Basic Auth 仅对 `username:password` 进行 **Base64 编码而非加密**，在明文 HTTP 链路中极易被抓包还原出明文密码。生产环境暴露 Basic Auth 端点时，务必启用 `HTTPS`（详见 [HTTPS & TLS](https://goframe.org/docs/web/senior-https)）或将其限制在内网/VPN 可达范围，并避免在代码中硬编码凭证（应通过配置文件或环境变量注入）。
:::

### 2. 多账号或动态密钥校验

内置的 `r.BasicAuth(user, pass, tips...)` 适用于单组静态凭证场景。如果需要支持**多用户账号**、**从数据库/配置中心动态校验**或使用常量时间比较防止时序攻击，可结合标准库 `r.Request.BasicAuth()` 与 `crypto/subtle.ConstantTimeCompare` 编写自定义中间件：

```go
package main

import (
	"crypto/subtle"
	"net/http"

	"github.com/gogf/gf/v2/net/ghttp"
)

var allowedUsers = map[string]string{
	"alice": "alice-secret",
	"bob":   "bob-secret",
}

func MiddlewareMultiBasicAuth(r *ghttp.Request) {
	username, password, ok := r.Request.BasicAuth()
	expectedPass, exists := allowedUsers[username]
	if !ok || !exists || subtle.ConstantTimeCompare([]byte(password), []byte(expectedPass)) != 1 {
		r.Response.Header().Set(ghttp.HeaderWwwAuthenticate, `Basic realm="Multi-User Area"`)
		r.Response.WriteHeader(http.StatusUnauthorized)
		return
	}
	r.SetCtxVar("auth_user", username)
	r.Middleware.Next()
}
```
