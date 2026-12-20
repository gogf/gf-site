---
title: "路由注册-分组路由"
url: "https://goframe.org/docs/web/router-registering-group"
markdown_url: "https://goframe.org/docs/web/router-registering-group.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中基于 RouterGroup 的分组路由注册与管理机制，全面涵盖 Server.Group、Domain.Group、嵌套子分组与 Clone 克隆方法，完整列出支持链式调用的 Bind、ALL/GET/PUT/POST/DELETE/PATCH/HEAD/CONNECT/OPTIONS/TRACE、REST、Hook、Middleware 以及 Map/ALLMap 批量注册方法，并通过规范路由绑定、多层级分组注册、内置 MiddlewareCORS 跨域中间件与批量注册示例，帮助业务项目清晰高效地组织与维护路由结构。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "分组路由", "RouterGroup", "路由注册", "Group.Bind", "Domain.Group", "HTTP Method", "中间件", "MiddlewareCORS", "批量注册", "层级注册", "RESTful风格", "Hook", "Clone", "规范路由"]
---

# 路由注册-分组路由

分组路由是业务项目中主要使用的路由注册方式。

## 分组路由

`GoFrame` 框架支持分组路由的注册方式，可以给分组路由指定一个 `prefix` 前缀（也可以直接给定 `/` 前缀，表示注册在根路由下），在该分组下的所有路由注册都将注册在该路由前缀下。**分组路由注册方式也是推荐的路由注册方式**。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#RouterGroup](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#RouterGroup)

```go
// 创建分组路由（支持 Server、Domain 以及嵌套子分组）
func (s *Server) Group(prefix string, groups ...func(group *RouterGroup)) *RouterGroup
func (d *Domain) Group(prefix string, groups ...func(group *RouterGroup)) *RouterGroup
func (g *RouterGroup) Group(prefix string, groups ...func(group *RouterGroup)) *RouterGroup

// 克隆当前分组路由（保留前缀与中间件配置）
func (g *RouterGroup) Clone() *RouterGroup

// 批量绑定规范路由控制器对象或处理函数（GoFrame v2 工程化推荐使用）
func (g *RouterGroup) Bind(handlerOrObject ...any) *RouterGroup

// 注册 HTTP Method 路由（均返回 *RouterGroup，支持链式调用）
func (g *RouterGroup) ALL(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) GET(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) PUT(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) POST(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) DELETE(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) PATCH(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) HEAD(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) CONNECT(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) OPTIONS(pattern string, object any, params ...any) *RouterGroup
func (g *RouterGroup) TRACE(pattern string, object any, params ...any) *RouterGroup

// 注册 RESTful 风格对象路由
func (g *RouterGroup) REST(pattern string, object any) *RouterGroup

// 注册 Hook 事件回调
func (g *RouterGroup) Hook(pattern string, hook HookName, handler HandlerFunc) *RouterGroup

// 中间件绑定
func (g *RouterGroup) Middleware(handlers ...HandlerFunc) *RouterGroup

// 批量注册
func (g *RouterGroup) Map(m map[string]any)
func (g *RouterGroup) ALLMap(m map[string]any)
```

**简要介绍：**

