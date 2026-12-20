---
title: "分页管理-Ajax分页"
url: "https://goframe.org/docs/web/paging-ajax"
markdown_url: "https://goframe.org/docs/web/paging-ajax.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 分页管理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中使用util/gpage组件实现Ajax异步分页的技术细节。区别于传统整页刷新分页方式，Ajax分页通过设置AjaxActionName属性调用前端JavaScript分页处理函数，结合浏览器原生fetch接口异步获取并局部渲染目标分页内容，带来更流畅的交互体验。同时明确提示自v2.10.0起gpage与Request.GetPage已标记为废弃并计划在v3.0版本移除。"
keywords: ["Ajax分页", "分页管理", "JavaScript分页", "fetch", "GoFrame", "GoFrame框架", "gpage", "util/gpage", "AjaxActionName", "Request.GetPage", "ghttp", "gview", "页面渲染", "前端开发", "Deprecated", "Web开发"]
---

# 分页管理-Ajax分页

:::warning 废弃提示
从版本 `v2.10.0` 开始，`util/gpage` 组件及 `ghttp.Request.GetPage` 方法已被标记为**废弃（`Deprecated`）**，计划在 `v3.0` 版本中移除。

**推荐替代方案**：
1. **使用 ORM 分页功能**：`GoFrame` 的 `gdb` ORM 组件提供了完善的分页支持（如 `Page`、`Limit`、`Offset` 与 `ScanAndCount`）。
2. **自定义分页逻辑**：根据业务需求在业务层自行封装分页逻辑，前端结合现代化的 `UI` 组件库实现分页渲染。
3. **API 结构化分页**：后端返回标准分页数据结构（总条数、当前页码、每页数量与列表数据），由前端框架负责分页展示。
:::

`Ajax` 分页与其他分页方式的区别在于，分页链接会使用 `JavaScript` 方法来实现，该 `JavaScript` 方法是分页方法，参数固定为该分页对应的分页 `URL` 地址。该 `JavaScript` 方法通过 `Ajax` 获取到 `URL` 链接对应的分页内容后渲染到页面。

完整示例如下：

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

在该示例中，我们定义了一个 `DoAjax(url)` 方法用来执行分页操作，为演示需要其逻辑非常简单，通过浏览器原生的 `fetch` 接口请求指定分页 `URL` 的内容，并使用返回页面的正文覆盖当前页面的分页内容：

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
