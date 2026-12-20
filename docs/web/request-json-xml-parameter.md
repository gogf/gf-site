---
title: "请求输入-JSON/XML"
url: "https://goframe.org/docs/web/request-json-xml-parameter"
markdown_url: "https://goframe.org/docs/web/request-json-xml-parameter.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架对客户端 JSON 和 XML 请求体的原生解析、对象转换与数据校验能力，涵盖 v2.10.6 新增的 AutoDecodingBodyDisabled 严格解析配置、非法 JSON/XML 请求体报错机制、规范路由 body:\"*\" 与普通路由 JSON 数组绑定、开启 StrNumber 精度保护的 r.GetJson() 以及 ghttp.MiddlewareJsonBody 校验中间件。"
keywords: ["GoFrame", "GoFrame框架", "请求输入", "JSON", "XML", "AutoDecodingBodyDisabled", "Content-Type", "GetJson", "StrNumber", "MiddlewareJsonBody", "JSON数组", "body标签", "Parse", "CodeInvalidParameter", "数据验证", "ghttp"]
---

# 请求输入-JSON/XML

从 `GoFrame v1.11` 版本开始，`ghttp.Request` 对象提供了对客户端提交的 `JSON`/`XML` 数据格式的原生支持，为开发者提供了便捷的数据获取、对象绑定与数据校验能力。

## 示例1，简单示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writef("name: %v, pass: %v", r.Get("name"), r.Get("pass"))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，我们通过 `curl` 工具提交不同格式的数据进行测试：

1. `Query` 数据格式

```bash
$ curl "http://127.0.0.1:8199/?name=john&pass=123"
name: john, pass: 123
```

2. `Form` 表单提交

```bash
$ curl -d "name=john&pass=123" "http://127.0.0.1:8199/"
name: john, pass: 123
```

3. `JSON` 数据格式

```bash
$ curl -H "Content-Type: application/json" -d '{"name":"john","pass":"123"}' "http://127.0.0.1:8199/"
name: john, pass: 123

# 默认开启自动请求体嗅探时，未显式携带 Content-Type 也能解析
$ curl -d '{"name":"john","pass":"123"}' "http://127.0.0.1:8199/"
name: john, pass: 123
```

4. `XML` 数据格式

```bash
$ curl -H "Content-Type: application/xml" -d '<?xml version="1.0" encoding="UTF-8"?><doc><name>john</name><pass>123</pass></doc>' "http://127.0.0.1:8199/"
name: john, pass: 123

$ curl -d '<doc><name>john</name><pass>123</pass></doc>' "http://127.0.0.1:8199/"
name: john, pass: 123
```

## 示例2，对象转换及校验

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/util/gvalid"
)

type RegisterReq struct {
	Name  string `p:"username"  v:"required|length:6,30#请输入账号|账号长度为:{min}到:{max}位"`
	Pass  string `p:"password1" v:"required|length:6,30#请输入密码|密码长度不够"`
	Pass2 string `p:"password2" v:"required|length:6,30|same:password1#请确认密码|密码长度不够|两次密码不一致"`
}

type RegisterRes struct {
	Code  int    `json:"code"`
	Error string `json:"error"`
	Data  any    `json:"data"`
}

