---
title: "请求输入-默认值绑定"
url: "https://goframe.org/docs/web/request-default-value"
markdown_url: "https://goframe.org/docs/web/request-default-value.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2024-11-13"
description: "在GoFrame框架中使用struct tag为请求输入对象的属性绑定默认值的功能。通过示例展示了如何定义参数对象并为其属性设置默认值，以及如何在服务端处理和验证请求参数。特别强调了在未提交参数时，默认值将生效，而在提交了参数（即使为空）的情况下，默认值将被忽略。同时提供了一些关于默认值参数绑定的注意事项建议。"
keywords: ["GoFrame", "GoFrame框架", "请求输入", "默认值绑定", "struct tag", "参数对象", "分页", "服务端", "中间件", "ghttp"]
---

# 请求输入-默认值绑定

从 `v1.15` 版本开始， `Request` 请求对象支持通过 `struct tag` 的方式为输入对象的属性绑定默认值。默认值的 `struct tag` 名称为 `d`(也可以使用 `default`)。

我们来看一个示例以便更好理解。

## 参数对象定义

```go
type GetListReq struct {
    g.Meta `path:"/" method:"get"`
    Type   string `v:"required#请选择内容模型" dc:"内容模型"`
    Page   int    `v:"min:0#分页号码错误"      dc:"分页号码" d:"1"`
    Size   int    `v:"max:50#分页数量最大50条" dc:"分页数量，最大50" d:"10"`
    Sort   int    `v:"in:0,1,2#排序类型不合法" dc:"排序类型(0:最新, 默认。1:活跃, 2:热度)"`
}
type GetListRes struct {
    Items []Item `dc:"内容列表"`
}

type Item struct {
    Id    int64  `dc:"内容ID"`
    Title string `dc:"内容标题"`
}
```

这个是一个查询内容列表请求的参数接受对象，其中我们通过 `d` 的标签为属性 `Page` 和 `Size` 指定了默认值，当这两个参数不传递时，默认为 `1` 和 `10`，表示分页从第 `1` 页开始，每页查询数量为 `10`。

## 参数对象使用

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

type GetListReq struct {
    g.Meta `path:"/" method:"get"`
    Type   string `v:"required#请选择内容模型" dc:"内容模型"`
    Page   int    `v:"min:0#分页号码错误"      dc:"分页号码" d:"1"`
    Size   int    `v:"max:50#分页数量最大50条" dc:"分页数量，最大50" d:"10"`
    Sort   int    `v:"in:0,1,2#排序类型不合法" dc:"排序类型(0:最新, 默认。1:活跃, 2:热度)"`
}
type GetListRes struct {
    Items []Item `dc:"内容列表"`
}

type Item struct {
    Id    int64  `dc:"内容ID"`
    Title string `dc:"内容标题"`
}

type Controller struct{}

func (Controller) GetList(ctx context.Context, req *GetListReq) (res *GetListRes, err error) {
    g.Log().Info(ctx, req)
    return
}

func main() {
    s := g.Server()
    s.Group("/content", func(group *ghttp.RouterGroup) {
        group.Middleware(ghttp.MiddlewareHandlerResponse)
        group.Bind(&Controller{})
    })
    s.SetPort(8199)
    s.Run()
}
```

我们访问以下地址，并查看服务端终端输出结果：

[http://127.0.0.1:8199/content?type=ask](http://127.0.0.1:8199/content?type=ask)

```html
2023-03-21 21:58:23.058 [INFO] {2883f9c2dc734e170a35c73ea3560b4b} {"Type":"ask","Page":1,"Size":10,"Sort":0}
```

[http://127.0.0.1:8199/content?type=ask&page=](http://127.0.0.1:8199/content?type=ask&page=)

```html
2023-03-21 21:58:32.555 [INFO] {b86e22f9de734e170b35c73edf07859d} {"Type":"ask","Page":1,"Size":10,"Sort":0}
```

[http://127.0.0.1:8199/content?type=ask&page=2](http://127.0.0.1:8199/content?type=ask&page=2)

```html
2023-03-21 22:01:02.907 [INFO] {a016c8fa01744e170f35c73e99082f53} {"Type":"ask","Page":2,"Size":10,"Sort":0}
```

可以看到，当调用端不传递或者传递空的 `page` 参数时，服务端都将使用定义的默认值；而当调用端传递具体的 `page` 参数时，默认值并不会生效。

## 注意事项

默认值参数绑定是根据客户端 **未提交该参数** 来识别是否启用默认值，如果客户端已经提交了该参数， **即便该参数值是空字符串** 也会被当做客户端已经传递了具体的值，那么服务端数据结构上的默认值标签将不会生效。
