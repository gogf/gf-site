---
title: "请求输入-对象处理"
url: "https://goframe.org/docs/web/request-struct-converting"
markdown_url: "https://goframe.org/docs/web/request-struct-converting.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-18"
description: "本文详细介绍在 GoFrame 框架中将 HTTP 请求参数绑定到结构体与结构体切片的完整方式，涵盖默认与自定义参数映射规则、规范路由中的 in 参数来源标签（header/cookie/path/query）与冲突检查机制、v2.10.4 新增的 body:\"*\" 整包 JSON 数组请求体绑定能力与校验约束，以及 Request.Parse、ParseQuery 和 ParseForm 的单结构体与切片转换校验完整示例。"
keywords: ["GoFrame", "GoFrame框架", "对象转换", "参数映射", "struct转换", "自定义映射", "in标签", "Header参数", "Cookie参数", "JSON数组请求体", "body标签", "Parse", "ParseQuery", "ParseForm", "结构体切片", "规范路由", "数据校验"]
---

# 请求输入-对象处理

## 对象转换

对象转换在请求处理中非常常见。我们推荐将输入和输出定义为 `struct` 结构体对象，以便于结构化的参数输入输出维护。`GoFrame` 框架支持非常便捷的对象转换，支持将客户端提交的 `Router` 路由参数、`Query` 参数、表单参数、`Header`/`Cookie` 参数、`JSON`/`XML` 内容参数等绑定到指定的 `struct` 结构体或结构体切片，并支持提交参数与 `struct` 属性的映射关系维护。

对象转换主要通过规范路由自动绑定，或在普通路由中调用 `Request` 对象的 `Parse` / `ParseQuery` / `ParseForm` 以及 `Get*Struct` 系列方法实现，具体方法定义请参考 API 文档：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Request](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Request)。

## 参数映射

### 默认规则

客户端提交的参数如果需要映射到服务端定义的 `struct` 属性上，可以采用默认的映射关系，这一点非常方便。默认的转换规则如下：

1. `struct` 中需要匹配的属性必须为 **`公开属性`**（首字母大写）。
2. 参数名称会自动按照 **`不区分大小写`** 且 **忽略 `-`/`_`/空格 符号** 的形式与 `struct` 属性进行匹配。
3. 如果匹配成功，那么将键值赋值给属性；如果无法匹配，那么忽略该键值。

以下是几个匹配的示例：

```text
map键名    struct属性     是否匹配
name       Name           match
Email      Email          match
nickname   NickName       match
NICKNAME   NickName       match
Nick-Name  NickName       match
nick_name  NickName       match
nick name  NickName       match
NickName   Nick_Name      match
Nick-name  Nick_Name      match
nick_name  Nick_Name      match
nick name  Nick_Name      match
```

由于底层对象转换实现使用的是 `gconv` 模块，默认标签优先级遵循 `gtag.StructTagPriority`（`gconv` > `param` > `c` > `p` > `json`），更详细的规则可以参考 [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct) 章节。

### 自定义规则

请在对象属性与参数名字差异较大的业务场景下使用自定义映射规则，否则请使用默认的参数映射规则。因为大量的自定义规则标签会增加代码的维护成本。

自定义的参数映射规则可以通过为 `struct` 属性绑定 `tag` 实现，常用的参数名 `tag` 为 `p` / `param`（推荐简写 `p`），也可直接使用 `json` 或 `c` / `gconv` 标签。例如：

```go
type User struct {
	Id    int
	Name  string
	Pass1 string `p:"password1"`
	Pass2 string `p:"password2"`
}
```

其中我们使用了 `p` 标签来指定该属性绑定的参数名称：`password1` 参数将会映射到 `Pass1` 属性，`password2` 将会映射到 `Pass2` 属性上。其他属性采用默认的转换规则即可，无需设置 `tag`。

### 参数来源标签 `in`

在**规范路由**的请求结构体中，可以通过 `in` 标签（`gtag.In`）显式声明参数的来源位置。`GoFrame` 支持以下四种 `in` 标签值（对应 `goai` 中的 `ParameterIn*` 常量）：

