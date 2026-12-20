---
title: "路由注册-域名路由"
url: "https://goframe.org/docs/web/router-registering-domain"
markdown_url: "https://goframe.org/docs/web/router-registering-domain.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册"
published: "2026-12-18"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中基于Server.Domain的多域名路由注册与管理机制。完整覆盖Domain对象支持的分组路由（Domain.Group）、域名级中间件（Use/BindMiddleware/BindMiddlewareDefault）、函数与对象注册、Hook事件回调、自定义状态码处理及域名级PProf分析，讲解规范路由中通过g.Meta的domain标签绑定域名的方式，并深入剖析default域名与指定域名的匹配优先级及不支持泛域名匹配等重要约束。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "域名路由", "多域名", "Server.Domain", "Domain", "Domain.Group", "Domain.Use", "BindMiddleware", "BindHookHandler", "BindStatusHandler", "EnablePProf", "g.Meta domain", "路由优先级", "泛域名"]
---

# 路由注册-域名路由

## 基本介绍

在单进程 HTTP Server 中同时承接多个业务域名（例如主站 `www.example.com`、开放接口 `api.example.com`、管理后台 `admin.example.com`）时，可以通过 `ghttp.Server` 提供的 `Domain` 对象实现按请求域名隔离的路由、中间件、Hook、状态码处理器与 `PProf` 管理。

### 创建 `Domain` 对象

```go
// 创建一个或多个域名对应的 Domain 管理对象，多个域名之间使用英文逗号 "," 分隔
func (s *Server) Domain(domains string) *Domain
```

- **单域名绑定**：`s.Domain("api.example.com")`
- **多域名批量绑定**：`s.Domain("api.example.com, api2.example.com")`（内部按 `,` 拆分并自动 `TrimSpace`，后续在该 `Domain` 对象上注册的所有路由、中间件、Hook、状态码处理器都会同时生效于列表中的每个域名）
- **内联 `@domain` 规则**：对于单个路由规则，也支持直接在路由模式末尾拼接 `@域名`，例如 `s.BindHandler("GET:/user@api.example.com", handler)`。推荐在多路由场景下统一使用 `s.Domain(...)` 管理。

## `Domain` 对象完整方法一览

`*ghttp.Domain` 提供了与 `*ghttp.Server` 对齐的域名级注册能力：

| 分类 | 方法签名 | 说明 |
| --- | --- | --- |
| **分组路由（推荐）** | `Group(prefix string, groups ...func(group *RouterGroup)) *RouterGroup` | 在当前域名下创建分组路由，支持嵌套子分组、规范路由 `Bind`、分组中间件等 |
| **函数注册** | `BindHandler(pattern string, handler any)` | 注册单个路由处理函数 |
| **对象注册** | `BindObject(pattern string, obj any, methods ...string)` | 注册对象的所有或指定公开方法 |
| **对象方法注册** | `BindObjectMethod(pattern string, obj any, method string)` | 注册对象的单个方法 |
| **RESTful 注册** | `BindObjectRest(pattern string, obj any)` | 注册 RESTful 风格对象路由 |
| **域名级中间件** | `Use(handlers ...HandlerFunc)` | 为当前域名所有动态路由注册默认中间件（等价于 `BindMiddlewareDefault`） |
| **域名级默认中间件** | `BindMiddlewareDefault(handlers ...HandlerFunc)` | 为当前域名 `/*` 注册默认中间件 |
| **模式中间件** | `BindMiddleware(pattern string, handlers ...HandlerFunc)` | 为当前域名下匹配 `pattern` 的路由注册中间件 |
| **Hook 事件回调** | `BindHookHandler(pattern string, hook HookName, handler HandlerFunc)` | 为当前域名注册单个 Hook 回调 |
| **批量 Hook 回调** | `BindHookHandlerByMap(pattern string, hookMap map[HookName]HandlerFunc)` | 批量注册当前域名的 Hook 回调 |
| **自定义状态码** | `BindStatusHandler(status int, handler HandlerFunc)` | 为当前域名注册指定 HTTP 状态码处理器 |
| **批量状态码** | `BindStatusHandlerByMap(handlerMap map[int]HandlerFunc)` | 批量注册当前域名的状态码处理器 |
| **性能分析** | `EnablePProf(pattern ...string)` | 仅在当前域名下启用 PProf 路由（默认 `/debug/pprof`） |

