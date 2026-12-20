---
title: "HTTPClient - Proxy"
url: "https://goframe.org/en/docs/web/http-client-proxy"
markdown_url: "https://goframe.org/en/docs/web/http-client-proxy.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A practical guide to configuring HTTP and SOCKS5 proxy servers in GoFrame's HTTPClient (gclient). Covers SetProxy and chainable Proxy methods, authenticated proxy URL formats, default environment-variable proxy inheritance, the critical SOCKS5 requirement to call SetTimeout before SetProxy (or Timeout before Proxy), and complete examples with proper error handling and response closing."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "HTTP Client", "Proxy Settings", "SetProxy", "Proxy Method", "HTTP Proxy", "SOCKS5 Proxy", "SetTimeout", "Call Order", "Chained Call", "HTTP Request", "Transport"]
---

# HTTPClient - Proxy

## Proxy Settings

When sending requests with `HTTPClient`, you can configure a proxy server address `proxyURL` via the `SetProxy` or chainable `Proxy` methods. Both `http` and `socks5` proxies are supported in the formats `http://USER:PASSWORD@IP:PORT` (omit `USER:PASSWORD@` if no authentication is required) and `socks5://USER:PASSWORD@IP:PORT`.

Method list:

```go
func (c *Client) SetProxy(proxyURL string)
func (c *Client) Proxy(proxyURL string) *Client
```

:::warning
**Required Call Order for `SetTimeout` and `SetProxy` with SOCKS5 Proxies**:

When configuring a `socks5://` proxy, `SetProxy` immediately snapshots the current `c.Client.Timeout` into the underlying `SOCKS5` `net.Dialer`'s `Timeout` and `KeepAlive` fields. Calling `SetTimeout` **after** `SetProxy` will **not** update the SOCKS5 dialer timeout!

Always follow this ordering when using a `SOCKS5` proxy:
- In-place configuration: call `client.SetTimeout(...)` (or construct via `gclient.NewWithTimeout(...)`) **before** calling `client.SetProxy("socks5://...")`;
- Chained configuration: call `.Timeout(...)` **before** `.Proxy("socks5://...")` (e.g., `client.Timeout(5 * time.Second).Proxy("socks5://...")`).

For more details on timeout configuration, see [HTTPClient - Timeout & Retry](https://goframe.org/en/docs/web/http-client-timeout-retry).
:::

:::note
1. If `proxyURL` is empty or fails URL parsing, `SetProxy` leaves the client proxy configuration unchanged.
2. `SetProxy` and `Proxy` only take effect when `c.Transport` is a `*http.Transport`. If you replaced `Transport` with a custom `http.RoundTripper` via `SetTransport`, handle proxying inside your custom transport; see [HTTPClient - Transport](https://goframe.org/en/docs/web/http-client-transport).
3. Clients created by `g.Client()`, `gclient.New()`, or `gclient.NewWithTimeout()` clone `http.DefaultTransport`, which defaults to `http.ProxyFromEnvironment` (respecting `HTTP_PROXY`, `HTTPS_PROXY`, and `NO_PROXY` environment variables when `SetProxy` is not called).
:::

## Normal Call Example

Using the `SetProxy` configuration method (setting timeout before proxy, handling errors, and closing the response):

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
    // Set timeout before configuring the proxy (required for SOCKS5 proxies)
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

## `SOCKS5` Proxy Example

If the proxy requires username/password authentication, embed the credentials directly in `proxyURL`:

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/net/gclient"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    // Use NewWithTimeout or call SetTimeout first so the SOCKS5 dialer captures the desired timeout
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

## Chained Call Example

Using the chainable `Proxy` method (place `Timeout` before `Proxy` in the chain as well):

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
