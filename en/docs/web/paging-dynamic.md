---
title: "Pagination - Dynamic Paging"
url: "https://goframe.org/en/docs/web/paging-dynamic"
markdown_url: "https://goframe.org/en/docs/web/paging-dynamic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Pagination"
published: "2024-11-24"
updated: "2026-12-18"
description: "This document introduces how to use dynamic paging with util/gpage in the GoFrame framework by passing pagination parameters through GET QueryString (default parameter name 'page'), with a complete runnable example showing four predefined pagination styles. Note that util/gpage and Request.GetPage are marked Deprecated since v2.10.0 and scheduled for removal in v3.0."
keywords: ["dynamic paging", "GoFrame", "GoFrame framework", "paging management", "gpage", "util/gpage", "Request.GetPage", "GET parameters", "QueryString", "paging example", "ghttp", "gview", "ParseContent", "Deprecated", "web application"]
---

# Pagination - Dynamic Paging

:::warning Deprecation Notice
Starting from `v2.10.0`, the `util/gpage` package and the `ghttp.Request.GetPage` method are marked as **Deprecated** and are scheduled to be removed in `v3.0`.

**Recommended Alternatives:**
1. **Use ORM pagination**: GoFrame's `gdb` ORM component provides comprehensive pagination support (such as `Page`, `Limit`, `Offset`, and `ScanAndCount`).
2. **Custom pagination logic**: Implement pagination in the business layer according to your requirements and render pagination with a modern frontend `UI` component library.
3. **Structured API pagination**: Return standard pagination data structures (total count, current page, page size, and item list) from backend APIs and let the frontend framework handle pagination display.
:::

Dynamic paging passes pagination parameters through `GET` parameters (via `QueryString`), with the default pagination parameter name being `page`.

The example is as follows:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
)

func main() {
	s := g.Server()
	s.BindHandler("/page/demo", func(r *ghttp.Request) {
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

In this example, we demonstrate four predefined paging styles and pass pagination parameters via `GET`. After execution, the output is shown below:

![](https://goframe.org/markdown/4e021b3d29b1d1789b1cb03959833c33.png)
