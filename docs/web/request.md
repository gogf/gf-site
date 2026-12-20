---
title: "请求输入🔥"
url: "https://goframe.org/docs/web/request"
markdown_url: "https://goframe.org/docs/web/request.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2026-12-18"
description: "本文详细介绍在 GoFrame 框架中通过 ghttp.Request 对象处理各类 HTTP 请求输入参数的完整机制，涵盖 Get、GetQuery、GetForm、GetRequest、GetBody 与 GetJson 等常用获取方法，路由、查询字符串、表单、请求体和自定义五类提交方式，泛型变量自动类型转换、参数同名覆盖优先级规则，以及参数名称大小写敏感对服务端结构体对象绑定的影响与完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "ghttp.Request", "请求输入", "参数获取", "GetRequest", "GetQuery", "GetForm", "GetJson", "路由参数", "Query参数", "Form参数", "Body参数", "参数优先级", "大小写敏感", "自动类型转换"]
---

# 请求输入🔥

请求输入依靠 `ghttp.Request` 对象实现，`ghttp.Request` 继承了底层的 `http.Request` 对象。`ghttp.Request` 包含一个与当前请求对应的返回输出对象 `Response`，用于数据的返回处理。

相关方法：[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Request](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#Request)

## 简要说明

可以看到 `Request` 对象的 **参数获取方法** 非常丰富，常用方法如下：

| 常用方法 | 描述 |
| --- | --- |
| `Get` | 常用方法，简化参数获取，`GetRequest` 的别名。 |
| `GetQuery` | 获取 `Query String` 参数；当 `HTTP Method` 为 `GET` 时，`GetQuery` / `GetQueryMap` 还会主动触发 `Body` 参数解析（同名参数优先级 `Query > Body`）。 |
| `GetForm` | 获取表单方式传递过来的参数，表单方式提交的参数 `Content-Type` 往往为 `application/x-www-form-urlencoded`、`application/form-data`、`multipart/form-data`、`multipart/mixed` 等等。 |
| `GetRequest` | 获取客户端提交的所有参数，按照参数优先级进行覆盖，不区分提交方式。 |
| `Get*Struct` | 将指定提交类型的所有请求参数绑定到指定的 `struct` 对象上，注意给定的参数为对象指针。绝大部分场景中往往使用 `Parse` 方法或规范路由将请求数据转换为请求对象，具体详见后续章节。 |
| `GetBody/GetBodyString` | 获取客户端提交的原始数据，该数据是客户端写入到 `body` 中的原始数据，与 `HTTP Method` 无关，例如客户端提交 `JSON/XML` 数据格式时可以通过该方法获取原始的提交数据。 |
| `GetJson` | 自动将原始请求体解析为 `gjson.Json` 对象并返回，方法签名为 `GetJson() (*gjson.Json, error)`。`gjson.Json` 对象具体在 [通用编解码-gjson](https://goframe.org/docs/components/encoding-gjson) 章节中介绍。 |
| `Exit*` | 用于请求流程退出控制，详见本章后续说明。 |

## 提交方式

`GoFrame` 框架的参数获取不是通过 `HTTP Method` 来做区分，而是通过参数提交类型来区分。例如，分别通过 `HTTP Method: POST、PUT、DELETE` 来提交表单参数，在服务端获取参数不是通过 `GetPost`/`GetPut`/`GetDelete` 的方式来获取，而是统一通过 `GetForm` 方法来获取表单参数，针对其他的 `HTTP Method` 也是如此。

在 `GoFrame` 框架下，有以下几种提交类型：

| 提交类型 | 描述 |
| --- | --- |
| `Router` | **路由参数**。来源于路由规则匹配。 |
| `Query` | **`Query` 参数**。`URL` 中的 `Query String` 参数解析，如 `http://127.0.0.1/index?id=1&name=john` 中的 `id=1&name=john`。 |
| `Form` | **表单参数**。最常见的提交方式，提交的 `Content-Type` 往往为 `application/x-www-form-urlencoded`、`multipart/form-data`、`multipart/mixed`。 |
| `Body` | **内容参数**。从 `Body` 中获取并解析得到的参数，`JSON`/`XML` 请求往往使用这种方式提交。 |
| `Custom` | **自定义参数**，往往在服务端的中间件、服务函数中通过 `SetParam/GetParam` 方法管理。 |

## 参数类型

获取的参数方法可以对指定键名的数据进行 **自动类型转换**，例如：`http://127.0.0.1:8199/?amount=19.66`，通过 `Get(xxx).String()` 将会返回 `19.66` 的字符串类型，`Get(xxx).Float32()`/`Get(xxx).Float64()` 将会分别返回 `float32` 和 `float64` 类型的数值 `19.66`。但是，`Get(xxx).Int()`/`Get(xxx).Uint()` 将会返回 `19`（如果参数为 `float` 类型的字符串，将会按照 **向下取整** 进行整型转换）。

:::tip
聪明的您一定发现了，获取到的参数都是 **泛型变量**，根据该泛型变量再根据需要调用对应的方法转换为对应的数据类型。
:::

使用示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("amount").String())
		r.Response.Writeln(r.Get("amount").Int())
		r.Response.Writeln(r.Get("amount").Float32())
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后我们访问地址 [http://127.0.0.1:8199/?amount=19.66](http://127.0.0.1:8199/?amount=19.66) 页面输出：

```text
19.66
19
19.66
```

## 参数优先级

我们考虑一种场景，当不同的提交方式中存在同名的参数名称会怎么样？在 `GoFrame` 框架下，我们根据不同的获取方法，将会按照不同的优先级进行获取，优先级高的方式提交的参数将会优先覆盖其他方式的同名参数。优先级规则如下：

1. `Get` 及 `GetRequest` 方法：`Router < Query < Body < Form < Custom`，也就是说自定义参数的优先级最高，其次是 `Form` 表单参数，再次是 `Body` 提交参数，以此类推。例如，`Query` 和 `Form` 中都提交了同样名称的参数 `id`，参数值分别为 `1` 和 `2`，那么 `Get("id")`/`GetForm("id")` 将会返回 `2`，而 `GetQuery("id")` 将会返回 `1`。
2. `GetQuery` / `GetQueryMap` 方法：`Query > Body`，即 `Query String` 的参数将会覆盖 `Body` 中提交的同名参数。需要注意，**仅当 `r.Method == "GET"` 时**，`GetQuery` 和 `GetQueryMap` 才会主动触发 `parseBody()` 解析请求体（对于 `POST` 等非 `GET` 请求不会主动触发 `parseBody()`）。例如在 `GET` 请求中，`Query` 和 `Body` 同时提交了同名参数 `id`，参数值分别为 `1` 和 `2`，那么 `Get("id")` 将会返回 `2`，而 `GetQuery("id")` 将会返回 `1`。
3. `GetForm` 方法：由于该类型的方法仅用于获取 `Form` 表单参数，因此没什么优先级的差别。

使用示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/input", func(r *ghttp.Request) {
		r.Response.Writeln(r.Get("amount"))
	})
	s.BindHandler("/query", func(r *ghttp.Request) {
		r.Response.Writeln(r.GetQuery("amount"))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，我们通过 `curl` 工具进行测试：

```bash
$ curl -d "amount=1" -X POST "http://127.0.0.1:8199/input?amount=100"
1
$ curl -d "amount=1" -X POST "http://127.0.0.1:8199/query?amount=100"
100
```

可以看到，当我们访问 `/input` 路由时，该路由方法中采用了 `Get` 方法获取 `amount` 参数，按照同名优先级的规则返回了 `1`，即表单（`Body`）中传递的参数。而当我们通过 `/query` 路由访问时，该路由方法内部使用了 `GetQuery` 方法获取 `amount` 参数，因此获取到的是 `Query String` 参数中的 `amount` 值，返回了 `100`。

## 大小写敏感

需要注意，**参数名称是大小写敏感**的，例如客户端提交的参数 `name` 和 `Name` 是两个参数。由于服务端默认是通过字符串名称获取参数，因此大小写敏感并不会产生什么问题，但是如果服务端接收的是一个 `API` 对象，那么可能需要注意一下。我们来看一个例子。

服务端：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type Controller struct{}

type PathReq struct {
	g.Meta `path:"/api/v1/*path" method:"post"`
	Path   string
}

type PathRes struct {
	Path string
}

func (c *Controller) Path(ctx context.Context, req *PathReq) (res *PathRes, err error) {
	return &PathRes{Path: req.Path}, nil
}

func main() {
	s := g.Server()
	s.SetPort(8199)
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Bind(&Controller{})
	})
	s.Run()
}
```

服务端的接口设计原意是定义一个路由参数 `path`，并且通过 `API` 对象的 `Path` 属性来接收。

客户端：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx    = gctx.New()
		client = g.Client()
	)
	client.SetPrefix("http://127.0.0.1:8199")
	for i := 0; i < 10; i++ {
		fmt.Println(client.PostContent(ctx, "/api/v1/user/info", `{"Path":"user/profile"}`))
	}
}
```

