---
title: "接口文档-扩展Response"
url: "https://goframe.org/docs/web/api-document-extendable-response"
markdown_url: "https://goframe.org/docs/web/api-document-extendable-response.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 接口文档"
published: "2025-03-17"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中goai组件OpenAPIv3接口文档的Response扩展功能，支持自定义默认响应状态码、多状态码响应结构体与示例数据以及通过resEg从外部资源文件加载示例。重点说明实现IEnhanceResponseStatus必须使用值接收者的关键约束，以及覆盖CommonResponse通用响应结构体的完整条件。"
keywords: ["OpenAPIv3", "Swagger", "Response", "状态码", "接口文档", "GoFrame", "GoFrame框架", "goai", "IEnhanceResponseStatus", "EnhancedStatusCode", "EnhancedStatusType", "CommonResponse", "resEg", "responseExample", "gres", "RESTful"]
---

# 接口文档-扩展Response

## 一、概述

在 `RESTful API` 设计中，不同的 HTTP 状态码表示不同的响应情况，例如 `200` 表示成功，`201` 表示创建成功，`400` 表示请求错误，`401` 表示未授权等。在 `GoFrame` 的 `OpenAPIv3` 接口文档中，默认情况下只会生成成功状态（默认为 `200`）的响应文档。

然而，在实际应用中，我们常常需要为一个 `API` 提供多种可能的响应状态，例如参数错误、权限验证失败、服务端异常等情况。为了满足这一需求，`GoFrame` 在 `goai` 组件中提供了 `IEnhanceResponseStatus` 接口，开发者可以通过实现该接口来扩展响应结构体的信息，为单个接口生成多状态码的响应文档与示例数据。

## 二、接口定义

`IEnhanceResponseStatus` 接口位于 `github.com/gogf/gf/v2/net/goai` 包中，相关定义如下：

```go
type EnhancedStatusCode = int

type EnhancedStatusType struct {
	Response any
	Examples any
}

type IEnhanceResponseStatus interface {
	EnhanceResponseStatus() map[EnhancedStatusCode]EnhancedStatusType
}
```

:::warning
**关键约束：必须使用值接收者实现 `EnhanceResponseStatus()` 方法！**

`goai` 内部通过反射实例化响应结构体的**值类型**进行接口断言（`reflect.New(...).Elem().Interface().(IEnhanceResponseStatus)`）。如果错误地使用指针接收者实现该方法，接口类型断言会**静默失败且不会报错**，导致所有扩展状态码配置均不生效：

```go
// 正确：使用值接收者
func (r MyRes) EnhanceResponseStatus() map[goai.EnhancedStatusCode]goai.EnhancedStatusType { ... }

// 错误：指针接收者会导致断言失败，扩展响应不会生成！
func (r *MyRes) EnhanceResponseStatus() map[goai.EnhancedStatusCode]goai.EnhancedStatusType { ... }
```
:::

## 三、接口字段与行为说明

- `EnhancedStatusCode`：表示 HTTP 状态码（`int` 类型别名），有效范围为 `100` 至 `599`，例如 `200`、`201`、`400`、`401`、`403`、`404`、`500` 等；若超出有效范围将返回错误。
- `EnhancedStatusType`：包含两个字段：
  - `Response`：对应状态码的响应结构体，可以是任意结构体值（`any`）；若为 `nil`，该状态码条目会被忽略。你可以在该结构体上添加 `g.Meta` 标签（如 `mime`、`dc`、`resEg` 等）来补充文档信息。
  - `Examples`：对应状态码的响应示例，支持 `map[string]any`（键作为示例名称）或 `[]any`（自动命名为 `example 1`、`example 2` 等）。可以基于业务错误码列表动态构建，保证文档示例与业务代码同步。若同时在 `Response` 的 `g.Meta` 上配置了 `resEg`/`responseExample` 文件，`Examples` 会与文件示例合并并覆盖同名示例。
- `IEnhanceResponseStatus`：接口定义，包含 `EnhanceResponseStatus()` 方法，返回 HTTP 状态码到 `EnhancedStatusType` 的映射。如果返回的映射中包含与默认响应相同的状态码，默认响应会优先保留、不会被覆盖。

### 覆盖通用响应结构体（`CommonResponse`）的条件

当在 `oai.Config` 中配置了 `CommonResponse`（统一外层响应包裹，如 `{code, message, data}`）时，`goai` 在以下**任意一种情况**下会覆盖 `CommonResponse`，直接使用响应结构体自身的 Schema：

