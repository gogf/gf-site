---
title: "2.5.接口文档"
url: "https://goframe.org/course/starbook/register-api-doc"
markdown_url: "https://goframe.org/course/starbook/register-api-doc.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "实战教程"
category: "实战教程 / starbook / 第二章-用户注册"
published: "2024-11-16"
updated: "2026-12-18"
description: "介绍如何使用 GoFrame 框架内置的 OpenAPIv3 与 Swagger UI 能力为前端自动生成接口文档。通过在 Api 请求结构体中添加 path、method、sm、tags、dc 等标签即可自动生成 /swagger 与 /api.json 文档，并汇总常见 OpenAPIv3 标签及 GoFrame v2.10.4 新增的整包 JSON 数组请求体标签 body:\"*\" 用法。"
keywords: ["GoFrame", "GoFrame框架", "接口文档", "自动生成", "API工具", "注册接口", "Swagger", "Swagger UI", "OpenAPI", "OpenAPIv3", "goai", "g.Meta", "结构体标签", "body标签", "requestBody", "JSON数组", "用户接口", "JSON文档"]
---

# 2.5.接口文档

编写完成的接口交给前端调用时，需要为他们准备好一份接口文档。幸运的是，`GoFrame` 已经内置自动生成接口文档功能，节省了我们大量的时间。只需要在编写 `api` 时携带一些额外的 `tag`，即可生成优美的文档。

*api/users/v1/users.go*
```go
package v1

import "github.com/gogf/gf/v2/frame/g"

type RegisterReq struct {
	g.Meta   `path:"users/register" method:"post" sm:"注册" tags:"用户"`
	Username string `json:"username" v:"required|length:3,12" dc:"用户名"`
	Password string `json:"password" v:"required|length:6,16" dc:"密码"`
	Email    string `json:"email" v:"required|email" dc:"邮箱"`
}

type RegisterRes struct {
}
```

在浏览器中打开 [http://127.0.0.1:8000/swagger](http://127.0.0.1:8000/swagger)：

![swagger](https://goframe.org/assets/images/swagger-214fd70c562c675e795b376b815ccde1.png)

另外一个地址 [http://127.0.0.1:8000/api.json](http://127.0.0.1:8000/api.json) 提供了 `JSON` 格式的接口文档，可以导入到各类 `API` 工具中使用。

除了 `sm`、`tags` 和 `dc` 标签外，`GoFrame` 还提供了如下常见 `OpenAPIv3` 标签：

| 常见 OpenAPIv3 标签 | 说明                                                                             | 备注                                                        |
| --------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| `path`          | 结合注册时的前缀共同构成接口 URI 路径                                                          | 用于 `g.Meta` 标识接口元数据                                        |
| `tags`          | 接口所属的标签，用于接口分类                                                                 | 用于 `g.Meta` 标识接口元数据                                        |
| `method`        | 接口的请求方式：`GET/PUT/POST/DELETE...`（不区分大小写）                                       | 用于 `g.Meta` 标识接口元数据                                        |
| `deprecated`    | 标记该接口废弃                                                                        | 用于 `g.Meta` 标识接口元数据                                        |
| `summary`       | 接口/参数概要描述                                                                      | 缩写 `sm`                                                   |
| `description`   | 接口/参数详细描述                                                                      | 缩写 `dc`                                                   |
| `in`            | 参数的提交方式                                                                        | `header/path/query/cookie`                                |
| `body`          | 标记切片字段直接接收顶层 `JSON` 数组整包请求体，并生成 `OpenAPIv3` 的 `array` 类型 `requestBody`（`v2.10.4+`） | 仅支持固定值 `body:"*"`，同一请求结构体最多只能声明一个，且不可与 `in` 标签同时使用          |
| `default`       | 参数的默认值                                                                         | 缩写 `d`                                                    |
| `mime`          | 接口的 `MIME` 类型，例如 `multipart/form-data`，一般是全局设置，默认为 `application/json`             | 用于 `g.Meta` 标识接口元数据                                        |
| `type`          | 参数的类型，一般不需要设置，特殊参数需要手动设置，例如 `file`                                             | 仅用于参数属性                                                   |

:::tip 顶层 JSON 数组请求体标签 `body:"*"`（`v2.10.4+`）
当某些批量接口需要前端直接传入顶层 `JSON` 数组（例如 `[{"word":"apple","definition":"苹果"}]`）而无需外层再包装一个对象时，可以在请求结构体的切片字段上使用 `body:"*"` 标签，`GoFrame` 会自动完成请求体绑定、参数校验，并在 `OpenAPIv3` 中直接生成 `array` 类型的 `requestBody`：

```go
type BatchItem struct {
	Word       string `json:"word" v:"required" dc:"单词"`
	Definition string `json:"definition" v:"required" dc:"释义"`
}

type BatchCreateReq struct {
	g.Meta `path:"words/batch" method:"post" sm:"批量创建单词" tags:"单词"`
	Items  []BatchItem `json:"items" body:"*" v:"required" dc:"批量单词列表（接收整个 JSON 数组请求体）"`
}
```

更多 `OpenAPIv3` 协议标签与自定义配置，请参阅 [接口文档-OpenAPIv3](https://goframe.org/docs/web/api-document-openapiv3)。
:::
