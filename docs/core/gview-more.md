---
title: "模板引擎-其他使用"
url: "https://goframe.org/docs/core/gview-more"
markdown_url: "https://goframe.org/docs/core/gview-more.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架模板引擎 gview 在国际化和 WebServer 中的高级使用场景。涵盖 I18N 多语言渲染支持、通过 view.SetI18n 绑定自定义国际化管理器以及保留模板变量 I18nLanguage 的单页语言覆盖与上下文语言读取；讲解 HTTP 响应对象 Response 的 WriteTpl、WriteTplDefault、WriteTplContent 及 ParseTpl 系列方法的正确签名与用法，以及通过 Request.Assign 和 Request.Assigns 实现请求级并发安全的视图变量隔离与路由模板渲染。"
keywords: ["GoFrame", "GoFrame框架", "模板引擎", "gview", "I18N支持", "SetI18n", "I18nLanguage", "HTTP对象视图", "WriteTpl", "WriteTplDefault", "WriteTplContent", "ParseTpl", "Request.Assign", "Request.Assigns", "模板解析", "WebServer"]
---

# 模板引擎-其他使用

## `I18N` 支持

模板引擎原生支持 `i18n` 国际化特性，默认绑定全局单例 `gi18n.Instance()`。可以通过向 `context.Context` 注入特定的 `i18n` 语言来实现不同的请求/页面使用不同的语言渲染。例如：

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
    var (
        ctxCN   = gi18n.WithLanguage(context.TODO(), "zh-CN")
        ctxJa   = gi18n.WithLanguage(context.TODO(), "ja")
        content = `{{.name}} says "{#hello}{#world}!"`
    )

    result1, _ := g.View().ParseContent(ctxCN, content, g.Map{
        "name": "john",
    })
    fmt.Println(result1)

    result2, _ := g.View().ParseContent(ctxJa, content, g.Map{
        "name": "john",
    })
    fmt.Println(result2)
}
```

执行后，输出结果为（请确保当前运行目录存在对应的 `i18n` 语言配置文件）：

```text
john says "你好世界!"
john says "こんにちは世界!"
```

### 绑定自定义国际化管理器 `SetI18n`

如果希望当前视图对象使用独立的 `*gi18n.Manager` 实例（而非默认的 `gi18n.Instance()`），可以通过 `SetI18n` 方法进行绑定：

```go
func (view *View) SetI18n(manager *gi18n.Manager)
```

示例：

```go
i18n := gi18n.New(gi18n.Options{
    Path: "manifest/i18n",
})
g.View().SetI18n(i18n)
```

### 保留模板变量 `I18nLanguage`

`gview` 定义了保留模板变量名 `I18nLanguage`，具备以下两项能力：

1. **按单次渲染覆盖语言**：在模板参数 `params`（或 `Assign`）中传入 `I18nLanguage` 变量时，引擎会使用该值覆盖当前渲染使用的 `i18n` 语言，适用于单页动态指定语言的场景。
2. **在模板中读取当前上下文语言**：若调用方未显式传入 `I18nLanguage`，当上下文 `ctx` 中通过 `gi18n.WithLanguage` 设置了语言时，`gview` 会自动将其注入到模板变量 `{{.I18nLanguage}}` 中供模板读取。

```go
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/i18n/gi18n"
)

func main() {
    content := `lang={{.I18nLanguage}}, msg="{#hello}{#world}!"`

    // 1. 从上下文自动注入 I18nLanguage
    ctx := gi18n.WithLanguage(context.Background(), "zh-CN")
    r1, _ := g.View().ParseContent(ctx, content)
    fmt.Println(r1)

    // 2. 通过模板变量 I18nLanguage 覆盖单页语言
    r2, _ := g.View().ParseContent(ctx, content, g.Map{
        "I18nLanguage": "ja",
    })
    fmt.Println(r2)
}
```

## `HTTP` 对象视图

`GoFrame` 框架 `WebServer` 的响应对象 `ghttp.Response` 提供了便捷的模板解析与输出方法（自动设置 `Content-Type: text/html; charset=utf-8`，并自动注入 `Form`、`Query`、`Request`、`Cookie`、`Session`、`Config` 等内置变量）：

```go
func (r *Response) WriteTpl(tpl string, params ...gview.Params) error
func (r *Response) WriteTplDefault(params ...gview.Params) error
func (r *Response) WriteTplContent(content string, params ...gview.Params) error

