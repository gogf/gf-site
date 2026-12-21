---
title: "HTTPClient-自定义Transport"
url: "https://goframe.org/docs/web/http-client-transport"
markdown_url: "https://goframe.org/docs/web/http-client-transport.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-21"
description: "详细介绍在GoFrame框架中自定义HTTPClient（gclient）底层Transport的完整用法。解析默认Transport配置与长连接池复用必须将DisableKeepAlives设为false的关键要点，涵盖SetTransport、v2.10.3新增的Transport细粒度超时配置方法、SetTLSKeyCrt/SetTLSConfig/LoadKeyCrt双向TLS认证与证书校验，以及Unix Socket通信实战示例。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "gclient", "Transport", "SetTransport", "DisableKeepAlives", "客户端连接池", "MaxIdleConnsPerHost", "MaxConnsPerHost", "SetTransportTimeout", "SetResponseHeaderTimeout", "SetTLSHandshakeTimeout", "SetExpectContinueTimeout", "SetTLSKeyCrt", "SetTLSConfig", "LoadKeyCrt", "Unix Socket"]
---

# HTTPClient-自定义Transport

## 基本介绍与默认 `Transport` 配置

由于 `gclient.Client` 内部封装扩展于标准库的 `http.Client` 对象，因此标准库 `http.Client` 与 `http.Transport` 支持的所有特性，`gclient.Client` 均完全支持。

通过 `g.Client()`、`gclient.New()` 或 `gclient.NewWithTimeout()` 创建客户端时，底层 `Transport` 会先从标准库 `http.DefaultTransport` 克隆（自动继承 `Proxy: http.ProxyFromEnvironment`、`MaxIdleConns: 100`、`IdleConnTimeout: 90s`、`TLSHandshakeTimeout: 10s`、`ExpectContinueTimeout: 1s`、`ForceAttemptHTTP2: true` 等默认设置），再覆盖应用以下默认参数：

| **Transport 字段** | **默认值** | **说明** |
| --- | --- | --- |
| `TLSClientConfig` | `&tls.Config{InsecureSkipVerify: true}` | 默认跳过服务端 `HTTPS` 证书校验（仅用于兼容自签名证书，生产环境建议通过 `SetTLSConfig` 显式开启校验） |
| `DisableKeepAlives` | `true` | 默认关闭 `Keep-Alive` 长连接复用 |
| `MaxIdleConnsPerHost` | `50` | 每个目标主机的最大空闲连接数（开启长连接后生效） |
| `MaxConnsPerHost` | `100` | 每个目标主机的最大并发连接总数 |

## 核心配套配置方法

除直接对 `client.Transport.(*http.Transport)` 进行字段调整外，`gclient` 提供了一系列配套封装方法：

```go
// 替换底层 RoundTripper（支持自定义 *http.Transport 或第三方 RoundTripper）
func (c *Client) SetTransport(transport http.RoundTripper) *Client

// Transport 阶段细粒度超时配置（v2.10.3 新增）
func (c *Client) SetTransportTimeout(responseHeaderTimeout, tlsHandshakeTimeout, expectContinueTimeout time.Duration) *Client
func (c *Client) SetResponseHeaderTimeout(t time.Duration) *Client
func (c *Client) SetTLSHandshakeTimeout(t time.Duration) *Client
func (c *Client) SetExpectContinueTimeout(t time.Duration) *Client

// TLS 证书加载与双向认证（mTLS）配置
func LoadKeyCrt(crtFile, keyFile string) (*tls.Config, error)
func (c *Client) SetTLSKeyCrt(crtFile, keyFile string) error
func (c *Client) SetTLSConfig(tlsConfig *tls.Config) error
```

:::note
- `SetTransportTimeout`、`SetResponseHeaderTimeout`、`SetTLSHandshakeTimeout`、`SetExpectContinueTimeout` 仅当 `c.Transport` 为 `*http.Transport` 时生效；若通过 `SetTransport` 替换为了自定义的 `http.RoundTripper`，这些方法将安全无操作（no-op）。
- `SetTLSKeyCrt` 与 `SetTLSConfig` 同样要求 `c.Transport` 为 `*http.Transport`，否则会返回错误。
:::

## 设置客户端连接池与开启长连接复用

:::warning
由于 `gclient` 默认将 `DisableKeepAlives` 设为 `true`，如果**仅修改** `MaxIdleConnsPerHost` 而未将 `DisableKeepAlives` 设为 `false`，每次请求结束后连接仍会被直接关闭，**空闲连接池实际上不会生效**！在高频调用同一后端服务的场景下，请务必显式开启长连接复用。
:::