1. **显式设置了 `mime` 标签**：响应结构体的 `g.Meta` 上配置了 `mime` 标签（如 `mime:"application/json"`），该规则对**默认状态码响应**和**扩展状态码响应**均生效；
2. **非默认状态码响应包含导出业务字段**：对于 `EnhanceResponseStatus()` 中定义的扩展状态码（非默认状态码），只要 `Response` 结构体包含**任意导出业务字段**（不包含仅用于元数据的带标签嵌入式 `g.Meta`），`goai` 也会自动覆盖 `CommonResponse`，不再外包通用结构。

:::tip
如果希望某个扩展状态码（例如 `400`、`500`）继续复用 `CommonResponse` 的外层结构，只需将 `Response` 设为不包含导出业务字段、也不设置 `mime` 标签的空结构体（例如 `struct{}{}`，或仅包含 `g.Meta` `resEg:"..."` 标签的结构体）。
:::

## 四、使用方法

### 1. 使用值接收者实现接口

在响应结构体上使用**值接收者**实现 `EnhanceResponseStatus()` 方法，返回各 HTTP 状态码对应的响应结构体和示例数据。

### 2. 设置默认响应状态码

可以在响应结构体的 `g.Meta` 标签中使用 `status` 属性来设置默认响应状态码（默认为 `200`），例如：

```go
type StoreMessageRes struct {
	g.Meta `status:"201"`
	Id     string `json:"id"`
}
```

### 3. 提供示例数据

既可以在 `EnhanceResponseStatus()` 方法中直接通过 `Examples` 字段传入 `map[string]any` / `[]any` 示例数据，也可以在响应结构体的 `g.Meta` 中通过 `resEg`（或 `responseExample`）从外部文件加载示例数据（详见第八节）。

## 五、完整示例

下面是一个完整示例，演示如何使用 `IEnhanceResponseStatus` 接口扩展响应状态码、区分复用与覆盖 `CommonResponse`，以及生成示例数据：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/goai"
)

type StoreMessageReq struct {
	g.Meta  `path:"/messages" method:"post" summary:"Store a message"`
	Content string `json:"content"`
}

type StoreMessageRes struct {
	g.Meta `status:"201"`
	Id     string `json:"id"`
}

// 方式 1：通过 mime 标签覆盖 CommonResponse
type EmptyRes struct {
	g.Meta `mime:"application/json"`
}

// 方式 2：非默认状态码响应包含导出业务字段，也会自动覆盖 CommonResponse
type CustomErrRes struct {
	ErrorCode int    `json:"errorCode"`
	ErrorMsg  string `json:"errorMsg"`
}

type CommonRes struct {
	Code    int         `json:"code"`
	Message string      `json:"message"`
	Data    interface{} `json:"data"`
}

var StoreMessageErr = map[int]gcode.Code{
	500: gcode.New(1, "Server Dead", nil),
}

// 注意：必须使用值接收者实现 IEnhanceResponseStatus
func (r StoreMessageRes) EnhanceResponseStatus() map[goai.EnhancedStatusCode]goai.EnhancedStatusType {
	examples := []any{
		CommonRes{
			Code:    StoreMessageErr[500].Code(),
			Message: StoreMessageErr[500].Message(),
			Data:    nil,
		},
	}
	return map[goai.EnhancedStatusCode]goai.EnhancedStatusType{
		400: {
			// 包含导出业务字段，覆盖 CommonResponse
			Response: CustomErrRes{},
		},
		403: {
			// 设置了 mime 标签，覆盖 CommonResponse
			Response: EmptyRes{},
		},
		500: {
			// 空结构体且未设置 mime，保留 CommonResponse 外层结构并附加示例
			Response: struct{}{},
			Examples: examples,
		},
	}
}

type Controller struct{}

