---
title: "Pagination - Dynamic Paging"
url: "https://goframe.org/en/docs/web/paging-dynamic"
markdown_url: "https://goframe.org/en/docs/web/paging-dynamic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Pagination"
published: "2024-11-24"
updated: "2024-11-24"
description: "This document introduces how to use dynamic paging in the GoFrame framework by passing paging configuration through GET parameters, with the default parameter name being 'page'. Through the provided sample code, users can learn how to integrate four predefined paging styles on a webpage and implement the paging management process."
keywords: ["dynamic paging", "GoFrame", "paging management", "GET parameters", "QueryString", "paging example", "ghttp", "gview", "GoFrame framework", "web application"]
---

# Pagination - Dynamic Paging

Dynamic paging passes paging parameters through `GET` parameters (via `QueryString`), with the default paging parameter name being `page`.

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
        buffer, _ := gview.ParseContent(`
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

In this example, we demonstrate four predefined paging styles and pass paging parameters via `GET`. After execution, the output is shown as below:

![](https://goframe.org/markdown/4e021b3d29b1d1789b1cb03959833c33.png)
