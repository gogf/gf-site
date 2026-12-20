---
title: "接口文档-goai"
url: "https://goframe.org/docs/components/net-goai"
markdown_url: "https://goframe.org/docs/components/net-goai.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame框架中net/goai OpenAPIv3接口文档生成组件的完整介绍与独立使用指南，详解goai.New()、goai.Config全部配置字段（含CommonRequest、CommonResponse、IgnorePkgPath等）及oai.Add(goai.AddInput)脱离ghttp.Server编程式生成OpenAPI JSON规范文档的完整示例。"
keywords: ["GoFrame", "GoFrame框架", "goai", "OpenAPIv3", "OpenAPI", "接口文档", "Swagger", "OpenApiV3", "goai.Config", "CommonRequest", "CommonResponse", "CommonRequestDataField", "CommonResponseDataField", "IgnorePkgPath", "AddInput", "编程式生成", "网络组件"]
---

# 接口文档-goai

## 基本介绍

`goai` 组件位于 `github.com/gogf/gf/v2/net/goai`，负责基于 `Go` 结构体反射、`struct tag`、`gmeta.Meta`（即 `g.Meta`）元数据以及 `gvalid` 数据校验规则自动生成标准的 `OpenAPI 3.0`（`OpenAPIv3`）接口规范文档。

