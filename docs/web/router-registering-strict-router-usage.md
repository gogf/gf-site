---
title: "规范路由-如何使用"
url: "https://goframe.org/docs/web/router-registering-strict-router-usage"
markdown_url: "https://goframe.org/docs/web/router-registering-strict-router-usage.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 路由管理 / 路由管理-路由注册 / 路由注册-规范路由"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 GoFrame v2 规范路由的完整用法，涵盖路由方法签名与返回类型说明（v2.8.0 起取消 Req/Res 后缀强制限制并支持泛型与非结构体指针返回）、Group.Bind 与 BindHandler 统一注册、规范参数结构体与 v2.10.4 新增的 body:\"*\" 顶层 JSON 数组请求体接收、输入数据校验、统一返回中间件跳过规则以及 v2.9 新增的 GetMetaTag 路由元数据读取方法。"
keywords: ["GoFrame", "GoFrame框架", "规范路由", "路由方法定义", "请求对象", "响应对象", "泛型响应", "body标签", "JSON数组请求体", "Group.Bind", "BindHandler", "数据校验", "MiddlewareHandlerResponse", "GetMetaTag", "OpenAPIv3", "RequestFromCtx"]
---

# 规范路由-如何使用

## 路由方法定义

从基本示例中可以看到，规范路由的方法定义使用固定的双入参、双返回值格式：

```go
func Handler(ctx context.Context, req *Request) (res *Response, err error)
```

输入参数和输出参数各为两个，且均为必需，具体要求如下：

| 参数 | 说明 | 注意事项 |
| --- | --- | --- |
| `ctx context.Context` | 上下文 | 必须实现 `context.Context`，`Server` 组件会自动从当前请求获取并传递给接口方法。 |
| `req *Request` | 请求对象 | 必须为**结构体指针**类型。即使没有接收参数也建议定义空结构体，因为它同时承载了 `g.Meta` 接口路由定义。 |
| `res` | 返回对象 | **并非强制要求结构体指针**，除推荐使用 `*XxxRes` 外，也支持泛型响应结构体（如 `*PageRes[T]`）、切片（如 `[]Item`）、基本类型或 `any` 等任意类型。 |
| `err error` | 错误对象 | 必须实现 `error` 接口，`Server` 组件通过该参数判断接口执行成功或失败。 |

## 路由统一注册

### `Group.Bind` 方法

我们推荐使用对象化的方式来管理所有路由方法，并通过 **分组路由** 的 `Bind` 方法执行统一注册。在规范路由方式下，路由地址以及请求方式由请求结构体中的 `g.Meta` 元数据标签定义，分组路由负责为组内所有路由统一添加路径前缀和中间件：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(
			ghttp.MiddlewareCORS,
			ghttp.MiddlewareHandlerResponse,
		)
		// 公开路由
		group.Bind(
			new(PublicCtrl),
		)
		// 需要鉴权的子分组路由
		group.Group("/", func(group *ghttp.RouterGroup) {
			group.Middleware(MiddlewareAuth)
			group.Bind(
				new(UserCtrl),
				new(ContentCtrl),
			)
		})
	})
	s.Run()
}
```

### `BindHandler` 方法

也可以通过基础的 `BindHandler` 方法注册单个规范路由函数。使用示例：

```go
s := g.Server()
s.BindHandler("/user/{uid}", func(ctx context.Context, req *SaveReq) (res *SaveRes, err error) {
	// ...
	return &SaveRes{}, nil
})
```

## 规范参数结构

在规范路由注册中，请求/返回参数结构体的定义尤为重要。请求结构体不仅包含输入参数定义，也通过 `g.Meta` 包含接口的路由地址、请求方法、接口摘要、分组标签等元数据。通过结构体维护接口契约，有利于接口能力扩展、团队协作、长期维护以及自动化 `OpenAPIv3` 接口文档生成。

:::tip
自 **`v2.8.0`** 起，`GoFrame` 已移除对规范路由输入/输出结构体名称必须以 `Req`/`Res` 结尾的强制校验：
- 将输入结构体命名为 `XxxReq`、输出结构体命名为 `XxxRes` 现为**推荐的工程规范**，而非强制限制；
- 支持使用**泛型响应结构体**（如 `PageRes[T]`、`CommonRes[T]`），也支持切片、基础类型等非结构体指针作为第一返回值 `res`。
:::

常规请求与响应结构体定义示例：

```go
package v1

import "github.com/gogf/gf/v2/frame/g"

