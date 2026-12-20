---
title: "Pagination - Custom Paging"
url: "https://goframe.org/en/docs/web/paging-customization"
markdown_url: "https://goframe.org/en/docs/web/paging-customization.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Pagination"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to customizing pagination styles and tag labels with util/gpage in the GoFrame framework. Because all fields and methods on gpage.Page are public, developers can wrap or replace HTML tags or compose pagination elements directly. Note that util/gpage and ghttp.Request.GetPage are marked Deprecated since v2.10.0 and scheduled for removal in v3.0."
keywords: ["Custom Paging", "Paging Management", "GoFrame", "GoFrame Framework", "gpage", "util/gpage", "Request.GetPage", "Tag Replacement", "Paging Style", "gstr", "gview", "ghttp", "Web Development", "Regex Matching", "Deprecated", "Go"]
---

# Pagination - Custom Paging

:::warning Deprecation Notice
Starting from `v2.10.0`, the `util/gpage` package and the `ghttp.Request.GetPage` method are marked as **Deprecated** and are scheduled to be removed in `v3.0`.

**Recommended Alternatives:**
1. **Use ORM pagination**: GoFrame's `gdb` ORM component provides comprehensive pagination support (such as `Page`, `Limit`, `Offset`, and `ScanAndCount`).
2. **Custom pagination logic**: Implement pagination in the business layer according to your requirements and render pagination with a modern frontend `UI` component library.
3. **Structured API pagination**: Return standard pagination data structures (total count, current page, page size, and item list) from backend APIs and let the frontend framework handle pagination display.
:::

Because the predefined styles of the pagination object are relatively limited, you may sometimes want to customize pagination styles or tag labels. Since all fields and methods of the pagination object are public, developers have great flexibility to customize pagination output in the following ways:

1. Use string or regular expression replacement on the generated output.
2. Compose custom pagination content directly using the public fields and methods exposed by the pagination object.

## Custom Tag Replacement

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
	"github.com/gogf/gf/v2/text/gstr"
	"github.com/gogf/gf/v2/util/gpage"
)

// wrapContent wraps each of the page tag with html li and ul.
func wrapContent(page *gpage.Page) string {
	content := page.GetContent(4)
	content = gstr.ReplaceByMap(content, map[string]string{
		"<span":  "<li><span",
		"/span>": "/span></li>",
		"<a":     "<li><a",
		"/a>":    "/a></li>",
	})
	return "<ul>" + content + "</ul>"
}

func main() {
	s := g.Server()
	s.BindHandler("/page/custom1/*page", func(r *ghttp.Request) {
		page := r.GetPage(100, 10)
		content := wrapContent(page)
		buffer, _ := gview.ParseContent(r.Context(), `
        <html>
            <head>
                <style>
                    a,span {padding:8px; font-size:16px;}
                    div{margin:5px 5px 20px 5px}
                </style>
            </head>
            <body>
                <div>{{.page}}</div>
            </body>
        </html>
        `, g.Map{
			"page": content,
		})
		r.Response.Write(buffer)
	})
	s.SetPort(10000)
	s.Run()
}
```

After execution, the page output is:

![](https://goframe.org/markdown/e3f0fff04f626c752f342e6f37ff88fa.png)

## Define Paging Tag Names

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gview"
	"github.com/gogf/gf/v2/util/gpage"
)

// pageContent customizes the page tag name.
func pageContent(page *gpage.Page) string {
	page.NextPageTag = "NextPage"
	page.PrevPageTag = "PrevPage"
	page.FirstPageTag = "HomePage"
	page.LastPageTag = "LastPage"
	pageStr := page.FirstPage()
	pageStr += page.PrevPage()
	pageStr += page.PageBar()
	pageStr += page.NextPage()
	pageStr += page.LastPage()
	return pageStr
}

func main() {
	s := g.Server()
	s.BindHandler("/page/custom2/*page", func(r *ghttp.Request) {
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
                <div>{{.page}}</div>
            </body>
        </html>
        `, g.Map{
			"page": pageContent(page),
		})
		r.Response.Write(buffer)
	})
	s.SetPort(10000)
	s.Run()
}
```

After execution, the page output is:

![](https://goframe.org/markdown/adca49269555fe04d83b277c38c656ef.png)
