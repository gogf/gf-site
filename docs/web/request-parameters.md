---
title: "请求输入-参数处理"
url: "https://goframe.org/docs/web/request-parameters"
markdown_url: "https://goframe.org/docs/web/request-parameters.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-21"
description: "详细介绍 GoFrame 框架中 ghttp.Request 的复杂参数解析规则与常用参数处理特性，包括同名参数与 v2.10.4 结构体切片字段自动绑定、数组与多级 Map 参数、v2.10.5 过滤 GetQueryMap 保留 GET Body 参数值、v2.9.1 起支持默认值的 GetHeader、v2.10.4 导出的规范化 ghttp.Header* 常量、v2.10.7 废弃 HeaderXUrlPath 改用 RequestWithServePath 进行进程内路由重分发，以及规范路由 in:\"header\" / in:\"cookie\" 标签绑定。"
keywords: ["GoFrame", "GoFrame框架", "复杂参数", "请求输入", "Query参数", "Form参数", "同名参数", "切片绑定", "数组参数", "Map参数", "GetQueryMap", "Header参数", "GetHeader", "Header常量", "RequestWithServePath", "in标签", "Cookie绑定", "ghttp"]
---

# 请求输入-参数处理

:::tip
本章节的复杂参数主要针对传统的 `Query` 或 `Form` 参数传递。由于这两种方式在表达复杂嵌套结构时维护成本较高，遇到复杂数据结构传递场景时建议优先使用 `JSON` 数据编码。
:::

## 复杂参数

`ghttp.Request` 对象支持智能的参数类型解析（不区分请求提交方式及请求提交类型），以下为提交参数示例以及服务端对应解析的变量类型：

| Parameter | Variable |
| --- | --- |
| `k=m&k=n` | `map[k:n]`（结构体切片字段绑定时自动合并为 `[m n]`） |
| `k1=m&k2=n` | `map[k1:m k2:n]` |
| `k[]=m&k[]=n` | `map[k:[m n]]` |
| `k[a][]=m&k[a][]=n` | `map[k:map[a:[m n]]]` |
| `k[a]=m&k[b]=n` | `map[k:map[a:m b:n]]` |
| `k[a][a]=m&k[a][b]=n` | `map[k:map[a:map[a:m b:n]]]` |
| `k=m&k[a]=n` | `error` |

## 同名参数

### 常规获取（后值覆盖前值）

同名参数提交格式形如 `k=v1&k=v2`。通过 `r.Get`、`r.GetQuery`、`r.GetMap` 等常规方法读取时，后续的变量值将会覆盖前面的变量值：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write(r.Get("name"))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问 `http://127.0.0.1:8199/?name=john&name=smith`，将会得到返回值 `smith`。

:::warning
框架的 `HTTP Server` 在常规键值解析上参考了 `PHP` 风格，与 `Go` 标准库 `net/http`（将同名参数始终保存为 `[]string`）有所差异。
:::

### 结构体切片字段自动绑定（`v2.10.4` 新增）

从 `v2.10.4` 版本开始，通过 `r.Parse`、`r.ParseQuery`、`r.GetStruct`、`r.GetQueryStruct` 或 **规范路由** 将参数绑定到结构体时，如果目标结构体字段是 **切片类型**（`[]byte` 除外，`[]byte` 与 `string` 一样整体接收单个值），框架会自动收集重复出现的普通 `Query` 参数（如 `?names=john&names=smith&ids=1&ids=2`）并完整绑定到该切片字段，不再强制要求客户端使用 `names[]=john&names[]=smith` 格式；而标量字段（如 `Name string`）及 `r.Get("names")` 仍保持取最后一个值的行为以保证向后兼容。

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type FilterReq struct {
	g.Meta `path:"/filter" method:"get"`
	Names  []string `json:"names"`
	Ids    []int    `json:"ids"`
	Name   string   `json:"name"`
}

type FilterRes struct {
	Names   []string `json:"names"`
	Ids     []int    `json:"ids"`
	Name    string   `json:"name"`
	LastVal string   `json:"lastVal"`
}

type Controller struct{}

