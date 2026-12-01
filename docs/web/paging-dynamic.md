---
title: "分页管理-动态分页"
url: "https://goframe.org/docs/web/paging-dynamic"
markdown_url: "https://goframe.org/docs/web/paging-dynamic.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 分页管理"
published: "2024-10-21"
updated: "2024-11-08"
description: "该文档介绍了如何在GoFrame框架中使用动态分页，通过GET参数传递分页配置，默认参数名为“page”。通过提供的示例代码，用户可以了解如何在网页中集成四种预定义的分页样式，以及实现分页管理的过程。"
keywords: ["动态分页", "GoFrame", "分页管理", "GET参数", "QueryString", "分页示例", "ghttp", "gview", "GoFrame框架", "网页应用"]
---

# 分页管理-动态分页

动态分页是通过 `GET` 参数(通过 `QueryString`)传递分页参数，默认分页参数名称为 `page`。

示例如下：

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

该示例中，我们展示了四种预定义的分页样式，并通过 `GET` 方式进行分页传参。执行后，输出的内容如下图所示：

![](https://goframe.org/markdown/4e021b3d29b1d1789b1cb03959833c33.png)
