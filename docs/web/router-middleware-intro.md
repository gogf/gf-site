---
title: "中间件/拦截器-基本介绍"
url: "https://goframe.org/docs/web/router-middleware-intro"
markdown_url: "https://goframe.org/docs/web/router-middleware-intro.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-中间件拦截器"
published: "2024-10-21"
updated: "2026-12-18"
description: "系统介绍 GoFrame 框架 net/ghttp 中间件与拦截器的核心原理与使用方法，涵盖洋葱执行模型、前置与后置中间件定义、Server 与 Domain 全局中间件注册（BindMiddleware、BindMiddlewareDefault、Use）、分组路由中间件、5 个内置导出中间件、基于 GetMetaTag 读取路由元数据、执行优先级以及流程中断机制。"
keywords: ["GoFrame", "GoFrame框架", "中间件", "拦截器", "HTTP", "HandlerFunc", "洋葱模型", "全局中间件", "分组路由中间件", "BindMiddleware", "Use", "Domain", "内置中间件", "GetMetaTag", "执行优先级", "执行中断"]
---

# 中间件/拦截器-基本介绍

`GoFrame` 提供了优雅的中间件请求控制方式，该方式也是主流 `WebServer` 提供的请求流程控制方式，基于中间件设计可以为 `WebServer` 提供更灵活强大的插件机制。经典的中间件洋葱模型如下：