## 分组路由与域名级中间件（推荐）

业务项目中推荐使用 `Domain.Group` 结合规范路由（[路由注册-分组路由](https://goframe.org/docs/web/router-registering-group)）与域名级中间件来组织多域名服务：

```go
package main

import (
	"context"
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type ApiPingReq struct {
	g.Meta `path:"/ping" method:"get"`
}
type ApiPingRes struct {
	Service string `json:"service"`
}

type ApiCtrl struct{}

func (ApiCtrl) Ping(ctx context.Context, req *ApiPingReq) (res *ApiPingRes, err error) {
	return &ApiPingRes{Service: "api"}, nil
}

func main() {
	s := g.Server()

	// 1. API 域名：启用 CORS 与统一 JSON 响应中间件，使用分组路由绑定规范控制器
	apiDomain := s.Domain("api.example.com, api2.example.com")
	apiDomain.Use(ghttp.MiddlewareCORS)
	apiDomain.Group("/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(ApiCtrl))
	})

	// 2. 管理后台域名：独立中间件、独立状态码处理器与仅限内网域名访问的 PProf
	adminDomain := s.Domain("admin.example.com")
	adminDomain.BindMiddleware("/admin/*", func(r *ghttp.Request) {
		if !r.BasicAuth("admin", "secret", "Admin Console") {
			return
		}
		r.Middleware.Next()
	})
	adminDomain.Group("/admin", func(group *ghttp.RouterGroup) {
		group.GET("/dashboard", func(r *ghttp.Request) {
			r.Response.Write("Admin Dashboard")
		})
	})
	adminDomain.BindStatusHandler(http.StatusNotFound, func(r *ghttp.Request) {
		r.Response.Write("Admin page not found")
	})
	// 仅在 admin.example.com 域名下暴露 PProf 调试入口，避免公网主站泄露
	adminDomain.EnablePProf("/debug/pprof")

	s.SetPort(8199)
	s.Run()
}
```

启动后可通过指定 `Host` 请求头进行本地验证：

```bash
curl -H "Host: api.example.com" http://127.0.0.1:8199/v1/ping
curl -H "Host: api2.example.com" http://127.0.0.1:8199/v1/ping
curl -H "Host: admin.example.com" -u admin:secret http://127.0.0.1:8199/admin/dashboard
```

## 对象注册与 Hook 回调

除分组路由外，`Domain` 也直接支持对象注册与域名级 Hook：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserObject struct{}

func (UserObject) Info(r *ghttp.Request) {
	r.Response.Write("user info")
}

type RestOrder struct{}

func (RestOrder) Get(r *ghttp.Request) {
	r.Response.Write("GET order")
}

func main() {
	s := g.Server()
	d := s.Domain("api.example.com")

	// 对象注册、对象单方法注册与 RESTful 注册
	d.BindObject("/user", new(UserObject))
	d.BindObjectMethod("/profile", new(UserObject), "Info")
	d.BindObjectRest("/order", new(RestOrder))

	// 域名级 Hook 回调
	d.BindHookHandler("/*", ghttp.HookBeforeServe, func(r *ghttp.Request) {
		r.Response.Header().Set("X-Domain", r.GetHost())
	})

	s.SetPort(8199)
	s.Run()
}
```

更多关于对象注册、Hook 回调、自定义状态码与 PProf 的细节，可分别参考 [路由注册-对象注册](https://goframe.org/docs/web/router-registering-struct)、[HOOK事件回调](https://goframe.org/docs/web/senior-hook)、[自定义状态码处理](https://goframe.org/docs/web/senior-status-handler) 与 [PProf服务性能分析](https://goframe.org/docs/web/senior-pprof)。

## 规范路由通过 `g.Meta` 绑定域名

在规范路由中，可以直接在请求结构体的 `g.Meta` 标签中通过 `domain:"..."` 指定该接口所属的域名：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
	g.Meta `path:"/hello" method:"get" domain:"api.example.com"`
	Name   string `v:"required"`
}

type HelloRes struct {
	Message string `json:"message"`
}

type HelloCtrl struct{}

func (HelloCtrl) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	return &HelloRes{Message: "hello " + req.Name}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(HelloCtrl))
	})
	s.SetPort(8199)
	s.Run()
}
```

:::note
在底层 `setHandler` 处理规范路由时，若请求结构体的 `g.Meta` 中定义了非空的 `domain` 标签，会直接覆盖路由模式中的域名，且**仅支持单个域名**（不会按逗号拆分）。若希望同一个控制器绑定到多个域名，请不要在 `g.Meta` 中写 `domain`，而是直接通过 `s.Domain("a.example.com,b.example.com").Group(...)` 注册。
:::

## 匹配优先级与重要约束

在生产环境中使用多域名路由时，请务必注意以下由底层实现决定的匹配规则与约束：

### 1. `default` 域名与指定域名的匹配优先级

未指定域名直接通过 `s.Group(...)`、`s.BindHandler(...)` 注册的路由均归属于默认域名 `ghttp.DefaultDomainName`（值为 `"default"`）。不同类型处理器的匹配顺序如下：

| 处理器类型 | 底层检索顺序 | 实际优先级与效果 |
| --- | --- | --- |
| **服务路由（Handler / Object）** | 先查 `"default"`，再查请求域名 `r.GetHost()` | **`default` 域名优先级更高**：一旦在 `default` 域名中匹配到服务路由，将跳过指定域名下的同路径同方法路由 |
| **中间件（Middleware）与 Hook** | 依次合并 `"default"` 与请求域名 `r.GetHost()` | **两者都会执行**：`s.Use(...)` 注册在 `default` 域名的全局中间件/Hook 会先执行，随后执行特定域名的中间件/Hook |
| **自定义状态码（StatusHandler）** | 先查请求域名 `r.GetHost()`，再查 `"default"` | **指定域名优先级更高**：指定域名的自定义状态码处理器会覆盖 `default` 域名的同状态码处理器 |

:::warning
由于路由检索（`searchHandlers`）优先遍历 `default` 域名，如果同时在 `s.BindHandler("/hello", ...)`（`default`）与 `s.Domain("api.example.com").BindHandler("/hello", ...)` 注册了相同路径，访问 `api.example.com/hello` 时会命中 `default` 域名的处理函数！

**最佳实践**：当服务采用多域名隔离架构时，应将各业务域名的业务路由都明确注册到各自的 `s.Domain(...)` 下，仅将全局共享的中间件、Hook 或不冲突的公共探针路由（如 `/healthz`）放在 `default` 域名下。
:::

### 2. 域名匹配自动忽略端口号

路由匹配使用 `r.GetHost()` 获取请求主机名，该方法会自动剥离端口部分（例如 `Host: api.example.com:8199` 会解析为 `api.example.com`；IPv6 地址 `[::1]:8199` 会解析为 `[::1]`）。因此调用 `s.Domain(...)` 或填写 `g.Meta` 的 `domain` 标签时**不要携带端口号**。

### 3. 不支持泛域名（`*.example.com`）

`ghttp` 路由树按域名精确键值（`serveTree[domain]`）进行哈希索引，且路由规则解析正则 `(.+)@([\w\.\-]+)` 不包含通配符 `*`，因此**不支持 `*.example.com` 形式的泛域名绑定**。

若业务需要匹配动态子域名（如多租户 `<tenant>.example.com`），推荐采用以下两种替代方案：

1. **子域名数量固定**：直接通过逗号列出所有域名，例如 `s.Domain("a.example.com,b.example.com,c.example.com")`；
2. **子域名动态变化**：将路由注册在 `default` 域名下，在中间件或处理器中通过 `r.GetHost()` 解析子域名前缀（如租户标识）并存入请求上下文或进行分发处理：

```go
s.Use(func(r *ghttp.Request) {
	host := r.GetHost()
	if strings.HasSuffix(host, ".example.com") {
		tenant := strings.TrimSuffix(host, ".example.com")
		r.SetCtxVar("tenant", tenant)
	}
	r.Middleware.Next()
})
```
