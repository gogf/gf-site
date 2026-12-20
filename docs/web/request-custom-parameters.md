---
title: "请求输入-自定义参数"
url: "https://goframe.org/docs/web/request-custom-parameters"
markdown_url: "https://goframe.org/docs/web/request-custom-parameters.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍了 GoFrame 框架中 ghttp.Request 的自定义参数设置与获取机制，包括 SetParam、SetParamMap、GetParam 方法的准确签名与返回值类型，以及面向特定参数源的 SetQuery 和 SetForm 方法。通过完整代码示例展示如何在中间件中覆盖客户端参数、批量注入参数及在请求流程中共享变量。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "Request", "自定义参数", "请求变量", "参数覆盖", "变量共享", "中间件", "SetParam", "SetParamMap", "GetParam", "SetQuery", "SetForm", "参数优先级", "请求处理"]
---

# 请求输入-自定义参数

## 基本介绍

开发者可以在当前请求中设置自定义参数，自定义参数在统一参数获取（如 `Get`、`GetRequest`、`GetMap`、`Parse` 等）中具有 **最高优先级**（`Router < Query < Body < Form < Custom`），可以覆盖客户端提交的同名参数，生命周期仅限于当前请求流程。

:::tip
自定义参数可用于在请求流程中共享变量，但需要注意的是：通过 `SetParam` / `SetParamMap` 设置的变量会成为请求参数的一部分，对后续参数读取、对象绑定与数据校验均可见。如果仅希望在请求上下文中传递内部状态而不影响业务请求参数，推荐使用 [请求输入-Context](https://goframe.org/docs/web/request-context) 提供的 `SetCtxVar` / `GetCtxVar`。
:::

## 方法列表

### 自定义参数方法

```go
func (r *Request) SetParam(key string, value any)
func (r *Request) SetParamMap(data map[string]any)
func (r *Request) GetParam(key string, def ...any) *gvar.Var
```

### 特定参数源设置方法

除了全局最高优先级的自定义参数外，`Request` 还提供了直接向 `Query` 或 `Form` 参数源写入值的方法，适用于仅需覆写特定来源参数的场景：

```go
func (r *Request) SetQuery(key string, value any)
func (r *Request) SetForm(key string, value any)
```

### 方法说明

| 方法 | 说明 |
| --- | --- |
| `SetParam(key, value)` | 设置单个自定义参数（存储于 `Custom` 参数源），优先级最高，会覆盖 `Router`/`Query`/`Body`/`Form` 中的同名参数。 |
| `SetParamMap(data)` | 通过 `map[string]any` 批量设置多个自定义参数，语义等同于依次调用 `SetParam`。 |
| `GetParam(key, def...)` | 仅从自定义参数中获取指定 `key`，返回 `*gvar.Var` 泛型变量；若 `key` 不存在，传入 `def` 时返回 `gvar.New(def[0])`，否则返回 `nil`。 |
| `SetQuery(key, value)` | 先解析当前 `Query` 参数，再设置或覆盖指定 `key` 的 `Query` 值。会同时影响 `GetQuery*`/`ParseQuery`/`GetQueryStruct` 与 `Get`/`Parse`，并覆盖原始查询字符串中该键的同名重复值。 |
| `SetForm(key, value)` | 先解析当前 `Form` 参数，再设置或覆盖指定 `key` 的 `Form` 值。会同时影响 `GetForm*`/`ParseForm`/`GetFormStruct` 与 `Get`/`Parse`。 |

通过 `SetParam` / `SetParamMap` 设置的自定义参数，既可以通过 `GetParam` 单独读取，也可以通过通用请求参数获取方法读取，例如 `Get`、`GetRequest`、`GetMap`、`GetRequestMap`、`GetStruct`、`Parse` 以及规范路由请求对象绑定等。

## 使用示例

### 示例1，`SetParam` 与 `GetParam`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

// 前置中间件1
func MiddlewareBefore1(r *ghttp.Request) {
	r.SetParam("name", "GoFrame")
	r.Response.Writeln("set name")
	r.Middleware.Next()
}

// 前置中间件2
func MiddlewareBefore2(r *ghttp.Request) {
	r.SetParam("site", "https://goframe.org")
	r.Response.Writeln("set site")
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareBefore1, MiddlewareBefore2)
		group.ALL("/", func(r *ghttp.Request) {
			r.Response.Writefln(
				"%s: %s (via Get: %s)",
				r.GetParam("name").String(),
				r.GetParam("site").String(),
				r.Get("name").String(),
			)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问 `http://127.0.0.1:8199/?name=client`，即使客户端传入了 `name=client`，页面输出内容依然为：

```text
set name
set site
GoFrame: https://goframe.org (via Get: GoFrame)
```

### 示例2，`SetParamMap` 批量设置

当中间件需要一次性注入多个自定义参数（例如从认证令牌中解析出用户身份信息并参与后续参数绑定）时，可以使用 `SetParamMap`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserReq struct {
	UserId   int64  `json:"userId"`
	UserName string `json:"userName"`
	Action   string `json:"action"`
}

func MiddlewareAuth(r *ghttp.Request) {
	r.SetParamMap(g.Map{
		"userId":   1001,
		"userName": "john",
	})
	r.Middleware.Next()
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(MiddlewareAuth)
		group.ALL("/action", func(r *ghttp.Request) {
			var req *UserReq
			if err := r.Parse(&req); err != nil {
				r.Response.WriteExit(err.Error())
			}
			r.Response.WriteJson(req)
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，使用 `curl` 测试：

```bash
$ curl "http://127.0.0.1:8199/action?action=create&userId=999"
{"userId":1001,"userName":"john","action":"create"}
```

可以看到，即便客户端伪造了 `userId=999`，由于自定义参数优先级最高，最终绑定到 `req.UserId` 的仍是中间件通过 `SetParamMap` 设置的 `1001`。

### 示例3，`SetQuery` 与 `SetForm`

如果只想修改或补充 `Query` 或 `Form` 参数源（例如在中间件中规范化查询条件或解密表单字段），可以使用 `SetQuery` 和 `SetForm`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(func(r *ghttp.Request) {
			// 覆盖或补充 Query 参数
			r.SetQuery("page", 1)
			// 覆盖或补充 Form 参数
			r.SetForm("role", "member")
			r.Middleware.Next()
		})
		group.ALL("/test", func(r *ghttp.Request) {
			r.Response.WriteJson(g.Map{
				"queryPage": r.GetQuery("page").Int(),
				"formRole":  r.GetForm("role").String(),
				"all":       r.GetMap(),
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，通过 `curl` 测试：

```bash
$ curl -X POST -d "role=guest&name=john" "http://127.0.0.1:8199/test?page=5"
{"all":{"name":"john","page":1,"role":"member"},"formRole":"member","queryPage":1}
```

:::note
`SetQuery` 与 `SetForm` 遵循原有参数源优先级规则（`Router < Query < Body < Form < Custom`）。因此如果同一键同时通过 `SetQuery` 和 `SetForm` 设置，调用 `GetQuery` 会得到 `SetQuery` 的值，而调用 `GetForm` 或 `Get` 会得到 `SetForm` 的值。
:::