| 标签值 | 说明 |
| --- | --- |
| `in:"header"` | 从 `HTTP` 请求头（`Header`）中自动提取同名参数并绑定到字段（会覆盖普通请求参数中的同名值），同时在 `OpenAPIv3` 文档中声明为 `Header` 参数。 |
| `in:"cookie"` | 从 `HTTP` 请求的 `Cookie` 中自动提取同名参数并绑定到字段（会覆盖普通请求参数中的同名值），同时在 `OpenAPIv3` 文档中声明为 `Cookie` 参数。 |
| `in:"path"` | 标记参数来源于路由路径参数（运行时已随路由参数自动解析），主要用于接口规范声明与 `OpenAPIv3` 文档生成。 |
| `in:"query"` | 标记参数来源于 `URL Query String`（运行时已随 `Query` 参数自动解析），主要用于接口规范声明与 `OpenAPIv3` 文档生成。 |

:::note
- `in:"header"` 与 `in:"cookie"` 的自动提取依赖规范路由在注册期对请求结构体字段的预扫描，匹配键名时按标签优先级（如 `p`、`json`）及字段名以不区分大小写、忽略 `-`/`_`/空格 的方式查找请求头或 `Cookie`。
- **冲突检查机制**：同一个请求结构体字段不允许重复声明相互冲突的 `in` 标签（例如同时编写 `` `in:"query" in:"header"` ``）。框架在**路由注册阶段**会通过 `checkDuplicatedInTag` 自动检测并直接报错，避免运行时参数解析与 `OpenAPI` 文档生成产生歧义。
:::

使用示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserInfoReq struct {
	g.Meta    `path:"/user/{id}" method:"get"`
	Id        int    `in:"path"   json:"id"`
	Verbose   bool   `in:"query"  json:"verbose"`
	AuthToken string `in:"header" p:"X-Auth-Token" json:"authToken"`
	SessionId string `in:"cookie" p:"sid"          json:"sessionId"`
}

type UserInfoRes struct {
	Id        int    `json:"id"`
	Verbose   bool   `json:"verbose"`
	AuthToken string `json:"authToken"`
	SessionId string `json:"sessionId"`
}

type UserController struct{}