1. `Group` 方法用于创建一个分组路由对象，既可在 `*ghttp.Server` 上创建，也可在 `*ghttp.Domain` 上创建域名级分组路由（详见 [路由注册-域名路由](https://goframe.org/docs/web/router-registering-domain)），并支持在分组内部通过 `group.Group(...)` 无限层级嵌套子分组。
2. `Bind` 方法是 `GoFrame v2` 工程化开发中最核心的分组路由绑定方法，用于批量绑定一个或多个规范路由控制器对象或处理函数，路由路径与请求方法由请求结构体的 `g.Meta` 标签定义，并自动继承当前分组的前缀与中间件（详见 [路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router)）。
3. 以 `HTTP Method` 命名的方法（`GET`/`PUT`/`POST`/`DELETE`/`PATCH`/`HEAD`/`CONNECT`/`OPTIONS`/`TRACE`）用于绑定指定的 `HTTP Method` 路由；`ALL` 用于注册所有的 `HTTP Method`；`REST` 用于注册 `RESTful` 风格的控制器对象路由；这些方法均返回 `*RouterGroup`，支持链式调用。
4. `Hook` 方法用于在当前分组前缀下注册事件回调（如 `ghttp.HookBeforeServe`、`ghttp.HookAfterServe` 等）；`Clone` 方法用于克隆当前分组（复制前缀与中间件切片），避免链式或分支注册时相互污染中间件配置。
5. `Middleware` 方法用于绑定一个或多个中间件到当前分组的路由上，具体详见 [路由管理-中间件/拦截器](https://goframe.org/docs/web/router-middleware)。

## 简单示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.ALL("/all", func(r *ghttp.Request) {
			r.Response.Write("all")
		})
		group.GET("/get", func(r *ghttp.Request) {
			r.Response.Write("get")
		})
		group.POST("/post", func(r *ghttp.Request) {
			r.Response.Write("post")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，终端打印出路由表如下：

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |   ROUTE   |     HANDLER     | MIDDLEWARE
----------|---------|---------|--------|-----------|-----------------|------------
  default | default | :8199   | ALL    | /api/all  | main.main.func1 |
----------|---------|---------|--------|-----------|-----------------|------------
  default | default | :8199   | GET    | /api/get  | main.main.func2 |
----------|---------|---------|--------|-----------|-----------------|------------
  default | default | :8199   | POST   | /api/post | main.main.func3 |
----------|---------|---------|--------|-----------|-----------------|------------
```

其中，`/api/get` 仅允许 `GET` 方式访问，`/api/post` 仅允许 `POST` 方式访问，`/api/all` 允许所有的方式访问。

我们使用 `curl` 工具来测试一下：

1. `/api/get`

```bash
$ curl http://127.0.0.1:8199/api/get
get
$ curl -X POST http://127.0.0.1:8199/api/get
Not Found
```

2. `/api/post`

```bash
$ curl http://127.0.0.1:8199/api/post
Not Found
$ curl -X POST http://127.0.0.1:8199/api/post
post
```

3. `/api/all`

```bash
$ curl http://127.0.0.1:8199/api/all
all
$ curl -X POST http://127.0.0.1:8199/api/all
all
$ curl -X DELETE http://127.0.0.1:8199/api/all
all
$ curl -X OPTIONS http://127.0.0.1:8199/api/all
all
```

## 规范路由绑定 - `Bind`

在 `GoFrame v2` 业务项目中，最推荐通过分组路由的 `Bind` 方法统一绑定规范路由控制器（结构体指针或值）或规范路由处理函数，并搭配统一响应中间件 `ghttp.MiddlewareHandlerResponse`：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserInfoReq struct {
	g.Meta `path:"/user/info" method:"get"`
	Id     int `v:"required|min:1"`
}

type UserInfoRes struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

type UserCtrl struct{}

func (c *UserCtrl) Info(ctx context.Context, req *UserInfoReq) (res *UserInfoRes, err error) {
	return &UserInfoRes{
		Id:   req.Id,
		Name: "john",
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/api/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(
			new(UserCtrl),
		)
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，`/user/info` 会自动拼接分组前缀 `/api/v1`，注册为 `GET /api/v1/user/info`。更多规范路由用法详见 [路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router)。

## 层级注册

:::tip
`GoFrame` 框架的层级路由注册方式灵感来源于 `PHP Laravel` 框架。![(眨眼)](https://goframe.org/markdown/22d2651e9bfb79cd3fa730d451630ae9.svg)
:::

推荐使用路由层级注册方式，注册的路由代码更清晰直观。`GoFrame` 框架的分组路由注册支持更加直观优雅的层级注册方式，以便于开发者更方便地管理路由列表。路由层级注册方式也是推荐的路由注册方式。我们来看一个比较完整的示例，该示例中使用了中间件、`HOOK` 以及不同 `HTTP Method` 绑定的路由注册：

```go
package main

import (
	"fmt"
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	if r.Get("token").String() != "123456" {
		r.Response.WriteStatus(http.StatusForbidden)
		return
	}
	r.Middleware.Next()
}

// 演示自定义 CORS 中间件；实际项目可直接复用内置的 ghttp.MiddlewareCORS
func MiddlewareCORS(r *ghttp.Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}

func MiddlewareLog(r *ghttp.Request) {
	r.Middleware.Next()
	fmt.Println(r.Response.Status, r.URL.Path)
}

func main() {
	s := g.Server()
	s.Use(MiddlewareLog)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAuth, MiddlewareCORS)
		group.GET("/test", func(r *ghttp.Request) {
			r.Response.Write("test")
		})
		group.Group("/order", func(group *ghttp.RouterGroup) {
			group.GET("/list", func(r *ghttp.Request) {
				r.Response.Write("list")
			})
			group.PUT("/update", func(r *ghttp.Request) {
				r.Response.Write("update")
			})
		})
		group.Group("/user", func(group *ghttp.RouterGroup) {
			group.GET("/info", func(r *ghttp.Request) {
				r.Response.Write("info")
			})
			group.POST("/edit", func(r *ghttp.Request) {
				r.Response.Write("edit")
			})
			group.DELETE("/drop", func(r *ghttp.Request) {
				r.Response.Write("drop")
			})
		})
		group.Group("/hook", func(group *ghttp.RouterGroup) {
			group.Hook("/*", ghttp.HookBeforeServe, func(r *ghttp.Request) {
				r.Response.Write("hook any")
			})
			group.Hook("/:name", ghttp.HookBeforeServe, func(r *ghttp.Request) {
				r.Response.Write("hook name")
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

:::tip
`ghttp` 已内置默认跨域中间件 `ghttp.MiddlewareCORS`（内部实现与上例中的 `MiddlewareCORS` 完全一致，即调用 `r.Response.CORSDefault()` 后执行 `r.Middleware.Next()`）。在业务代码中无需重复手写，可直接通过 `group.Middleware(MiddlewareAuth, ghttp.MiddlewareCORS)` 引入。更多内置中间件请参考 [中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。
:::

执行后，注册的路由列表如下：

```text
  SERVER  | DOMAIN  | ADDRESS | METHOD |        ROUTE         |       HANDLER       |               MIDDLEWARE
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | ALL    | /*                   | main.MiddlewareLog  | GLOBAL MIDDLEWARE
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | ALL    | /api.v2/hook/*       | main.main.func1.4.1 | HOOK_BEFORE_SERVE
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | ALL    | /api.v2/hook/:name   | main.main.func1.4.2 | HOOK_BEFORE_SERVE
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | GET    | /api.v2/order/list   | main.main.func1.2.1 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | PUT    | /api.v2/order/update | main.main.func1.2.2 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | GET    | /api.v2/test         | main.main.func1.1   | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | DELETE | /api.v2/user/drop    | main.main.func1.3.3 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | POST   | /api.v2/user/edit    | main.main.func1.3.2 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
  default | default | :8199   | GET    | /api.v2/user/info    | main.main.func1.3.1 | main.MiddlewareAuth,main.MiddlewareCORS
----------|---------|---------|--------|----------------------|---------------------|-----------------------------------------
```

## 批量注册

### `Map`

通过 `Map` 方法可以实现批量的分组路由注册，但是如果是相同的 `URI` 不同的 `HTTP Method` 需要按照路由规范给定 `HTTP Method`。使用示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func UserGet(r *ghttp.Request) {
	r.Response.Write("get")
}

func UserDelete(r *ghttp.Request) {
	r.Response.Write("delete")
}

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Map(g.Map{
			"GET:    /user": UserGet,
			"DELETE: /user": UserDelete,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

### `ALLMap`

也可以使用 `ALLMap` 方法实现批量的分组路由注册，通过该方法注册的路由将把路由函数/对象应用到所有的 `HTTP Method`。使用示例：

```go
s := g.Server()
// 前台系统路由注册
s.Group("/", func(group *ghttp.RouterGroup) {
	group.Middleware(service.Middleware.Ctx)
	group.ALLMap(g.Map{
		"/":            api.Index,          // 首页
		"/login":       api.Login,          // 登录
		"/register":    api.Register,       // 注册
		"/category":    api.Category,       // 栏目
		"/topic":       api.Topic,          // 主题
		"/topic/:id":   api.Topic.Detail,   // 主题 - 详情
		"/ask":         api.Ask,            // 问答
		"/ask/:id":     api.Ask.Detail,     // 问答 - 详情
		"/article":     api.Article,        // 文章
		"/article/:id": api.Article.Detail, // 文章 - 详情
		"/reply":       api.Reply,          // 回复
		"/search":      api.Search,         // 搜索
		"/captcha":     api.Captcha,        // 验证码
		"/user/:id":    api.User.Index,     // 用户 - 主页
	})
	// 权限控制路由
	group.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(service.Middleware.Auth)
		group.ALLMap(g.Map{
			"/user":     api.User,     // 用户
			"/content":  api.Content,  // 内容
			"/interact": api.Interact, // 交互
			"/file":     api.File,     // 文件
		})
	})
})
```