func (Controller) Filter(ctx context.Context, req *FilterReq) (res *FilterRes, err error) {
	r := g.RequestFromCtx(ctx)
	return &FilterRes{
		Names:   req.Names,
		Ids:     req.Ids,
		Name:    req.Name,
		LastVal: r.Get("names").String(),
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

执行后，使用 `curl` 测试：

```bash
$ curl "http://127.0.0.1:8199/filter?names=john&names=smith&ids=1&ids=2&name=first&name=second"
{"code":0,"message":"","data":{"names":["john","smith"],"ids":[1,2],"name":"second","lastVal":"smith"}}
```

:::note
重复 `Query` 参数合并遵循框架既有参数优先级规则：
- 若通过 `r.SetQuery(key, value)` 覆写了该键，则以自定义 `Query` 值为准；
- 在 `Parse` / `GetStruct` / 规范路由中，若更高优先级的参数源（`Form`、`Body`、`SetParam` 自定义参数或上传文件）中存在同名键，则优先使用高优先级来源，不会被重复 `Query` 参数覆盖。
:::

## 数组参数

数组参数除了上述 `v2.10.4+` 结构体切片字段自动绑定外，也支持使用空的中括号 `[]` 显式提交，格式形如 `k[]=v1&k[]=v2`，这样即使通过 `r.Get("array")` 也能直接得到数组：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write(r.Get("array"))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问 `http://127.0.0.1:8199/?array[]=john&array[]=smith`，将会得到返回值 `["john","smith"]`。

:::warning
如果传递的参数带有中括号以及 **索引号**，那么该参数按照前面介绍的复杂参数转换规则将会被转换为 `map`。例如 `array[0]=john&array[1]=smith`，将会被转换为 `map{"0":"john","1":"smith"}`。
:::

## `Map` 参数

`Map` 参数提交格式形如 `k[a]=m&k[b]=n`，并且支持多级 `Map`，例如 `k[a][a]=m&k[a][b]=n`：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Write(r.Get("map"))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，访问 `http://127.0.0.1:8199/?map[id]=1&map[name]=john`，将会得到返回值 `{"id":"1","name":"john"}`。

访问多级 `Map` 地址：

`http://127.0.0.1:8199/?map[user1][id]=1&map[user1][name]=john&map[user2][id]=2&map[user2][name]=smith`

将会得到返回值 `{"user1":{"id":"1","name":"john"},"user2":{"id":"2","name":"smith"}}`。

## `GetQueryMap` 过滤与 `GET Body` 参数保留

`GetQueryMap`（以及衍生方法 `GetQueryMapStrStr`、`GetQueryMapStrVar`）支持传入可选的过滤与默认值 `kvMap`，用于仅提取指定键并在客户端未传值时填充默认值：

```go
func (r *Request) GetQueryMap(kvMap ...map[string]any) map[string]any
func (r *Request) GetQueryMapStrStr(kvMap ...map[string]any) map[string]string
func (r *Request) GetQueryMapStrVar(kvMap ...map[string]any) map[string]*gvar.Var
```

在 `HTTP GET` 请求下，`GetQuery*` 系列方法会按 `Query > Body` 的优先级同时读取 `URL Query` 与 `Body` 参数（非 `GET` 请求仅读取 `Query` 参数，不解析 `Body`）。

自 `v2.10.5` 起，当调用带过滤 `kvMap` 的 `GetQueryMap`（如 `r.GetQueryMap(g.Map{"name": "default", "limit": 10})`）且请求同时包含其他无关的 `URL Query` 参数和 `GET Body` 参数时，**已在 `Body` 中提供的值会被正确保留**，不会被 `kvMap` 中的默认值覆盖：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/search", func(r *ghttp.Request) {
		params := r.GetQueryMap(g.Map{
			"name":  "default",
			"limit": 10,
		})
		r.Response.WriteJson(params)
	})
	s.SetPort(8199)
	s.Run()
}
```

测试说明（`GET` 请求携带 `JSON Body`）：

```bash
# URL 包含无关参数 other=query，Body 提供 name="body"，未提供的 limit 使用默认值 10
$ curl -X GET -H "Content-Type: application/json" -d '{"name":"body"}' "http://127.0.0.1:8199/search?other=query"
{"limit":10,"name":"body"}