根据我们的理解，客户端提交后，服务端应该会收到路由参数 `path` 的值为 `user/info`。但是由于程序 `BUG`，客户端提交的 `Body` 中同样提交了一个 `JSON`，参数名称为 `Path`，参数值为 `user/profile`。那么这个时候服务端 `API` 对象中的属性 `Path` 将会是哪个值呢？

我们将客户端反复执行多次，发现输出的结果都是：

```json
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
{"code":0,"message":"OK","data":{"Path":"user/profile"}}
```

即参数都是 `Body` 中提交的值，而不是路由参数中的值。其实，**由于参数大小写敏感的缘故**，服务端这个时候接收到了两个参数，一个是路由参数 `path`，一个是 `Body JSON` 提交的 `Path`。服务端在转换 `API` 参数对象的时候，由于属性 `Path` 和 `Body JSON` 中提交的 `Path` 更精确匹配，因此使用的是 `Body JSON` 中的 `Path` 的值。

## 相关文档

## 目录导航

- [请求输入-参数处理](https://goframe.org/docs/web/request-parameters.md)：详细介绍 GoFrame 框架中 ghttp.Request 的复杂参数解析规则与常用参数处理特性，包括同名参数与 v2.10.4 结构体切片字段自动绑定、数组与多级 Map 参数、v2.10.5 过滤 GetQueryMap 保留…
- [请求输入-对象处理](https://goframe.org/docs/web/request-struct-converting.md)：本文详细介绍在 GoFrame 框架中将 HTTP 请求参数绑定到结构体与结构体切片的完整方式，涵盖默认与自定义参数映射规则、规范路由中的 in 参数来源标签（header/cookie/path/query）与冲突检查机制、v2.10.…
- [请求输入-请求校验](https://goframe.org/docs/web/request-validation.md)：本文详细介绍在 GoFrame 框架中通过结构体 v 标签结合 gvalid 模块实现 HTTP 请求输入自动校验的方法，包括 r.Parse 与规范路由底层默认启用 Bail 快速失败模式的行为说明、使用 p 标签显式指定客户端参数名称…
- [请求输入-JSON/XML](https://goframe.org/docs/web/request-json-xml-parameter.md)：详细介绍 GoFrame 框架对客户端 JSON 和 XML 请求体的原生解析、对象转换与数据校验能力，涵盖 v2.10.6 新增的 AutoDecodingBodyDisabled 严格解析配置、非法 JSON/XML 请求体报错机制、…
- [请求输入-默认值绑定](https://goframe.org/docs/web/request-default-value.md)：详细介绍 GoFrame 框架中通过 struct tag（d 或 default）为请求输入结构体属性绑定默认值的使用方法与生效规则。结合规范路由示例与场景对照表，清晰说明仅在参数未提交或值为 nil（如 JSON null）时填充默认…
- [请求输入-自定义参数](https://goframe.org/docs/web/request-custom-parameters.md)：详细介绍了 GoFrame 框架中 ghttp.Request 的自定义参数设置与获取机制，包括 SetParam、SetParamMap、GetParam 方法的准确签名与返回值类型，以及面向特定参数源的 SetQuery 和…
- [请求输入-Context](https://goframe.org/docs/web/request-context.md)：详细介绍 GoFrame 框架中 ghttp.Request 的 Context 上下文对象使用方法，包括 Context、GetCtx、SetCtx、GetCtxVar、SetCtxVar，以及用于异步协程防取消的…
- [请求输入-文件上传](https://goframe.org/docs/web/request-file-uploading.md)：本文从服务端请求输入视角详细介绍在 GoFrame 框架中处理多部分表单文件上传的完整方式，涵盖 r.GetUploadFile 与 r.GetUploadFiles 方法、UploadFile 和 UploadFiles 对象的保存目录…
