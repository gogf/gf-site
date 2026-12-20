---
title: "Template Engine - Others"
url: "https://goframe.org/en/docs/core/gview-more"
markdown_url: "https://goframe.org/en/docs/core/gview-more.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine"
published: "2024-11-24"
updated: "2026-12-18"
description: "Advanced usage of the GoFrame gview template engine for internationalization and WebServer integration. Covers I18N multi-language rendering, binding custom gi18n.Manager instances with view.SetI18n, overriding or reading the current language via the reserved I18nLanguage template variable, accurate v2 signatures for Response.WriteTpl/WriteTplDefault/WriteTplContent and ParseTpl methods, and request-scoped template variable isolation via Request.Assign and Request.Assigns."
keywords: ["GoFrame", "GoFrame Framework", "Template Engine", "gview", "I18N Support", "SetI18n", "I18nLanguage", "HTTP Object View", "WriteTpl", "WriteTplDefault", "WriteTplContent", "ParseTpl", "Request.Assign", "Request.Assigns", "Template Parsing", "WebServer"]
---

# Template Engine - Others

## `I18N` Support

The template engine natively supports `i18n` and uses the global `gi18n.Instance()` singleton by default. You can inject a specific language into `context.Context` so different requests or pages are rendered in different languages. For example:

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

After running (assuming matching `i18n` translation files exist in the working directory), the output is:

```text
john says "你好世界!"
john says "こんにちは世界!"
```

### Binding a Custom I18N Manager with `SetI18n`

If you want a view engine instance to use a custom `*gi18n.Manager` instead of the default `gi18n.Instance()`, bind it with `SetI18n`:

```go
func (view *View) SetI18n(manager *gi18n.Manager)
```

Example:

```go
i18n := gi18n.New(gi18n.Options{
    Path: "manifest/i18n",
})
g.View().SetI18n(i18n)
```

### Reserved Template Variable `I18nLanguage`

`gview` reserves the template variable name `I18nLanguage` for two purposes:

1. **Per-render language override**: Passing `I18nLanguage` in template `params` (or via `Assign`) overrides the i18n language used for that single page render.
2. **Reading the active context language in templates**: When `I18nLanguage` is not explicitly provided in variables, if a language is set on `ctx` via `gi18n.WithLanguage`, `gview` automatically injects it into `{{.I18nLanguage}}` so the template can inspect the current language.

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

    // 1. Automatically inject I18nLanguage from context
    ctx := gi18n.WithLanguage(context.Background(), "zh-CN")
    r1, _ := g.View().ParseContent(ctx, content)
    fmt.Println(r1)

    // 2. Override the language for this render via template variable I18nLanguage
    r2, _ := g.View().ParseContent(ctx, content, g.Map{
        "I18nLanguage": "ja",
    })
    fmt.Println(r2)
}
```

## `HTTP` Object View

The `ghttp.Response` object in GoFrame's `WebServer` provides built-in template parsing and response methods (automatically setting `Content-Type: text/html; charset=utf-8` and injecting built-in variables such as `Form`, `Query`, `Request`, `Cookie`, `Session`, and `Config`):

```go
func (r *Response) WriteTpl(tpl string, params ...gview.Params) error
func (r *Response) WriteTplDefault(params ...gview.Params) error
func (r *Response) WriteTplContent(content string, params ...gview.Params) error

func (r *Response) ParseTpl(tpl string, params ...gview.Params) (string, error)
func (r *Response) ParseTplDefault(params ...gview.Params) (string, error)
func (r *Response) ParseTplContent(content string, params ...gview.Params) (string, error)
```

Notes:

- `WriteTpl`: Parses the specified template file `tpl` and writes the output to the `HTTP` response.
- `WriteTplDefault`: Parses the configured default template file (`DefaultFile`, defaulting to `index.html`) and writes the output to the `HTTP` response.
- `WriteTplContent`: Parses the raw template string `content` directly and writes the output to the `HTTP` response.
- `ParseTpl` / `ParseTplDefault` / `ParseTplContent`: Parse and return the rendered string without writing to the response body.
- The `params` parameter is variadic (`...gview.Params`) and may be omitted when no extra variables are needed.

Example:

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

After running and visiting [http://127.0.0.1:8199/](http://127.0.0.1:8199/), the output is:

```text
Cookie:default, Session:john
```

## Request-Scoped View Variables and Route Rendering

In `GoFrame v2`, each `*ghttp.Request` supports binding a request-scoped view object and template variables, naturally ensuring concurrency-safe variable isolation across concurrent requests without legacy `v1` controller view abstractions:

```go
func (r *Request) SetView(view *gview.View)
func (r *Request) GetView() *gview.View
func (r *Request) Assign(key string, value any)
func (r *Request) Assigns(data gview.Params)
```

Variables bound with `r.Assign` / `r.Assigns` apply only to the current request and are automatically merged with any `params` passed to `r.Response.WriteTpl`, `r.Response.WriteTplDefault`, or `r.Response.WriteTplContent`.

### Example 1: Rendering a Template File in a Route Handler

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

With `index.tpl` placed in a template search directory (for example, `resource/template/index.tpl`):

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

After running, visiting [http://127.0.0.1:8199/template/info](http://127.0.0.1:8199/template/info) displays the rendered template page.

The template filename must include its full extension (such as `index.tpl` or `index.html`); the template engine imposes no restriction on file extensions, and absolute file paths are also supported.

### Example 2: Rendering Template Content Directly in a Route Handler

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

After running, visiting [http://127.0.0.1:8199/template/info](http://127.0.0.1:8199/template/info) outputs:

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