func (c *Controller) StoreMessage(ctx context.Context, req *StoreMessageReq) (res *StoreMessageRes, err error) {
	return nil, gerror.NewCode(gcode.CodeNotImplemented)
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(new(Controller))
	})
	oai := s.GetOpenApi()
	oai.Config.CommonResponse = CommonRes{}
	oai.Config.CommonResponseDataField = `Data`
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问地址 [http://127.0.0.1:8199/swagger/](http://127.0.0.1:8199/swagger/) 可以查看文档 UI，访问 [http://127.0.0.1:8199/api.json](http://127.0.0.1:8199/api.json) 可以查看对应的 `OpenAPIv3` 接口文档。其中 `/messages` 的 `responses` 部分大致如下：

```json
{
    "201": {
        "content": {
            "application/json": {
                "schema": {
                    "properties": {
                        "code": {
                            "format": "int",
                            "type": "integer"
                        },
                        "message": {
                            "format": "string",
                            "type": "string"
                        },
                        "data": {
                            "properties": {
                                "id": {
                                    "format": "string",
                                    "type": "string"
                                }
                            },
                            "type": "object"
                        }
                    },
                    "type": "object"
                }
            }
        },
        "description": ""
    },
    "400": {
        "content": {
            "application/json": {
                "schema": {
                    "$ref": "#/components/schemas/main.CustomErrRes",
                    "description": ""
                }
            }
        },
        "description": ""
    },
    "403": {
        "content": {
            "application/json": {
                "schema": {
                    "$ref": "#/components/schemas/main.EmptyRes",
                    "description": ""
                }
            }
        },
        "description": ""
    },
    "500": {
        "content": {
            "application/json": {
                "schema": {
                    "properties": {
                        "code": {
                            "format": "int",
                            "type": "integer"
                        },
                        "message": {
                            "format": "string",
                            "type": "string"
                        },
                        "data": {
                            "properties": {},
                            "type": "object"
                        }
                    },
                    "type": "object"
                },
                "examples": {
                    "example 1": {
                        "value": {
                            "code": 1,
                            "message": "Server Dead",
                            "data": null
                        }
                    }
                }
            }
        },
        "description": ""
    }
}
```

可以看到：默认响应状态码已变为 `201`，`400` 与 `403` 覆盖了 `CommonResponse`，而 `500` 保留了 `CommonResponse` 结构并自动生成了响应示例。

## 六、常见状态码使用场景

在实际应用中，不同的 HTTP 状态码用于表示不同的响应情况。以下是一些常见的状态码及其使用场景：

- `200 OK`：请求成功，返回请求的数据。
- `201 Created`：资源创建成功，通常用于 `POST` 请求。
- `204 No Content`：请求成功，但没有返回内容，通常用于 `DELETE` 请求。
- `400 Bad Request`：请求参数错误或格式不正确。
- `401 Unauthorized`：未授权，需要身份验证。
- `403 Forbidden`：已授权，但没有权限访问资源。
- `404 Not Found`：请求的资源不存在。
- `500 Internal Server Error`：服务器内部错误。

在实现 `IEnhanceResponseStatus` 接口时，可以根据实际业务需求，为这些不同的状态码提供相应的响应结构体和示例数据。

## 七、使用建议

1. **始终使用值接收者**：实现 `EnhanceResponseStatus()` 时不要使用指针接收者，避免扩展响应静默不生效。
2. **结构体复用**：对于类似的响应结构，可以定义公共的结构体进行复用，减少代码重复。
3. **错误码管理**：将错误码集中管理，例如使用 `map` 或常量来定义不同状态码对应的错误码，便于维护和扩展。
4. **示例数据的真实性**：提供的示例数据应尽量真实，反映实际业务场景，便于前端开发者理解和处理。
5. **文档同步更新**：当业务逻辑或错误码变更时，及时更新接口文档，保持文档与代码的一致性。

## 八、使用资源文件加载示例数据

在实际应用中，示例数据可能会比较大或复杂，直接在代码中编写会影响可读性。`GoFrame` 的 `goai` 组件支持从外部文件加载示例数据，可优先从 `gres` 资源管理器中读取，若未找到则回退到本地文件系统，文件格式支持 `json/xml/yaml/ini` 等 `gjson` 组件支持的格式。

### 1. 使用 `g.Meta` 标签指定示例文件

可以在响应结构体的 `g.Meta` 标签中使用 `resEg`（或完整名称 `responseExample`）属性指定示例文件路径：

```go
type MyResponse struct {
	g.Meta `status:"201" resEg:"testdata/examples/201.json"`
	// ...其他字段
}
```

其中 `testdata/examples/201.json` 是示例文件的路径，可以是相对路径或绝对路径。

### 2. 示例文件格式

示例文件内容支持 `JSON` 对象或 `JSON` 数组：

- **JSON 对象**：每个键将作为示例的名称，值作为示例的内容。

  ```json
  {
    "example1": {
      "code": 0,
      "message": "Success",
      "data": { "id": 1 }
    },
    "example2": {
      "code": 1,
      "message": "Failed",
      "data": null
    }
  }
  ```

- **JSON 数组**：数组中的每个元素将作为一个示例，示例名称会自动生成为 `example 1`、`example 2` 等。

  ```json
  [
    {
      "code": 0,
      "message": "Success",
      "data": { "id": 1 }
    },
    {
      "code": 1,
      "message": "Failed",
      "data": null
    }
  ]
  ```

### 3. 结合 `gres` 资源管理器打包

`goai` 会首先尝试从 `gres` 资源管理器中读取指定路径的文件，如果找不到再从本地文件系统读取。如果希望将示例文件一并打包进二进制程序，可以先使用 `gf pack` 命令将示例目录打包为 Go 源码文件（例如 `gf pack testdata/examples internal/packed/examples.go`），在 `main.go` 中匿名导入该包即可：

```go
package main

import (
	_ "your-module/internal/packed"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gres"
)

func main() {
	// 可选：打印已加载的资源列表用于调试排查
	gres.Dump()

	// 初始化服务器
	s := g.Server()
	// ...其他配置
	s.Run()
}
```

### 4. 完整示例

下面是一个使用外部示例文件为默认响应和扩展错误状态码加载示例数据的完整可运行示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/goai"
)

