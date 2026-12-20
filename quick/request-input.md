---
title: "获取请求参数"
url: "https://goframe.org/quick/request-input"
markdown_url: "https://goframe.org/quick/request-input.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "快速开始"
category: "快速开始"
published: "2024-11-04"
updated: "2026-12-18"
description: "使用 GoFrame 框架在 Web Server 中获取客户端提交的请求参数，重点讲解通过 r.Get 方法获取 Query String、Form 和 Body 等各类 HTTP 请求参数、设置参数默认值以及利用 *gvar.Var 进行类型转换。同时说明 v2.10.6 起新增的 ServerConfig.AutoDecodingBodyDisabled 请求体自动嗅探解码控制选项，为后续结构化参数对象奠定基础。"
keywords: ["GoFrame", "GoFrame框架", "请求参数", "HTTP参数获取", "r.Get", "gvar.Var", "AutoDecodingBodyDisabled", "ServerConfig", "Web Server开发", "Query String", "Form参数", "JSON解析", "XML解析", "HTTP方法", "ghttp", "Go编程"]
---

# 获取请求参数

在前面章节中，我们学会了如何开发一个简单的 `Web Server` 程序。
在本章节中，我们将会尝试着在 `Web Server` 中获取客户端提交的参数信息。
为简化示例，我们使用 `Query String` 的方式来传递请求参数。

## 参数示例

我们将之前的 `Hello World` 示例程序进行简单的改造：

```go title="main.go"
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.BindHandler("/", func(r *ghttp.Request) {
        r.Response.Writef(
            "Hello %s! Your Age is %d",
            r.Get("name", "unknown").String(),
            r.Get("age").Int(),
        )
    })
    s.SetPort(8000)
    s.Run()
}
```

在 `GoFrame` 框架中，获取参数非常便捷。在本示例中，我们通过 `r.Get` 方法获取客户端提交的参数，该方法能够获取所有 `HTTP Method` 提交的参数，比如 `Query String`、`Form`、`Body` 等，其内部将会根据客户端提交的内容自动识别解析，例如支持自动识别 `json` / `xml` 等请求体格式。该方法的定义如下：

```go
func (r *Request) Get(key string, def ...any) *gvar.Var
```

:::tip 关于无 `Content-Type` 声明时的自动请求体解码
默认情况下，即使客户端未显式声明 `Content-Type`（例如未设置 `application/json` 或 `application/xml`），框架也会自动嗅探并尝试按 `json` / `xml` 格式解码请求体。

自 `GoFrame v2.10.6` 起，如果业务希望严格依据 `Content-Type` 请求头解析请求体，可通过 `ServerConfig.AutoDecodingBodyDisabled`（或在配置文件中配置 `server.autoDecodingBodyDisabled: true`）关闭无 `Content-Type` 声明时的自动请求体嗅探解码。详情请参考：[服务配置-配置文件模板](https://goframe.org/docs/web/server-config-file-template)。
:::

可以看到，`Get` 方法接受两个参数，第一个为参数名称，第二个参数为非必须参数，表示默认值。返回结果为一个 `*gvar.Var` 对象，该对象为 `GoFrame` 框架提供的运行时泛型对象，开发者可以根据业务场景需要将参数转换为各种类型。

## 执行结果

运行后，我们访问 http://127.0.0.1:8000/?name=john&age=18 可以看到，页面输出结果符合预期。

![img.png](https://goframe.org/assets/images/img-0c2fc34c17e9ca5ab24ca490b332cc85.png)

我们访问 http://127.0.0.1:8000/ 可以看到，页面输出结果同样符合预期。当未传递 `name` 参数时，程序将会使用默认值 `unknown`，并且 `age` 参数会使用 `int` 类型的默认值 `0`。

![alt text](https://goframe.org/assets/images/QQ_1730178667265-2756e74c7ed56021caad46f6071172b0.png)

## 学习小结

在本章节中，我们学会了如何在 `HTTP` 路由函数中获取客户端提交的参数。

但大家可以看到，在本示例的代码中，存在一些显而易见的问题：

- 参数的接收使用了**硬编码的参数名称**，如果在真实的项目开发中，很容易由于名称拼写错误引发异常。
- 硬编码的参数名称不能确定业务含义和数据类型，很难进行长期管理维护，例如难以对参数进行描述说明、类型校验等基本操作。

在下一章节中，我们尝试通过结构化的参数对象来规避这一问题。
