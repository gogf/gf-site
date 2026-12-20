---
title: "HTTPClient-代理Proxy设置"
url: "https://goframe.org/docs/web/http-client-proxy"
markdown_url: "https://goframe.org/docs/web/http-client-proxy.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架HTTPClient（gclient）中配置HTTP与SOCKS5代理服务器地址的方法。涵盖SetProxy配置方法与Proxy链式调用、支持鉴权的代理URL格式、默认环境变量代理继承机制，重点提示SOCKS5代理下必须先调用SetTimeout再调用SetProxy（或先Timeout后Proxy）的顺序要求，并提供完整的错误处理与资源关闭示例。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "gclient", "HTTP客户端", "代理设置", "SetProxy", "Proxy方法", "http代理", "socks5代理", "SetTimeout", "调用顺序", "链式调用", "HTTP请求", "Transport"]
---

# HTTPClient-代理Proxy设置

## 代理 `Proxy` 设置

`HTTP` 客户端发起请求时可以通过 `SetProxy` 或链式 `Proxy` 方法设置代理服务器地址 `proxyURL`，该特性支持 `http` 和 `socks5` 两种代理协议，地址格式为 `http://USER:PASSWORD@IP:PORT`（无鉴权时可省略 `USER:PASSWORD@`）或 `socks5://USER:PASSWORD@IP:PORT`。

方法列表：

```go
func (c *Client) SetProxy(proxyURL string)
func (c *Client) Proxy(proxyURL string) *Client
```

:::warning
**SOCKS5 代理下超时与代理的调用顺序要求**：

在配置 `socks5://` 代理时，`SetProxy` 会在执行瞬间读取当前的 `c.Client.Timeout` 并将其固化到 `SOCKS5` 拨号器（`net.Dialer`）的 `Timeout` 与 `KeepAlive` 参数中。如果在调用 `SetProxy` 之后再调用 `SetTimeout`，**SOCKS5 的连接拨号超时不会同步更新**！

因此，使用 `SOCKS5` 代理时请务必遵循以下顺序：
- 普通配置：**先**调用 `client.SetTimeout(...)`（或使用 `gclient.NewWithTimeout(...)` 创建客户端），**再**调用 `client.SetProxy("socks5://...")`；
- 链式调用：**先**调用 `.Timeout(...)`，**再**调用 `.Proxy("socks5://...")`（例如 `client.Timeout(5 * time.Second).Proxy("socks5://...")`）。

更多超时控制细节请参考 [HTTPClient-超时与重试](https://goframe.org/docs/web/http-client-timeout-retry)。
:::

:::note
1. 若 `proxyURL` 为空字符串或解析失败，`SetProxy` 不会修改客户端代理配置。
2. `SetProxy` / `Proxy` 仅在客户端底层的 `c.Transport` 为 `*http.Transport` 类型时生效；如果通过 `SetTransport` 替换为了自定义的 `http.RoundTripper`，则需要在自定义 `Transport` 内部自行处理代理逻辑，详见 [HTTPClient-自定义Transport](https://goframe.org/docs/web/http-client-transport)。
3. 通过 `g.Client()`、`gclient.New()` 或 `gclient.NewWithTimeout()` 创建的客户端默认克隆自 `http.DefaultTransport`，未显式调用 `SetProxy` 时会自动继承标准库的 `http.ProxyFromEnvironment`（即遵循 `HTTP_PROXY` / `HTTPS_PROXY` / `NO_PROXY` 环境变量）。
:::

## 普通调用示例

使用 `SetProxy` 配置方法（先设置超时，再设置代理，并正确处理错误与关闭响应）：

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    client := g.Client()
    // 建议先设置超时，再设置代理（尤其是 SOCKS5 代理必须保证此顺序）
    client.SetTimeout(5 * time.Second)
    client.SetProxy("http://127.0.0.1:1081")

    response, err := client.Get(gctx.New(), "https://api.ip.sb/ip")
    if err != nil {
        fmt.Println(err)
        return
    }
    defer response.Close()

    response.RawDump()
}
```

## `SOCKS5` 代理示例

若代理服务器启用了用户名密码认证，可直接在 `proxyURL` 中指定：

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/net/gclient"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    // 使用 NewWithTimeout 或先调用 SetTimeout，确保 SOCKS5 拨号器捕获到正确的超时时间
    client := gclient.NewWithTimeout(5 * time.Second)
    client.SetProxy("socks5://user:password@127.0.0.1:1080")

    response, err := client.Get(gctx.New(), "https://api.ip.sb/ip")
    if err != nil {
        fmt.Println(err)
        return
    }
    defer response.Close()

    fmt.Println(response.ReadAllString())
}
```

## 链式调用示例

使用 `Proxy` 链式方法（链式调用同样推荐将 `Timeout` 放在 `Proxy` 之前）：

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    client := g.Client()
    response, err := client.Timeout(5 * time.Second).
        Proxy("http://127.0.0.1:1081").
        Get(gctx.New(), "https://api.ip.sb/ip")
    if err != nil {
        fmt.Println(err)
        return
    }
    defer response.Close()

    fmt.Println(response.RawResponse())
}
```
