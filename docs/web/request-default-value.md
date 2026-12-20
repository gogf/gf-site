---
title: "请求输入-默认值绑定"
url: "https://goframe.org/docs/web/request-default-value"
markdown_url: "https://goframe.org/docs/web/request-default-value.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中通过 struct tag（d 或 default）为请求输入结构体属性绑定默认值的使用方法与生效规则。结合规范路由示例与场景对照表，清晰说明仅在参数未提交或值为 nil（如 JSON null）时填充默认值，提交空字符串、0、false 或空查询参数时默认值不会生效。"
keywords: ["GoFrame", "GoFrame框架", "请求输入", "默认值绑定", "struct tag", "default标签", "d标签", "参数对象", "规范路由", "Parse", "JSON null", "空字符串", "分页", "服务端", "ghttp", "数据校验"]
---

# 请求输入-默认值绑定

从 `v1.15` 版本开始，`ghttp.Request` 请求对象支持通过 `struct tag` 的方式为输入结构体的属性绑定默认值。默认值的 `struct tag` 名称为 `d`（也可以使用 `default`），适用于规范路由以及 `Parse`、`ParseQuery`、`ParseForm`、`GetStruct`、`GetQueryStruct`、`GetFormStruct` 等所有结构体绑定方式。

下面通过示例来理解默认值的定义与生效规则。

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

这是一个查询内容列表请求的参数接收对象，其中我们通过 `d` 标签为属性 `Page` 和 `Size` 指定了默认值。当调用端未传递这两个参数时，默认分别为 `1` 和 `10`，表示分页从第 `1` 页开始，每页查询数量为 `10`。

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

启动服务后，我们依次访问以下地址并查看服务端终端输出结果：

1. 不传递 `page` 和 `size` 参数：

`http://127.0.0.1:8199/content?type=ask`

```text
2023-03-21 21:58:23.058 [INFO] {2883f9c2dc734e170a35c73ea3560b4b} {"Type":"ask","Page":1,"Size":10,"Sort":0}
```

2. 传递空的 `page` 参数（`page=`），不传递 `size` 参数：

`http://127.0.0.1:8199/content?type=ask&page=`

```text
2023-03-21 21:58:32.555 [INFO] {b86e22f9de734e170b35c73edf07859d} {"Type":"ask","Page":0,"Size":10,"Sort":0}
```

3. 传递具体的 `page=2` 参数：

`http://127.0.0.1:8199/content?type=ask&page=2`

```text
2023-03-21 22:01:02.907 [INFO] {a016c8fa01744e170f35c73e99082f53} {"Type":"ask","Page":2,"Size":10,"Sort":0}
```

可以看到：
- 当调用端 **未传递** `page` 参数（`?type=ask`）时，服务端自动填充了默认值 `Page: 1`；
- 当调用端显式传递了空的 `page` 参数（`?type=ask&page=`）时，由于请求参数中已经存在键 `page` 且其值为空字符串 `""`（非 `nil`），默认值 `d:"1"` **不会生效**，`""` 转换为 `int` 后得到 `Page: 0`（而未传递的 `size` 仍会使用默认值 `10`）；
- 当调用端传递具体值 `page=2` 时，直接使用客户端传入的 `2`。

## 生效规则与注意事项

在 `GoFrame`（自 `v2.9.0` 统一修复完善后）中，结构体默认值标签 `d` / `default` 的判定逻辑是：**仅当请求参数中不存在对应键，或者该键对应的值为 `nil`（例如 `JSON` 中显式传递 `null`）时，才会自动填充默认值**。

不同客户端提交场景下的行为对照如下：

| 客户端提交场景 | 示例 | 默认值是否生效 | 说明 |
| --- | --- | --- | --- |
| 未提交该参数（`Query`/`Form`/`JSON` 中均缺省） | `?type=ask` 或 `{}` | **生效** | 参数键不存在，使用 `d`/`default` 标签值。 |
| `JSON` 中显式提交 `null` | `{"page": null}` | **生效** | 参数值为 `nil`，框架将其替换为默认值。 |
| `Query`/`Form` 提交空值 | `?type=ask&page=` | **不生效** | 键已存在且值为空字符串 `""`，转换为字段零值（如 `0`、`""`）。 |
| `JSON` 提交空字符串、数字 `0` 或布尔 `false` | `{"name":"","number":0,"pagination":false}` | **不生效** | 保留客户端显式提交的空值/零值，不会被默认值覆盖。 |

:::tip
如果业务希望将 `page=0`（或由 `page=` 转换得到的 `0`）视为非法参数并拒绝请求，可以将校验规则设置为 `v:"min:1"`，这样既能在未传参时自动填充 `d:"1"`，又能在客户端显式传入无效值时返回参数校验错误。
:::
