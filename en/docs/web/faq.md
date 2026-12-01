---
title: "FAQ"
url: "https://goframe.org/en/docs/web/faq"
markdown_url: "https://goframe.org/en/docs/web/faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server"
published: "2024-11-24"
updated: "2024-11-24"
description: "Answer common questions about frequent context cancel errors on the server side when using the GoFrame framework. This error is usually caused by the client actively canceling the request. The article introduces a way to handle this issue through custom middleware, allowing the server to ignore client cancellations and continue execution."
keywords: ["GoFrame", "GoFrame framework", "context cancel", "Golang", "http server", "client request", "middleware", "NeverDoneCtx", "custom middleware", "error handling"]
---

# FAQ

## Frequent `context cancel` Errors on the Server Side

When the **client actively cancels a request** (for example, actively cancels, or the request exceeds the time set by the client), especially when a browser visit directly cancels the request, the server may encounter a `context canceled` error. This is a normal phenomenon, and the `Golang` standard library's `http server` is designed this way. When the client no longer needs the result of this request, it will cancel the request, and there is no point in the server continuing execution. If you mind this error, you can use a custom middleware to add handling logic for `NeverDoneCtx`. In this case, the server will ignore the client's cancellation request and continue execution.

```go
// MiddlewareNeverDoneCtx sets the context never done for current process.
func MiddlewareNeverDoneCtx(r *Request) {
    r.SetCtx(r.GetNeverDoneCtx())
    r.Middleware.Next()
}
```
