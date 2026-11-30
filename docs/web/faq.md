---
title: "常见问题"
url: "https://goframe.org/docs/web/faq"
markdown_url: "https://goframe.org/docs/web/faq.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发"
published: "2024-10-21"
updated: "2025-02-28"
description: "解答有关在使用GoFrame框架时服务端频繁出现context cancel错误的常见问题。该错误通常是由于客户端主动取消请求引起的，文中介绍了一种通过自定义中间件来处理此问题的方法，使服务端能够忽略客户端的取消请求并继续执行。"
keywords: ["GoFrame", "GoFrame框架", "context cancel", "Golang", "http server", "客户端请求", "中间件", "NeverDoneCtx", "自定义中间件", "错误处理"]
---

# 常见问题

## 服务端频繁出现 `context cancel` 错误

当 **客户端主动取消请求**(例如主动取消，或者请求超过客户端设置的时间)后，特别是浏览器访问时直接取消请求，服务端可能会遇到 `context canceled` 的错误。这个属于正常现象， `Golang` 标准库的 `http server` 设计亦如此。当客户端不再需要这个请求的结果时会取消请求，这时服务端继续往下执行也没有了意义。如果介意这个错误，可以使用一个自定义的中间件增加 `NeverDoneCtx` 的处理逻辑，或者直接使用框架提供的`ghttp.MiddlewareNeverDoneCtx`中间件。这个时候服务端会忽略客户端的取消请求并继续往下执行。

```go
// MiddlewareNeverDoneCtx sets the context never done for current process.
func MiddlewareNeverDoneCtx(r *Request) {
    r.SetCtx(r.GetNeverDoneCtx())
    r.Middleware.Next()
}
```
