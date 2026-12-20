---
title: "数据返回-Redirect"
url: "https://goframe.org/docs/web/response-redirect"
markdown_url: "https://goframe.org/docs/web/response-redirect.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 数据返回"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中使用ghttp.Response对象提供的RedirectTo和RedirectBack方法实现HTTP页面重定向与上一页跳转。文档清晰说明Location响应头与Referer请求头的工作原理、可选状态码参数默认302临时重定向及自定义301永久重定向的用法，同时解释方法内部自动调用退出函数立即终止当前处理流程的执行机制与缺少来源头时的兜底处理建议，并附带完整可运行示例代码。"
keywords: ["GoFrame", "GoFrame框架", "数据返回", "页面跳转", "RedirectTo", "RedirectBack", "Location Header", "网页重定向", "HTTP重定向", "状态码302", "状态码301", "Referer Header", "ghttp.Response", "Exit", "HTTP地址"]
---

# 数据返回-Redirect

## 相关方法

我们可以通过 `RedirectTo` / `RedirectBack` 实现页面之间的跳转，该功能底层通过设置 `Location` 响应头（`ghttp.HeaderLocation`）实现。相关方法如下：

```go
func (r *Response) RedirectTo(location string, code ...int)
func (r *Response) RedirectBack(code ...int)
```

参数与行为说明：

1. **可选参数 `code`**：用于指定重定向的 HTTP 状态码，默认为 `302`（`http.StatusFound`，临时重定向）；也可按需显式传入 `301`（`http.StatusMovedPermanently`）、`303`（`http.StatusSeeOther`）、`307`（`http.StatusTemporaryRedirect`）或 `308`（`http.StatusPermanentRedirect`）等状态码。
2. **自动退出当前处理函数**：`RedirectTo` 与 `RedirectBack` 在设置完 `Location` 响应头和状态码后，内部会自动调用 `r.Request.Exit()` 立即终止当前路由处理函数的后续代码执行，无需再手动编写 `return`。

## `RedirectTo`

`RedirectTo` 用于引导客户端跳转到指定的目标地址，`location` 可以是本地服务的相对路径，也可以是完整的 `HTTP`/`HTTPS` 地址。使用示例：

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
		// 默认使用 302 状态码，并自动调用 r.Exit() 退出当前处理函数
		r.Response.RedirectTo("/login")
	})
	s.BindHandler("/permanent", func(r *ghttp.Request) {
		// 指定 301 永久重定向状态码
		r.Response.RedirectTo("https://goframe.org", http.StatusMovedPermanently)
	})
	s.BindHandler("/login", func(r *ghttp.Request) {
		r.Response.Writeln("Login First")
	})
	s.SetPort(8199)
	s.Run()
}
```

运行后，通过浏览器访问 [http://127.0.0.1:8199/](http://127.0.0.1:8199/)，可以看到浏览器立即跳转到了 [http://127.0.0.1:8199/login](http://127.0.0.1:8199/login) 页面。

## `RedirectBack`

`RedirectBack` 用于引导客户端跳转回上一页面地址，底层等价于调用 `r.Response.RedirectTo(r.Request.GetReferer(), code...)`，上一页面地址通过请求头 `Referer` 获取（浏览器点击链接跳转时通常会携带该 Header）。使用示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/page", func(r *ghttp.Request) {
		r.Response.Writeln(`<a href="/back">back</a>`)
	})
	s.BindHandler("/back", func(r *ghttp.Request) {
		r.Response.RedirectBack()
	})
	s.SetPort(8199)
	s.Run()
}
```

运行后，通过浏览器访问 [http://127.0.0.1:8199/page](http://127.0.0.1:8199/page) 并点击页面的 `back` 链接，可以发现点击后页面立即跳转回了 `/page`。

:::tip
如果客户端直接访问 `/back` 或因浏览器隐私策略未携带 `Referer` 请求头，`r.GetReferer()` 将返回空字符串。在生产环境中建议先判断 `r.GetReferer()` 是否为空，为空时使用 `r.Response.RedirectTo("/")` 跳转到兜底首页。
:::
