---
title: "HTTPClient-自定义Cookie"
url: "https://goframe.org/docs/web/http-client-cookie"
markdown_url: "https://goframe.org/docs/web/http-client-cookie.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中gclient HTTP客户端自定义和管理Cookie的方法，包括原地设置SetCookie/SetCookieMap、链式克隆设置Cookie，以及自动保存与回传服务端Cookie的浏览器模式SetBrowserMode。通过完整的服务端和客户端示例演示如何正确发送、接收Cookie并及时关闭响应对象。"
keywords: ["HTTPClient", "gclient", "自定义Cookie", "GoFrame", "GoFrame框架", "SetCookie", "SetCookieMap", "Cookie", "SetBrowserMode", "浏览器模式", "HTTP客户端", "ghttp", "CookieJar", "会话保持", "服务端"]
---

# HTTPClient-自定义Cookie

## 基本介绍

`HTTP` 客户端（`gclient`）发起请求时可以自定义发送给服务端的 `Cookie` 内容，也支持开启浏览器模式自动保存与回传服务端返回的 `Cookie`。

相关方法列表：

```go
// 为当前客户端实例设置单个 Cookie（原地修改）
func (c *Client) SetCookie(key, value string) *Client

// 为当前客户端实例批量设置 Cookie（原地修改）
func (c *Client) SetCookieMap(m map[string]string) *Client

// 链式方法：克隆当前客户端并为本次请求链批量设置 Cookie
func (c *Client) Cookie(m map[string]string) *Client

// 开启浏览器模式：自动保存服务端返回的 Cookie 并在后续请求中自动携带
func (c *Client) SetBrowserMode(enabled bool) *Client
```

:::tip
- `SetCookie` / `SetCookieMap` 会直接修改当前 `Client` 实例；
- `Cookie` 为链式方法，会先调用 `Clone()` 克隆一个新实例，仅对当前请求链生效，适合在复用同一个 `Client` 并发发起请求时临时附加 `Cookie`；
- `SetBrowserMode(true)` 内部会为客户端创建标准库 `cookiejar.Jar`，常用于模拟登录态、自动保持服务端 `Session Cookie` 的场景。
:::

## 使用示例

下面通过一个简单的服务端和客户端示例，演示如何自定义及管理 `Cookie`。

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
		r.Response.Write(r.Cookie.Map())
	})
	s.SetPort(8199)
	s.Run()
}
```

作为演示，服务端逻辑很简单，直接将接收到的 `Cookie` 参数全部返回给客户端。

### 客户端

#### 1. 使用 `SetCookie` 方法

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	c := g.Client()
	c.SetCookie("name", "john")
	c.SetCookie("score", "100")
	r, err := c.Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

通过 `g.Client()` 创建一个 `HTTP` 客户端对象，并通过 `c.SetCookie` 方法设置自定义的 `Cookie` 参数 `name` 与 `score`。

#### 2. 使用 `SetCookieMap` 方法

`SetCookieMap` 可以批量设置 `Cookie` 键值对：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	c := g.Client()
	c.SetCookieMap(g.MapStrStr{
		"name":  "john",
		"score": "100",
	})
	r, err := c.Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

#### 3. 使用链式 `Cookie` 方法

如果只想为单次请求临时携带 `Cookie`，不影响原有客户端实例，可以使用链式 `Cookie` 方法：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	r, err := g.Client().Cookie(g.MapStrStr{
		"name":  "john",
		"score": "100",
	}).Get(gctx.New(), "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r.Close()
	fmt.Println(r.ReadAllString())
}
```

#### 4. 使用 `SetBrowserMode` 自动保存并回传服务端 `Cookie`

当客户端需要自动接收服务端通过 `Set-Cookie` 响应头下发的 `Cookie` 并在后续请求中自动携带时，可开启浏览器模式：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	ctx := gctx.New()
	c := g.Client().SetBrowserMode(true)

	// 第一次请求（如登录接口），服务端返回的 Set-Cookie 会自动保存在客户端 CookieJar 中
	r1, err := c.Post(ctx, "http://127.0.0.1:8199/login", g.Map{
		"username": "john",
		"password": "secret",
	})
	if err != nil {
		panic(err)
	}
	r1.Close()

	// 后续请求会自动携带服务端下发的 Cookie
	r2, err := c.Get(ctx, "http://127.0.0.1:8199/")
	if err != nil {
		panic(err)
	}
	defer r2.Close()
	fmt.Println(r2.ReadAllString())
}
```

### 执行结果

运行上述 `SetCookie` / `SetCookieMap` / `Cookie` 客户端代码后，终端将会打印出服务端的返回结果，如下：

```text
map[name:john score:100]
```

可以看到，服务端已经接收到了客户端自定义的 `Cookie` 参数。
