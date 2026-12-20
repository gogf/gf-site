---
title: "HTTPClient-自定义Header"
url: "https://goframe.org/docs/web/http-client-header"
markdown_url: "https://goframe.org/docs/web/http-client-header.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中gclient HTTP客户端自定义HTTP请求Header的方法，涵盖原地设置的SetHeader、SetHeaderMap、SetHeaderRaw和快捷设置User-Agent的SetAgent，以及链式调用方法Header与HeaderRaw。通过完整的服务端和客户端代码示例，展示如何传递自定义Header并正确关闭响应。"
keywords: ["HTTPClient", "gclient", "自定义Header", "GoFrame", "GoFrame框架", "SetHeader", "SetHeaderMap", "SetHeaderRaw", "SetAgent", "Header", "HeaderRaw", "User-Agent", "Span-Id", "Trace-Id", "HTTP请求", "客户端"]
---

# HTTPClient-自定义Header

## 基本介绍

`HTTP` 客户端（`gclient`）发起请求时可以自定义发送给服务端的 `Header` 内容，既支持原地修改当前客户端实例，也支持通过链式方法为单次请求附加自定义请求头。

相关方法列表：

```go
// 为当前客户端实例设置单个 Header（原地修改）
func (c *Client) SetHeader(key, value string) *Client

// 为当前客户端实例批量设置 Header（原地修改）
func (c *Client) SetHeaderMap(m map[string]string) *Client

// 为当前客户端实例通过原始多行文本设置 Header（原地修改）
func (c *Client) SetHeaderRaw(headers string) *Client

// 为当前客户端实例快捷设置 User-Agent 请求头（原地修改）
func (c *Client) SetAgent(agent string) *Client

// 链式方法：克隆当前客户端并为本次请求链批量设置 Header
func (c *Client) Header(m map[string]string) *Client

// 链式方法：克隆当前客户端并为本次请求链通过原始多行文本设置 Header
func (c *Client) HeaderRaw(headers string) *Client
```

:::tip
- `SetHeader` / `SetHeaderMap` / `SetHeaderRaw` / `SetAgent` 会直接修改当前 `Client` 实例；
- `Header` / `HeaderRaw` 为链式方法，内部会先调用 `Clone()` 克隆一个新实例，仅对当前请求链生效，不会影响原有客户端配置；
- 若在自定义 `Header` 中设置了 `Host` 字段，`gclient` 会自动将其同步到 `req.Host`。
:::

## 使用示例

下面来看一个客户端通过 `Header` 发送自定义消息头 `Span-Id` 与 `Trace-Id` 的示例。

### 服务端

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.BindHandler("/", func(r *ghttp.Request) {
		r.Response.Writef(
			"Span-Id:%s,Trace-Id:%s",
			r.Header.Get("Span-Id"),
			r.Header.Get("Trace-Id"),
		)
	})
	s.SetPort(8199)
	s.Run()
}
```

作为演示，服务端逻辑很简单，直接将接收到的 `Span-Id` 及 `Trace-Id` 请求头返回给客户端。

### 客户端

#### 1. 使用 `SetHeader` 与 `SetAgent` 方法

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	c := g.Client()
	c.SetAgent("MyCustomAgent/1.0")
	c.SetHeader("Span-Id", "0.0.1")
	c.SetHeader("Trace-Id", "NBC56410N97LJ016FQA")
	r, err := c.Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

通过 `g.Client()` 创建一个 `HTTP` 客户端对象，使用 `c.SetAgent` 快捷设置 `User-Agent`，并通过 `c.SetHeader` 设置自定义的 `Header` 信息。

#### 2. 使用 `SetHeaderRaw` 方法

通过原始的 `Header` 字符串（每行一个 `Key: Value`）可更直观地批量设置请求头：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	c := g.Client()
	c.SetHeaderRaw(`
		Referer: https://localhost
		Span-Id: 0.0.1
		Trace-Id: NBC56410N97LJ016FQA
		User-Agent: MyTestClient
	`)
	r, err := c.Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

#### 3. 使用链式 `Header` / `HeaderRaw` 方法

当需要复用客户端实例且仅针对单次请求设置自定义请求头时，推荐使用链式方法 `Header` 或 `HeaderRaw`：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	c := g.Client()

	// 通过 map 链式设置 Header
	r, err := c.Header(g.MapStrStr{
		"Span-Id":  "0.0.1",
		"Trace-Id": "NBC56410N97LJ016FQA",
	}).Get(ctx, "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

### 执行结果

客户端代码执行后，终端将会打印出服务端的返回结果，如下：

```text
Span-Id:0.0.1,Trace-Id:NBC56410N97LJ016FQA
```