// 创建内容请求
type ContentCreateReq struct {
	g.Meta     `path:"/content" method:"post" summary:"创建内容接口" tags:"内容"`
	Type       string   `json:"type"     v:"required#内容模型不能为空" dc:"内容模型"`
	CategoryId uint     `json:"cate"     v:"required#请选择栏目"     dc:"栏目ID"`
	Title      string   `json:"title"    v:"required#请输入标题"     dc:"标题"`
	Content    string   `json:"content"  v:"required#请输入内容"     dc:"内容"`
	Brief      string   `json:"brief"    dc:"摘要"`
	Thumb      string   `json:"thumb"    dc:"缩略图"`
	Tags       []string `json:"tags"     dc:"标签名称列表"`
	Referer    string   `json:"referer"  dc:"内容来源，例如 github/gitee"`
}

type ContentCreateRes struct {
	ContentId uint `json:"contentId" dc:"新建内容ID"`
}

// 修改内容请求
type ContentUpdateReq struct {
	g.Meta     `path:"/content/{id}" method:"put" summary:"修改内容接口" tags:"内容"`
	Id         uint     `json:"id"       in:"path" v:"min:1#请选择需要修改的内容" dc:"内容ID"`
	Type       string   `json:"type"     v:"required#内容模型不能为空" dc:"内容模型"`
	CategoryId uint     `json:"cate"     v:"required#请选择栏目"     dc:"栏目ID"`
	Title      string   `json:"title"    v:"required#请输入标题"     dc:"标题"`
	Content    string   `json:"content"  v:"required#请输入内容"     dc:"内容"`
	Brief      string   `json:"brief"    dc:"摘要"`
	Thumb      string   `json:"thumb"    dc:"缩略图"`
	Tags       []string `json:"tags"     dc:"标签名称列表"`
	Referer    string   `json:"referer"  dc:"内容来源"`
}

type ContentUpdateRes struct{}

// 泛型分页响应结构体示例
type PageRes[T any] struct {
	List  []T `json:"list"  dc:"数据列表"`
	Total int `json:"total" dc:"总数"`
}
```

:::tip
请求参数自动转换到请求数据结构时，字段映射转换不区分大小写，也会自动忽略 `-`/`_` 等特殊字符。
:::

### 接收顶层 `JSON` 数组请求体（`body:"*"`）

:::tip
自 **`v2.10.4`** 起，规范路由支持在请求结构体的切片字段上使用 `body:"*"` 标签，用于直接接收整个顶层 `JSON` 数组请求体（如 `[{"id":1},{"id":2}]`），同时 `OpenAPIv3` 文档生成器也会自动将其文档化为顶层数组类型的 `requestBody`。
:::

当接口需要直接接收顶层 `JSON` 数组作为请求体，同时可能还附带路径参数、查询参数或请求头参数时，可在请求结构体中为接收数组的切片字段声明 `body:"*"` 标签：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type MessageItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

type BatchCreateReq struct {
	g.Meta   `path:"/batch/{bizId}" method:"post" mime:"application/json" summary:"批量提交消息"`
	BizId    string        `json:"bizId"    in:"path" v:"required" dc:"业务ID"`
	Messages []MessageItem `json:"messages" body:"*"  v:"required" dc:"消息列表（整个JSON数组请求体）"`
}

type BatchCreateRes struct {
	BizId string `json:"bizId"`
	Count int    `json:"count"`
}

type BatchCtrl struct{}

func (BatchCtrl) Create(ctx context.Context, req *BatchCreateReq) (res *BatchCreateRes, err error) {
	return &BatchCreateRes{
		BizId: req.BizId,
		Count: len(req.Messages),
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/api/v1", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(BatchCtrl))
	})
	s.SetPort(8199)
	s.Run()
}
```

客户端可直接提交顶层 `JSON` 数组：

```bash
curl -X POST "http://127.0.0.1:8199/api/v1/batch/order" \
  -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"alpha"},{"id":2,"name":"beta"}]'
```

使用 `body:"*"` 标签时需遵守以下约束（不符合约束将在路由注册阶段报错）：

1. **标签值固定为 `*`**：仅支持 `body:"*"`，填其他值会在注册路由时报错；
2. **仅允许单个字段声明**：同一个请求结构体中最多只能有一个字段带有 `body:"*"`；
3. **字段类型必须为非文件切片**：字段类型必须为 slice 或指向 slice 的指针（如 `[]MessageItem`、`*[]int`），不能是定长数组（`[2]int`）、结构体、`map`、基本类型，也不能是上传文件类型（`*ghttp.UploadFile`、`ghttp.UploadFile`、`[]*ghttp.UploadFile`、`ghttp.UploadFiles`）；
4. **不可与 `in` 标签混用**：带有 `body:"*"` 的字段不能同时声明 `in:"query"` / `in:"path"` / `in:"header"` / `in:"cookie"` 等 `in` 标签；
5. **运行时格式校验**：如果客户端发送了非数组请求体（例如 `JSON` 对象、普通表单或 `multipart/form-data`），框架会直接返回 `gcode.CodeInvalidParameter` 错误，而不会静默忽略；若请求体为空，该字段保持零值（`nil`），且不会被同名查询/路径参数误覆盖。

