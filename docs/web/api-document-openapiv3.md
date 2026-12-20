---
title: "接口文档-OpenAPIv3"
url: "https://goframe.org/docs/web/api-document-openapiv3"
markdown_url: "https://goframe.org/docs/web/api-document-openapiv3.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 接口文档"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架中goai组件基于OpenAPIv3协议自动生成接口文档的机制与配置方法。涵盖g.Meta元数据与协议标签、响应标签、x-扩展标签、整体请求体body:\"*\"、对象类型Query参数deepObject序列化、uuid.UUID等特殊Go类型映射、类型枚举自动转换、数据校验规则映射、goai.Config配置及api.json自定义鉴权。"
keywords: ["OpenAPIv3", "GoFrame", "GoFrame框架", "goai", "接口文档", "规范路由", "g.Meta", "swagger", "body标签", "deepObject", "uuid.UUID", "Type Enums", "CommonResponse", "goai.Config", "数据校验", "API鉴权"]
---

# 接口文档-OpenAPIv3

:::tip
`OpenAPIv3` 协议主要使用在规范路由中，阅读接口文档协议介绍之前，请先了解一下规范路由：[路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router)。
:::

## 一、`OpenAPIv3`

详细的 `OpenAPIv3` 协议规范请参考：[https://swagger.io/specification/](https://swagger.io/specification/)。

`GoFrame` 通过 `net/goai` 组件自动根据规范路由的请求/响应结构体生成 `OpenAPIv3` 文档（`OpenApiV3.OpenAPI` 默认值为 `"3.0.0"`，同时也兼容部分 `OpenAPI 3.1` 特性，例如 `$ref` 同级携带 `description`）。

## 二、`g.Meta` 元数据

接口的元数据信息可以通过在输入/输出结构体中以嵌入（`embedded`）方式声明 `g.Meta` 字段，并通过 `g.Meta` 的结构体标签（`struct tag`）来定义。

关于元数据组件的详细介绍，请参考章节：[元数据-gmeta](https://goframe.org/docs/components/util-gmeta)。

## 三、常用协议标签

输入输出结构体属性的标签完整支持 `OpenAPIv3` 协议，只要增加了对应的协议标签，生成的 `OpenAPIv3` 接口信息中就会自动包含该属性。大部分属性已由 `Server` 与 `goai` 自动推导生成，开发者需要手动设置的标签不多。

### 1、基础标签

常见的基础标签如下：

| 常见标签 | 缩写 | 说明 | 适用位置与备注 |
| --- | --- | --- | --- |
| `path` | - | 结合注册时的前缀共同构成接口 URI 路径 | `g.Meta`（请求结构体） |
| `tags` | - | 接口所属分类标签，多个使用 `,` 分隔 | `g.Meta`（请求结构体） |
| `method` | - | 请求方式：`ALL/GET/PUT/POST/DELETE/...`（不区分大小写），支持组合如 `GET,POST` | `g.Meta`（请求结构体） |
| `deprecated` | - | 标记该接口或参数已废弃（`true`/`false`） | `g.Meta` 或参数字段 |
| `summary` | `sm`、`sum` | 接口或参数的概要描述 | `g.Meta` 或参数字段 |
| `description` | `dc`、`des` | 接口或参数的详细描述 | `g.Meta` 或参数字段 |
| `in` | - | 参数的提交位置：`header` / `path` / `query` / `cookie` | 参数字段 |
| `body` | - | 取值为 `*` 时，标记该字段接收整个 HTTP 请求体（如 JSON 数组） | 参数字段（详见第四节） |
| `default` | `d` | 参数的默认值 | 参数字段 |
| `example` | `eg` | 参数或字段的单个示例值 | 参数字段 |
| `examples` | `egs` | 参数的多示例配置 | 参数字段 |
| `externalDocs` | `ed` | 外部参考文档说明 | `g.Meta` 或参数字段 |
| `mime` | - | 请求或响应的 `MIME` 类型（如 `multipart/form-data`），多个用 `,` 分隔；默认读取 `goai.Config.ReadContentTypes`（`application/json`） | `g.Meta`（请求/响应结构体） |
| `required` | - | 控制 `requestBody.required` 属性，默认为 `false`（`#3796`） | `g.Meta`（请求结构体） |
| `security` | - | 指定接口使用的鉴权方案名称，多个使用 `,` 分隔（如 `security:"apiKey1,apiKey2"`）；支持 `http` 与 `apiKey` 类型，需与 `Components.SecuritySchemes` 对应 | `g.Meta`（请求结构体） |
| `style` / `explode` | - | 控制 `Parameter` 参数序列化方式；对象类型 `query` 参数默认为 `style:"deepObject"`、`explode:"true"` | 参数字段（可手动覆盖） |
| `type` | - | 参数类型覆盖；一般无需手动设置，常见特殊类型（如 `*ghttp.UploadFile`、`uuid.UUID`、`[]byte`）均已自动识别 | 参数字段 |

:::tip
更多标准属性标签请参考 `OpenAPIv3` 协议规范：[https://swagger.io/specification/](https://swagger.io/specification/)。
:::

### 2、响应结构体 `g.Meta` 标签

除此之外，响应结构体的 `g.Meta` 还支持以下常用标签：

| 标签 | 缩写 | 说明 | 备注 |
| --- | --- | --- | --- |
| `status` | - | 设置响应的默认返回 HTTP 状态码 | 用于响应结构体 `g.Meta`，默认值为 `200` |
| `responseExample` | `resEg` | 指定响应默认返回示例的外部文件路径（优先从 `gres` 读取，其次从本地文件系统读取，支持 `json/xml/yaml/ini`） | 用于响应结构体 `g.Meta` |

`responseExample`（`resEg`）支持 `JSON` 数组或 `JSON` 对象格式：

**Array**

```json
[
    {
        "code": 0,
        "message": "Success",
        "data": null
    },
    {
        "code": 1,
        "message": "Internal Server Error",
        "data": null
    }
]
```

**Object**

```json
{
    "success": {
        "code": 0,
        "message": "Success",
        "data": null
    },
    "error": {
        "code": 1,
        "message": "Internal Server Error",
        "data": null
    }
}
```

如果需要为一个接口文档化多个 HTTP 响应状态码（如 `201`、`400`、`403`、`500`）及其独立结构体和示例，请参考：[接口文档-扩展Response](https://goframe.org/docs/web/api-document-extendable-response)。

### 3、扩展标签（`x-*`）

在 `OpenAPI` 规范中，所有名称以 `x-` 开头的标签都是开发者可自定义的扩展标签。扩展标签可以在任意接口（`g.Meta`）或结构体字段中以 `Golang struct tag` 的形式定义，生成接口文档时会自动作为独立字段输出。例如：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type GetListReq struct {
	g.Meta `path:"/user" tags:"User" method:"get" x-group:"User/Info" summary:"Get user list with basic info."`
	Page   int `dc:"Page number" d:"1" x-sort:"1"`
	Size   int `dc:"Size for per page." d:"10" x-sort:"2"`
}
type GetListRes struct{}

type Controller struct{}

func (c *Controller) GetList(ctx context.Context, req *GetListReq) (res *GetListRes, err error) {
	return nil, gerror.NewCode(gcode.CodeNotImplemented)
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(new(Controller))
	})
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问 [http://127.0.0.1:8199/swagger/](http://127.0.0.1:8199/swagger/) 可以查看文档 UI，访问 [http://127.0.0.1:8199/api.json](http://127.0.0.1:8199/api.json) 可以查看对应的 `OpenAPIv3` 接口文档。生成的文档片段如下：

```json
{
    "openapi": "3.0.0",
    "components": {
        "schemas": {
            "main.GetListReq": {
                "properties": {
                    "Page": {
                        "default": 1,
                        "description": "Page number",
                        "format": "int",
                        "type": "integer",
                        "x-sort": "1"
                    },
                    "Size": {
                        "default": 10,
                        "description": "Size for per page.",
                        "format": "int",
                        "type": "integer",
                        "x-sort": "2"
                    }
                },
                "type": "object",
                "x-group": "User/Info"
            },
            "main.GetListRes": {
                "properties": {},
                "type": "object"
            }
        }
    },
    "info": {
        "title": "",
        "version": ""
    },
    "paths": {
        "/user": {
            "get": {
                "parameters": [
                    {
                        "description": "Page number",
                        "in": "query",
                        "name": "Page",
                        "schema": {
                            "default": 1,
                            "description": "Page number",
                            "format": "int",
                            "type": "integer",
                            "x-sort": "1"
                        },
                        "x-sort": "1"
                    },
                    {
                        "description": "Size for per page.",
                        "in": "query",
                        "name": "Size",
                        "schema": {
                            "default": 10,
                            "description": "Size for per page.",
                            "format": "int",
                            "type": "integer",
                            "x-sort": "2"
                        },
                        "x-sort": "2"
                    }
                ],
                "responses": {
                    "200": {
                        "content": {
                            "application/json": {
                                "schema": {
                                    "$ref": "#/components/schemas/main.GetListRes",
                                    "description": ""
                                }
                            }
                        },
                        "description": ""
                    }
                },
                "summary": "Get user list with basic info.",
                "tags": [
                    "User"
                ],
                "x-group": "User/Info"
            },
            "x-group": "User/Info"
        }
    }
}
```

可以看到，扩展标签已经准确生成到了对应的 `Schema`、`Parameter`、`Operation` 与 `Path` 中。

## 四、请求体、参数与类型自动映射

### 1、整体请求体标签 `body:"*"`（`v2.10.6` 起）

自 `GoFrame v2.10.6`（`#4898`、`#4932`）起，`ghttp` 规范路由与 `goai` 原生支持在请求结构体字段上标注 `body:"*"`，用于直接接收整个 HTTP 请求体（例如顶层 JSON 数组 `[{"role":"user","content":"hi"}]`），而无需外层再包装一层 JSON 对象。

**`OpenAPIv3` 文档生成行为**：

1. **直接作为 `requestBody` Schema**：标注 `body:"*"` 的字段不会被列入 `parameters`，而是直接将该字段的 Schema 作为 `requestBody.content.<mime>.schema`（例如 `type: "array"`），并且不会再被外层请求结构体或 `CommonRequest` 包裹；
2. **自动提取描述与必填标记**：该字段的 `dc` / `description` 会自动提取到 `requestBody.description`；如果字段带有无条件校验规则 `v:"required"` / `valid:"required"`（或在 `g.Meta` 上配置 `required:"true"`），会自动设置 `requestBody.required: true`（条件规则如 `required-if`、`required-with` 不会提升为无条件必填）；
3. **其余字段自动归入 `query` 参数**：同一请求结构体中，其余未显式指定 `in` 标签且不匹配路径占位符（如 `{id}`）的字段，会自动识别为 `in: "query"` 参数。

**使用约束**：

- `body` 标签当前仅支持值 `*`（`gtag.BodyValueAll`），其他取值在路由注册与 `OpenAPI` 生成阶段均会报错；
- 同一个请求结构体中最多只能有一个字段标注 `body:"*"`，且不能同时标注 `in` 标签；
- 在 `ghttp` 规范路由注册时，标注 `body:"*"` 的字段必须为切片类型（如 `[]Item` 或 `*[]Item`），不能用于文件上传类型（`*ghttp.UploadFile` / `ghttp.UploadFiles`）、定长数组、结构体或 `map`（普通对象请求体直接由结构体普通字段接收，文件上传通过 `multipart/form-data` 普通字段接收）；
- `GET` 与 `DELETE` 请求不会生成 `requestBody`。

使用示例：

```go
type ChatMessage struct {
	Role    string `json:"role"    v:"required" dc:"角色"`
	Content string `json:"content" v:"required" dc:"消息内容"`
}

type BatchChatReq struct {
	g.Meta   `path:"/batch/chat/{id}" method:"post" mime:"application/json" summary:"批量发送消息"`
	Id       int           `json:"id"       dc:"会话ID"`                   // 自动识别为 in:"path" (required: true)
	Source   string        `json:"source"   dc:"请求来源"`                   // 自动识别为 in:"query"
	Messages []ChatMessage `json:"messages" body:"*" v:"required" dc:"消息列表"` // 直接映射为顶层数组 requestBody
}

type BatchChatRes struct {
	Results []string `json:"results" dc:"响应结果"`
}
```

生成的 `/batch/chat/{id}` `post` 接口文档片段如下：

```json
{
    "parameters": [
        {
            "description": "会话ID",
            "in": "path",
            "name": "id",
            "required": true,
            "schema": {
                "description": "会话ID",
                "format": "int",
                "type": "integer"
            }
        },
        {
            "description": "请求来源",
            "in": "query",
            "name": "source",
            "schema": {
                "description": "请求来源",
                "format": "string",
                "type": "string"
            }
        }
    ],
    "requestBody": {
        "description": "消息列表",
        "required": true,
        "content": {
            "application/json": {
                "schema": {
                    "description": "消息列表",
                    "format": "[]main.ChatMessage",
                    "items": {
                        "$ref": "#/components/schemas/main.ChatMessage",
                        "description": ""
                    },
                    "type": "array"
                }
            }
        }
    }
}
```

### 2、对象类型 `Query` 参数默认序列化属性（`v2.10.3` 起）

自 `GoFrame v2.10.3`（`#4813`）起，当请求参数为 `in: "query"` 且其 Schema 类型为 `object`（例如嵌套结构体或 `map`）时，`goai` 会遵循 `OpenAPI 3.0` 规范自动补充以下属性：

- `style: "deepObject"`
- `explode: true`

这样各类客户端代码生成工具（如 `openapi-generator`）即可将嵌套查询对象正确序列化为 `?options[includeDeleted]=true&options[status]=1`。

如果开发者在结构体标签中显式指定了 `style` 或 `explode`，`goai` 会保留自定义配置而不进行覆盖：

```go
type FilterOptions struct {
	IncludeDeleted bool `json:"includeDeleted"`
	Status         int  `json:"status"`
}

type SearchReq struct {
	g.Meta  `path:"/search" method:"get"`
	Keyword string        `json:"keyword"`                                               // 普通 string 类型，不设置 style/explode
	Options FilterOptions `json:"options" in:"query"`                                    // 自动生成 style: "deepObject", explode: true
	Custom  FilterOptions `json:"custom"  in:"query" style:"form" explode:"false"`       // 保留显式配置 style: "form", explode: false
}
```

### 3、特殊 `Go` 类型自动映射规则

`goai`（`net/goai/goai.go`）在将 `Go` 类型转换为 `OpenAPIv3` 的 `type` 与 `format` 时，已内置常见特殊类型的自动映射（均支持指针类型自动解引用）：

| `Go` 类型 | `OpenAPI type` | `OpenAPI format` | 说明 |
| --- | --- | --- | --- |
| `uuid.UUID` | `string` | `uuid.UUID` | 自动识别为字符串类型（`#4604`），适用于 `github.com/google/uuid` 等标准 UUID 类型 |
| `time.Time` / `gtime.Time` | `string` | `time.Time` / `gtime.Time` | 时间类型自动映射为字符串 |
| `[]byte`（`[]uint8`） | `string` | `binary` | 字节切片自动映射为二进制字符串 |
| `*ghttp.UploadFile` / `ghttp.UploadFile` | `file` | `*ghttp.UploadFile` / `ghttp.UploadFile` | 单文件上传自动识别，无需手动添加 `type:"file"` 标签 |
| `ghttp.UploadFiles` / `[]*ghttp.UploadFile` | `array` | `ghttp.UploadFiles` / `[]*ghttp.UploadFile` | 多文件上传自动识别为数组，元素 `items.type` 为 `file` |
| `string` | `string` | `string` | 字符串类型 |
| `bool` | `boolean` | `bool` | 布尔类型 |
| `int*` / `uint*` | `integer` | 对应 Go 类型名（如 `int64`） | 整数类型 |
| `float32` / `float64` | `number` | `float32` / `float64` | 浮点类型 |
| `slice` / `array` | `array` | 对应 Go 类型名 | 数组/切片类型，自动生成 `items` |
| `struct` / `map` | `object` | 对应 Go 类型名 | 命名结构体自动注册至 `components.schemas` 并以 `$ref` 引用；`map` 生成 `additionalProperties` |

### 4、`$ref` 引用字段的 `description` 支持（`OpenAPI 3.1` 特性）

在 `goai` 中（`#3978`），当结构体字段引用另一个命名结构体时，`SchemaRef` 在序列化 `$ref` 的同时会输出字段自身的 `description` 属性，例如：

```json
{
    "$ref": "#/components/schemas/main.UserInfo",
    "description": "当前登录用户信息"
}
```

该输出形式符合 `OpenAPI 3.1` 规范中允许 `$ref` 与同级 `description` 共存的特性。需要注意，`OpenApiV3.OpenAPI` 字段的默认值仍为 `"3.0.0"`，若下游工具需要严格识别 `3.1` 版本，可通过 `s.GetOpenApi().OpenAPI = "3.1.0"` 手动调整。

### 5、类型枚举（`Type Enums`）自动映射

`goai` 支持与 `gf gen enums` 工具及 `gtag` 枚举注册机制联动：当项目通过 `gf gen enums` 扫描代码中的包级命名枚举类型并在启动期调用 `gtag.SetGlobalEnums(...)` 注册后，`goai` 会自动通过 `gtag.GetEnumsByType("<pkgPath>.<TypeName>")` 获取枚举值列表并写入 `OpenAPIv3` 的 `enum` 字段。

该特性同时支持枚举值类型（`Status`）、指针类型（`*Status`）以及切片类型（`[]Status`、`[]*Status`，此时 `enum` 会自动生成在 `items.enum` 上）：

```go
type UserStatus string

const (
	UserStatusNormal   UserStatus = "normal"
	UserStatusDisabled UserStatus = "disabled"
)

type ListUserReq struct {
	g.Meta   `path:"/users" method:"get"`
	Status   UserStatus   `json:"status"   dc:"单个状态过滤"`   // 自动生成 enum: ["normal", "disabled"]
	Statuses []UserStatus `json:"statuses" dc:"多状态过滤"`     // 自动生成 items.enum: ["normal", "disabled"]
}
```

关于如何自动扫描并生成枚举注册代码，请参考：[枚举维护-gen enums](https://goframe.org/docs/cli/gen-enums)。

## 五、数据校验规则自动转换

`GoFrame` 的 `goai` 组件能够自动将结构体字段的数据校验规则（`v` / `valid` 标签）转换为 `OpenAPIv3` 中对应的校验约束，无需重复维护校验逻辑与接口文档。

### 1、支持的校验规则

| 校验规则 | 说明 | `OpenAPIv3` 对应结构 |
| --- | --- | --- |
| `required` | 必填字段 | `Parameter`（`query/header/cookie/path`）：参数级 `required: true`；请求/响应 `Schema` 对象属性：收集至父对象 `required: ["字段名", ...]` 数组；`body:"*"` 字段：提升为 `requestBody.required: true` |
| `min:{数值}` | 最小值限制 | `minimum: {数值}` |
| `max:{数值}` | 最大值限制 | `maximum: {数值}` |
| `length:{最小长度},{最大长度}` | 字符串长度范围 | `minLength: {最小长度}`，`maxLength: {最大长度}` |
| `min-length:{长度}` | 字符串最小长度 | `minLength: {长度}` |
| `max-length:{长度}` | 字符串最大长度 | `maxLength: {长度}` |
| `between:{最小值},{最大值}` | 数值范围 | `minimum: {最小值}`，`maximum: {最大值}` |
| `in:{值1},{值2},...` | 枚举值限制 | `enum: [{值1}, {值2}, ...]`（切片字段自动置于 `items.enum`） |

### 2、使用示例

```go
type CreateUserReq struct {
	g.Meta `path:"/user" method:"post" summary:"创建用户"`
	Name   string   `v:"required|length:2,30"    dc:"用户名"`
	Age    int      `v:"required|between:18,60"  dc:"年龄"`
	Email  string   `v:"required|email"          dc:"电子邮箱"`
	Score  int      `v:"min:0|max:100"           dc:"分数"`
	Type   string   `v:"in:admin,user,guest"     dc:"用户类型"`
	Tags   []string `v:"in:vip,beta,internal"    dc:"用户标签"`
}
```

由于该接口为 `POST` 请求，参数位于对象型请求体 Schema（`main.CreateUserReq`）中，生成的 `OpenAPIv3` Schema 包含以下约束：

- 对象父级 `required` 数组：`["Name", "Age", "Email"]`（而非在各个字段内部生成 `required: true`）；
- `Name` 属性：`minLength: 2`，`maxLength: 30`；
- `Age` 属性：`minimum: 18`，`maximum: 60`；
- `Score` 属性：`minimum: 0`，`maximum: 100`；
- `Type` 属性：`enum: ["admin", "user", "guest"]`；
- `Tags` 属性：`type: "array"`，`items.enum: ["vip", "beta", "internal"]`。

### 3、注意事项

- 数值类型（`integer` / `number`）的字段才会将 `min`、`max` 和 `between` 转换为 `minimum` 和 `maximum`；
- `min-length`、`max-length` 和 `length` 规则会转换为 `minLength` 和 `maxLength`；
- `required` 在 `query` / `header` / `cookie` / `path` 参数上表现为参数对象的 `required: true`（其中 `path` 参数默认始终为 `required: true`）；在 `Schema` 对象属性上表现为父级对象 Schema 的 `required: [...]` 字符串数组；
- `in` 规则会转换为 `enum` 数组：若所有候选值均为纯数字，则转换为整数枚举，否则转换为字符串枚举；若标注在切片字段（如 `[]string`、`[]any`）上，`enum` 会自动移至 `items.enum`（`#4746`）。

## 六、扩展 `OpenAPIv3` 信息与 `goai.Config` 配置

核心接口路径和结构体 Schema 均会自动生成。开发者可以通过 `s.GetOpenApi()` 获取 `Server` 内置的 `*goai.OpenApiV3` 对象，自由设置文档元数据（`Info`、`Servers`、`Tags`、`Components.SecuritySchemes` 等）以及 `oai.Config` 全局生成选项。

### 1、`goai.Config` 配置项说明

| 配置字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `ReadContentTypes` | `[]string` | `[]string{"application/json"}` | 未在 `g.Meta` 上配置 `mime` 时，请求与响应默认使用的 `Content-Type` 列表 |
| `WriteContentTypes` | `[]string` | `[]string{"application/json"}` | 默认写出的 `MIME` 类型列表 |
| `CommonRequest` | `any` | `nil` | 所有接口共用的外层公共请求结构体（不会包裹带 `body:"*"` 的请求体） |
| `CommonRequestDataField` | `string` | `""` | `CommonRequest` 中用于替换为具体业务请求结构体的字段名，支持嵌套路径（如 `Data`、`Request.Body`）；为空时直接合并业务字段 |
| `CommonResponse` | `any` | `nil` | 所有接口共用的外层公共响应结构体（例如统一的 `{code, message, data}` 结构） |
| `CommonResponseDataField` | `string` | `""` | `CommonResponse` 中用于替换为具体业务响应结构体的字段名，支持嵌套路径（如 `Data`、`Response.Data`）；为空时直接合并业务字段 |
| `IgnorePkgPath` | `bool` | `false` | 为 `true` 时生成 `components.schemas` 名称忽略完整包路径前缀（例如由 `github.com.org.app.api.v1.UserReq` 简化为 `v1.UserReq`） |

### 2、完整配置示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/goai"
)

type CommonRes struct {
	Code    int    `json:"code"    dc:"业务状态码"`
	Message string `json:"message" dc:"提示信息"`
	Data    any    `json:"data"    dc:"响应数据"`
}

func enhanceOpenAPIDoc(s *ghttp.Server) {
	oai := s.GetOpenApi()
	oai.Config.CommonResponse = CommonRes{}
	oai.Config.CommonResponseDataField = `Data`
	oai.Config.IgnorePkgPath = true

	// 设置文档基础信息
	oai.Info.Title = `Order Service API`
	oai.Info.Version = `v1.0.0`
	oai.Info.Description = `基于 GoFrame 自动生成的 OpenAPIv3 接口文档`

	// 可选：定义全局安全鉴权方案，配合请求结构体 g.Meta 中的 security:"apiKey" 使用
	oai.Components.SecuritySchemes = goai.SecuritySchemes{
		"apiKey": goai.SecuritySchemeRef{
			Value: &goai.SecurityScheme{
				Type: "apiKey",
				In:   "header",
				Name: "X-API-KEY",
			},
		},
	}
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	// 注册业务路由...
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	enhanceOpenAPIDoc(s)
	s.SetPort(8199)
	s.Run()
}
```

## 七、添加 `api.json`（`Swagger`）自定义鉴权

对于需要保护接口文档不对外公开的场景，可以使用 `s.BindHookHandler` 方法对 `s.GetOpenApiPath()` 路由绑定 `ghttp.HookBeforeServe` 前置钩子进行鉴权（例如 HTTP Basic Auth），示例如下：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	// 如果 api.json 需要鉴权，绑定前置钩子处理函数
	s.BindHookHandler(s.GetOpenApiPath(), ghttp.HookBeforeServe, openApiBasicAuth)
	s.SetPort(8199)
	s.Run()
}

func openApiBasicAuth(r *ghttp.Request) {
	if !r.BasicAuth("OpenApiAuthUserName", "OpenApiAuthPass", "Restricted") {
		r.ExitAll()
		return
	}
}
```

详细介绍请参考代码示例文档：[swagger-auth](https://goframe.org/examples/httpserver/swagger-auth)。
