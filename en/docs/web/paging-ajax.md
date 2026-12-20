---
title: "Pagination - Ajax Paging"
url: "https://goframe.org/en/docs/web/paging-ajax"
markdown_url: "https://goframe.org/en/docs/web/paging-ajax.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Pagination"
published: "2024-11-24"
updated: "2026-12-18"
description: "Technical details on implementing Ajax pagination in the GoFrame framework with util/gpage. By configuring AjaxActionName, pagination links invoke a frontend JavaScript handler that uses the native fetch API to load and render page content without a full page reload. Note that util/gpage and Request.GetPage are marked Deprecated since v2.10.0 and scheduled for removal in v3.0."
keywords: ["Ajax Pagination", "Pagination Management", "JavaScript Pagination", "fetch", "GoFrame", "GoFrame Framework", "gpage", "util/gpage", "AjaxActionName", "Request.GetPage", "ghttp", "gview", "Page Rendering", "Frontend Development", "Deprecated", "Web Development"]
---

# Pagination - Ajax Paging

:::warning Deprecation Notice
Starting from `v2.10.0`, the `util/gpage` package and the `ghttp.Request.GetPage` method are marked as **Deprecated** and are scheduled to be removed in `v3.0`.

**Recommended Alternatives:**
1. **Use ORM pagination**: GoFrame's `gdb` ORM component provides comprehensive pagination support (such as `Page`, `Limit`, `Offset`, and `ScanAndCount`).
2. **Custom pagination logic**: Implement pagination in the business layer according to your requirements and render pagination with a modern frontend `UI` component library.
3. **Structured API pagination**: Return standard pagination data structures (total count, current page, page size, and item list) from backend APIs and let the frontend framework handle pagination display.
:::

The difference between `Ajax` pagination and other pagination methods is that pagination links invoke a `JavaScript` function whose single parameter is fixed to the pagination `URL`. This `JavaScript` function fetches the page content for that `URL` via `Ajax` and renders it into the page.

A complete example is as follows:

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
)

func main() {
	s := g.Server()
	s.BindHandler("/page/ajax", func(r *ghttp.Request) {
		page := r.GetPage(100, 10)
		page.AjaxActionName = "DoAjax"
		buffer, _ := gview.ParseContent(r.Context(), `
        <html>
            <head>
                <style>
                    a,span {padding:8px; font-size:16px;}
                    div{margin:5px 5px 20px 5px}
                </style>
                <script>
                function DoAjax(url) {
                    fetch(url)
                        .then(function(response) {
                            return response.text();
                        })
                        .then(function(html) {
                            const doc = new DOMParser().parseFromString(html, "text/html");
                            document.body.innerHTML = doc.body.innerHTML;
                        });
                }
                </script>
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

In this example, we define a `DoAjax(url)` function to perform pagination updates. For demonstration purposes, its logic is kept simple: it uses the browser's native `fetch` API to request the target pagination `URL` and replaces the current page body with the fetched pagination content:

```javascript
function DoAjax(url) {
    fetch(url)
        .then(function(response) {
            return response.text();
        })
        .then(function(html) {
            const doc = new DOMParser().parseFromString(html, "text/html");
            document.body.innerHTML = doc.body.innerHTML;
        });
}
```
