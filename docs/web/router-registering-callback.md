---
title: "路由注册-函数注册"
url: "https://goframe.org/docs/web/router-registering-callback"
markdown_url: "https://goframe.org/docs/web/router-registering-callback.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中基于 BindHandler 的函数注册方式，涵盖标准请求处理函数与规范路由函数的双重支持，通过 Hello World、包方法、对象方法（结合并发安全类型 gtype.Int）及规范路由示例演示灵活的路由绑定方法，并系统介绍标准库处理器适配函数 ghttp.WrapF 与 ghttp.WrapH，帮助开发者无缝集成原生 net/http 处理器与第三方组件。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "路由注册", "函数注册", "BindHandler", "对象方法", "包方法", "规范路由", "ghttp.WrapF", "ghttp.WrapH", "http.Handler", "http.HandlerFunc", "标准库适配", "并发安全", "Domain"]
---

# 路由注册-函数注册

## 函数注册

**函数注册** 方式是最简单且最灵活的路由注册方式，注册的路由 `handler` 可以是一个匿名函数、一个 **包函数地址**，也可以是一个实例化 **对象的方法地址**。相关方法：

```go
func (s *Server) BindHandler(pattern string, handler any)
```

在 `GoFrame v2` 中，`BindHandler` 的 `handler` 参数支持以下两种函数签名类型：

1. **标准请求处理函数**（即 `ghttp.HandlerFunc`）：

```go
func(r *ghttp.Request)
```

2. **规范路由处理函数**：

```go
func(ctx context.Context, req *BizReq) (res *BizRes, err error)
```

如果传入的 `handler` 不符合以上两种签名之一，框架会在注册阶段通过 `s.Logger().Fatalf` 报错退出。

:::tip
`*ghttp.Domain` 对象同样提供 `BindHandler(pattern string, handler any)` 用于为指定域名注册路由函数，详见 [路由注册-域名路由](https://goframe.org/docs/web/router-registering-domain)。
:::

## 使用示例

### `Hello World`

我们来看一个简单的示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write("哈喽世界！")
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，我们访问 [http://127.0.0.1:8199](http://127.0.0.1:8199) 可以看到我们熟悉的内容。

### 包方法注册

注册的路由函数 `handler` 参数可以是一个包方法，例如：

```go
package main

import (
	"github.com/gogf/gf/v2/container/gtype"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

var (
	total = gtype.NewInt()
)

func Total(r *ghttp.Request) {
	r.Response.Write("total:", total.Add(1))
}

func main() {
	s := g.Server()
	s.BindHandler("/total", Total)
	s.SetPort(8199)
	s.Run()
}
```

在该示例中，我们通过包方法的形式来注册路由。该方法返回总共访问的次数，由于涉及到并发安全，因此 `total` 变量使用了 `gtype.Int` 并发安全类型。执行后，当我们不停访问 [http://127.0.0.1:8199/total](http://127.0.0.1:8199/total) 时，可以看到返回的数值不停递增。

### 对象方法注册

注册的路由函数 `handler` 参数可以是一个对象的方法，例如：

```go
package main

import (
	"github.com/gogf/gf/v2/container/gtype"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct {
	total *gtype.Int
}

func (c *Controller) Total(r *ghttp.Request) {
	r.Response.Write("total:", c.total.Add(1))
}

func main() {
	s := g.Server()
	c := &Controller{
		total: gtype.NewInt(),
	}
	s.BindHandler("/total", c.Total)
	s.SetPort(8199)
	s.Run()
}
```

该示例与包方法注册的效果一致，但我们使用了对象来封装业务逻辑所需的变量，使用路由函数注册来灵活注册对应的对象方法。

### 规范路由函数注册

`BindHandler` 也可以直接注册规范路由函数，自动享受请求参数绑定、数据校验以及统一响应中间件等能力（更多介绍见 [路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router)）：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type HelloReq struct {
	g.Meta `method:"get"`
	Name   string `v:"required" d:"world"`
}

type HelloRes struct {
	Message string `json:"message"`
}

func Hello(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
	return &HelloRes{
		Message: "Hello " + req.Name,
	}, nil
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.BindHandler("/hello", Hello)
	s.SetPort(8199)
	s.Run()
}
```

:::note
如果在请求结构体的 `g.Meta` 中定义了 `path`、`method` 或 `domain` 标签，框架会使用 `g.Meta` 中的值覆盖 `BindHandler` 传入的 `pattern` 对应部分；未定义时则沿用 `pattern` 参数。
:::

## 标准库处理器适配：`WrapF` 与 `WrapH`

当需要将已有的标准库 `net/http` 处理逻辑或第三方兼容 `net/http` 接口的组件（例如 `promhttp.Handler()`、`http.FileServer` 等）接入 `GoFrame` 服务时，可以直接使用 `ghttp` 包提供的两个辅助适配函数：

```go
// 将标准库 http.HandlerFunc 包装为 ghttp.HandlerFunc
func WrapF(f http.HandlerFunc) HandlerFunc

// 将实现了标准库 http.Handler 接口的对象包装为 ghttp.HandlerFunc
func WrapH(h http.Handler) HandlerFunc
```

两者的底层实现非常轻量，直接将 `r.Response.Writer` 与 `r.Request` 透传给标准库处理器：

| 辅助函数 | 入参类型 | 适用场景 |
| --- | --- | --- |
| `ghttp.WrapF` | `http.HandlerFunc`（即 `func(http.ResponseWriter, *http.Request)`） | 适配标准库函数风格的处理器 |
| `ghttp.WrapH` | `http.Handler`（实现 `ServeHTTP(http.ResponseWriter, *http.Request)` 的对象） | 适配标准库对象/第三方库（如 Prometheus Metrics、自定义 `http.Handler`） |

转换后返回的 `ghttp.HandlerFunc` 既可用于 `s.BindHandler`，也可直接用于分组路由（`group.GET`、`group.POST` 等）或域名路由（`s.Domain(...).BindHandler`）。

使用示例：

```go
package main

import (
	"fmt"
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type CustomStdHandler struct {
	Prefix string
}

func (h *CustomStdHandler) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	w.WriteHeader(http.StatusOK)
	fmt.Fprintf(w, "%s: %s %s", h.Prefix, req.Method, req.URL.Path)
}

func main() {
	s := g.Server()

	// 使用 ghttp.WrapF 适配标准库 http.HandlerFunc
	s.BindHandler("GET:/std-func", ghttp.WrapF(func(w http.ResponseWriter, req *http.Request) {
		w.WriteHeader(http.StatusOK)
		fmt.Fprint(w, "handled by std http.HandlerFunc")
	}))

	// 在分组路由中结合 ghttp.WrapH 适配标准库 http.Handler
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.POST("/std-handler", ghttp.WrapH(&CustomStdHandler{
			Prefix: "std-handler",
		}))
	})

	s.SetPort(8199)
	s.Run()
}
```