type CommonRes struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
	Data    any    `json:"data"`
}

type CreateUserReq struct {
	g.Meta `path:"/users" method:"post" summary:"创建用户"`
	Name   string `json:"name" v:"required" dc:"用户名"`
	Email  string `json:"email" v:"required|email" dc:"电子邮箱"`
}

type CreateUserRes struct {
	g.Meta `status:"201" resEg:"testdata/examples/user/create_success.json"`
	Id     int `json:"id" dc:"用户ID"`
}

// 仅包含 g.Meta 的错误响应结构体，既能从文件加载错误示例，又会保留 CommonResponse 外层结构
type CreateUserErr400Res struct {
	g.Meta `resEg:"testdata/examples/user/400.json"`
}

type CreateUserErr500Res struct {
	g.Meta `resEg:"testdata/examples/user/500.json"`
}

func (r CreateUserRes) EnhanceResponseStatus() map[goai.EnhancedStatusCode]goai.EnhancedStatusType {
	return map[goai.EnhancedStatusCode]goai.EnhancedStatusType{
		400: {
			Response: CreateUserErr400Res{},
		},
		500: {
			Response: CreateUserErr500Res{},
		},
	}
}

type Controller struct{}

func (c *Controller) CreateUser(ctx context.Context, req *CreateUserReq) (res *CreateUserRes, err error) {
	// 实际业务逻辑
	return &CreateUserRes{Id: 1}, nil
}

func main() {
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(new(Controller))
	})
	oai := s.GetOpenApi()
	oai.Config.CommonResponse = CommonRes{}
	oai.Config.CommonResponseDataField = `Data`
	s.SetOpenApiPath("/api.json")
	s.SetSwaggerPath("/swagger")
	s.SetPort(8199)
	s.Run()
}
```

其中三个示例文件的内容可以分别定义为：

`testdata/examples/user/create_success.json`：

```json
{
  "成功示例": {
    "code": 0,
    "message": "创建成功",
    "data": {
      "id": 1
    }
  }
}
```

`testdata/examples/user/400.json`：

```json
{
  "参数校验失败": {
    "code": 51,
    "message": "邮箱格式不正确",
    "data": null
  }
}
```

`testdata/examples/user/500.json`：

```json
{
  "服务内部异常": {
    "code": 50,
    "message": "服务器内部错误",
    "data": null
  }
}
```

这种方式使示例数据与业务代码分离，既保持代码整洁，也更容易维护和复用。

## 九、总结

`GoFrame` 的 `IEnhanceResponseStatus` 接口提供了一种灵活、强大的方式来扩展 `OpenAPIv3` 接口文档中的响应信息。通过实现该接口，开发者可以：

1. 为 `API` 提供多种响应状态的文档，使文档更符合 `RESTful API` 设计规范；
2. 灵活控制不同状态码是复用还是覆盖 `CommonResponse` 通用响应结构体；
3. 通过代码构造或外部资源文件加载示例数据，直观展示不同状态下的响应格式；
4. 保持接口文档与业务代码同步演进，提升前后端协作效率。
