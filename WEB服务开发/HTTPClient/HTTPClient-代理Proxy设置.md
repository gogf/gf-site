---
title: "HTTPClient-代理Proxy设置"
url: "https://goframe.org/WEB服务开发/HTTPClient/HTTPClient-代理Proxy设置"
markdown_url: "https://goframe.org/WEB服务开发/HTTPClient/HTTPClient-代理Proxy设置.md"
locale: "zh-Hans"
version: "2.2.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "代理 Proxy 设置"
---

# HTTPClient-代理Proxy设置

## 代理 `Proxy` 设置

HTTP客户端发起请求时可以设置代理服务器地址 `proxyURL`，该该特性使用 `SetProxy*` 相关方法实现。代理主要支持 `http` 和 `socks5` 两种形式，分别为 `http://USER:PASSWORD@IP:PORT` 或 `socks5://USER:PASSWORD@IP:PORT` 形式。

方法列表：

```go
func (c *Client) SetProxy(proxyURL string)
func (c *Client) Proxy(proxyURL string) *Client
```

我们来看下客户端设置 `proxyURL` 的示例。

## 普通调用示例

使用 `SetProxy` 配置方法。

```go
client := g.Client()
client.SetProxy("http://127.0.0.1:1081")
client.SetTimeout(5 * time.Second)
response, err := client.Get(gctx.New(), "https://api.ip.sb/ip")
if err != nil {
    fmt.Println(err)
}
response.RawDump()
```

## 链式调用示例

使用 `Proxy` 链式方法。

```go
client := g.Client()
response, err := client.Proxy("http://127.0.0.1:1081").Get(gctx.New(), "https://api.ip.sb/ip")
if err != nil {
    fmt.Println(err)
}
fmt.Println(response.RawResponse())
```