func main() {
	s := g.Server()
	s.BindHandler("/register", func(r *ghttp.Request) {
		var req *RegisterReq
		if err := r.Parse(&req); err != nil {
			// Validation error.
			if v, ok := err.(gvalid.Error); ok {
				r.Response.WriteJsonExit(RegisterRes{
					Code:  1,
					Error: v.FirstError().Error(),
				})
			}
			// Other error (e.g. invalid JSON/XML body).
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

执行后，我们通过 `curl` 工具提交数据来测试一下：

1. `JSON` 数据格式

```bash
$ curl -H "Content-Type: application/json" -d '{"username":"johngcn","password1":"123456","password2":"123456"}' "http://127.0.0.1:8199/register"
{"code":0,"error":"","data":{"Name":"johngcn","Pass":"123456","Pass2":"123456"}}

$ curl -H "Content-Type: application/json" -d '{"username":"johngcn","password1":"123456","password2":"1234567"}' "http://127.0.0.1:8199/register"
{"code":1,"error":"两次密码不一致","data":null}
```

2. `XML` 数据格式

```bash
$ curl -H "Content-Type: application/xml" -d '<?xml version="1.0" encoding="UTF-8"?><doc><username>johngcn</username><password1>123456</password1><password2>123456</password2></doc>' "http://127.0.0.1:8199/register"
{"code":0,"error":"","data":{"Name":"johngcn","Pass":"123456","Pass2":"123456"}}

$ curl -H "Content-Type: application/xml" -d '<?xml version="1.0" encoding="UTF-8"?><doc><username>johngcn</username><password1>123456</password1><password2>1234567</password2></doc>' "http://127.0.0.1:8199/register"
{"code":1,"error":"两次密码不一致","data":null}
```

## 自动解析开关：`AutoDecodingBodyDisabled`

在示例1中，即使 `curl -d '{...}'` 未携带 `Content-Type: application/json`，服务端依然能够解析 `JSON` 内容，这是因为 `ghttp.Server` 默认启用了宽松的自动请求体嗅探（`AutoDecodingBodyDisabled: false`）。

从 `v2.10.6` 版本开始，`ghttp.ServerConfig` 新增了 `AutoDecodingBodyDisabled` 配置项（对应配置键 `autoDecodingBodyDisabled`，默认为 `false`），用于控制是否关闭未声明 `Content-Type` 时的自动 `JSON`/`XML` 嗅探：

| `autoDecodingBodyDisabled` | 解析行为说明 |
| --- | --- |
| `false`（默认） | 开启自动嗅探：除了显式声明的 `JSON`/`XML` 请求头外，当请求体内容呈现 `JSON` 对象（`{...}`）、规范路由 `body:"*"` 的 `JSON` 数组（`[...]`）或 `XML`（`<?xml...` 或 `<...>`）特征时，即使未设置 `Content-Type`（或为其他非二进制类型）也会自动解码。 |
| `true` | 关闭自动嗅探：**仅当** `Content-Type` 显式声明为 `JSON`（`application/json` 或 `*+json`，如 `application/problem+json`、`application/vnd.api+json`）或 `XML`（`application/xml`、`text/xml` 或 `*+xml`，如 `application/atom+xml`）时，才将请求体按 `JSON`/`XML` 自动解析。 |

:::note
无论 `AutoDecodingBodyDisabled` 取何值，二进制媒体类型（`application/octet-stream`、`image/*`、`audio/*`、`video/*`）与 `multipart/*` 请求体都不会被当作参数自动解析。
:::

### 配置方式

1. 通过配置文件 `config.yaml`：

```yaml
server:
  address: ":8199"
  autoDecodingBodyDisabled: true
```

2. 通过代码配置 `ServerConfig` 或 `SetConfigWithMap`：

```go
s := g.Server()
_ = s.SetConfigWithMap(g.Map{
	"autoDecodingBodyDisabled": true,
})
```

## 非法 `JSON`/`XML` 请求体错误处理

当客户端在 `Content-Type` 中显式声明了请求体格式，但实际请求体格式非法时，框架会主动记录并向上返回 `gcode.CodeInvalidParameter` 错误，而不会静默忽略导致业务收到空结构体：

- **非法 `JSON` 请求体（自 `v2.10.3` 起）**：当 `Content-Type` 声明为 `application/json` 或 `*+json`（针对 `GET` 请求，仅在请求体以 `{` 或 `[` 开头时触发严格校验以兼容传统 `GET` 表单体）且请求体无法解析为合法 `JSON` 时，`parseBody` 会通过 `r.SetError` 设置带错误码 `gcode.CodeInvalidParameter` 的错误（`Parse JSON body failed`）。
- **非法 `XML` 请求体（自 `v2.10.6` 起）**：当 `Content-Type` 声明为 `application/xml`、`text/xml` 或 `*+xml` 且请求体无法解析为合法 `XML` 时，`parseBody` 会设置带错误码 `gcode.CodeInvalidParameter` 的错误（`Parse XML body failed`）。
- 在调用 `r.Parse`、`r.GetStruct`、`r.GetQueryStruct`、`r.GetFormStruct` 或使用 **规范路由** 时，框架都会检查 `r.GetError()` 并将上述解析错误直接返回给调用方。

例如，向示例2发送非法 `JSON` 请求体：

```bash
$ curl -H "Content-Type: application/json" -d '{"username": "johngcn"' "http://127.0.0.1:8199/register"
{"code":1,"error":"Parse JSON body failed: unexpected end of JSON input","data":null}
```

:::tip
如果请求未在 `Content-Type` 中显式声明 `JSON`/`XML` 且开启了默认自动嗅探（`autoDecodingBodyDisabled: false`），形似 `{...}` 或 `<...>` 但格式非法的请求体不会设置解析错误，而是自动回退为普通的键值参数解析。
:::

## `JSON` 数组请求体绑定

当接口需要直接接收顶层为 `JSON` 数组（例如 `[{"id":1,"name":"john"},{"id":2,"name":"smith"}]`）的请求体时，框架提供以下两种方式：

### 方式1，规范路由中使用 `body:"*"` 标签（`v2.10.4` 新增）

在规范路由的请求结构体中，可以通过为切片字段标注 `body:"*"` 标签来接收整个 `JSON` 数组请求体，同时结构体中的其他字段仍可正常接收路由路径参数、`Query` 参数或 `Header` 参数：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserItem struct {
	Id   int    `json:"id"   v:"required"`
	Name string `json:"name" v:"required"`
}

type BatchCreateReq struct {
	g.Meta  `path:"/groups/{groupId}/users" method:"post" mime:"application/json"`
	GroupId int        `json:"groupId"`
	Users   []UserItem `json:"users" body:"*"`
}

type BatchCreateRes struct {
	GroupId int        `json:"groupId"`
	Count   int        `json:"count"`
	Users   []UserItem `json:"users"`
}

type Controller struct{}

func (Controller) BatchCreate(ctx context.Context, req *BatchCreateReq) (res *BatchCreateRes, err error) {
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
		group.Bind(&Controller{})
	})
	s.SetPort(8199)
	s.Run()
}
```

测试请求：

```bash
$ curl -X POST -H "Content-Type: application/json" \
  -d '[{"id":1,"name":"john"},{"id":2,"name":"smith"}]' \
  "http://127.0.0.1:8199/groups/10/users"
{"code":0,"message":"","data":{"groupId":10,"count":2,"users":[{"id":1,"name":"john"},{"id":2,"name":"smith"}]}}
```

使用 `body:"*"` 标签时有以下约束（在路由注册阶段即会校验）：
1. 每个请求结构体中 **最多只能有一个** 字段标注 `body:"*"`。
2. 标签值必须为 `*`，且不能与 `in:"..."` 标签同时出现在同一字段上。
3. 目标字段类型必须为切片（或切片指针，如 `[]UserItem`、`*[]int`），不能是定长数组、结构体、`map`、接口或文件上传类型（`*ghttp.UploadFile` / `ghttp.UploadFiles`）。
4. 若客户端向该接口提交的不是 `JSON` 数组（例如提交了 `JSON` 对象、普通表单或 `multipart/form-data`），框架将返回 `gcode.CodeInvalidParameter` 错误。

### 方式2，普通路由中使用 `r.Parse(&slice)`

在普通路由处理器中，`r.Parse` 直接支持传入 `*[]struct` 或 `*[]*struct`，底层会通过 `gjson.LoadContent(r.GetBody())` 解析数组并对切片中的每个元素逐一执行结构体标签校验：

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
		var users []*UserItem
		if err := r.Parse(&users); err != nil {
			r.Response.WriteJsonExit(g.Map{"code": 1, "error": err.Error()})
		}
		r.Response.WriteJsonExit(g.Map{"code": 0, "data": users})
	})
	s.SetPort(8199)
	s.Run()
}
```

## 使用 `r.GetJson()` 直接解析与大整数精度保护

如果希望以动态树结构灵活读取 `JSON` 请求体（例如字段不固定、需要按路径表达式取值或访问嵌套字段），可以直接调用 `r.GetJson()`：

```go
func (r *Request) GetJson() (*gjson.Json, error)
```

`r.GetJson()` 直接从原始请求体 `r.GetBody()` 解析并返回 `*gjson.Json` 对象，且内部默认开启了 `gjson.Options{Type: gjson.ContentTypeJSON, StrNumber: true}`。得益于 `StrNumber: true`（底层启用 `json.Number`），**64 位大整数（如雪花 ID）不会因为转为 `float64` 而丢失精度**。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/order", func(r *ghttp.Request) {
		j, err := r.GetJson()
		if err != nil {
			r.Response.WriteJsonExit(g.Map{"code": 1, "error": err.Error()})
		}
		// StrNumber 保护下，超过 2^53-1 的 64 位整数依然保持精确值
		orderId := j.Get("order.id").Int64()
		buyer := j.Get("order.buyer").String()
		r.Response.WriteJson(g.Map{
			"orderId": orderId,
			"buyer":   buyer,
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

关于 `*gjson.Json` 的层级路径取值、类型转换与操作方法，详见 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson)。

:::tip
`r.GetBody()` 和 `r.GetBodyString()` 会缓存并启用请求体重复读取（`MakeBodyRepeatableRead(true)`），因此在同一个请求中多次调用 `r.GetBody()`、`r.GetJson()` 或 `r.Parse()` 不会导致 `Body` 被读空。
:::

## `ghttp.MiddlewareJsonBody` 请求体格式校验中间件

如果一组接口严格要求所有携带请求体的请求都必须是合法 `JSON` 格式（不依赖客户端是否设置了 `Content-Type: application/json`），可以直接挂载内置中间件 `ghttp.MiddlewareJsonBody`：

```go
func MiddlewareJsonBody(r *Request)
```

该中间件会读取 `r.GetBody()`，当请求体非空（`len(requestBody) > 0`）且不是合法 `JSON` 时，立即通过 `r.SetError(ghttp.ErrNeedJsonBody)` 设置错误（错误码 `gcode.CodeInvalidRequest`，错误消息为 `"the request body content should be JSON format"`）并中止后续业务处理器执行；对于空请求体（如不带 Body 的 `GET` 请求），中间件会直接放行。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/api", func(group *ghttp.RouterGroup) {
		group.Middleware(
			ghttp.MiddlewareHandlerResponse,
			ghttp.MiddlewareJsonBody,
		)
		group.POST("/echo", func(r *ghttp.Request) {
			r.Response.WriteJson(r.GetMap())
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

使用 `curl` 测试提交非 `JSON` 内容：

```bash
$ curl -X POST -d "not-a-json" "http://127.0.0.1:8199/api/echo"
{"code":66,"message":"the request body content should be JSON format","data":null}
```
