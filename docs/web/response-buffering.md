---
title: "数据返回-缓冲控制"
url: "https://goframe.org/docs/web/response-buffering"
markdown_url: "https://goframe.org/docs/web/response-buffering.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "在GoFrame框架中如何实现数据返回的缓冲控制。通过使用缓冲区可以提高执行效率并提供更灵活的输出控制。示例代码展示了如何通过中间件统一处理返回数据，避免错误信息直接暴露给客户端，并提供自定义的错误信息提示。"
keywords: ["GoFrame框架", "Response缓冲", "Go语言", "服务效率", "输出控制", "缓冲区", "错误处理", "中间件", "数据处理", "响应输出"]
---

# 数据返回-缓冲控制

`Response` 输出采用了缓冲控制，输出的内容预先写入到一块缓冲区，等待服务方法执行完毕后才真正地输出到客户端。该特性在提高执行效率同时为输出内容的控制提供了更高的灵活性。

相关方法：

```go
func (r *Response) Buffer() []byte
func (r *Response) BufferLength() int
func (r *Response) BufferString() string
func (r *Response) Flush()
func (r *Response) SetBuffer(data []byte)
```

其中 `Output` 作用类似于 `Flush` 将缓冲区的数据输出到客户端并清空缓冲区。

举个例子：

我们通过后置中间件统一对返回的数据做处理，如果服务方法产生了异常，那么不能将敏感错误信息推送到客户端，而统一设置错误提示信息。

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
    "net/http"
)

func MiddlewareErrorHandler(r *ghttp.Request) {
    r.Middleware.Next()
    if r.Response.Status >= http.StatusInternalServerError {
        r.Response.ClearBuffer()
        r.Response.Writeln("服务器居然开小差了，请稍后再试吧！")
    }
}

func main() {
    s := g.Server()
    s.Group("/api.v2", func(group *ghttp.RouterGroup) {
        group.Middleware(MiddlewareErrorHandler)
        group.ALL("/user/list", func(r *ghttp.Request) {
            panic("db error: sql is xxxxxxx")
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

访问 [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list) 可以看到，页面输出了：

```
服务器居然开小差了，请稍后再试吧！
```