func (r *Response) ParseTpl(tpl string, params ...gview.Params) (string, error)
func (r *Response) ParseTplDefault(params ...gview.Params) (string, error)
func (r *Response) ParseTplContent(content string, params ...gview.Params) (string, error)
```

说明：

- `WriteTpl`：解析指定的模板文件 `tpl` 并将结果写入 `HTTP` 响应。
- `WriteTplDefault`：解析视图配置的默认模板文件（`DefaultFile`，默认为 `index.html`）并将结果写入 `HTTP` 响应。
- `WriteTplContent`：直接解析模板内容字符串 `content` 并将结果写入 `HTTP` 响应。
- `ParseTpl` / `ParseTplDefault` / `ParseTplContent`：仅执行解析并返回渲染后的字符串，不直接写入响应体。
- 以上方法的 `params` 均为可选可变参数（`...gview.Params`），无需额外传递变量时可省略。

使用示例：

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
        _ = r.Response.WriteTplContent(`Cookie:{{.Cookie.theme}}, Session:{{.Session.name}}`)
    })
    s.SetPort(8199)
    s.Run()
}
```

执行后，访问 [http://127.0.0.1:8199/](http://127.0.0.1:8199/)，输出结果为：

```text
Cookie:default, Session:john
```

## 请求级视图变量与路由渲染

在 `GoFrame v2` 中，每个 `HTTP` 请求对象 `*ghttp.Request` 都支持独立绑定请求级视图对象和模板变量，天然保证不同并发请求之间的模板变量隔离，无需使用已废弃的 `v1` 控制器视图对象：

```go
func (r *Request) SetView(view *gview.View)
func (r *Request) GetView() *gview.View
func (r *Request) Assign(key string, value any)
func (r *Request) Assigns(data gview.Params)
```

通过 `r.Assign` / `r.Assigns` 绑定的模板变量仅对当前请求生效，调用 `r.Response.WriteTpl` / `r.Response.WriteTplDefault` / `r.Response.WriteTplContent` 时会自动与传入的 `params` 合并。

### 示例 1：在路由处理函数中渲染模板文件

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/template/info", func(r *ghttp.Request) {
        r.Assign("name", "john")
        r.Assigns(g.Map{
            "age":   18,
            "score": 100,
        })
        _ = r.Response.WriteTpl("index.tpl")
    })
    s.SetPort(8199)
    s.Run()
}
```

其中 `index.tpl`（放置在模板搜索目录，例如 `resource/template/index.tpl`）的模板内容如下：

```html
<html>
    <head>
        <title>gf template engine</title>
    </head>
    <body>
        <p>Name: {{.name}}</p>
        <p>Age:  {{.age}}</p>
        <p>Score:{{.score}}</p>
    </body>
</html>
```

执行后，访问 [http://127.0.0.1:8199/template/info](http://127.0.0.1:8199/template/info) 可以看到模板被解析并展示到页面上。

其中，模板文件参数需要携带完整的文件名后缀（例如 `index.tpl`、`index.html` 等），模板引擎对后缀名没有限制，开发者可完全自定义；此外，也支持直接传入模板文件的绝对路径。

### 示例 2：在路由处理函数中直接渲染模板内容

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/template/info", func(r *ghttp.Request) {
        r.Assign("name", "john")
        r.Assigns(g.Map{
            "age":   18,
            "score": 100,
        })
        _ = r.Response.WriteTplContent(`
<html>
    <head>
        <title>gf template engine</title>
    </head>
    <body>
        <p>Name: {{.name}}</p>
        <p>Age:  {{.age}}</p>
        <p>Score:{{.score}}</p>
    </body>
</html>`)
    })
    s.SetPort(8199)
    s.Run()
}
```

执行后，访问 [http://127.0.0.1:8199/template/info](http://127.0.0.1:8199/template/info) 可以看到解析后的内容如下：

```html
<html>
    <head>
        <title>gf template engine</title>
    </head>
    <body>
        <p>Name: john</p>
        <p>Age:  18</p>
        <p>Score:100</p>
    </body>
</html>
```
