---
title: "分页管理-动态分页"
url: "https://goframe.org/docs/web/paging-dynamic"
markdown_url: "https://goframe.org/docs/web/paging-dynamic.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 分页管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在GoFrame框架中使用util/gpage组件实现动态分页功能，通过GET请求的QueryString查询字符串传递分页参数，默认参数名称为page，并结合完整可编译代码示例演示四种预定义分页样式的集成与页面渲染流程。同时明确提示自v2.10.0起gpage与Request.GetPage已被标记为废弃并计划在v3.0版本移除，推荐新项目改用gdb ORM或结构化API分页方案。"
keywords: ["动态分页", "GoFrame", "GoFrame框架", "分页管理", "gpage", "util/gpage", "Request.GetPage", "GET参数", "QueryString", "分页示例", "ghttp", "gview", "ParseContent", "Deprecated", "网页应用"]
---

# 分页管理-动态分页

:::warning 废弃提示
从版本 `v2.10.0` 开始，`util/gpage` 组件及 `ghttp.Request.GetPage` 方法已被标记为**废弃（`Deprecated`）**，计划在 `v3.0` 版本中移除。

**推荐替代方案**：
1. **使用 ORM 分页功能**：`GoFrame` 的 `gdb` ORM 组件提供了完善的分页支持（如 `Page`、`Limit`、`Offset` 与 `ScanAndCount`）。
2. **自定义分页逻辑**：根据业务需求在业务层自行封装分页逻辑，前端结合现代化的 `UI` 组件库实现分页渲染。
3. **API 结构化分页**：后端返回标准分页数据结构（总条数、当前页码、每页数量与列表数据），由前端框架负责分页展示。
:::

动态分页是通过 `GET` 参数（通过 `QueryString`）传递分页参数，默认分页参数名称为 `page`。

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

该示例中，我们展示了四种预定义的分页样式，并通过 `GET` 方式进行分页传参。执行后，输出的内容如下图所示：

![](https://goframe.org/markdown/4e021b3d29b1d1789b1cb03959833c33.png)
