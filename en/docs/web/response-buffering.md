---
title: "Response - Buffering"
url: "https://goframe.org/en/docs/web/response-buffering"
markdown_url: "https://goframe.org/en/docs/web/response-buffering.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to response buffering control on ghttp.Response in GoFrame. Covers all key buffer and state-inspection methods including Buffer, BufferString, BufferLength, SetBuffer, ClearBuffer, Flush, BytesWritten, IsHeaderWrote, IsHijacked, and RawWriter, with a post-middleware error-handling example demonstrating safe response interception and rewriting."
keywords: ["GoFrame", "GoFrame Framework", "Response Buffering", "Buffer Control", "Buffer", "ClearBuffer", "SetBuffer", "Flush", "BytesWritten", "IsHeaderWrote", "IsHijacked", "RawWriter", "Error Handling", "Post Middleware", "Response Output"]
---

# Response - Buffering

## Introduction

`ghttp.Response` uses a buffered output mechanism by default: response content written by handlers is staged in an in-memory buffer and flushed to the client only after the route handler and post-middlewares finish. This reduces redundant network writes for better performance and gives post-middlewares full flexibility to inspect, modify, compress, or clear responses before they hit the wire.

## Related Methods

`ghttp.Response` embeds `*response.BufferWriter`, exposing the following buffer management and response-state inspection methods directly on `r.Response`:

```go
// Buffer read/write and control methods
func (r *Response) Buffer() []byte
func (r *Response) BufferString() string
func (r *Response) BufferLength() int
func (r *Response) SetBuffer(data []byte)
func (r *Response) ClearBuffer()
func (r *Response) Flush()

// Write-state inspection and underlying writer methods
func (r *Response) BytesWritten() int64
func (r *Response) IsHeaderWrote() bool
func (r *Response) IsHijacked() bool
func (r *Response) RawWriter() http.ResponseWriter
```

Method reference:

| Method Signature | Description |
| --- | --- |
| `Buffer() []byte` | Returns the buffered byte slice that has not yet been sent to the client. |
| `BufferString() string` | Returns the buffered content as a string. |
| `BufferLength() int` | Returns the byte length currently held in the buffer (excluding bytes already sent via `Flush()`). |
| `SetBuffer(data []byte)` | Resets the buffer and overwrites it with `data`. |
| `ClearBuffer()` | Clears all buffered content, commonly used in post-middlewares to discard sensitive error output or rewrite responses. |
| `Flush()` | Immediately sends buffered content to the client and clears the buffer (also sets `Trace-Id` and `Server` headers and invokes `http.Flusher.Flush()`). |
| `BytesWritten() int64` | Returns the total number of bytes already written to the underlying `http.ResponseWriter` (distinct from `BufferLength()`, which measures un-flushed buffered bytes). |
| `IsHeaderWrote() bool` | Reports whether the HTTP status code and headers have already been written to the wire. Once `true` (e.g., after `Flush()` or direct writes to `RawWriter()`), header modifications or body re-encoding (such as gzip compression) are no longer possible. |
| `IsHijacked() bool` | Reports whether the underlying network connection has been hijacked (for example, after upgrading to a `WebSocket` connection). |
| `RawWriter() http.ResponseWriter` | Returns the underlying `http.ResponseWriter` wrapper for bypassing the buffer when working with standard library APIs such as `http.ServeContent`. |

## Usage Example

Use a post-middleware to uniformly intercept internal server errors (status `>= 500`) before headers are sent, clearing any sensitive panic/error details from the buffer and returning a user-friendly message instead:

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
		r.Response.Writeln("The server is currently experiencing issues, please try again later!")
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

After starting the server, visiting [http://127.0.0.1:8199/api.v2/user/list](http://127.0.0.1:8199/api.v2/user/list) outputs:

```text
The server is currently experiencing issues, please try again later!
```

:::tip
`ClearBuffer()` and `SetBuffer()` only affect un-flushed data still in memory. If a route streams data (such as `SSE` or file downloads) and has already called `Flush()`, post-middlewares should check `r.Response.IsHeaderWrote()` or `r.Response.BytesWritten() > 0` before attempting to alter the response.
:::
