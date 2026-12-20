---
title: "分页管理-自定义分页"
url: "https://goframe.org/docs/web/paging-customization"
markdown_url: "https://goframe.org/docs/web/paging-customization.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 分页管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在GoFrame框架中基于util/gpage组件实现自定义分页样式与分页标签名称。由于gpage.Page分页对象的所有属性与方法均为公开设计，开发者既可以通过字符串或正则替换方式重写预定义分页输出标签，也可以直接组合公开方法实现个性化分页栏展示。同时明确提示自v2.10.0起gpage与Request.GetPage已标记为废弃并计划在v3.0版本移除。"
keywords: ["自定义分页", "分页管理", "GoFrame", "GoFrame框架", "gpage", "util/gpage", "Request.GetPage", "标签替换", "分页样式", "gstr", "gview", "ghttp", "网页开发", "正则匹配", "Deprecated", "Go语言"]
---

# 分页管理-自定义分页

:::warning 废弃提示
从版本 `v2.10.0` 开始，`util/gpage` 组件及 `ghttp.Request.GetPage` 方法已被标记为**废弃（`Deprecated`）**，计划在 `v3.0` 版本中移除。

**推荐替代方案**：
1. **使用 ORM 分页功能**：`GoFrame` 的 `gdb` ORM 组件提供了完善的分页支持（如 `Page`、`Limit`、`Offset` 与 `ScanAndCount`）。
2. **自定义分页逻辑**：根据业务需求在业务层自行封装分页逻辑，前端结合现代化的 `UI` 组件库实现分页渲染。
3. **API 结构化分页**：后端返回标准分页数据结构（总条数、当前页码、每页数量与列表数据），由前端框架负责分页展示。
:::

由于分页对象预定义的样式比较有限，有的时候我们想自定义分页的样式或者标签，由于分页对象的所有属性和方法都是公开的，这便为开发者自定义分页样式提供了非常高的灵活度。开发者可以通过以下方式实现自定义分页内容：

1. 对输出内容进行字符串或正则匹配替换实现自定义。
2. 根据分页对象公开的属性和方法自行组织分页内容实现自定义。

## 自定义标签替换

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

执行后，页面输出结果为：

![](https://goframe.org/markdown/e3f0fff04f626c752f342e6f37ff88fa.png)

## 定义分页标签名称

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

执行后，页面输出结果为：

![](https://goframe.org/markdown/adca49269555fe04d83b277c38c656ef.png)