![](https://goframe.org/markdown/7ca77c5d5552b0e56a9a142d5c01148b.png)

## 中间件定义

中间件的定义和普通 `HTTP` 执行方法 `HandlerFunc` 一样，但是可以在 `Request` 参数中使用 `Middleware` 属性对象来控制请求流程。

我们拿一个跨域请求的中间件定义来示例说明一下：

```go
func MiddlewareCORS(r *ghttp.Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}
```

可以看到在该中间件中执行完成跨域请求处理的逻辑后，使用 `r.Middleware.Next()` 方法进一步执行下一个流程；如果这个时候直接退出不调用 `r.Middleware.Next()` 方法的话，将会退出后续的执行流程（例如可以用于请求的鉴权处理）。

## 中间件类型

中间件的类型分为两种：前置中间件和后置中间件。前置即在路由服务函数调用之前调用，后置即在其后调用。

### 前置中间件

其定义类似于：

```go
func Middleware(r *ghttp.Request) {
	// 中间件处理逻辑
	r.Middleware.Next()
}
```

### 后置中间件

其定义类似于：

```go
func Middleware(r *ghttp.Request) {
	r.Middleware.Next()
	// 中间件处理逻辑
}
```

## 中间件注册

中间件的注册有多种方式，参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

### 全局中间件

`Server` 与 `Domain` 均提供了全局中间件注册方法：

```go
// 按自定义路由规则绑定全局中间件（如 "/api/*"、"/:name"）
func (s *Server) BindMiddleware(pattern string, handlers ...HandlerFunc)
// 按默认路由规则 "/*" 绑定全局中间件
func (s *Server) BindMiddlewareDefault(handlers ...HandlerFunc)
// BindMiddlewareDefault 的别名，固定绑定到默认规则 "/*"
func (s *Server) Use(handlers ...HandlerFunc)

// 指定域名下绑定全局中间件
func (d *Domain) BindMiddleware(pattern string, handlers ...HandlerFunc)
func (d *Domain) BindMiddlewareDefault(handlers ...HandlerFunc)
func (d *Domain) Use(handlers ...HandlerFunc)
```

全局中间件是可以 **独立使用** 的请求拦截方法，直接绑定到 `Server` 或特定 `Domain` 上，无需依赖业务服务函数即可生效：

- 当需要拦截所有动态请求时，直接使用 `s.Use(...)`（或 `s.BindMiddlewareDefault(...)`），底层固定使用 `"/*"` 路由规则；
- 当只需要按路由规则拦截部分请求时，使用 `s.BindMiddleware(pattern, ...)`，由于中间件需要执行请求拦截操作，`pattern` 往往使用“模糊匹配”或“命名匹配”规则（如 `"/api/*"`、`"/user/:id"`）；
- 当多域名部署需要为特定域名绑定独立中间件时，可通过 `s.Domain("api.example.com").Use(...)` 或 `s.Domain("api.example.com").BindMiddleware(pattern, ...)` 注册。

:::tip
全局中间件仅对动态请求拦截有效，无法拦截静态文件请求。
:::

### 分组路由中间件

```go
func (g *RouterGroup) Middleware(handlers ...HandlerFunc) *RouterGroup
```

分组路由中注册的中间件绑定到当前分组路由中的所有服务请求上，当服务请求被执行前会调用其绑定的中间件方法。分组路由仅有一个 `Middleware` 注册方法。分组路由中间件与全局中间件不同之处在于：**分组路由中间件无法独立使用**，必须在分组路由注册中使用，并且绑定到当前分组路由中的所有路由上作为路由方法的一部分。

## 内置中间件

`net/ghttp` 包开箱即用地提供了 `5` 个导出内置中间件，覆盖常见业务需求，无需重复编写样板代码：

| 内置中间件 | 类型 | 核心作用 |
| --- | --- | --- |
| `ghttp.MiddlewareHandlerResponse` | 后置中间件 | 规范路由统一 `JSON` 响应格式与错误处理（`DefaultHandlerResponse`） |
| `ghttp.MiddlewareCORS` | 前置中间件 | 启用默认 `CORS` 跨域响应头（调用 `r.Response.CORSDefault()`） |
| `ghttp.MiddlewareGzip` | 前置+后置中间件 | 对满足条件的响应缓冲区内容进行 `GZIP` 压缩（`v2.8.2` 新增） |
| `ghttp.MiddlewareJsonBody` | 前置中间件 | 校验非空请求体是否为合法 `JSON` 格式 |
| `ghttp.MiddlewareNeverDoneCtx` | 前置中间件 | 将请求上下文替换为不受客户端断连取消影响的 `NeverDoneCtx` |

此外，`ghttp.Server` 在创建时还会默认自动注册内置的 `OpenTelemetry` 链路追踪中间件。各内置中间件的详细行为、自动跳过条件以及洋葱模型下的推荐组合顺序，请参考：[中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。

## 在中间件中读取路由元数据（`GetMetaTag`）

:::tip
`HandlerItemParsed.GetMetaTag` 与 `HandlerItem.GetMetaTag` 自 `v2.9` 版本起提供，方便在中间件或路由遍历阶段读取规范路由请求结构体上 `g.Meta` 定义的任意标签。
:::

在规范路由场景下，开发者经常需要在接口的 `g.Meta` 中声明自定义元数据（例如鉴权开关、权限标识、审计名称等），并在统一的中间件中通过 `r.GetServeHandler().GetMetaTag(key)` 动态读取这些标签以决定拦截逻辑：

```go
package main

import (
	"context"
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type PublicPingReq struct {
	g.Meta `path:"/ping" method:"get" auth:"false" summary:"健康检查"`
}
type PublicPingRes struct {
	Message string `json:"message"`
}

type DeleteUserReq struct {
	g.Meta `path:"/user/{id}" method:"delete" perm:"user:delete" summary:"删除用户"`
	Id     int64 `json:"id" in:"path" v:"min:1"`
}
type DeleteUserRes struct{}

type UserCtrl struct{}

func (UserCtrl) Ping(ctx context.Context, req *PublicPingReq) (res *PublicPingRes, err error) {
	return &PublicPingRes{Message: "pong"}, nil
}

func (UserCtrl) Delete(ctx context.Context, req *DeleteUserReq) (res *DeleteUserRes, err error) {
	return &DeleteUserRes{}, nil
}

func MiddlewareAuth(r *ghttp.Request) {
	// 读取规范路由请求结构体 g.Meta 中的自定义标签
	if r.GetServeHandler().GetMetaTag("auth") == "false" {
		r.Middleware.Next()
		return
	}
	if r.Header.Get("Authorization") == "" {
		r.Response.WriteStatus(http.StatusUnauthorized)
		return
	}
	// 如需细粒度权限控制，也可读取 perm 等自定义标签
	if perm := r.GetServeHandler().GetMetaTag("perm"); perm != "" {
		g.Log().Infof(r.Context(), "check permission: %s", perm)
	}
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse, MiddlewareAuth)
		group.Bind(new(UserCtrl))
	})
	s.SetPort(8199)
	s.Run()
}
```

如果当前请求未命中规范路由（例如普通 `HandlerFunc` 或 `404` 请求），`GetMetaTag` 内部已做空值保护，会安全返回空字符串 `""`。

## 执行优先级

### 全局中间件

由于全局中间件也是通过路由规则执行，那么也会存在执行优先级：

1. 首先，由于全局中间件是基于模糊路由匹配，因此 **当同一个路由匹配到多个中间件时，会按照路由的深度优先规则执行**，具体请查看路由章节；
2. 其次，**同一个路由规则下，会按照中间件的注册先后顺序执行**，中间件的注册方法也支持同时按照先后顺序注册多个中间件；
3. 最后，为避免优先级混淆和后续管理，建议将所有中间件放到同一个地方进行先后顺序注册来控制执行优先级；

:::tip
这里的建议参考于 `gRPC` 的拦截器设计，没有过多的路由控制，仅在一个地方同一个方法统一注册。往往越简单，越容易理解，也便于长期维护。
:::

### 分组路由中间件

分组路由中间件是绑定到分组路由上的服务方法，不存在路由规则匹配，因此只会按照注册的先后顺序执行。参考如下示例代码的执行结果：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/glog"
)

type HelloReq struct {
	g.Meta `path:"/hello" method:"get"`
}
type HelloRes struct{}

type Hello struct{}

func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	glog.Debug(ctx, "中")
	return
}

