---
title: "Pagination - Static Paging"
url: "https://goframe.org/en/docs/web/paging-static"
markdown_url: "https://goframe.org/en/docs/web/paging-static.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Pagination"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to implementing static paging management in the GoFrame framework using route parameters. Complete examples demonstrate fuzzy matching, named matching, and field matching routes with Request.GetPage and gview.ParseContent. Note that util/gpage and Request.GetPage have been marked Deprecated since v2.10.0 and are scheduled for removal in v3.0."
keywords: ["GoFrame", "GoFrame Framework", "Static Paging", "Paging Management", "gpage", "util/gpage", "Request.GetPage", "Route Parameters", "Fuzzy Matching", "Named Matching", "Field Matching", "Paging Object", "Paging Parameters", "ghttp", "gview", "Deprecated"]
---

# Pagination - Static Paging

:::warning Deprecation Notice
Starting from `v2.10.0`, the `util/gpage` package and the `ghttp.Request.GetPage` method are marked as **Deprecated** and are scheduled to be removed in `v3.0`.

**Recommended Alternatives:**
1. **Use ORM pagination**: GoFrame's `gdb` ORM component provides comprehensive pagination support (such as `Page`, `Limit`, `Offset`, and `ScanAndCount`).
2. **Custom pagination logic**: Implement pagination in the business layer according to your requirements and render pagination with a modern frontend `UI` component library.
3. **Structured API pagination**: Return standard pagination data structures (total count, current page, page size, and item list) from backend APIs and let the frontend framework handle pagination display.
:::

Static paging refers to using route parameters for pagination, where the pagination object is closely coupled with the `Server` route definition. The route definition requires a route parameter named `page`, which can use a fuzzy matching route `*page`, a named matching route `:page`, or a field matching route `{page}`.

## Example 1: Using Fuzzy Matching Route

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
)

func main() {
	s := g.Server()
	s.BindHandler("/page/static/*page", func(r *ghttp.Request) {
		page := r.GetPage(100, 10)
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

After execution, visit [http://127.0.0.1:8199/page/static/6](http://127.0.0.1:8199/page/static/6), and the result is as follows:

![](https://goframe.org/markdown/e1f6cd68809f5d3b2ceffcd1fb09aa3e.png)

## Example 2: Using Field Matching Route

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
)

func main() {
	s := g.Server()
	s.BindHandler("/:obj/*action/{page}.html", func(r *ghttp.Request) {
		page := r.GetPage(100, 10)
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

The routing rule in this example is more flexible, using the `{page}` field matching rule to obtain the current page number. After execution, visit a `URL` matching the route rule such as [http://127.0.0.1:8199/order/list/6.html](http://127.0.0.1:8199/order/list/6.html), and the result is shown below:

![](https://goframe.org/markdown/bb96317821692384eb3dd794f3d9170e.png)
