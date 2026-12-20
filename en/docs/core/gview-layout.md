---
title: "Template Engine - Layout"
url: "https://goframe.org/en/docs/core/gview-layout"
markdown_url: "https://goframe.org/en/docs/core/gview-layout.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Template Engine"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive introduction to the two layout approaches in the GoFrame framework's gview template engine. The first combines define and template tags—defining template content blocks with define and referencing them across files with template for modular layouts. The second uses the include tag to directly embed template files for page composition. Both approaches support passing template variables using the dot (.) context. Complete code examples demonstrate building a page layout with header, container, and footer sections as well as a layout system with dynamic content switching."
keywords: ["GoFrame", "GoFrame Framework", "gview", "Template Engine", "layout", "define", "template", "include", "Template Layout", "Template Variables"]
---

# Template Engine - Layout

The `gview` template engine supports two `layout` approaches:

1. `define` + `template` approach
2. `include` template embedding approach

Both approaches support passing template variables.

### `define` + `template`

Because `gview` uses `ParseFiles` under the hood to batch-parse template files, you can use the `define` tag to define template content blocks and use the `template` tag to include specified content blocks in any other template file. The `template` tag supports cross-template references—meaning a content block defined with `define` can reside in another template file and still be freely included via `template`.

:::warning
Note:
- When passing template variables to a nested child template, use the syntax: `{{template "xxx" .}}`.
- The file extension of the template file must match the extension of the `define template` file.
:::

Usage example:

![](https://goframe.org/markdown/5c50dcf4b78634b414c3857035097292.png)

1. `layout.html`
```html
<!DOCTYPE html>
<html>
<head>
    <title>GoFrame Layout</title>
    {{template "header" .}}
</head>
<body>
    <div class="container">
    {{template "container" .}}
    </div>
    <div class="footer">
    {{template "footer" .}}
    </div>
</body>
</html>
```

2. `header.html`
```html
{{define "header"}}
    <h1>{{.header}}</h1>
{{end}}
```

3. `container.html`
```html
{{define "container"}}
<h1>{{.container}}</h1>
{{end}}
```

4. `footer.html`
```html
{{define "footer"}}
<h1>{{.footer}}</h1>
{{end}}
```

5. `main.go`
```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Response.WriteTpl("layout.html", g.Map{
            "header":    "This is header",
            "container": "This is container",
            "footer":    "This is footer",
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

After running, visit [http://127.0.0.1:8199](http://127.0.0.1:8199/) and the result is as follows:

![](https://goframe.org/markdown/8826a2512ed91b4c9e7b77eabad4ae2c.png)

### `include` Template Embedding

Of course, you can also use the `include` tag to implement page layouts.

:::warning
Note: When passing template variables to a nested child template, use the syntax: `{{include "xxx" .}}`.
:::

Usage example:

![](https://goframe.org/markdown/21b9ad277927db37879d5513766557c2.png)

1. `layout.html`
```html
{{include "header.html" .}}
{{include .mainTpl .}}
{{include "footer.html" .}}
```

2. `header.html`
```html
<h1>HEADER</h1>
```

3. `footer.html`
```html
<h1>FOOTER</h1>
```

4. `main1.html`
```html
<h1>MAIN1</h1>
```

5. `main2.html`
```html
<h1>MAIN2</h1>
```

6. `main.go`
```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/main1", func(r *ghttp.Request) {
        r.Response.WriteTpl("layout.html", g.Map{
            "mainTpl": "main/main1.html",
        })
    })
    s.BindHandler("/main2", func(r *ghttp.Request) {
        r.Response.WriteTpl("layout.html", g.Map{
            "mainTpl": "main/main2.html",
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

After running, visiting different routes displays different results:

1. [http://127.0.0.1:8199/main1](http://127.0.0.1:8199/main1)

![](https://goframe.org/markdown/88d87dc79a4aa226d1c20312c3aeaff0.png)

2. [http://127.0.0.1:8199/main2](http://127.0.0.1:8199/main2)

![](https://goframe.org/markdown/8db789d456e0422ca3796242b89b8b44.png)
