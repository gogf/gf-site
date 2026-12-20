---
title: "异常处理"
url: "https://goframe.org/docs/web/panic-handling"
markdown_url: "https://goframe.org/docs/web/panic-handling.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中HTTP请求的异常捕获与统一错误处理机制。阐述Server自动捕获panic防止进程崩溃的底层原理，演示通过r.GetError与r.SetError结合后置中间件记录业务日志与自定义友好返回，重点讲解v2规范路由下返回gerror配合MiddlewareHandlerResponse的推荐错误处理实践，以及如何格式化输出完整错误堆栈。"
keywords: ["异常处理", "GoFrame", "GoFrame框架", "WebServer", "ghttp", "HTTP请求", "panic捕获", "GetError", "SetError", "MiddlewareHandlerResponse", "规范路由", "错误处理", "日志记录", "中间件", "错误堆栈", "gerror", "gcode"]
---

# 异常处理

由于这个问题问得比较多，因此专门为大家撰写了这一章节。

## 基本介绍

目前大多数 `Golang` 的第三方 `WebServer` 库均没有默认对 `HTTP` 请求处理过程中产生的异常进行捕获，轻者错误产生后无法记录到日志造成排查困难，重则异常造成进程直接崩溃，服务不可用。

当你选择 `GoFrame`，你很幸运。作为一款企业级的基础开发框架，默认情况下，执行过程中产生的 `panic` 会被 `Server` 自动捕获，产生 `panic` 时当前请求执行流程会立即中止并返回 `500` 状态码，但是绝对不会导致进程直接崩溃。

## 推荐实践：v2 规范路由统一错误处理

在 `GoFrame v2` 中，**不推荐**在业务代码中通过手动 `panic` 来传递常规业务错误，而是推荐使用**规范路由 + `gerror` 错误码 + `MiddlewareHandlerResponse` 中间件**的标准模式：

1. 在规范路由处理器 `func(ctx context.Context, req *Req) (res *Res, err error)` 中，业务逻辑出错时直接返回 `err`（推荐使用 `gerror.NewCode(...)` / `gerror.WrapCode(...)` 携带错误码与堆栈）。
2. 框架在调用规范路由时（包括请求参数自动解析与校验失败时），会自动将返回的 `err` 写入当前请求的内部错误对象（等同于 `r.SetError(err)`），无需手动 `panic`。
3. 配合内置后置中间件 `ghttp.MiddlewareHandlerResponse`（或自定义响应中间件），即可在一个位置统一格式化错误码、错误消息与响应体；而对于未预期的运行时 `panic`，`Server` 仍会自动捕获兜底并写入 `r.GetError()`。

完整示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type UserInfoReq struct {
	g.Meta `path:"/user/info" method:"get"`
	Id     int `v:"required|min:1#请输入有效的用户ID"`
}

type UserInfoRes struct {
	Id   int    `json:"id"`
	Name string `json:"name"`
}

type UserController struct{}

func (c *UserController) Info(ctx context.Context, req *UserInfoReq) (res *UserInfoRes, err error) {
	if req.Id == 999 {
		// 业务错误直接返回带错误码的 error，自动写入 r.error，无需手动 panic
		return nil, gerror.NewCode(gcode.CodeBusinessValidationFailed, "用户不存在")
	}
	return &UserInfoRes{
		Id:   req.Id,
		Name: "john",
	}, nil
}

