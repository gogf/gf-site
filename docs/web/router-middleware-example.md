---
title: "中间件/拦截器-使用示例"
url: "https://goframe.org/docs/web/router-middleware-example"
markdown_url: "https://goframe.org/docs/web/router-middleware-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-中间件拦截器"
published: "2024-10-21"
updated: "2026-12-18"
description: "通过完整可运行的 GoFrame v2 示例代码，演示 HTTP 服务中中间件与拦截器的常见实战用法，涵盖允许跨域请求及内置 ghttp.MiddlewareCORS 的使用、分组中间件鉴权与鉴权例外、基于后置中间件的统一错误处理以及基于全局中间件的自定义请求日志记录。"
keywords: ["GoFrame", "GoFrame框架", "中间件", "拦截器", "跨域请求", "MiddlewareCORS", "内置中间件", "请求鉴权", "鉴权例外", "统一错误处理", "自定义日志", "全局中间件", "分组路由中间件", "路由表", "ghttp", "HandlerFunc"]
---

# 中间件/拦截器-使用示例

## 允许跨域请求

第一个例子，也是比较常见的功能需求。

我们需要在所有 `API` 请求之前增加允许跨域请求的返回 `Header` 信息，该功能可以通过中间件实现：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareCORS(r *ghttp.Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareCORS)
		group.ALL("/user/list", func(r *ghttp.Request) {
			r.Response.Writeln("list")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，终端打印出路由表信息如下：

```text
----------|--------|-------------------|-------------------|----------------------
| ADDRESS | METHOD |       ROUTE       |      HANDLER      |     MIDDLEWARE      |
----------|--------|-------------------|-------------------|----------------------
| :8199   | ALL    | /api.v2/user/list | main.main.func1.1 | main.MiddlewareCORS |
----------|--------|-------------------|-------------------|----------------------
```

这里我们使用 `group.Middleware(MiddlewareCORS)` 将跨域中间件通过分组路由的形式注册绑定到了 `/api.v2` 路由下所有的服务函数中。随后我们可以通过请求 [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list) 来查看允许跨域请求的 `Header` 信息是否有返回。

![](https://goframe.org/markdown/e53264a11dd2824843ca58165b3aa5f6.png)

:::tip
上面为了演示中间件的编写方式而手写了 `MiddlewareCORS` 函数。如果只需要启用默认跨域配置（即 `r.Response.CORSDefault()`），`net/ghttp` 包已经直接提供了内置中间件 `ghttp.MiddlewareCORS`，可直接通过 `group.Middleware(ghttp.MiddlewareCORS)` 或 `s.Use(ghttp.MiddlewareCORS)` 注册，无需重复编写样板代码。更多开箱即用的内置中间件请参考：[中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。
:::

## 请求鉴权处理

我们在跨域请求中间件的基础之上加上鉴权中间件。

为了简化示例，在该示例中，当请求带有 `token` 参数，并且参数值为 `123456` 时可以通过鉴权，并且允许跨域请求，执行请求方法；否则返回 `403 Forbidden` 状态码。

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	token := r.Get("token")
	if token.String() == "123456" {
		r.Response.Writeln("auth")
		r.Middleware.Next()
	} else {
		r.Response.WriteStatus(http.StatusForbidden)
	}
}

func MiddlewareCORS(r *ghttp.Request) {
	r.Response.Writeln("cors")
	r.Response.CORSDefault()
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareCORS, MiddlewareAuth)
		group.ALL("/user/list", func(r *ghttp.Request) {
			r.Response.Writeln("list")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，终端打印出路由表信息如下：

```text
----------|--------|-------------------|-------------------|----------------------
| ADDRESS | METHOD |       ROUTE       |      HANDLER      |     MIDDLEWARE      |
----------|--------|-------------------|-------------------|----------------------
| :8199   | ALL    | /api.v2/user/list | main.main.func1.1 | main.MiddlewareCORS |
|         |        |                   |                   | main.MiddlewareAuth |
----------|--------|-------------------|-------------------|----------------------
```

可以看到，我们的服务方法通过 `group.Middleware(MiddlewareCORS, MiddlewareAuth)` 绑定了两个分组中间件：跨域中间件和鉴权中间件。请求时将会按照中间件注册的先后顺序，先执行 `MiddlewareCORS` 分组中间件，再执行 `MiddlewareAuth` 分组中间件。随后我们可以通过请求 [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list) 和 [http://127.0.0.1:8199/api.v2/user/list?token=123456](http://127.0.0.1:8199/api.v2/user/list?token=123456) 对比来查看效果。

![](https://goframe.org/markdown/00c0b75461f935577e10442bb62099eb.png)

![](https://goframe.org/markdown/23adc202964c3f977e53699794534b34.png)

## 鉴权例外处理

使用分组路由中间件可以很方便地添加鉴权例外，因为只有当前分组路由下注册的服务方法才会绑定并执行鉴权中间件，否则并不会执行到鉴权中间件。

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	token := r.Get("token")
	if token.String() == "123456" {
		r.Middleware.Next()
	} else {
		r.Response.WriteStatus(http.StatusForbidden)
	}
}

func main() {
	s := g.Server()
	s.Group("/admin", func(group *ghttp.RouterGroup) {
		group.ALL("/login", func(r *ghttp.Request) {
			r.Response.Writeln("login")
		})
		group.Group("/", func(group *ghttp.RouterGroup) {
			group.Middleware(MiddlewareAuth)
			group.ALL("/dashboard", func(r *ghttp.Request) {
				r.Response.Writeln("dashboard")
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，终端打印出路由表信息如下：

```text
----------|--------|------------------|---------------------|----------------------
| ADDRESS | METHOD |      ROUTE       |       HANDLER       |     MIDDLEWARE      |
----------|--------|------------------|---------------------|----------------------
| :8199   | ALL    | /admin/dashboard | main.main.func1.2.1 | main.MiddlewareAuth |
----------|--------|------------------|---------------------|----------------------
| :8199   | ALL    | /admin/login     | main.main.func1.1   |                     |
----------|--------|------------------|---------------------|----------------------
```

可以看到，只有 `/admin/dashboard` 路由的服务方法绑定了鉴权中间件 `main.MiddlewareAuth`，而 `/admin/login` 路由的服务方法并没有添加鉴权处理。随后我们访问以下 `URL` 查看效果：

1. [http://127.0.0.1:8199/admin/login](http://127.0.0.1:8199/admin/login)
2. [http://127.0.0.1:8199/admin/dashboard](http://127.0.0.1:8199/admin/dashboard)
3. [http://127.0.0.1:8199/admin/dashboard?token=123456](http://127.0.0.1:8199/admin/dashboard?token=123456)

![](https://goframe.org/markdown/c4bfa5bcd20456cb5051b17454cc8797.png)

![](https://goframe.org/markdown/8d4acf43a15d00ce0f121dc432f8dc58.png)

![](https://goframe.org/markdown/cc948d41ee2152eb2ea909b2108365ed.png)

## 统一的错误处理

基于中间件，我们可以在服务函数执行完成后做一些后置判断的工作，特别是统一数据格式返回、结果处理、错误判断等等。这种需求我们可以使用后置的中间件类型来实现。我们使用一个简单的例子，用来演示如何使用中间件对所有的接口请求做后置判断处理，作为一个抛砖引玉作用。

这里我们直接使用框架内置的 `ghttp.MiddlewareCORS` 作为全局跨域中间件：

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	token := r.Get("token")
	if token.String() == "123456" {
		r.Middleware.Next()
	} else {
		r.Response.WriteStatus(http.StatusForbidden)
	}
}

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if r.Response.Status >= http.StatusInternalServerError {
		r.Response.ClearBuffer()
		r.Response.Writeln("哎哟我去，服务器居然开小差了，请稍后再试吧！")
	}
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareCORS)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAuth, MiddlewareErrorHandler)
		group.ALL("/user/list", func(r *ghttp.Request) {
			panic("db error: sql is xxxxxxx")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，终端打印出路由表信息如下：

```text
----------|--------|-------------------|------------------------------------------------|------------------------------
| ADDRESS | METHOD |       ROUTE       |                    HANDLER                     |         MIDDLEWARE          |
----------|--------|-------------------|------------------------------------------------|------------------------------
| :8199   | ALL    | /*                | github.com/gogf/gf/v2/net/ghttp.MiddlewareCORS | GLOBAL MIDDLEWARE           |
----------|--------|-------------------|------------------------------------------------|------------------------------
| :8199   | ALL    | /api.v2/user/list | main.main.func1.1                              | main.MiddlewareAuth         |
|         |        |                   |                                                | main.MiddlewareErrorHandler |
----------|--------|-------------------|------------------------------------------------|------------------------------
```

在该示例中，我们在后置中间件中判断有无系统错误，如果有则返回固定的提示信息，而不是把敏感的报错信息展示给用户。当然，在真实的项目场景中，往往还需要解析返回缓冲区的数据（例如 `JSON` 数据），或结合规范路由与 `ghttp.MiddlewareHandlerResponse` 根据当前的执行结果统一封装固定的数据格式，详见 [中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。

执行该示例后，访问 [http://127.0.0.1:8199/api.v2/user/list?token=123456](http://127.0.0.1:8199/api.v2/user/list?token=123456) 查看效果。

![](https://goframe.org/markdown/929f899c7b52e210c7cf4d302ff484ff.png)

## 自定义日志处理

我们来更进一步完善一下以上示例，将请求日志（包括状态码、请求路径与错误信息）输出到终端。这里我们使用“全局中间件”，这样可以拦截处理到所有的动态服务请求，甚至 `404` 请求。

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareAuth(r *ghttp.Request) {
	token := r.Get("token")
	if token.String() == "123456" {
		r.Middleware.Next()
	} else {
		r.Response.WriteStatus(http.StatusForbidden)
	}
}

func MiddlewareLog(r *ghttp.Request) {
	r.Middleware.Next()
	errStr := ""
	if err := r.GetError(); err != nil {
		errStr = err.Error()
	}
	g.Log().Print(r.Context(), r.Response.Status, r.URL.Path, errStr)
}

func main() {
	s := g.Server()
	s.SetConfigWithMap(g.Map{
		"AccessLogEnabled": false,
		"ErrorLogEnabled":  false,
	})
	s.Use(MiddlewareLog, ghttp.MiddlewareCORS)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAuth)
		group.ALL("/user/list", func(r *ghttp.Request) {
			panic("啊！我出错了！")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

![](https://goframe.org/markdown/d743fcfd45b71ebdfa2b7522ac31a1a2.png)

可以看到，我们注册了全局的日志处理中间件 `MiddlewareLog` 和内置跨域中间件 `ghttp.MiddlewareCORS`，而鉴权中间件 `MiddlewareAuth` 仅注册在 `/api.v2` 分组路由下。

执行后，我们可以通过请求 [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list) 和 [http://127.0.0.1:8199/api.v2/user/list?token=123456](http://127.0.0.1:8199/api.v2/user/list?token=123456) 对比查看效果，终端将输出类似如下日志：

```text
2026-12-18T14:04:00.823+08:00 403 /api.v2/user/list
2026-12-18T14:04:05.128+08:00 500 /api.v2/user/list 啊！我出错了！
```