```go
package main

import (
    "fmt"
    "net/http"
    "sync"
    "time"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx    = gctx.New()
        client = g.Client()
    )

    if transport, ok := client.Transport.(*http.Transport); ok {
        // 关键：必须将 DisableKeepAlives 设为 false，连接池才会复用空闲长连接
        transport.DisableKeepAlives = false
        transport.MaxIdleConns = 100
        transport.MaxIdleConnsPerHost = 10
        transport.MaxConnsPerHost = 100
        transport.IdleConnTimeout = 90 * time.Second
    }

    var wg sync.WaitGroup
    for i := 0; i < 5; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            r, err := client.Get(ctx, "http://127.0.0.1:8999/var/json")
            if err != nil {
                fmt.Println(err)
                return
            }
            defer r.Close()
            fmt.Println(r.ReadAllString())
        }()
    }
    wg.Wait()
}
```

## 配置 `Transport` 阶段细粒度超时（`v2.10.3`）

在生产环境中，建议结合整体超时与 `Transport` 阶段细粒度超时，避免后端缓慢响应头或 TLS 握手异常长期阻塞连接：

```go
client := gclient.NewWithTimeout(30 * time.Second)
// 一次性配置：响应头超时 5s、TLS 握手超时 5s、Expect: 100-continue 超时 1s
client.SetTransportTimeout(5*time.Second, 5*time.Second, 1*time.Second)

// 也可按需单独调整某一项
client.SetResponseHeaderTimeout(8 * time.Second)
client.SetTLSHandshakeTimeout(3 * time.Second)
client.SetExpectContinueTimeout(1 * time.Second)
```

关于整体超时、单次 `Context` 超时及失败重试的完整说明，请参考 [HTTPClient-超时与重试](https://goframe.org/docs/web/http-client-timeout-retry)。

## 配置 `TLS` 证书校验与双向认证（`mTLS`）

### 1. 开启严格的 HTTPS 服务端证书校验

`gclient` 默认设置 `InsecureSkipVerify: true`。在访问公网或要求严格校验服务端证书的场景下，可通过 `SetTLSConfig` 开启校验：

```go
client := g.Client()
if err := client.SetTLSConfig(&tls.Config{
    InsecureSkipVerify: false,
    MinVersion:         tls.VersionTLS12,
}); err != nil {
    panic(err)
}
```

### 2. 配置客户端证书实现双向 TLS（`mTLS`）

使用 `SetTLSKeyCrt` 可快速加载客户端证书与私钥文件（内部调用 `gclient.LoadKeyCrt` 并通过 `gfile.Search` 查找文件路径）。自 `v2.10.7` 起，`SetTLSKeyCrt` 会**继承底层 `*http.Transport` 原有的 `TLSClientConfig.InsecureSkipVerify` 设置**，不再强制将其覆盖为 `true`——如果此前已通过 `SetTLSConfig` 或自定义 `Transport` 开启了服务端证书校验（`InsecureSkipVerify: false`），调用 `SetTLSKeyCrt` 后仍会保持严格校验：

```go
client := g.Client()
if err := client.SetTLSKeyCrt("certs/client.crt", "certs/client.key"); err != nil {
    panic(err)
}
```

若需要同时校验服务端自签 CA 证书（完整双向认证），可先调用 `gclient.LoadKeyCrt` 生成 `*tls.Config`，再补充 `RootCAs` 与 `InsecureSkipVerify: false` 后传入 `SetTLSConfig`：

```go
tlsConfig, err := gclient.LoadKeyCrt("certs/client.crt", "certs/client.key")
if err != nil {
    panic(err)
}
caCert, err := os.ReadFile("certs/ca.crt")
if err != nil {
    panic(err)
}
caPool := x509.NewCertPool()
caPool.AppendCertsFromPEM(caCert)

tlsConfig.RootCAs = caPool
tlsConfig.InsecureSkipVerify = false
tlsConfig.MinVersion = tls.VersionTLS12

client := g.Client()
if err = client.SetTLSConfig(tlsConfig); err != nil {
    panic(err)
}
```

## 使用 `Unix Socket`

客户端和服务端使用 `Unix Socket` 通信时，可通过 `SetTransport` 注入自定义 `DialContext` 实现。以下代码为真实项目代码摘选，无法独立运行，仅作参考：

```go
func (*Guardian) ConvertContainerPathToHostPath(
    ctx context.Context, namespace, podName, containerName, containerPath string,
) (string, error) {
    var (
        client = g.Client()
        url    = "http://localhost/api/v1/pod/path"
        req    = webservice.HostPathInfoReq{
            Namespace:     namespace,
            PodName:       podName,
            ContainerName: containerName,
            ContainerPath: containerPath,
        }
        res *webservice.HostPathInfoRes
    )
    client.SetTransport(&http.Transport{
        DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
            return (&net.Dialer{}).DialContext(ctx, "unix", serviceSocketPath)
        },
    })
    err := client.ContentJson().GetVar(ctx, url, req).Scan(&res)
    if err != nil {
        return "", gerror.Wrapf(
            err,
            `request guardian failed for url: %s, req: %s`,
            url, gjson.MustEncodeString(req),
        )
    }
    if res == nil {
        return "", gerror.Newf(
            `nil response from guardian request url: %s, req: %s`,
            url, gjson.MustEncodeString(req),
        )
    }
    return res.HostPath, nil
}
```