# 同名 Query 参数优先级高于 Body
$ curl -X GET -H "Content-Type: application/json" -d '{"name":"body"}' "http://127.0.0.1:8199/search?name=query"
{"limit":10,"name":"query"}
```

:::note
如果 `GET Body` 中显式传递了空字符串 `""` 或 `JSON null`（例如 `{"name":""}` 或 `{"name":null}`），在 `Query` 未提供同名键时，这些值同样会被保留而不会被 `kvMap` 默认值覆盖。
:::

## `Header` 参数与常量

### 通过 `GetHeader` 获取请求头

通过 `GetHeader` 方法获取 `HTTP` 请求头信息：

```go
func (r *Request) GetHeader(key string, def ...string) string
```

该方法根据给定的键名 `key` 获取请求头的值（大小写不敏感，遵循标准库 `http.Header.Get` 规范）。如果指定的请求头 **不存在**，或者该请求头存在但 **值为空字符串 `""`**，则返回可选的默认值 `def`。

**版本信息：** 可选默认值参数 `def` 从 `v2.9.1` 版本开始提供。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/header", func(r *ghttp.Request) {
		// 获取请求头，如果不存在或为空则返回空字符串
		userAgent := r.GetHeader("User-Agent")

		// 使用 ghttp 导出的规范化 Header 常量读取请求头
		contentType := r.GetHeader(ghttp.HeaderContentType, "text/plain")

		// 获取自定义请求头，如果不存在或为空则返回默认值
		customHeader := r.GetHeader("X-Custom-Header", "default-value")

		r.Response.Writef("User-Agent: %s\n", userAgent)
		r.Response.Writef("Content-Type: %s\n", contentType)
		r.Response.Writef("X-Custom-Header: %s\n", customHeader)
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，通过 `curl` 测试：

```bash
$ curl -H "X-Custom-Header: my-value" http://127.0.0.1:8199/header
User-Agent: curl/8.7.1
Content-Type: text/plain
X-Custom-Header: my-value

