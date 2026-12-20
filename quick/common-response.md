---
title: "统一返回结构"
url: "https://goframe.org/quick/common-response"
markdown_url: "https://goframe.org/quick/common-response.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "快速开始"
category: "快速开始"
published: "2024-11-04"
updated: "2026-12-18"
description: "使用 GoFrame 框架通过中间件实现统一接口 JSON 返回结构封装，详细讲解返回结构体定义、规范路由函数、ResponseMiddleware 中间件编写及完整可运行示例代码。同时介绍框架内置的 ghttp.MiddlewareHandlerResponse 中间件与 ghttp.DefaultHandlerResponse 默认返回结构，帮助业务项目直接复用而无需重复造轮子。"
keywords: ["GoFrame", "GoFrame框架", "统一返回结构", "JSON格式", "接口数据结构", "路由函数", "中间件定义", "ResponseMiddleware", "MiddlewareHandlerResponse", "DefaultHandlerResponse", "ghttp", "执行结果", "错误处理", "示例代码", "接口文档生成"]
---

# 统一返回结构

本章节我们将使用固定的数据格式返回结果，无论路由函数执行成功还是失败，均以 `json` 格式返回结果给调用端。

## 返回格式定义

我们定义一个统一的数据结构：

```go
type Response struct {
    Message string `json:"message" dc:"消息提示"`
    Data    any    `json:"data"    dc:"执行结果"`
}
```

由于我们需要返回 `json` 数据格式，因此我们给每个字段都加上 `json` 标签。

## 接口数据结构

```go
type HelloReq struct {
    g.Meta `path:"/" method:"get"`
    Name   string `v:"required" json:"name" dc:"姓名"`
    Age    int    `v:"required" json:"age"  dc:"年龄"`
}
type HelloRes struct {
    Content string `json:"content" dc:"返回结果"`
}
```

- 我们给 `HelloRes` 增加了一个 `Content` 属性，用于路由函数返回具体的数据。
- 由于需要通过 `json` 数据格式返回数据，因此所有的属性字段均增加 `json` 标签。

## 路由函数

```go
type Hello struct{}

func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
    res = &HelloRes{
        Content: fmt.Sprintf(
            "Hello %s! Your Age is %d",
            req.Name,
            req.Age,
        ),
    }
    return
}
```

我们这里通过 `HelloRes` 返回数据结构返回执行结果，而不是像前面的示例那样通过 `g.RequestFromCtx(ctx)` 获取原始的请求对象直接 `Write` 结果。

## 中间件定义

```go
func ResponseMiddleware(r *ghttp.Request) {
    r.Middleware.Next()

    var (
        msg string
        res = r.GetHandlerResponse()
        err = r.GetError()
    )
    if err != nil {
        msg = err.Error()
    } else {
        msg = "OK"
    }
    r.Response.WriteJson(Response{
        Message: msg,
        Data:    res,
    })
}
```

在该中间件中：

- 通过 `r.GetHandlerResponse()` 方法获取路由函数的执行结果，即路由函数返回的第一个结果参数 `*HelloRes`。
- 通过 `r.GetError()` 获取路由函数的执行状态，即路由函数返回的第二个结果参数 `error`，如果该结果不为 `nil`，表示该路由函数执行产生了错误。
- 通过 `r.Response.WriteJson` 将结果整合到统一的返回数据结构 `Response`，并编码为 `json` 格式返回给调用端。

## 完整示例代码

```go title="main.go"
package main

import (
    "context"
    "fmt"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

type Response struct {
    Message string `json:"message" dc:"消息提示"`
    Data    any    `json:"data"    dc:"执行结果"`
}

type HelloReq struct {
    g.Meta `path:"/" method:"get"`
    Name   string `v:"required" json:"name" dc:"姓名"`
    Age    int    `v:"required" json:"age"  dc:"年龄"`
}
type HelloRes struct {
    Content string `json:"content" dc:"返回结果"`
}

type Hello struct{}

func (Hello) Say(ctx context.Context, req *HelloReq) (res *HelloRes, err error) {
    res = &HelloRes{
        Content: fmt.Sprintf(
            "Hello %s! Your Age is %d",
            req.Name,
            req.Age,
        ),
    }
    return
}

func ResponseMiddleware(r *ghttp.Request) {
    r.Middleware.Next()

    var (
        msg string
        res = r.GetHandlerResponse()
        err = r.GetError()
    )
    if err != nil {
        msg = err.Error()
    } else {
        msg = "OK"
    }
    r.Response.WriteJson(Response{
        Message: msg,
        Data:    res,
    })
}

func main() {
    s := g.Server()
    s.Group("/", func(group *ghttp.RouterGroup) {
        group.Middleware(ResponseMiddleware)
        group.Bind(
            new(Hello),
        )
    })
    s.SetPort(8000)
    s.Run()
}
```

该示例中的所有代码我们已经做过了介绍，我们直接执行即可。

## 执行结果

运行后，我们访问 http://127.0.0.1:8000/?name=john&age=18 可以看到，页面输出结果符合预期。

![img_3.png](https://goframe.org/assets/images/img_3-95068b619441aaedcbb89a74335dc5ed.png)

我们尝试一下错误的参数请求 http://127.0.0.1:8000/ 可以看到，页面输出了错误的结果信息，返回数据类型也是 `json` 格式。

![img_5.png](https://goframe.org/assets/images/img_5-b3c9d57ba55f7ed62917ba8002b38769.png)

## 学习小结

在本章节中，我们学会了使用常用的 `json` 格式对接口进行统一的数据格式封装，这在有着成百上千接口的业务项目中是非常有必要的。

:::tip 框架已内置默认统一响应中间件
上述自定义 `ResponseMiddleware` 主要用于演示原理。在实际工程项目与 `gf init` 脚手架中，`GoFrame` 已内置了开箱即用的 `ghttp.MiddlewareHandlerResponse` 中间件与默认返回结构 `ghttp.DefaultHandlerResponse`：

```go
type DefaultHandlerResponse struct {
    Code    int    `json:"code"    dc:"Error code"`
    Message string `json:"message" dc:"Error message"`
    Data    any    `json:"data"    dc:"Result data for certain request according API definition"`
}
```

在路由分组中直接注册 `group.Middleware(ghttp.MiddlewareHandlerResponse)` 即可自动完成错误码提取（`gerror.Code`）、常见 HTTP 状态码映射以及自定义输出/流式响应跳过，无需重复编写样板代码。详细信息请参考：[中间件/拦截器-内置中间件](https://goframe.org/docs/web/router-middleware-builtin)。
:::

可以看到，我们已经将参数完整地进行了结构化，结构中带有详细的输入输出参数描述、类型定义甚至数据校验规则，那么我们能否基于这些信息自动化地生成接口文档呢？答案也是肯定的，我们将在下一章节介绍。