## 输入数据校验

请求结构体在进入 `API` 接口执行前将会被自动执行校验，如果其中一条规则校验失败，那么将终止后续规则的校验（自动使用了 `bail` 校验修饰规则）。校验功能使用的是框架统一的校验组件，具体请参考：[数据校验](https://goframe.org/docs/core/gvalid)。

:::warning
需要特别注意：如果参数校验存在多条校验规则，并且规则中存在 `required*` 规则时，建议将 `required*` 校验规则放置于所有规则之前，否则规范路由中内置启用的 `bail` 校验规则的特性（校验失败即停止后续校验）有可能会引起后续规则的 `required*` 规则不生效。
:::

## 统一返回中间件

接口的数据返回处理需要设置 **统一的后置中间件**，可以直接使用 `Server` 默认提供的内置中间件 `ghttp.MiddlewareHandlerResponse`，也可以参考其源码自行定制。

在自定义返回中间件时，常用以下方法获取业务执行结果：

```go
// GetHandlerResponse retrieves and returns the handler response object.
func (r *Request) GetHandlerResponse() any
```

通过后置中间件调用 `r.GetHandlerResponse()` 与 `r.GetError()` 即可获取当前业务返回的 `(res, err)` 并封装为统一数据格式。

:::tip
`ghttp.MiddlewareHandlerResponse` 内置了以下自动跳过保护机制，不会覆盖自定义输出或破坏流式响应：
1. **已有自定义响应内容**：当 `r.Response.BufferLength() > 0 || r.Response.BytesWritten() > 0` 时直接退出（例如接口内部主动调用了 `r.Response.Write`、文件下载、模板渲染等）；
2. **流式响应 `Content-Type`**：当响应头 `Content-Type` 的媒体类型（经 `mime.ParseMediaType` 解析）为 `text/event-stream`、`application/octet-stream` 或 `multipart/x-mixed-replace` 时直接退出。

更多内置中间件说明与组合顺序请参考：[中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。
:::

## 扩展介绍

### `OpenAPIv3` 协议

`Server` 组件自动生成的接口文档使用的是标准的 `OpenAPIv3` 协议。更多介绍请参考章节：[接口文档](https://goframe.org/docs/web/api-document)。

### 获取路由元数据（`GetMetaTag`）

:::tip
自 **`v2.9`** 起，框架为 `HandlerItemParsed` 与 `HandlerItem` 新增了 `GetMetaTag` 方法，便于在请求处理期间（如中间件/钩子中）或路由注册后遍历路由表时，直接读取规范路由请求结构体 `g.Meta` 上的内置或自定义标签。
:::

方法定义：

```go
// 在请求执行期（中间件/钩子）读取当前命中规范路由的 g.Meta 标签
func (h *HandlerItemParsed) GetMetaTag(key string) string

// 在路由表遍历（s.GetRoutes()）时读取对应路由的 g.Meta 标签
func (h *HandlerItem) GetMetaTag(key string) string
```

使用示例：

```go
type UserDeleteReq struct {
	g.Meta `path:"/user/{id}" method:"delete" summary:"删除用户" perm:"user:delete"`
	Id     int64 `json:"id" in:"path" v:"min:1"`
}

// 1. 在中间件中按请求动态读取路由元数据
func MiddlewarePermission(r *ghttp.Request) {
	if perm := r.GetServeHandler().GetMetaTag("perm"); perm != "" {
		g.Log().Infof(r.Context(), "required permission: %s", perm)
	}
	r.Middleware.Next()
}

// 2. 启动后遍历路由表收集所有业务接口的元数据（如自动同步权限清单）
func collectPermissions(s *ghttp.Server) {
	for _, route := range s.GetRoutes() {
		if !route.IsServiceHandler {
			continue
		}
		if perm := route.Handler.GetMetaTag("perm"); perm != "" {
			g.Log().Infof(context.Background(), "%s %s -> %s", route.Method, route.Route, perm)
		}
	}
}
```

### `Ctx` 中的 `Request` 对象

我们可以通过 `ghttp.RequestFromCtx` 或 `g.RequestFromCtx` 方法从 `ctx` 中获取当前请求的 `*ghttp.Request` 对象。

方法定义：

```go
func RequestFromCtx(ctx context.Context) *Request
```

使用示例：

```go
func (c *cHello) Hello(ctx context.Context, req *apiv1.HelloReq) (res *apiv1.HelloRes, err error) {
	g.RequestFromCtx(ctx).Response.Writeln("Hello World!")
	return
}
```
