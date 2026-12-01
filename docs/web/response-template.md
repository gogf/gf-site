---
title: "数据返回-模板解析"
url: "https://goframe.org/docs/web/response-template"
markdown_url: "https://goframe.org/docs/web/response-template.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 数据返回"
published: "2024-10-21"
updated: "2024-11-11"
description: "在GoFrame框架中使用Response方法进行模板解析和数据返回的操作，包括WriteTpl和ParseTpl等方法。通过这些方法，可以将模板文件或内容进行解析并输出，同时支持使用内置变量如Config、Cookie、Session等，提供了灵活的模版操作方式。同时，包含详细的使用示例代码，帮助您更好地理解和应用。"
keywords: ["GoFrame", "GoFrame框架", "模板解析", "Response", "WriteTpl", "ParseTpl", "gview", "config.toml", "Session", "Cookie"]
---

# 数据返回-模板解析

相关方法：

```go
func (r *Response) WriteTpl(tpl string, params ...gview.Params) error
func (r *Response) WriteTplContent(content string, params ...gview.Params) error
func (r *Response) WriteTplDefault(params ...gview.Params) error
func (r *Response) ParseTpl(tpl string, params ...gview.Params) (string, error)
func (r *Response) ParseTplContent(content string, params ...gview.Params) (string, error)
func (r *Response) ParseTplDefault(params ...gview.Params) (string, error)
```

`Response` 支持模板文件/内容解析输出，或者模板文件/内容解析返回。与直接使用模板对象解析模板功能不同的是， `Response` 的解析支持一些请求相关的内置变量。模板解析包含以下方法：

1. `WriteTpl*` 方法用于模板输出，解析并输出模板文件，也可以直接解析并输出给定的模板内容。
2. `ParseTpl*` 方法用于模板解析，解析模板文件或者模板内容，返回解析后的内容。
:::tip
解析模板时组件底层会自动通过 `Request` 对象获取当前链路的 `Context` 上下文变量并传递给模板引擎，因此开发者不用显示给模板引擎传递 `Context` 上下文变量。
:::
## 内置变量

### `Config`

访问默认的配置管理（ `config.toml`）对象配置项。

**使用方式**：

```
{{.Config.配置项}}
```

### `Cookie`

访问当前请求的 `Cookie` 对象参数值。

**使用方式**：

```
{{.Cookie.键名}}
```

### `Session`

访问当前请求的 `Session` 对象参数值。

**使用方式**：

```
{{.Session.键名}}
```

### `Query`

访问当前 `Query String` 中的请求参数值。

**使用方式**：

```
{{.Query.键名}}
```

### `Form`

访问当前表单请求参数值。

**使用方式**：

```
{{.Form.键名}}
```

### `Request`

访问当前请求参数值（不区分参数提交方式）。

**使用方式**：

```
{{.Request.键名}}
```

## 使用示例

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request){
        r.Cookie.Set("theme", "default")
        r.Session.Set("name", "john")
        content :=`Config:{{.Config.redis.cache}}, Cookie:{{.Cookie.theme}}, Session:{{.Session.name}}, Query:{{.Query.name}}`
        r.Response.WriteTplContent(content, nil)
    })
    s.SetPort(8199)
    s.Run()
}
```

其中， `config.toml` 内容为：

```toml
# Redis数据库配置
[redis]
    disk  = "127.0.0.1:6379,0"
    cache = "127.0.0.1:6379,1"
```

执行后，访问 [http://127.0.0.1:8199/?name=john](http://127.0.0.1:8199/?name=john) ，输出结果为：

```html
Config:127.0.0.1:6379,1, Cookie:default, Session:john, Query:john
```
