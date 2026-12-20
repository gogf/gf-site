---
title: "数据返回-缓冲控制"
url: "https://goframe.org/docs/web/response-buffering"
markdown_url: "https://goframe.org/docs/web/response-buffering.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 数据返回"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中ghttp.Response响应对象的数据返回缓冲控制原理、内部机制与典型应用场景。全面梳理Buffer、BufferString、BufferLength、SetBuffer、ClearBuffer、Flush以及BytesWritten、IsHeaderWrote、IsHijacked和RawWriter等常用缓冲区操作与底层写入状态判断方法，并结合后置统一错误处理中间件完整示例，讲解如何在响应发出前安全拦截、清空并改写敏感错误信息。"
keywords: ["GoFrame", "GoFrame框架", "Response缓冲", "缓冲控制", "Buffer", "ClearBuffer", "SetBuffer", "Flush", "BytesWritten", "IsHeaderWrote", "IsHijacked", "RawWriter", "错误处理", "后置中间件", "响应输出"]
---

# 数据返回-缓冲控制

## 基本介绍

`ghttp.Response` 默认采用缓冲控制机制：业务代码写入的响应内容会预先缓存在内存中，等待路由处理函数及后置中间件执行完毕后才统一发送至客户端。该机制不仅能减少底层网络写入次数、提升执行效率，还允许后置中间件在响应发出前灵活检查、修改、压缩或清空输出内容。

## 相关方法

`ghttp.Response` 内嵌了缓冲写入器（`*response.BufferWriter`），可直接调用以下缓冲区管理与响应状态判断方法：

```go
// 缓冲区读写与控制方法
func (r *Response) Buffer() []byte
func (r *Response) BufferString() string
func (r *Response) BufferLength() int
func (r *Response) SetBuffer(data []byte)
func (r *Response) ClearBuffer()
func (r *Response) Flush()

// 写入状态判断与底层写入器方法
func (r *Response) BytesWritten() int64
func (r *Response) IsHeaderWrote() bool
func (r *Response) IsHijacked() bool
func (r *Response) RawWriter() http.ResponseWriter
```

方法详细说明：

| 方法签名 | 说明 |
| --- | --- |
| `Buffer() []byte` | 返回当前缓冲区中尚未发送给客户端的字节切片数据。 |
| `BufferString() string` | 以字符串形式返回当前缓冲区中尚未发送给客户端的数据。 |
| `BufferLength() int` | 返回当前缓冲区中的字节长度（不含已通过 `Flush()` 发出的字节）。 |
| `SetBuffer(data []byte)` | 清空原有缓冲区，并将 `data` 写入作为新的缓冲内容。 |
| `ClearBuffer()` | 清空当前缓冲区中的所有数据，常用于后置中间件重置错误输出或覆盖响应。 |
| `Flush()` | 立即将当前缓冲区内容输出至客户端并清空缓冲区（同时自动写入 `Trace-Id` 与 `Server` 响应头，并调用底层 `http.Flusher.Flush()`）。 |
| `BytesWritten() int64` | 返回已经真正写入到底层 `http.ResponseWriter` 并发送给客户端的字节总数（区别于仍在内存缓冲区中的 `BufferLength()`）。 |
| `IsHeaderWrote() bool` | 判断 HTTP 响应状态码及响应头是否已经发送到客户端。一旦返回 `true`（例如调用过 `Flush()` 或直接写入了 `RawWriter()`），后续修改响应头或对响应体重新编码（如 Gzip 压缩）将不再有效。 |
| `IsHijacked() bool` | 判断当前连接是否已被劫持（例如升级为 `WebSocket` 连接后将返回 `true`）。 |
| `RawWriter() http.ResponseWriter` | 获取底层的 `http.ResponseWriter` 封装对象，用于需要绕过缓冲区直接操作标准库接口（如 `http.ServeContent`）的场景。 |

## 使用示例

通过后置中间件统一对返回数据进行拦截处理：如果业务路由处理过程中产生内部异常（状态码 `>= 500`）且响应头尚未发出，则清空原始敏感错误堆栈信息，统一替换为友好的错误提示：

```go
package main

import (
	"net/http"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func MiddlewareErrorHandler(r *ghttp.Request) {
	r.Middleware.Next()
	if r.Response.Status >= http.StatusInternalServerError && !r.Response.IsHeaderWrote() {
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

运行后，访问 [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list)，可以看到页面输出了：

```text
服务器居然开小差了，请稍后再试吧！
```

:::tip
`ClearBuffer()` 与 `SetBuffer()` 仅作用于尚未通过 `Flush()` 输出到网络连接的缓冲区内容。如果接口属于 `SSE` 或文件流式下载且已经调用过 `Flush()`，建议在后置中间件中先通过 `r.Response.IsHeaderWrote()` 或 `r.Response.BytesWritten() > 0` 判断后再决定是否改写响应。
:::
