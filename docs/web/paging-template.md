---
title: "分页管理-URL模板"
url: "https://goframe.org/docs/web/paging-template"
markdown_url: "https://goframe.org/docs/web/paging-template.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 分页管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在GoFrame框架中使用util/gpage组件的自定义URL模板功能，通过配置分页对象的UrlTemplate属性并利用内置页码占位变量自动替换为实际页码，从而灵活生成符合业务路由规则的分页链接并完成模板页面渲染。同时明确提示自v2.10.0起gpage与Request.GetPage已标记为废弃并计划在v3.0版本移除，推荐新项目改用ORM或结构化API分页方案。"
keywords: ["GoFrame", "GoFrame框架", "gpage", "util/gpage", "分页管理", "URL模板", "UrlTemplate", "自定义URL", "内置变量", "Request.GetPage", "ghttp", "gview", "页面渲染", "代码示例", "模板替换", "Deprecated"]
---

# 分页管理-URL模板

:::warning 废弃提示
从版本 `v2.10.0` 开始，`util/gpage` 组件及 `ghttp.Request.GetPage` 方法已被标记为**废弃（`Deprecated`）**，计划在 `v3.0` 版本中移除。

**推荐替代方案**：
1. **使用 ORM 分页功能**：`GoFrame` 的 `gdb` ORM 组件提供了完善的分页支持（如 `Page`、`Limit`、`Offset` 与 `ScanAndCount`）。
2. **自定义分页逻辑**：根据业务需求在业务层自行封装分页逻辑，前端结合现代化的 `UI` 组件库实现分页渲染。
3. **API 结构化分页**：后端返回标准分页数据结构（总条数、当前页码、每页数量与列表数据），由前端框架负责分页展示。
:::

`gpage` 支持自定义 `URL` 模板，在模板中可以使用 `{.page}` 内置变量替换页码的内容，我们来看一个简单的示例：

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

在代码中，我们可以使用 `UrlTemplate` 属性设置 `URL` 模板，执行后，结果如下：

![](https://goframe.org/markdown/a67f2f6285ed959812f70fd066e7453a.png)
