---
title: "数据返回-Stream返回"
url: "https://goframe.org/docs/web/response-stream"
markdown_url: "https://goframe.org/docs/web/response-stream.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 数据返回"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在GoFrame框架中基于响应刷新机制实现HTTP流式数据返回与SSE服务器推送事件流。文档提供基础路由写法、规范路由控制器完整示例以及早期版本兼容实现，深入讲解客户端断开连接监听、与内置统一响应处理中间件和Gzip压缩中间件的自动兼容机制、避免误用ExitAll的原因，以及长连接场景下合理配置服务端写入超时与反向代理关闭缓冲等生产实践注意事项。"
keywords: ["GoFrame", "GoFrame框架", "HTTP流式数据返回", "流式数据", "SSE", "Server-Sent Events", "Flush", "规范路由", "MiddlewareHandlerResponse", "MiddlewareGzip", "WriteTimeout", "数据返回", "流式处理", "事件流", "Go语言"]
---

# 数据返回-Stream返回

`GoFrame` 支持通过 `r.Response.Flush()` 简洁地实现 `HTTP SSE`（Server-Sent Events）及各类流式数据返回。

## 基础用法（`v2.4` 及以上版本）

自 `v2.4` 正式版起，`r.Response.Flush()` 会在输出缓冲区内容后自动调用底层 `http.Flusher.Flush()`，因此可以直接使用 `Write*` + `Flush()` 实现流式数据推送：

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
				// 客户端已断开连接，及时退出循环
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

## 规范路由中使用 `SSE`

在实际项目开发中，推荐使用规范路由（`func(ctx context.Context, req *Req) (res *Res, err error)`）结合 `ghttp.MiddlewareHandlerResponse`。在控制器方法中，通过 `g.RequestFromCtx(ctx)` 获取当前请求对象，设置 `text/event-stream` 响应头并持续写入与 `Flush()` 即可，内置中间件会自动识别流式响应并跳过统一 `JSON` 包装：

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
			// 客户端断开连接时优雅退出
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

## 兼容写法（`v2.4` 以下版本）

如果当前使用的框架版本低于 `v2.4` 正式版，可以通过 `RawWriter()` 断言标准库 `http.Flusher` 接口实现：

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

## 示例结果

执行后访问 [http://127.0.0.1:8999/](http://127.0.0.1:8999/)（或规范路由示例的 `/events`）可以看到数据通过流式方式持续推送给调用端：

![](https://goframe.org/markdown/1a8b7fecfb331ebe454633ac06b27592.png)

## 延伸阅读

- [打造高性能实时通信：Go语言SSE实现指南](https://goframe.org/articles/go-sse-implementation-guide)

## 注意事项

1. **在规范路由控制器中获取 `Request`**：可以通过 `g.RequestFromCtx(ctx)` 获取当前请求的 `*ghttp.Request` 对象。
2. **与内置中间件的兼容性（无需盲目调用 `r.ExitAll()`）**：
   - 内置 `ghttp.MiddlewareHandlerResponse` 在检测到 `r.Response.BufferLength() > 0 || r.Response.BytesWritten() > 0`，或者响应头 `Content-Type` 为流式类型（`text/event-stream`、`application/octet-stream`、`multipart/x-mixed-replace`）时，会**自动跳过**统一 `JSON` 结构包装。
   - 内置 `ghttp.MiddlewareGzip`（自 `v2.10.5` 起）在检测到 `r.Response.IsHeaderWrote()` 为 `true`（即响应头已经随 `Flush()` 发往客户端）时，会**自动跳过** Gzip 压缩，避免破坏流式传输。
   - 因此**不建议**在流式处理函数中盲目调用 `r.ExitAll()`，否则会导致 `HookAfterServe`、`HookBeforeOutput`、`HookAfterOutput` 等后置回调被跳过，也可能影响日志或监控类中间件的正常统计。
   - 如果项目中使用了**自定义**的统一响应包装中间件，只需在后置逻辑中参考 `MiddlewareHandlerResponse` 增加对 `r.Response.BytesWritten() > 0`、`r.Response.IsHeaderWrote()` 或流式 `Content-Type` 的判断跳过即可。
3. **注意 `ServerConfig.WriteTimeout` 配置**：`ServerConfig.WriteTimeout` 默认值为 `0`（不超时）。在长连接流式输出（如 AI 对话流、实时日志、SSE 推送）场景下，**切勿将 `WriteTimeout` 设置过短**，否则底层 `net/http.Server` 会在超时到达时强制断开连接。若前面部署了 `Nginx` 等反向代理，也请关闭代理缓冲（例如设置响应头 `X-Accel-Buffering: no` 或配置 `proxy_buffering off;`）。
4. **及时感知客户端断开**：在流式推送循环中务必监听 `ctx.Done()`（或 `r.Context().Done()`），以便在客户端主动断开连接后立即释放服务端资源与 Goroutine。

## 参考资料

- [Server-Sent Events （SSE）](https://www.ruanyifeng.com/blog/2017/05/server-sent_events.html)