func (c *UserController) Info(ctx context.Context, req *UserInfoReq) (res *UserInfoRes, err error) {
	return &UserInfoRes{
		Id:        req.Id,
		Verbose:   req.Verbose,
		AuthToken: req.AuthToken,
		SessionId: req.SessionId,
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(UserController))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后通过 `curl` 测试：

```bash
$ curl -H "X-Auth-Token: token-abc" -H "Cookie: sid=session-123" "http://127.0.0.1:8199/user/100?verbose=true"
{"code":0,"message":"OK","data":{"id":100,"verbose":true,"authToken":"token-abc","sessionId":"session-123"}}
```

## 接收 `JSON` 数组请求体（`body:"*"`）

:::tip
该特性从 `GoFrame v2.10.4` 版本开始支持。注意标记整包请求体使用的是 `body:"*"` 标签（`gtag.Body` / `gtag.BodyValueAll`），而非 `in:"body"`。
:::

在规范路由中，普通请求结构体默认将 `JSON` 对象请求体的各个字段映射到结构体属性。但当客户端直接提交**顶层 `JSON` 数组**请求体（例如 `[{"id":1,"name":"john"},{"id":2,"name":"smith"}]`）时，可以在请求结构体中为对应的**切片字段**添加 `body:"*"` 标签来接收整个 `JSON` 数组请求体，同时结构体中的其他字段仍可正常接收路径参数、`Query` 参数、`Header`/`Cookie` 或默认值。

### 使用示例

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type BatchUserItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

type BatchCreateReq struct {
	g.Meta  `path:"/groups/{groupId}/users" method:"post" mime:"application/json"`
	GroupId int             `in:"path" json:"groupId" v:"required"`
	Users   []BatchUserItem `json:"users" body:"*" v:"required"`
}

type BatchCreateRes struct {
	GroupId int             `json:"groupId"`
	Count   int             `json:"count"`
	Users   []BatchUserItem `json:"users"`
}

type GroupController struct{}

func (c *GroupController) BatchCreate(ctx context.Context, req *BatchCreateReq) (res *BatchCreateRes, err error) {
	return &BatchCreateRes{
		GroupId: req.GroupId,
		Count:   len(req.Users),
		Users:   req.Users,
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(GroupController))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后通过 `curl` 提交顶层 `JSON` 数组请求体进行测试：

```bash
$ curl -X POST -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"john"},{"id":2,"name":"smith"}]' \
  "http://127.0.0.1:8199/groups/7/users"
{"code":0,"message":"OK","data":{"groupId":7,"count":2,"users":[{"id":1,"name":"john"},{"id":2,"name":"smith"}]}}
```

### 使用约束与行为说明

框架会在**路由注册期**（`checkAndCreateReqBodyField`）及**请求解析期**对 `body:"*"` 执行严格检查，具体规则如下：

1. **标签值固定为 `*`**：目前 `body` 标签仅允许取值为 `"*"`（`gtag.BodyValueAll`），填写其他值会在路由注册期直接报错。
2. **单个请求结构体至多一个 `body:"*"` 字段**：同一个请求结构体中只能有一个字段标记 `body:"*"`，重复标记会在路由注册期报错。
3. **禁止与 `in` 标签共存**：同一字段不可同时声明 `body:"*"` 与 `in:"..."`，否则在路由注册期报错。
4. **字段类型必须为非文件切片（或切片指针）**：支持 `[]T`、`[]*T`、`*[]T` 等切片类型；不支持普通结构体、`map`、定长数组（可用切片加长度校验规则替代），也不支持上传文件类型（如 `*ghttp.UploadFile`、`ghttp.UploadFiles`、`[]*ghttp.UploadFile`，文件上传应通过 `multipart/form-data` 由普通字段接收）。
5. **不受同名普通参数污染**：标记了 `body:"*"` 的字段只从请求体绑定数据，不会受到同名的 `Query` 或路由参数（包括大小写与符号变体）的覆盖或污染。
6. **空请求体与非数组请求体行为**：
   - 请求体为空数组 `[]` 时，字段绑定为非 `nil` 的空切片；
   - 无请求体时，字段保持零值 `nil`；
   - 若请求体为 `JSON` 对象、普通表单参数或 `multipart/form-data`，服务端会直接返回参数错误（`gcode.CodeInvalidParameter`），不会静默忽略。
7. **`OpenAPIv3` 文档支持**：框架的 `goai` 模块原生识别 `body:"*"`，会自动将该切片类型生成为顶层数组形式的 `RequestBody` Schema。

## `Parse` 转换

在非规范路由场景下，可以使用 `Request` 对象的 `Parse` 系列方法实现 `struct`（或结构体切片）的转换。该系列方法会自动完成参数绑定与数据校验；如果目标结构体中没有定义校验 `tag`，则不会执行校验逻辑。

:::warning
从 `GoFrame v2` 版本开始，我们推荐使用规范路由方式来定义接口，由框架自动完成输入输出结构体的解析、校验与 `OpenAPI` 文档生成，具体请参考：[路由注册-规范路由](https://goframe.org/docs/web/router-registering-strict-router)。
:::

### 常用解析方法

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `Parse` | `Parse(pointer any) error` | 解析所有来源的请求参数（`Router` / `Query` / `Body` / `Form` / `Custom`）并转换绑定到目标结构体或结构体切片，同时自动执行数据校验。 |
| `ParseQuery` | `ParseQuery(pointer any) error` | 仅解析 `Query` 参数（`GET` 请求下也会解析 `Body`）并转换绑定到目标对象，同时自动执行数据校验。 |
| `ParseForm` | `ParseForm(pointer any) error` | 仅解析表单参数或请求体内容并转换绑定到目标对象，同时自动执行数据校验。 |

`pointer` 参数支持以下 4 种指针类型：

- **单结构体**：`*struct` 或 `**struct`（例如 `var req *RegisterReq; r.Parse(&req)`），支持 `Query`、表单、`JSON`/`XML` 对象请求体等。
- **结构体切片**：`*[]struct` 或 `*[]*struct`（例如 `var list []*UserItem; r.Parse(&list)`），底层通过 `gjson.LoadContent(r.GetBody())` 自动解析顶层 `JSON` 数组请求体，并对切片中的**每个元素**依次执行 `v` 标签校验（默认启用 `Bail()`，遇到首个校验错误即返回）。

:::tip
如果仅需进行对象转换而不需要自动触发数据校验，可以使用对应的 `GetStruct`（`GetRequestStruct` 的别名）、`GetQueryStruct`、`GetFormStruct` 方法。
:::

### 单结构体转换示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type RegisterReq struct {
	Name  string
	Pass  string `p:"password1"`
	Pass2 string `p:"password2"`
}

type RegisterRes struct {
	Code  int         `json:"code"`
	Error string      `json:"error"`
	Data  interface{} `json:"data"`
}

func main() {
	s := g.Server()
	s.BindHandler("/register", func(r *ghttp.Request) {
		var req *RegisterReq
		if err := r.Parse(&req); err != nil {
			r.Response.WriteJsonExit(RegisterRes{
				Code:  1,
				Error: err.Error(),
			})
		}
		// ...
		r.Response.WriteJsonExit(RegisterRes{
			Data: req,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

在该示例中，我们定义了两个结构体：`RegisterReq` 用于参数接收，`RegisterRes` 用于数据返回。

其中，我们使用 `r.Parse(&req)` 将客户端提交的参数转换为 `RegisterReq` 对象，当转换成功时 `req` 变量将会被初始化赋值（默认情况下为 `nil`），否则该方法返回 `err` 并且 `req` 变量为 `nil`。返回数据结构通过 `RegisterRes` 定义，并且返回格式为 `JSON`，通过 `r.Response.WriteJsonExit` 实现，该方法将 `RegisterRes` 根据其内部定义的 `json` 标签转换为 `JSON` 格式并退出当前服务方法，不再执行该服务方法的后续逻辑。

为了演示测试效果，这里在正常的返回结果 `Data` 属性中将 `RegisterReq` 对象返回，由于该对象没有绑定 `json` 标签，因此返回的 `JSON` 字段将会为其属性名称。

执行后，我们通过 `curl` 工具来测试一下：

```bash
$ curl "http://127.0.0.1:8199/register?name=john&password1=123&password2=456"
{"code":0,"error":"","data":{"Name":"john","Pass":"123","Pass2":"456"}}

$ curl -d "name=john&password1=123&password2=456" -X POST "http://127.0.0.1:8199/register"
{"code":0,"error":"","data":{"Name":"john","Pass":"123","Pass2":"456"}}
```

我们使用了 `GET` 和 `POST` 两种提交方式来做测试，可以看到服务端都能完美地获取到提交参数并完成对象转换。

### 结构体切片转换示例

在传统回调路由中，也可以直接向 `r.Parse` 传入结构体切片指针 `*[]struct` 或 `*[]*struct`，自动解析 `JSON` 数组请求体并对每个元素执行校验：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

func main() {
	s := g.Server()
	s.BindHandler("/users/batch", func(r *ghttp.Request) {
		var list []*UserItem
		if err := r.Parse(&list); err != nil {
			r.Response.WriteJsonExit(g.Map{
				"code":  1,
				"error": err.Error(),
			})
		}
		r.Response.WriteJsonExit(g.Map{
			"code": 0,
			"data": list,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后通过 `curl` 工具测试：

```bash
$ curl -X POST -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"john"},{"id":2,"name":"smith"}]' \
  "http://127.0.0.1:8199/users/batch"
{"code":0,"data":[{"id":1,"name":"john"},{"id":2,"name":"smith"}]}

$ curl -X POST -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"john"},{"id":2}]' \
  "http://127.0.0.1:8199/users/batch"
{"code":1,"error":"The Name field is required"}
```
