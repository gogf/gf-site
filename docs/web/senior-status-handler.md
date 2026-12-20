---
title: "自定义状态码处理"
url: "https://goframe.org/docs/web/senior-status-handler"
markdown_url: "https://goframe.org/docs/web/senior-status-handler.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架HTTP服务器中实现自定义状态码处理的完整方法与注意事项，包括全局Server与指定域名Domain级别的BindStatusHandler和BindStatusHandlerByMap注册方式、针对404/403/500等非200响应的自定义页面内容输出与r.Response.RedirectTo重定向示例，以及在全局启用ghttp.MiddlewareHandlerResponse统一返回中间件时务必使用r.Response.ClearBuffer或WriteOver覆盖原有JSON响应缓冲区的实用实践。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "自定义状态码处理", "BindStatusHandler", "BindStatusHandlerByMap", "Domain", "404", "403", "500", "错误页面", "RedirectTo", "ClearBuffer", "WriteOver", "MiddlewareHandlerResponse", "响应缓冲"]
---

# 自定义状态码处理

我们可以对 `HTTP Server` 指定的非 `200` 响应状态码进行自定义处理，例如针对常见的 `404`、`403`、`500` 等错误展示自定义的错误信息、页面内容，或者引导跳转到特定页面。

相关方法如下：

```go
func (s *Server) BindStatusHandler(status int, handler HandlerFunc)
func (s *Server) BindStatusHandlerByMap(handlerMap map[int]HandlerFunc)

func (d *Domain) BindStatusHandler(status int, handler HandlerFunc)
func (d *Domain) BindStatusHandlerByMap(handlerMap map[int]HandlerFunc)
```

可以看到，我们可以使用 `BindStatusHandler` 或者 `BindStatusHandlerByMap` 针对指定状态码注册自定义回调函数，并且同样支持通过 `s.Domain(...)` 为特定域名单独绑定（请求匹配时，特定域名的状态码处理器优先于默认域名的全局处理器；同一状态码支持注册多个处理器，按注册顺序依次执行，直至执行完毕或调用 `r.Exit()` / `r.ExitAll()` 提前终止）。

## 基本使用

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln("halo 世界！")
	})
	s.BindStatusHandler(404, func(r *ghttp.Request) {
		r.Response.WriteOver("This is customized 404 page")
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后访问未绑定的路由页面，例如 [http://127.0.0.1:8199/test](http://127.0.0.1:8199/test)，可以看到页面显示期望的返回结果：`This is customized 404 page`。

此外，常见的 Web 页面错误状态码处理方式是引导用户跳转到指定的错误页面。在状态码回调处理函数中，可以使用 `r.Response.RedirectTo` 方法实现页面重定向，示例如下：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/status/:status", func(r *ghttp.Request) {
		r.Response.Write("woops, status ", r.Get("status"), " found")
	})
	s.BindStatusHandler(404, func(r *ghttp.Request) {
		r.Response.RedirectTo("/status/404")
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后通过浏览器访问不存在的页面，例如 [http://127.0.0.1:8199/test](http://127.0.0.1:8199/test)，可以看到页面自动跳转到了 [http://127.0.0.1:8199/status/404](http://127.0.0.1:8199/status/404)，并返回内容：`woops, status 404 found`。

## 批量设置

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindStatusHandlerByMap(map[int]ghttp.HandlerFunc{
		403: func(r *ghttp.Request) { r.Response.WriteOver("403") },
		404: func(r *ghttp.Request) { r.Response.WriteOver("404") },
		500: func(r *ghttp.Request) { r.Response.WriteOver("500") },
	})
	s.SetPort(8199)
	s.Run()
}
```

通过 `BindStatusHandlerByMap` 可以一次性批量注册多个状态码的自定义处理函数。程序执行后，当服务返回 `403` / `404` / `500` 状态码时，将输出对应的自定义内容。

## 注意事项

### 1. 清空原有响应缓冲与 `MiddlewareHandlerResponse` 的交互

自定义状态码处理器在 `Server` 最终输出响应的阶段（`handleResponse`）且状态码不等于 `200` 时被触发。在该阶段之前，业务路由、内置错误处理或全局中间件可能已经向响应缓冲区写入了默认内容。

:::warning
特别注意：如果全局注册了 `GoFrame` 默认的统一响应中间件 `ghttp.MiddlewareHandlerResponse`（例如 `s.Use(ghttp.MiddlewareHandlerResponse)`），对于 `404`、`403` 等非 `200` 状态码，该中间件会在进入自定义状态码处理器**之前**就已经向响应缓冲区写入了默认的 JSON 内容（例如 `{"code":65,"message":"Not Found","data":null}`）并设置了 `Content-Type: application/json`。

此时如果在自定义状态码处理器中直接调用 `r.Response.Write(...)` / `r.Response.Writeln(...)`，新内容会**追加**在原 JSON 字符串后面导致输出错乱！因此务必先调用 `r.Response.ClearBuffer()` 清空原缓冲，或直接使用 `r.Response.WriteOver(...)` / `r.Response.WriteOverExit(...)` 进行覆盖输出；若自定义返回内容为 HTML 或纯文本，也应同步设置正确的 `Content-Type` 响应头。
:::

示例（配合 `ghttp.MiddlewareHandlerResponse` 覆盖输出）：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.BindStatusHandler(404, func(r *ghttp.Request) {
		// 先清空 MiddlewareHandlerResponse 写入的默认 JSON 缓冲（或直接使用 WriteOver）
		r.Response.ClearBuffer()
		r.Response.Header().Set("Content-Type", "text/html; charset=utf-8")
		r.Response.Write("<h1>404 - Page Not Found</h1>")
	})
	s.SetPort(8199)
	s.Run()
}
```

关于响应缓冲区的更多操作请参考 [数据返回-缓冲控制](https://goframe.org/docs/web/response-buffering)，关于统一返回中间件请参考 [内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。

### 2. 与认证、插件等特性的配合

- 若为 `401` / `403` 注册了自定义状态码处理器，且接口使用了 [BasicAuth基础认证](https://goframe.org/docs/web/senior-basic-auth)（`r.BasicAuth(...)`），请注意保留 `Www-Authenticate` 响应头以免影响浏览器原生登录弹窗。
- 如需在跨项目复用的通用基础模块中统一封装路由、中间件与自定义状态码处理，可在插件的 `Install(s *ghttp.Server)` 方法中注册状态码处理器，详见 [Server插件开发](https://goframe.org/docs/web/senior-plugin)。