func RequestHandle1(r *ghttp.Request) {
	glog.Debug(r.GetCtx(), "前1")
	r.Middleware.Next()
}

func RequestHandle2(r *ghttp.Request) {
	glog.Debug(r.GetCtx(), "前2")
	r.Middleware.Next()
}

func RequestHandle3(r *ghttp.Request) {
	glog.Debug(r.GetCtx(), "前3")
	r.Middleware.Next()
}

func RequestHandle4(r *ghttp.Request) {
	glog.Debug(r.GetCtx(), "前4")
	r.Middleware.Next()
}

func ResponseHandle1(r *ghttp.Request) {
	r.Middleware.Next()
	glog.Debug(r.GetCtx(), "后1")
}

func ResponseHandle2(r *ghttp.Request) {
	r.Middleware.Next()
	glog.Debug(r.GetCtx(), "后2")
}

func ResponseHandle3(r *ghttp.Request) {
	r.Middleware.Next()
	glog.Debug(r.GetCtx(), "后3")
}

func ResponseHandle4(r *ghttp.Request) {
	r.Middleware.Next()
	glog.Debug(r.GetCtx(), "后4")
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		// 前置中间件
		group.Middleware(RequestHandle1)
		group.Middleware(RequestHandle2)

		// 后置中间件
		group.Middleware(ResponseHandle1)
		group.Middleware(ResponseHandle2)

		group.Group("/sub", func(group *ghttp.RouterGroup) {
			// 前置中间件
			group.Middleware(RequestHandle3)
			group.Middleware(RequestHandle4)

			// 后置中间件
			group.Middleware(ResponseHandle3)
			group.Middleware(ResponseHandle4)

			group.Bind(new(Hello))
		})
	})
	s.Run()
}
```

执行结果如下：

![](https://goframe.org/markdown/4da7a2b4e8ee0b66e4b21d409e5960a5.png)

## 执行中断

在 **分组路由中间件** 中，我们可以在 **前置中间件** 的 `Next()` 调用之前通过 `return` 对本次请求进行中断，在打断后，**后续** **所有** 的 **前置中间件**、**同级及子级** 的 **后置中间件**、**请求处理方法** 将不会被执行。

如上面用来展示分组路由中间件优先级的代码中：

- 在 `RequestHandle1` 的 `Next()` 调用前进行中断，则只会执行 `RequestHandle1`
- 在 `RequestHandle2` 的 `Next()` 调用前进行中断，则只会执行 `RequestHandle1`、`RequestHandle2`
- 在 `RequestHandle3` 的 `Next()` 调用前进行中断，则会执行 `RequestHandle1`、`RequestHandle2`、`RequestHandle3` 以及 `ResponseHandle2`、`ResponseHandle1`
- 在 `RequestHandle4` 的 `Next()` 调用前进行中断，则会执行 `RequestHandle1`、`RequestHandle2`、`RequestHandle3`、`RequestHandle4` 以及 `ResponseHandle2`、`ResponseHandle1`

上述的中断实例都不会执行 **请求处理方法**。

除了常见的通过 `return` 在中间件中中断后续处理流程的方式外，框架还提供了 `Exit` 相关的方法来在代码执行处强制中断执行流程，具体可参考章节：[数据返回-Exit控制](https://goframe.org/docs/web/response-exit-exitall-exithook)。