$ curl http://127.0.0.1:8199/header
User-Agent: curl/8.7.1
Content-Type: text/plain
X-Custom-Header: default-value
```

### 导出 HTTP Header 常量（`v2.10.4` 新增）

从 `v2.10.4` 版本开始，`net/ghttp`（`ghttp_header.go`）统一导出了常用 `HTTP Header` 名称常量。所有常量值均遵循 `net/textproto.CanonicalMIMEHeaderKey` 规范化格式，使用这些常量既能避免手写字符串拼写错误，也能避免 `http.Header.Get`/`Set`/`Del` 每次调用时重复执行规范化开销。

#### 常见请求头（Request Headers）

| 常量名 | 对应值 |
| --- | --- |
| `ghttp.HeaderAcceptEncoding` | `"Accept-Encoding"` |
| `ghttp.HeaderAuthorization` | `"Authorization"` |
| `ghttp.HeaderContentType` | `"Content-Type"` |
| `ghttp.HeaderOrigin` | `"Origin"` |
| `ghttp.HeaderReferer` | `"Referer"` |
| `ghttp.HeaderXForwardedFor` | `"X-Forwarded-For"` |
| `ghttp.HeaderXForwardedProto` | `"X-Forwarded-Proto"` |
| `ghttp.HeaderXRealIp` | `"X-Real-Ip"` |
| `ghttp.HeaderXRequestedWith` | `"X-Requested-With"` |

#### 常见响应头（Response Headers）

| 常量名 | 对应值 |
| --- | --- |
| `ghttp.HeaderAcceptRanges` | `"Accept-Ranges"` |
| `ghttp.HeaderContentDisposition` | `"Content-Disposition"` |
| `ghttp.HeaderContentEncoding` | `"Content-Encoding"` |
| `ghttp.HeaderContentLength` | `"Content-Length"` |
| `ghttp.HeaderLocation` | `"Location"` |
| `ghttp.HeaderServer` | `"Server"` |
| `ghttp.HeaderTraceId` | `"Trace-Id"` |
| `ghttp.HeaderWwwAuthenticate` | `"Www-Authenticate"` |

#### CORS 相关请求/响应头

| 常量名 | 对应值 |
| --- | --- |
| `ghttp.HeaderAccessControlAllowCredentials` | `"Access-Control-Allow-Credentials"` |
| `ghttp.HeaderAccessControlAllowHeaders` | `"Access-Control-Allow-Headers"` |
| `ghttp.HeaderAccessControlAllowMethods` | `"Access-Control-Allow-Methods"` |
| `ghttp.HeaderAccessControlAllowOrigin` | `"Access-Control-Allow-Origin"` |
| `ghttp.HeaderAccessControlExposeHeaders` | `"Access-Control-Expose-Headers"` |
| `ghttp.HeaderAccessControlMaxAge` | `"Access-Control-Max-Age"` |
| `ghttp.HeaderAccessControlRequestHeaders` | `"Access-Control-Request-Headers"` |
| `ghttp.HeaderAccessControlRequestMethod` | `"Access-Control-Request-Method"` |

#### 进程内路由重分发（`v2.10.7` 安全变更）

| 常量 / 函数 | 说明 |
| --- | --- |
| `ghttp.HeaderXUrlPath` | **已废弃（`Deprecated`，`v2.10.7` 起）**：历史路由覆盖头 `"X-Url-Path"`。自 `v2.10.7` 起，`Server.ServeHTTP` 在路由匹配前会主动忽略并删除客户端传入的 `X-Url-Path` 请求头，防止外部客户端伪造请求头绕过基于路径的访问控制。 |
| `ghttp.RequestWithServePath(r *http.Request, path string) *http.Request` | **`v2.10.7` 新增**：用于在服务端应用代码（如 `s.SetHandler`）中通过请求 `context` 安全指定进程内路由重分发路径，同时保持客户端原始 `r.URL.Path` 不变，且目标路由上的中间件与 `Hook` 会正常执行。传入空字符串 `""` 可清除此前设置的覆盖路径。 |

如业务此前在 `SetHandler` 中通过设置 `ghttp.HeaderXUrlPath` 实现进程内路由重分发，请迁移为 `ghttp.RequestWithServePath`：

```go
s.SetHandler(func(w http.ResponseWriter, r *http.Request) {
	// 迁移前（v2.10.7 起已失效，请求头会被忽略并清除）：
	// r.Header.Set(ghttp.HeaderXUrlPath, "/internal")
	// s.ServeHTTP(w, r)

	// 迁移后（v2.10.7+ 推荐）：
	r = ghttp.RequestWithServePath(r, "/internal")
	s.ServeHTTP(w, r)
})
```

:::warning 安全提示
传入 `ghttp.RequestWithServePath` 的 `path` 必须由服务端应用逻辑自行决定，**切勿**将客户端请求头或其他用户可控输入直接传入，否则仍可能导致访问控制绕过。
:::

### 结构体 `in:"header"` 与 `in:"cookie"` 标签绑定

在 **规范路由** 的请求结构体中，可以为字段标注 `in:"header"` 或 `in:"cookie"` 标签，框架会自动从 `HTTP` 请求头或 `Cookie` 中提取对应值并绑定到结构体字段，同时无缝兼容参数名标签（`p`/`param`/`json`）、默认值标签（`d`/`default`）以及校验标签（`v`）：

- 匹配键名优先取字段的 `p`/`param`/`params`/`json` 标签名（否则取字段名），并按不区分大小写且忽略 `-`/`_`/空格的规则查找对应的 `Header` 或 `Cookie`；
- 当匹配到对应的 `Header` 或 `Cookie` 值时，会覆盖其他参数源中的同名键。

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type ProfileReq struct {
	g.Meta        `path:"/profile" method:"get"`
	Authorization string `in:"header" v:"required#缺少认证头"`
	TraceId       string `in:"header" p:"X-Trace-Id" d:"none"`
	SessionToken  string `in:"cookie" p:"session_token" v:"required#缺少会话Cookie"`
}

type ProfileRes struct {
	Authorization string `json:"authorization"`
	TraceId       string `json:"traceId"`
	SessionToken  string `json:"sessionToken"`
}

type Controller struct{}

func (Controller) Profile(ctx context.Context, req *ProfileReq) (res *ProfileRes, err error) {
	return &ProfileRes{
		Authorization: req.Authorization,
		TraceId:       req.TraceId,
		SessionToken:  req.SessionToken,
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

执行后，使用 `curl` 测试：

```bash
$ curl -H "Authorization: Bearer demo-token" -H "X-Trace-Id: trace-001" -b "session_token=abc123" "http://127.0.0.1:8199/profile"
{"code":0,"message":"","data":{"authorization":"Bearer demo-token","traceId":"trace-001","sessionToken":"abc123"}}
```

:::tip
`in:"header"` 与 `in:"cookie"` 标签在路由注册阶段预解析元数据，因此仅在 **规范路由** 的请求结构体中生效。如果在普通 `BindHandler` 函数中需要读取请求头或 `Cookie`，请直接使用 `r.GetHeader(...)` 与 `r.Cookie.Get(...)`。
:::
