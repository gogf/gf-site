---
title: "CORS跨域处理"
url: "https://goframe.org/docs/web/senior-cors"
markdown_url: "https://goframe.org/docs/web/senior-cors.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在GoFrame框架中处理CORS跨域请求，涵盖内置ghttp.MiddlewareCORS中间件的开箱即用方式、Response提供的CORS与DefaultCORSOptions核心方法、未携带Origin请求头时自动回退解析Referer协议与域名的行为、基于AllowDomain限制受信任来源域名、OPTIONS预检请求自动处理机制，以及完整可运行的自定义域名授权与403拦截示例代码。"
keywords: ["GoFrame", "GoFrame框架", "CORS", "跨域请求", "MiddlewareCORS", "CORSOptions", "CORSDefault", "DefaultCORSOptions", "CORSAllowedOrigin", "AllowDomain", "OPTIONS预检请求", "Origin", "Referer", "中间件", "WebSocket跨域", "ghttp"]
---

# CORS跨域处理

## 基本介绍

允许接口跨域往往需要结合 [路由管理-中间件/拦截器](https://goframe.org/docs/web/router-middleware-intro) 一起使用，来统一设置某些路由规则下的接口可以跨域访问。同时，针对允许 `WebSocket` 的跨域请求访问，也是通过该方式来实现。

`net/ghttp` 不仅在 `Response` 对象上提供了完整的 `CORS` 方法集，还内置了开箱即用的默认跨域中间件 `ghttp.MiddlewareCORS`。

相关方法：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp)

```go
// 内置默认 CORS 中间件（内部调用 r.Response.CORSDefault() 并继续执行后续中间件）
func MiddlewareCORS(r *Request)

// Response 上的 CORS 控制方法
func (r *Response) CORS(options CORSOptions)
func (r *Response) CORSAllowedOrigin(options CORSOptions) bool
func (r *Response) CORSDefault()
func (r *Response) DefaultCORSOptions() CORSOptions
```

## `CORS` 对象

`CORS` 是 `W3C` 互联网标准组织对 HTTP 跨域资源共享的标准，在 `ghttp` 模块中，我们可以通过 `CORSOptions` 结构体来管理对应的跨域请求选项。定义如下：

```go
// See https://www.w3.org/TR/cors/ .
// CORSOptions is the options for CORS feature.
type CORSOptions struct {
	AllowDomain      []string // Used for allowing requests from custom domains
	AllowOrigin      string   // Access-Control-Allow-Origin
	AllowCredentials string   // Access-Control-Allow-Credentials
	ExposeHeaders    string   // Access-Control-Expose-Headers
	MaxAge           int      // Access-Control-Max-Age
	AllowMethods     string   // Access-Control-Allow-Methods
	AllowHeaders     string   // Access-Control-Allow-Headers
}
```

字段说明：

| 字段 | 对应响应头 / 作用 | 说明 |
| --- | --- | --- |
| `AllowDomain` | 自定义域名白名单 | 允许跨域请求的受信任域名列表，支持主域名及子域名匹配（通过 `gstr.IsSubDomain` 判断） |
| `AllowOrigin` | `Access-Control-Allow-Origin` | 允许访问资源的源（Origin） |
| `AllowCredentials` | `Access-Control-Allow-Credentials` | 是否允许客户端携带凭证（如 `Cookie`、`Authorization`） |
| `ExposeHeaders` | `Access-Control-Expose-Headers` | 允许浏览器前端代码读取的额外响应头 |
| `MaxAge` | `Access-Control-Max-Age` | 预检请求（`OPTIONS`）结果的缓存时间（秒） |
| `AllowMethods` | `Access-Control-Allow-Methods` | 允许的 HTTP 请求方法列表 |
| `AllowHeaders` | `Access-Control-Allow-Headers` | 允许客户端携带的请求头列表 |