在 `ghttp.Server` 中，`goai` 已被内置用于依据规范路由自动生成 `/api.json` 与 `Swagger UI`。同时，`goai` 本身是完全独立的组件，开发者可以脱离 `ghttp.Server`，直接使用 `goai.New()` 与 `oai.Add(...)` 在命令行工具、`CI/CD` 流水线、文档导出脚本或其他非 `ghttp` 服务中以编程方式生成 `OpenAPI JSON` 文档。

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/goai](https://pkg.go.dev/github.com/gogf/gf/v2/net/goai)

:::tip
在 `ghttp.Server` 中使用规范路由自动生成接口文档、扩展标签与自定义 `Swagger UI`，请参考 [接口文档](https://goframe.org/docs/web/api-document) 章节。
:::

## 核心对象与配置

### `OpenApiV3` 与 `goai.New()`

通过 `goai.New()` 创建 `*goai.OpenApiV3` 实例，其内部自动填充默认配置：

- `OpenAPI` 默认值为 `"3.0.0"`；
- `Config.ReadContentTypes` 与 `Config.WriteContentTypes` 默认均为 `[]string{"application/json"}`；
- 可直接配置文档元信息字段：`Info`、`Servers`、`Tags`、`Security`、`ExternalDocs` 与 `Components`；
- 调用 `oai.String()` 或使用 `encoding/json`（如 `json.MarshalIndent(oai, "", "  ")`）序列化即可输出标准 `OpenAPI 3.0 JSON` 文档。

### `goai.Config` 完整配置项

`oai.Config`（类型 `goai.Config`）用于在调用 `oai.Add(...)` 之前定制全局生成行为，全部字段如下：

| 字段名称 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `ReadContentTypes` | `[]string` | `[]string{"application/json"}` | 未在接口元数据中单独指定请求 `MIME` 时使用的默认请求消费类型列表。 |
| `WriteContentTypes` | `[]string` | `[]string{"application/json"}` | 未在接口元数据中单独指定响应 `MIME` 时使用的默认响应产出类型列表。 |
| `CommonRequest` | `any` | `nil` | 所有接口路径共享的公共请求外层结构体实例（如统一网关公共参数包裹层）。 |
| `CommonRequestDataField` | `string` | `""` | 公共请求结构体中将被替换为具体业务请求结构的字段名（例如 `Data`；支持嵌套路径如 `Request.`）。未设置时会将业务请求字段合并到外层。 |
| `CommonResponse` | `any` | `nil` | 所有接口路径共享的公共响应外层结构体实例（如统一 `{code, message, data}` 响应信封）。 |
| `CommonResponseDataField` | `string` | `""` | 公共响应结构体中将被替换为具体业务响应结构的字段名（例如 `Data`；支持嵌套路径如 `Response.`）。未设置时会将业务响应字段合并到外层。 |
| `IgnorePkgPath` | `bool` | `false` | 生成 `components.schemas` 键名时是否忽略完整的 `Go` 包路径前缀；设为 `true` 时使用更简洁的短类型名（如 `pkg.Type` 而非 `module.path.pkg.Type`）。 |

### `goai.AddInput` 与 `oai.Add(...)`

`(*OpenApiV3).Add(in AddInput) error` 用于向文档中注册独立 `Schema` 或完整接口路径，参数结构 `goai.AddInput` 定义如下：

| 字段名称 | 类型 | 说明 |
| --- | --- | --- |
| `Path` | `string` | 自定义接口路径。当未指定 `Path` 时，自动从请求结构体的 `gmeta.Meta`（`g.Meta`）的 `path` 标签读取。 |
| `Prefix` | `string` | 路由路径前缀。当未显式传入 `Path` 时，会拼接在请求结构体 `path` 标签之前（自动规范斜杠）。 |
| `Method` | `string` | 自定义 `HTTP` 方法（如 `GET`、`POST`、`PUT`）。当未指定时，自动从请求结构体元数据的 `method` 标签读取。 |
| `Object` | `any` | 待解析的对象，支持两种类型：<br />1. **结构体值或指针**：将该结构体及其嵌套类型注册到 `components.schemas`；<br />2. **规范路由函数**：签名形如 `func(ctx context.Context, req *Req) (res *Res, err error)`，自动解析请求与响应结构体并同时写入 `paths` 与 `components.schemas`。 |

## 独立使用示例（脱离 `ghttp.Server`）

以下完整示例展示了如何脱离 `ghttp.Server`，通过 `goai.New()`、`oai.Config` 与 `oai.Add(goai.AddInput{...})` 编程式生成包含公共响应信封、路由前缀、参数校验规则与自定义 `Schema` 的 `OpenAPI 3.0 JSON` 规范文档：

```go
package main

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/net/goai"
	"github.com/gogf/gf/v2/util/gmeta"
)

// CommonRes 定义统一的公共响应外层结构
type CommonRes struct {
	Code    int    `json:"code"    dc:"业务状态码，0 表示成功"`
	Message string `json:"message" dc:"提示信息"`
	Data    any    `json:"data"    dc:"具体业务响应数据"`
}

// CreateUserReq 定义规范请求结构体
type CreateUserReq struct {
	gmeta.Meta `path:"/users" method:"post" tags:"User" summary:"创建用户" dc:"创建一个新用户账号"`
	Username   string `json:"username" v:"required|length:3,32" dc:"用户名"`
	Email      string `json:"email"    v:"required|email"       dc:"电子邮箱"`
	Role       string `json:"role"     v:"in:admin,member" d:"member" dc:"用户角色"`
}

// CreateUserRes 定义业务响应结构体
type CreateUserRes struct {
	Id       int64  `json:"id"       dc:"新创建的用户 ID"`
	Username string `json:"username" dc:"用户名"`
}

// GetUserReq 演示路径参数与查询参数
type GetUserReq struct {
	gmeta.Meta `path:"/users/{id}" method:"get" tags:"User" summary:"查询用户详情"`
	Id         int64 `json:"id"     in:"path"  v:"required|min:1" dc:"用户 ID"`
	Detail     bool  `json:"detail" in:"query" d:"false"          dc:"是否返回扩展资料"`
}

// GetUserRes 定义用户详情响应
type GetUserRes struct {
	Id       int64  `json:"id"       dc:"用户 ID"`
	Username string `json:"username" dc:"用户名"`
	Email    string `json:"email"    dc:"电子邮箱"`
}

// AuditMeta 演示单独注册一个共享 Schema 结构体
type AuditMeta struct {
	Operator  string `json:"operator"  dc:"操作人"`
	Timestamp int64  `json:"timestamp" dc:"操作时间戳"`
}

// 规范路由处理函数（无需启动 ghttp.Server，仅需满足函数签名约定）
func createUser(ctx context.Context, req *CreateUserReq) (res *CreateUserRes, err error) {
	return nil, nil
}

func getUser(ctx context.Context, req *GetUserReq) (res *GetUserRes, err error) {
	return nil, nil
}

func main() {
	oai := goai.New()

	// 1. 填充 OpenAPI 基本信息与服务地址
	oai.Info = goai.Info{
		Title:       "User Service OpenAPI",
		Version:     "1.0.0",
		Description: "脱离 ghttp.Server 独立编程式生成的 OpenAPI 3.0 规范示例",
	}
	oai.Servers = &goai.Servers{
		{
			URL:         "https://api.example.com",
			Description: "Production Server",
		},
	}

	// 2. 配置 goai.Config（应在调用 Add 之前完成设置）
	oai.Config.ReadContentTypes = []string{"application/json"}
	oai.Config.WriteContentTypes = []string{"application/json"}
	oai.Config.CommonResponse = CommonRes{}
	oai.Config.CommonResponseDataField = "Data"
	// 如需全局统一请求包裹层，同样可设置 CommonRequest 与 CommonRequestDataField
	// oai.Config.CommonRequest = CommonReq{}
	// oai.Config.CommonRequestDataField = "Data"
	// 忽略完整包路径前缀，使 components.schemas 名称更简洁
	oai.Config.IgnorePkgPath = true

	// 3. 添加规范路由函数（自动生成 paths 与关联 schemas，并通过 Prefix 统一追加路径前缀）
	if err := oai.Add(goai.AddInput{
		Prefix: "/api/v1",
		Object: createUser,
	}); err != nil {
		panic(err)
	}
	if err := oai.Add(goai.AddInput{
		Prefix: "/api/v1",
		Object: getUser,
	}); err != nil {
		panic(err)
	}

	// 4. 也可以直接传入结构体实例或指针，仅向 components.schemas 注册模型定义
	if err := oai.Add(goai.AddInput{
		Object: AuditMeta{},
	}); err != nil {
		panic(err)
	}

	// 5. 导出格式化 OpenAPI 3.0 JSON（也可直接调用 oai.String() 获取紧凑 JSON 字符串）
	b, err := json.MarshalIndent(oai, "", "  ")
	if err != nil {
		panic(err)
	}
	fmt.Println(string(b))
}
```

:::tip
`oai.Config` 中的各项配置（如 `CommonRequest`、`CommonResponse`、`IgnorePkgPath`、`ReadContentTypes`、`WriteContentTypes`）应在调用 `oai.Add(...)` 之前设置完毕，以确保所有已注册路径与 `Schema` 均按统一配置生效。
:::

## 相关文档

- [接口文档](https://goframe.org/docs/web/api-document)
- [接口文档-OpenAPIv3](https://goframe.org/docs/web/api-document-openapiv3)
- [接口文档-扩展Response](https://goframe.org/docs/web/api-document-extendable-response)
- [接口文档-自定义UI](https://goframe.org/docs/web/api-document-swagger-ui)
- [元数据-gmeta](https://goframe.org/docs/components/util-gmeta)
