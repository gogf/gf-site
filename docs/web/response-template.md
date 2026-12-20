---
title: "数据返回-模板解析"
url: "https://goframe.org/docs/web/response-template"
markdown_url: "https://goframe.org/docs/web/response-template.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 数据返回"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中使用ghttp.Response与ghttp.Request对象进行服务器端模板解析与页面渲染输出的完整流程。涵盖WriteTpl和ParseTpl系列渲染方法、请求级自定义模板引擎设置与获取方法、在中间件中预先注入公共模板变量的Assign与Assigns方法、多级模板变量合并优先级规则，以及基于config.yaml默认配置与Cookie、Session、Query、Form和Request等内置变量的实战示例。"
keywords: ["GoFrame", "GoFrame框架", "模板解析", "ghttp.Response", "ghttp.Request", "WriteTpl", "ParseTpl", "Assign", "Assigns", "SetView", "GetView", "gview", "config.yaml", "Session", "Cookie", "内置变量"]
---

# 数据返回-模板解析

## 相关方法

`Response` 提供了模板文件与模板内容的解析和输出方法，`Request` 提供了请求级别的模板引擎设置及模板变量绑定方法：

```go
// Response 模板解析与输出方法
func (r *Response) WriteTpl(tpl string, params ...gview.Params) error
func (r *Response) WriteTplContent(content string, params ...gview.Params) error
func (r *Response) WriteTplDefault(params ...gview.Params) error
func (r *Response) ParseTpl(tpl string, params ...gview.Params) (string, error)
func (r *Response) ParseTplContent(content string, params ...gview.Params) (string, error)
func (r *Response) ParseTplDefault(params ...gview.Params) (string, error)

// Request 模板引擎与请求级模板变量绑定方法
func (r *Request) Assign(key string, value any)
func (r *Request) Assigns(data gview.Params)
func (r *Request) SetView(view *gview.View)
func (r *Request) GetView() *gview.View
```

与直接使用 `gview` 模板对象解析模板不同的是，通过 `ghttp.Response` 进行模板解析会自动注入当前请求相关的内置变量，并自动合并通过 `r.Assign` / `r.Assigns` 绑定的请求级变量：

1. `WriteTpl*` 方法用于模板渲染输出，会自动设置 `Content-Type: text/html` 并将渲染结果写入响应缓冲区（在非生产模式 `!gmode.IsProduct()` 下，若解析出错还会自动向响应写入错误详情）。
2. `ParseTpl*` 方法用于模板解析，仅返回渲染后的字符串与 `error`，不直接写入响应。
3. `r.Assign` / `r.Assigns` 用于在当前请求上绑定请求级模板变量，非常适合在**中间件**中预先注入公共模板变量（例如当前登录用户信息、站点标题等），在调用 `WriteTpl*` / `ParseTpl*` 时会自动合并。
4. `r.SetView` / `r.GetView` 用于为当前请求自定义或获取模板引擎实例。`GetView()` 的查找优先级为：当前请求通过 `SetView` 设置的模板引擎 -> 当前 `Server` 配置的 `View` -> 默认全局模板单例 `gview.Instance()`。

:::tip
1. 解析模板时，框架底层会自动从 `Request` 对象获取当前链路的 `Context` 上下文变量并传递给模板引擎，因此开发者无需显式传递 `Context`。
2. **模板变量合并优先级**（从低到高，后合并者覆盖同名键）：`r.Assign` / `r.Assigns` 绑定的请求级变量 -> 调用 `WriteTpl*` / `ParseTpl*` 时显式传入的 `params` -> 框架自动注入的内置变量（`Form`、`Query`、`Request`、`Cookie`、`Session`、`Config`）。
:::

## 内置变量

### `Config`

访问默认配置管理对象（`v2` 默认配置文件为 `config.yaml`）中的配置项。

:::note
仅当默认配置实例存在非空配置数据时（`len(gcfg.Instance().Data(ctx)) > 0`），框架才会向模板注入 `Config` 内置变量；若项目未配置任何配置文件或配置为空，模板中将不会存在 `.Config` 变量。
:::

**使用方式**：

```text
{{.Config.配置项}}
```

### `Cookie`

访问当前请求的 `Cookie` 对象参数值。

**使用方式**：

```text
{{.Cookie.键名}}
```

### `Session`

访问当前请求的 `Session` 对象参数值。

**使用方式**：

```text
{{.Session.键名}}
```

### `Query`

访问当前 `Query String` 中的请求参数值。

**使用方式**：

```text
{{.Query.键名}}
```

### `Form`

访问当前表单请求参数值。

**使用方式**：

```text
{{.Form.键名}}
```

### `Request`

访问当前请求参数值（不区分参数提交方式）。

**使用方式**：

```text
{{.Request.键名}}
```

## 使用示例

### 内置变量示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Cookie.Set("theme", "default")
		_ = r.Session.Set("name", "john")
		content := `Config:{{.Config.redis.cache}}, Cookie:{{.Cookie.theme}}, Session:{{.Session.name}}, Query:{{.Query.name}}`
		_ = r.Response.WriteTplContent(content)
	})
	s.SetPort(8199)
	s.Run()
}
```

其中，`config.yaml` 内容为：

```yaml
# Redis 配置
redis:
  disk: "127.0.0.1:6379,0"
  cache: "127.0.0.1:6379,1"
```

执行后，访问 [http://127.0.0.1:8199/?name=john](http://127.0.0.1:8199/?name=john)，输出结果为：

```html
Config:127.0.0.1:6379,1, Cookie:default, Session:john, Query:john
```

### 在中间件中使用 `Assign` / `Assigns` 注入公共变量

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
)

func MiddlewareViewVars(r *ghttp.Request) {
	// 在中间件中注入公共模板变量
	r.Assigns(gview.Params{
		"siteName": "GoFrame Demo",
		"version":  "v2.10",
	})
	r.Assign("user", "john")
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareViewVars)
		group.GET("/hello", func(r *ghttp.Request) {
			content := `Site:{{.siteName}} ({{.version}}), User:{{.user}}, Page:{{.page}}`
			// 调用 WriteTplContent 时会自动合并中间件中绑定的变量
			_ = r.Response.WriteTplContent(content, gview.Params{
				"page": "home",
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问 [http://127.0.0.1:8199/hello](http://127.0.0.1:8199/hello)，输出结果为：

```html
Site:GoFrame Demo (v2.10), User:john, Page:home
```