func main() {
	s := g.Server()
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(new(UserController))
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，通过 `curl` 请求错误场景：

```bash
$ curl "http://127.0.0.1:8199/api.v2/user/info?id=999"
{"code":300,"message":"用户不存在","data":null}
```

更多关于规范路由与内置统一响应中间件的介绍，请参考 [规范路由-基本示例](https://goframe.org/docs/web/router-registering-strict-router-example) 与 [中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin) 章节。

## 获取与设置请求错误

`HTTP` 执行流程中产生 `panic` 异常或写入请求错误时，默认处理会记录到 `Server` 的错误日志文件中。同时，开发者也可以通过注册后置中间件手动获取错误并自定义处理逻辑。

### 相关方法

通过 `Request` 对象的 `GetError` 与 `SetError` 方法，可以获取或主动设置当前请求流程中的错误对象：

```go
// GetError returns the error occurs in the procedure of the request.
// It returns nil if there's no error.
func (r *Request) GetError() error

// SetError sets custom error for current request.
func (r *Request) SetError(err error)
```

- `r.GetError()` 通常使用在流程控制组件中，如后置中间件或者 `HOOK` 钩子方法中，用于统一捕获规范路由返回的错误、`r.SetError` 设置的错误以及 `Server` 自动捕获的 `panic` 异常。
- `r.SetError(err)` 适用于传统函数式路由（`func(r *ghttp.Request)`）或自定义中间件中，将业务错误挂载到当前请求上，交由外层统一错误处理中间件与服务错误日志接管。

:::tip
开发者不能在外层中间件通过标准库 `recover()` 来捕获内层路由的 `panic` 异常，因为 `GoFrame` 的 `Server` 已经在每层 `r.Middleware.Next()` 调度内部通过 `gutil.TryCatch` 完成了异常捕获并写入 `r.error`，为保证默认情况下异常不会引起进程崩溃，不会继续向外抛 `panic`。
:::

### 使用示例

下面使用一个全局后置中间件捕获异常：当异常产生后，使用 `g.Log("exception").Error(r.Context(), err)` 记录到自定义业务错误日志中，并清空原始异常缓冲、返回固定友好的提示信息，避免敏感报错细节（如 SQL 语句）暴露给调用端。

:::tip
需要注意的是：

- 即使开发者在中间件中自己捕获并记录了异常错误日志，只要 `r.GetError()` 非空且 `errorLogEnabled` 为 `true`，`Server` 依旧会将其记录到 `Server` 自己的错误日志文件中。开发者调用 `g.Log(...)` 输出的日志属于业务日志，而 `Server` 自行管理的日志属于服务日志（类似于 `nginx` 的 `error.log`）。
- 由于 `GoFrame` 框架大部分底层错误都包含错误堆栈信息，如果需要查看完整调用链、报错文件路径与源码行号，可以使用 `gerror` 来获取，具体请参考 [错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack) 章节。如果异常包含堆栈信息且 `errorStack` 开启（默认开启），会一并打印到 `Server` 的错误日志文件中。
:::

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if err := r.GetError(); err != nil {
		// 记录到自定义错误日志文件（v2 中 Logger 方法首参必须为 ctx）
		g.Log("exception").Error(r.Context(), err)
		// 清空原有缓冲内容，返回固定的友好信息
		r.Response.ClearBuffer()
		r.Response.Writeln("服务器居然开小差了，请稍后再试吧！")
	}
}

func main() {
	s := g.Server()
	s.Use(MiddlewareErrorHandler)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.ALL("/user/list", func(r *ghttp.Request) {
			panic("db error: sql is xxxxxxx")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，我们通过 `curl` 工具测试：

```bash
$ curl -v "http://127.0.0.1:8199/api.v2/user/list"
> GET /api.v2/user/list HTTP/1.1
> Host: 127.0.0.1:8199
> User-Agent: curl/8.7.1
> Accept: */*
>
< HTTP/1.1 500 Internal Server Error
< Server: GoFrame HTTP Server
< Date: Tue, 17 Feb 2026 08:00:00 GMT
< Content-Length: 52
< Content-Type: text/plain; charset=utf-8
<
服务器居然开小差了，请稍后再试吧！
```

## 获取异常堆栈

### 异常堆栈信息

`WebServer` 本身在捕获 `panic` 异常时，如果抛出的异常并不包含堆栈内容，那么 `WebServer` 会自动获取抛出异常位点（即 `panic` 位置）的堆栈，并创建一个包含该堆栈信息的新错误对象（错误码默认为 `gcode.CodeInternalError`）。我们来看一个示例：

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if err := r.GetError(); err != nil {
		r.Response.ClearBuffer()
		r.Response.Writef("%+v", err)
	}
}

func main() {
	s := g.Server()
	s.Use(MiddlewareErrorHandler)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.ALL("/user/list", func(r *ghttp.Request) {
			panic("db error: sql is xxxxxxx")
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

可以看到，我们通过 `%+v` 的格式化打印来获取异常错误中的堆栈信息，具体原理请参考章节：[错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack)。执行后，通过 `curl` 工具测试：

```bash
$ curl "http://127.0.0.1:8199/api.v2/user/list"
db error: sql is xxxxxxx
1. db error: sql is xxxxxxx
   1).  main.main.func1.1
        /app/demo/main.go:21
   2).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc.func1
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:126
   3).  github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_func.go:47
   4).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:125
   5).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1.6
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:88
   6).  github.com/gogf/gf/v2/net/ghttp.niceCallFunc
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_func.go:47
   7).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next.func1
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:87
   8).  github.com/gogf/gf/v2/util/gutil.TryCatch
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/util/gutil/gutil_try_catch.go:34
   9).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:49
   10). main.MiddlewareErrorHandler
        /app/demo/main.go:9
   11). github.com/gogf/gf/v2/net/ghttp.(*Server).ServeHTTP
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_server_handler.go:142
```

### 错误堆栈信息

如果抛出的异常本身就是由 `gerror` 组件创建的错误对象，或者实现了堆栈打印接口的错误对象，由于该错误对象已经包含完整的堆栈信息，`WebServer` 会直接保留该错误对象，不再重复包裹生成新的堆栈。我们来看一个示例：

```go
package main

import (
	"github.com/gogf/gf/v2/errors/gerror"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if err := r.GetError(); err != nil {
		r.Response.ClearBuffer()
		r.Response.Writef("%+v", err)
	}
}

func DbOperation() error {
	// ...
	return gerror.New("DbOperation error: sql is xxxxxxx")
}

func UpdateData() {
	err := DbOperation()
	if err != nil {
		panic(gerror.Wrap(err, "UpdateData error"))
	}
}

func main() {
	s := g.Server()
	s.Use(MiddlewareErrorHandler)
	s.Group("/api.v2", func(group *ghttp.RouterGroup) {
		group.ALL("/user/list", func(r *ghttp.Request) {
			UpdateData()
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，通过 `curl` 工具测试：

```bash
$ curl "http://127.0.0.1:8199/api.v2/user/list"
UpdateData error: DbOperation error: sql is xxxxxxx
1. UpdateData error
   1).  main.UpdateData
        /app/demo/main.go:25
   2).  main.main.func1.1
        /app/demo/main.go:34
   3).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc.func1
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:126
   4).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:49
   5).  main.MiddlewareErrorHandler
        /app/demo/main.go:10
   6).  github.com/gogf/gf/v2/net/ghttp.(*Server).ServeHTTP
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_server_handler.go:142
2. DbOperation error: sql is xxxxxxx
   1).  main.DbOperation
        /app/demo/main.go:19
   2).  main.UpdateData
        /app/demo/main.go:23
   3).  main.main.func1.1
        /app/demo/main.go:34
   4).  github.com/gogf/gf/v2/net/ghttp.(*middleware).callHandlerFunc.func1
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:126
   5).  github.com/gogf/gf/v2/net/ghttp.(*middleware).Next
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_request_middleware.go:49
   6).  main.MiddlewareErrorHandler
        /app/demo/main.go:10
   7).  github.com/gogf/gf/v2/net/ghttp.(*Server).ServeHTTP
        /go/pkg/mod/github.com/gogf/gf/v2@v2.10.6/net/ghttp/ghttp_server_handler.go:142
```

:::note
线上环境切勿直接将 `%+v` 堆栈信息输出给外部客户端，建议仅在服务端日志中记录完整堆栈，对外返回统一脱敏后的错误码与提示信息。
:::
