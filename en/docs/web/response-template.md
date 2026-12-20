---
title: "Response - Template Parsing"
url: "https://goframe.org/en/docs/web/response-template"
markdown_url: "https://goframe.org/en/docs/web/response-template.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to template parsing and rendering with ghttp.Response and ghttp.Request in GoFrame. Covers WriteTpl*/ParseTpl* methods, request-level template engine management (SetView/GetView) and variable binding (Assign/Assigns), variable merge precedence, and built-in variables including Config (config.yaml), Cookie, Session, Query, Form, and Request."
keywords: ["GoFrame", "GoFrame Framework", "Template Parsing", "ghttp.Response", "ghttp.Request", "WriteTpl", "ParseTpl", "Assign", "Assigns", "SetView", "GetView", "gview", "config.yaml", "Session", "Cookie", "Built-in Variables"]
---

# Response - Template Parsing

## Related Methods

`Response` provides methods for parsing and outputting template files or raw template content, while `Request` provides request-level template engine configuration and variable binding:

```go
// Response template parsing and output methods
func (r *Response) WriteTpl(tpl string, params ...gview.Params) error
func (r *Response) WriteTplContent(content string, params ...gview.Params) error
func (r *Response) WriteTplDefault(params ...gview.Params) error
func (r *Response) ParseTpl(tpl string, params ...gview.Params) (string, error)
func (r *Response) ParseTplContent(content string, params ...gview.Params) (string, error)
func (r *Response) ParseTplDefault(params ...gview.Params) (string, error)

// Request template engine and request-scoped variable binding methods
func (r *Request) Assign(key string, value any)
func (r *Request) Assigns(data gview.Params)
func (r *Request) SetView(view *gview.View)
func (r *Request) GetView() *gview.View
```

Unlike invoking a `gview` object directly, template rendering through `ghttp.Response` automatically injects request-related built-in variables and merges request-level variables bound via `r.Assign` / `r.Assigns`:

1. `WriteTpl*` methods parse and write rendered templates to the response buffer with `Content-Type: text/html` set automatically (in non-production mode `!gmode.IsProduct()`, parsing errors are also written to the response for easier debugging).
2. `ParseTpl*` methods parse template files or content and return the rendered string and `error` without writing to the response.
3. `r.Assign` and `r.Assigns` bind request-scoped template variables onto the current `Request`, making it convenient to inject shared variables (such as the current user or site title) in **middlewares**—they are automatically merged during `WriteTpl*` / `ParseTpl*`.
4. `r.SetView` and `r.GetView` set or retrieve the `*gview.View` engine for the current request. `GetView()` resolves in the following order: the view set via `r.SetView` -> the `Server`'s configured `View` -> the default singleton `gview.Instance()`.

:::tip
1. During template parsing, the framework automatically obtains the current request's `Context` from `Request` and passes it to the template engine, so developers do not need to pass `Context` explicitly.
2. **Template variable merge precedence** (lowest to highest, where later entries override matching keys): variables bound via `r.Assign` / `r.Assigns` -> `params` explicitly passed to `WriteTpl*` / `ParseTpl*` -> framework-injected built-in variables (`Form`, `Query`, `Request`, `Cookie`, `Session`, `Config`).
:::

## Built-in Variables

### `Config`

Access configuration items from the default configuration manager (v2 defaults to `config.yaml`).

:::note
The `Config` built-in variable is injected into templates **only when configuration data exists** (`len(gcfg.Instance().Data(ctx)) > 0`). If no configuration file or data is loaded, `.Config` will not be present in the template variables.
:::

**Usage**:

```text
{{.Config.ConfigurationItem}}
```

### `Cookie`

Access parameter values from the current request's `Cookie`.

**Usage**:

```text
{{.Cookie.KeyName}}
```

### `Session`

Access parameter values from the current request's `Session`.

**Usage**:

```text
{{.Session.KeyName}}
```

### `Query`

Access request parameter values from the current `Query String`.

**Usage**:

```text
{{.Query.KeyName}}
```

### `Form`

Access parameter values from the current form submission.

**Usage**:

```text
{{.Form.KeyName}}
```

### `Request`

Access parameter values from the current request (regardless of submission method).

**Usage**:

```text
{{.Request.KeyName}}
```

## Usage Examples

### Using Built-in Variables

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

Where `config.yaml` contains:

```yaml
# Redis configuration
redis:
  disk: "127.0.0.1:6379,0"
  cache: "127.0.0.1:6379,1"
```

After starting the server, visiting [http://127.0.0.1:8199/?name=john](http://127.0.0.1:8199/?name=john) outputs:

```html
Config:127.0.0.1:6379,1, Cookie:default, Session:john, Query:john
```

### Injecting Shared Variables via `Assign` / `Assigns` in Middleware

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
)

func MiddlewareViewVars(r *ghttp.Request) {
	// Bind shared template variables in middleware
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
			// Automatically merges variables bound in middleware
			_ = r.Response.WriteTplContent(content, gview.Params{
				"page": "home",
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

After starting the server, visiting [http://127.0.0.1:8199/hello](http://127.0.0.1:8199/hello) outputs:

```html
Site:GoFrame Demo (v2.10), User:john, Page:home
```