更多标准细节请查看 `W3C` [官方规范](https://www.w3.org/TR/cors/)。

## `CORS` 配置

### 内置 `ghttp.MiddlewareCORS` 中间件

如果只需要允许任意来源的默认跨域访问，无需重复手写中间件，直接注册框架内置的 `ghttp.MiddlewareCORS` 即可：

```go
group.Middleware(ghttp.MiddlewareCORS)
```

`ghttp.MiddlewareCORS` 的底层实现非常简洁：

```go
func MiddlewareCORS(r *Request) {
	r.Response.CORSDefault()
	r.Middleware.Next()
}
```

### 默认 `CORSOptions`

为方便跨域设置，`ghttp` 提供了 `DefaultCORSOptions()` 方法用于生成默认的跨域请求选项，而 `CORSDefault()` 则是直接以 `DefaultCORSOptions()` 调用 `CORS(...)`。

`DefaultCORSOptions()` 的默认配置如下：

- `AllowOrigin`：初始为 `"*"`；
  - 若请求携带了 `Origin` 请求头，则自动将其设为该 `Origin` 值；
  - 若请求未携带 `Origin` 请求头但携带了 `Referer` 请求头，框架会自动尝试解析 `Referer` 的协议与主机（`scheme://host`）作为 `AllowOrigin`（若 `Referer` 解析失败则直接使用原始 `Referer` 值）；
- `AllowMethods`：`"GET,PUT,POST,DELETE,PATCH,HEAD,CONNECT,OPTIONS,TRACE"`；
- `AllowCredentials`：`"true"`；
- `AllowHeaders`：默认包含 `Origin,Content-Type,Accept,User-Agent,Cookie,Authorization,X-Auth-Token,X-Requested-With`，并会自动合并客户端通过 `Access-Control-Request-Headers` 声明的自定义请求头；
- `MaxAge`：`3628800`。

### 限制 `Origin` 来源

大多数生产场景中，我们需要将跨域请求来源限制为受信任的域名列表，可以基于 `DefaultCORSOptions()` 设置 `AllowDomain` 字段：

```go
// 允许指定域名跨域请求的自定义中间件
func MiddlewareCORS(r *ghttp.Request) {
	corsOptions := r.Response.DefaultCORSOptions()
	corsOptions.AllowDomain = []string{"goframe.org", "johng.cn"}
	r.Response.CORS(corsOptions)
	r.Middleware.Next()
}
```

## `OPTIONS` 预检请求

部分客户端及现代浏览器在发送非简单 `AJAX` 请求之前，会先发送 `OPTIONS` 预检请求以检测服务端是否允许后续正式请求。`GoFrame` 框架的 `Server` 完全遵守 `W3C` 关于 `OPTIONS` 请求方法的规范约定：当在中间件中调用 `r.Response.CORS(...)` 或 `r.Response.CORSDefault()`（含内置 `ghttp.MiddlewareCORS`）时，若当前请求为 `OPTIONS`，框架会自动写入 `CORS` 响应头与 `200 OK` 状态码，并调用 `r.Request.ExitAll()` 提前结束请求，不会继续触发后续业务路由处理器。

## 使用示例

### 示例1，基本使用

我们先来看一个未启用跨域处理的简单接口示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

接口地址是 [http://localhost:8199/api.v1/order](http://localhost:8199/api.v1/order) ，默认情况下该接口不允许跨域访问。我们打开一个不同源的页面（例如百度首页，正好加载了 `jQuery`，方便调试），按 `F12` 打开开发者面板，在 `Console` 下执行以下 `AJAX` 请求：

```javascript
$.get("http://localhost:8199/api.v1/order", function(result){
    console.log(result)
});
```

结果如下：

![](https://goframe.org/markdown/06b316cb2a487071cf4be67a3481dac3.png)

浏览器返回了不允许跨域请求的提示错误。接着我们修改服务端代码，直接引入框架内置的 `ghttp.MiddlewareCORS` 中间件：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareCORS)
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

这里我们通过 `group.Middleware(ghttp.MiddlewareCORS)` 为 `/api.v1` 路由分组注册了内置默认跨域中间件，它会在该分组下所有接口执行之前调用 `r.Response.CORSDefault()`，使所有 `/api.v1` 开头的接口都允许跨域请求。

返回刚才的页面，再次执行 `AJAX` 请求，这次便成功了：

![](https://goframe.org/markdown/46045bd28217115525ef3db08eec309b.png)

如果需要对跨域策略做更精细的控制，可以通过 `CORSOptions` 对象配合 `r.Response.CORS(corsOptions)` 进行自定义配置。

### 示例2，授权跨域 `Origin`

在大多数业务场景中，我们需要限制只允许指定域名跨域访问。以下示例仅授权 `goframe.org` 及 `baidu.com`（含其子域名）的跨域请求：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareCORS(r *ghttp.Request) {
	corsOptions := r.Response.DefaultCORSOptions()
	corsOptions.AllowDomain = []string{"goframe.org", "baidu.com"}
	r.Response.CORS(corsOptions)
	r.Middleware.Next()
}

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareCORS)
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```

### 示例3，自定义检测授权

在示例2中有一个需要注意的细节：当请求的 `Origin` 不在 `AllowDomain` 列表中时，`r.Response.CORS(corsOptions)` 仅不写入 `Access-Control-Allow-Origin` 响应头（浏览器会拦截响应），但服务端依然会调用 `r.Middleware.Next()` 执行完完整的接口业务逻辑。

如果希望在服务端直接拒绝未授权来源的请求、避免执行后续业务逻辑，可以在中间件中先调用 `r.Response.CORSAllowedOrigin(corsOptions)` 进行判断：校验通过才继续执行，否则直接返回 `403 Forbidden` 并终止请求。

:::note
当 `corsOptions.AllowDomain` 为 `nil` 或请求未携带 `Origin` 请求头（如同源请求、服务端调用等场景）时，`CORSAllowedOrigin` 会返回 `true`。
:::

以下示例仅允许来自 `goframe.org`（含子域名）的跨域请求，来自其他域名的跨域请求将直接返回 `403`：

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareCORS(r *ghttp.Request) {
	corsOptions := r.Response.DefaultCORSOptions()
	corsOptions.AllowDomain = []string{"goframe.org"}
	if !r.Response.CORSAllowedOrigin(corsOptions) {
		r.Response.WriteStatus(http.StatusForbidden)
		return
	}
	r.Response.CORS(corsOptions)
	r.Middleware.Next()
}

func Order(r *ghttp.Request) {
	r.Response.Write("GET")
}

func main() {
	s := g.Server()
	s.Group("/api.v1", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareCORS)
		group.GET("/order", Order)
	})
	s.SetPort(8199)
	s.Run()
}
```
