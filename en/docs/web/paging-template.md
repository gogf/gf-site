---
title: "Pagination - URL Template"
url: "https://goframe.org/en/docs/web/paging-template"
markdown_url: "https://goframe.org/en/docs/web/paging-template.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Pagination"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to configuring custom pagination URL templates in GoFrame's util/gpage module via the UrlTemplate property and the built-in page placeholder variable, with a complete runnable example. Note that util/gpage and ghttp.Request.GetPage have been marked Deprecated since v2.10.0 and are scheduled for removal in v3.0."
keywords: ["GoFrame", "GoFrame framework", "gpage", "util/gpage", "pagination management", "URL template", "UrlTemplate", "custom URL", "built-in variable", "Request.GetPage", "ghttp", "gview", "page rendering", "code example", "template replacement", "Deprecated"]
---

# Pagination - URL Template

:::warning Deprecation Notice
Starting from `v2.10.0`, the `util/gpage` package and the `ghttp.Request.GetPage` method are marked as **Deprecated** and are scheduled to be removed in `v3.0`.

**Recommended Alternatives:**
1. **Use ORM pagination**: GoFrame's `gdb` ORM component provides comprehensive pagination support (such as `Page`, `Limit`, `Offset`, and `ScanAndCount`).
2. **Custom pagination logic**: Implement pagination in the business layer according to your requirements and render pagination with a modern frontend `UI` component library.
3. **Structured API pagination**: Return standard pagination data structures (total count, current page, page size, and item list) from backend APIs and let the frontend framework handle pagination display.
:::

`gpage` supports custom `URL` templates, where the built-in `{.page}` variable is replaced with the page number. Let's look at a simple example:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
)

func main() {
	s := g.Server()
	s.BindHandler("/page/template/{page}.html", func(r *ghttp.Request) {
		page := r.GetPage(100, 10)
		page.UrlTemplate = "/order/list/{.page}.html"
		buffer, _ := gview.ParseContent(r.Context(), `
        <html>
            <head>
                <style>
                    a,span {padding:8px; font-size:16px;}
                    div{margin:5px 5px 20px 5px}
                </style>
            </head>
            <body>
                <div>{{.page1}}</div>
                <div>{{.page2}}</div>
                <div>{{.page3}}</div>
                <div>{{.page4}}</div>
            </body>
        </html>
        `, g.Map{
			"page1": page.GetContent(1),
			"page2": page.GetContent(2),
			"page3": page.GetContent(3),
			"page4": page.GetContent(4),
		})
		r.Response.Write(buffer)
	})
	s.SetPort(8199)
	s.Run()
}
```

In the code above, we set the custom `URL` template via the `UrlTemplate` property. After execution, the result is as follows:

![](https://goframe.org/markdown/a67f2f6285ed959812f70fd066e7453a.png)
