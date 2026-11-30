---
title: "请求输入-自定义参数"
url: "https://goframe.org/docs/web/request-custom-parameters"
markdown_url: "https://goframe.org/docs/web/request-custom-parameters.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 请求输入"
published: "2024-10-21"
updated: "2024-11-11"
description: "在GoFrame框架中设置和获取自定义请求参数。自定义变量具有最高优先级，可覆盖客户端提交的参数，适用于请求流程中的变量共享。本教程还提供实际代码示例，展示如何在中间件中使用SetParam和GetParam方法来管理请求参数。"
keywords: ["自定义参数", "请求变量", "参数覆盖", "GoFrame", "变量共享", "中间件", "SetParam", "GetParam", "请求处理", "GoFrame框架"]
---

# 请求输入-自定义参数

开发者可以在请求中自定义一些变量设置，自定义变量的获取优先级是最高的，可以覆盖原有的客户端提交参数。
:::tip
自定义变量往往也可以做请求流程的变量共享，但是需要注意的是该变量会成为请求参数的一部分，是对业务执行流程公开的变量。
:::
方法列表：

```go
func (r *Request) SetParam(key string, value interface{})
func (r *Request) GetParam(key string, def ...interface{}) interface{}
func (r *Request) GetParamVar(key string, def ...interface{}) *gvar.Var
```

自定义变量可以通过 `SetParam` 方法进行设置。自定义变量的获取可以通过请求参数的获取方法获得到，例如： `Get/GetVar/GetMap` 等等，也可以通过特定的自定义变量方法获取到 `GetParam/GetParamVar`。

使用示例：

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
                "%s: %s",
                r.GetParam("name").String(),
                r.GetParam("site").String(),
            )
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

可以看到，我们可以通过 `SetParam` 和 `GetParam` 来设置和获取自定义的变量，该变量生命周期仅限于当前请求流程。

执行后，访问 [http://127.0.0.1:8199/](http://127.0.0.1:8199/) ，页面输出内容为：

```
set name
set site
GoFrame: https://goframe.org
```
