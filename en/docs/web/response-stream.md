---
title: "Response - Streaming"
url: "https://goframe.org/en/docs/web/response-stream"
markdown_url: "https://goframe.org/en/docs/web/response-stream.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / Response Output"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to implementing HTTP streaming and SSE (Server-Sent Events) responses in GoFrame using r.Response.Flush(). Covers standard handler and strict-routing controller examples, client disconnect detection, automatic compatibility with built-in MiddlewareHandlerResponse and MiddlewareGzip middlewares, and ServerConfig.WriteTimeout considerations for long-lived connections."
keywords: ["GoFrame", "GoFrame Framework", "HTTP Streaming Response", "Streaming Data", "SSE", "Server-Sent Events", "Flush", "Strict Routing", "MiddlewareHandlerResponse", "MiddlewareGzip", "WriteTimeout", "Response Output", "Stream Processing", "Event Stream", "Go Language"]
---

# Response - Streaming

`GoFrame` makes it easy to implement `HTTP SSE` (Server-Sent Events) and other streaming responses using `r.Response.Flush()`.

## Basic Usage (`v2.4` and Later)

Since `v2.4`, `r.Response.Flush()` writes buffered content to the client and automatically invokes the underlying `http.Flusher.Flush()`, allowing you to stream data concisely with `Write*` and `Flush()`:

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Header().Set(ghttp.HeaderContentType, "text/event-stream")
		r.Response.Header().Set("Cache-Control", "no-cache")
		r.Response.Header().Set("Connection", "keep-alive")

		for i := 0; i < 100; i++ {
			select {
			case <-r.Context().Done():
				// Exit promptly when the client disconnects
				return
			default:
				r.Response.Writef("data: %d\n\n", i)
				r.Response.Flush()
				time.Sleep(time.Millisecond * 200)
			}
		}
	})
	s.SetPort(8999)
	s.Run()
}
```

## Using `SSE` with Strict Routing

In production projects, strict routing (`func(ctx context.Context, req *Req) (res *Res, err error)`) paired with `ghttp.MiddlewareHandlerResponse` is recommended. Inside your controller method, obtain the `*ghttp.Request` via `g.RequestFromCtx(ctx)`, set the `text/event-stream` headers, and stream events with `Flush()`. The built-in response middleware automatically recognizes streaming responses and skips uniform `JSON` wrapping:

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

type EventsReq struct {
	g.Meta `path:"/events" method:"get"`
}

type EventsRes struct{}

type StreamController struct{}

func (c *StreamController) Events(ctx context.Context, req *EventsReq) (res *EventsRes, err error) {
	r := g.RequestFromCtx(ctx)
	r.Response.Header().Set(ghttp.HeaderContentType, "text/event-stream")
	r.Response.Header().Set("Cache-Control", "no-cache")
	r.Response.Header().Set("Connection", "keep-alive")

	for i := 0; i < 10; i++ {
		select {
		case <-ctx.Done():
			// Exit gracefully when the client disconnects
			return nil, nil
		default:
			r.Response.Writef("data: message %d\n\n", i)
			r.Response.Flush()
			time.Sleep(time.Millisecond * 200)
		}
	}
	return nil, nil
}

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.Middleware(ghttp.MiddlewareHandlerResponse)
		group.Bind(&StreamController{})
	})
	s.SetPort(8999)
	s.Run()
}
```

## Legacy Usage (Before `v2.4`)

If you are using a framework version older than `v2.4`, assert the standard `http.Flusher` interface on `r.Response.RawWriter()`:

```go
package main

import (
	"fmt"
	"net/http"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		rw := r.Response.RawWriter()
		flusher, ok := rw.(http.Flusher)
		if !ok {
			http.Error(rw, "Streaming unsupported!", http.StatusInternalServerError)
			return
		}
		r.Response.Header().Set("Content-Type", "text/event-stream")
		r.Response.Header().Set("Cache-Control", "no-cache")
		r.Response.Header().Set("Connection", "keep-alive")

		for i := 0; i < 100; i++ {
			_, err := fmt.Fprintf(rw, "data: %d\n\n", i)
			if err != nil {
				panic(err)
			}
			flusher.Flush()
			time.Sleep(time.Millisecond * 200)
		}
	})
	s.SetPort(8999)
	s.Run()
}
```

## Example Result

After running, visiting [http://127.0.0.1:8999/](http://127.0.0.1:8999/) (or `/events` in the strict-routing example) shows events continuously streamed to the client:

![](https://goframe.org/markdown/1a8b7fecfb331ebe454633ac06b27592.png)

## Further Reading

- [Building High-Performance Real-Time Communication: Go SSE Implementation Guide](https://goframe.org/en/articles/go-sse-implementation-guide)

## Precautions

1. **Retrieving `Request` in strict-routing controllers**: Use `g.RequestFromCtx(ctx)` to access the current `*ghttp.Request` object.
2. **Built-in middleware compatibility (do NOT blindly call `r.ExitAll()`)**:
   - Built-in `ghttp.MiddlewareHandlerResponse` **automatically skips** uniform `JSON` wrapping when `r.Response.BufferLength() > 0 || r.Response.BytesWritten() > 0`, or when the response `Content-Type` media type is a streaming type (`text/event-stream`, `application/octet-stream`, or `multipart/x-mixed-replace`).
   - Built-in `ghttp.MiddlewareGzip` (since `v2.10.5`) **automatically skips** gzip compression when `r.Response.IsHeaderWrote()` is `true` (once headers have been flushed to the client), preventing stream corruption.
   - Therefore, calling `r.ExitAll()` inside a streaming handler is **not recommended**, because it skips post-processing hooks (`HookAfterServe`, `HookBeforeOutput`, `HookAfterOutput`) and may interfere with logging or monitoring middlewares.
   - If you use a **custom** response-wrapping middleware, simply add similar skip checks (`r.Response.BytesWritten() > 0`, `r.Response.IsHeaderWrote()`, or streaming `Content-Type`) in its post-processing logic.
3. **Configure `ServerConfig.WriteTimeout` carefully**: `ServerConfig.WriteTimeout` defaults to `0` (no timeout). For long-lived streaming connections (such as AI chat streams, live logs, or SSE feeds), **do not set `WriteTimeout` too short**, or the underlying `net/http.Server` will terminate the connection prematurely. If running behind a reverse proxy like `Nginx`, also disable proxy buffering (for example, set the response header `X-Accel-Buffering: no` or configure `proxy_buffering off;`).
4. **Handle client disconnects**: Always listen on `ctx.Done()` (or `r.Context().Done()`) inside your streaming loop so server resources and goroutines are released immediately when the client closes the connection.

## References

- [Server-Sent Events (SSE)](https://www.ruanyifeng.com/blog/2017/05/server-sent_events.html)
