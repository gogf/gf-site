---
title: "HTTPClient - Transport"
url: "https://goframe.org/en/docs/web/http-client-transport"
markdown_url: "https://goframe.org/en/docs/web/http-client-transport.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-21"
description: "A comprehensive guide to customizing the underlying Transport of GoFrame's HTTPClient (gclient). Explains default Transport settings and why DisableKeepAlives must be set to false for connection pooling to take effect, plus SetTransport, v2.10.3 fine-grained transport timeouts, TLS verification and mTLS with SetTLSKeyCrt/SetTLSConfig/LoadKeyCrt, and Unix Socket transport."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "Transport", "SetTransport", "DisableKeepAlives", "Client Connection Pool", "MaxIdleConnsPerHost", "MaxConnsPerHost", "SetTransportTimeout", "SetResponseHeaderTimeout", "SetTLSHandshakeTimeout", "SetExpectContinueTimeout", "SetTLSKeyCrt", "SetTLSConfig", "LoadKeyCrt", "Unix Socket"]
---

# HTTPClient - Transport

## Introduction & Default `Transport` Settings

Because `gclient.Client` wraps and extends the standard library `http.Client`, all capabilities of `http.Client` and `http.Transport` are directly supported by `gclient.Client`.

When creating a client via `g.Client()`, `gclient.New()`, or `gclient.NewWithTimeout()`, the underlying `Transport` is cloned from `http.DefaultTransport` (inheriting standard defaults such as `Proxy: http.ProxyFromEnvironment`, `MaxIdleConns: 100`, `IdleConnTimeout: 90s`, `TLSHandshakeTimeout: 10s`, `ExpectContinueTimeout: 1s`, and `ForceAttemptHTTP2: true`), and then customized with the following defaults:

| **Transport Field** | **Default Value** | **Description** |
| --- | --- | --- |
| `TLSClientConfig` | `&tls.Config{InsecureSkipVerify: true}` | Skips `HTTPS` server certificate verification by default (for compatibility with self-signed certificates; in production, enable verification explicitly via `SetTLSConfig`) |
| `DisableKeepAlives` | `true` | Disables HTTP keep-alive connection reuse by default |
| `MaxIdleConnsPerHost` | `50` | Maximum idle connections kept per host (effective once keep-alives are enabled) |
| `MaxConnsPerHost` | `100` | Maximum total concurrent connections per host |

## Core Configuration Methods

In addition to adjusting fields on `client.Transport.(*http.Transport)` directly, `gclient` provides dedicated helper methods:

```go
// Replace the underlying RoundTripper (accepts *http.Transport or any custom http.RoundTripper)
func (c *Client) SetTransport(transport http.RoundTripper) *Client

// Fine-grained transport-phase timeouts (added in v2.10.3)
func (c *Client) SetTransportTimeout(responseHeaderTimeout, tlsHandshakeTimeout, expectContinueTimeout time.Duration) *Client
func (c *Client) SetResponseHeaderTimeout(t time.Duration) *Client
func (c *Client) SetTLSHandshakeTimeout(t time.Duration) *Client
func (c *Client) SetExpectContinueTimeout(t time.Duration) *Client

// TLS certificate loading and mutual TLS (mTLS) configuration
func LoadKeyCrt(crtFile, keyFile string) (*tls.Config, error)
func (c *Client) SetTLSKeyCrt(crtFile, keyFile string) error
func (c *Client) SetTLSConfig(tlsConfig *tls.Config) error
```

:::note
- `SetTransportTimeout`, `SetResponseHeaderTimeout`, `SetTLSHandshakeTimeout`, and `SetExpectContinueTimeout` take effect only when `c.Transport` is a `*http.Transport`. If you replaced `Transport` via `SetTransport` with a custom `http.RoundTripper`, these methods are safe no-ops.
- `SetTLSKeyCrt` and `SetTLSConfig` also require `c.Transport` to be a `*http.Transport`; otherwise they return an error.
:::

## Configuring Connection Pooling & Keep-Alive

:::warning
Because `gclient` sets `DisableKeepAlives: true` by default, modifying `MaxIdleConnsPerHost` **without** setting `DisableKeepAlives = false` will still close every connection immediately after each request—**the idle connection pool will not be used**! For high-frequency calls to the same backend host, always enable keep-alives explicitly.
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
        // Essential: set DisableKeepAlives to false so idle connections are pooled and reused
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

## Configuring Fine-Grained `Transport` Timeouts (`v2.10.3`)

In production, combine an overall request timeout with phase-level transport timeouts to avoid stalled response headers or hung TLS handshakes:

```go
client := gclient.NewWithTimeout(30 * time.Second)
// Configure all three at once: response header 5s, TLS handshake 5s, Expect: 100-continue 1s
client.SetTransportTimeout(5*time.Second, 5*time.Second, 1*time.Second)

// Or tune individual phase timeouts separately
client.SetResponseHeaderTimeout(8 * time.Second)
client.SetTLSHandshakeTimeout(3 * time.Second)
client.SetExpectContinueTimeout(1 * time.Second)
```

For full details on overall timeouts, per-request `Context` deadlines, and retry settings, see [HTTPClient - Timeout & Retry](https://goframe.org/en/docs/web/http-client-timeout-retry).

## Configuring `TLS` Verification & Mutual TLS (`mTLS`)

### 1. Enabling Strict HTTPS Server Certificate Verification

`gclient` defaults to `InsecureSkipVerify: true`. When calling public endpoints or enforcing strict certificate validation, configure TLS via `SetTLSConfig`:

```go
client := g.Client()
if err := client.SetTLSConfig(&tls.Config{
    InsecureSkipVerify: false,
    MinVersion:         tls.VersionTLS12,
}); err != nil {
    panic(err)
}
```

### 2. Configuring Client Certificates for Mutual TLS (`mTLS`)

`SetTLSKeyCrt` loads a client certificate and private key pair (calling `gclient.LoadKeyCrt` internally with `gfile.Search` path lookup). Starting from `v2.10.7`, `SetTLSKeyCrt` **inherits the existing `TLSClientConfig.InsecureSkipVerify` setting** of the underlying `*http.Transport` rather than forcing it to `true`—if server certificate verification was already enabled (`InsecureSkipVerify: false`) via `SetTLSConfig` or a custom `Transport`, it stays enabled after calling `SetTLSKeyCrt`:

```go
client := g.Client()
if err := client.SetTLSKeyCrt("certs/client.crt", "certs/client.key"); err != nil {
    panic(err)
}
```

For full mutual TLS that also verifies the server certificate against a custom CA, build the `*tls.Config` using `gclient.LoadKeyCrt`, attach `RootCAs`, set `InsecureSkipVerify = false`, and pass it to `SetTLSConfig`:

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

## Using `Unix Socket`

To communicate with a server over a `Unix Socket`, configure a custom `DialContext` using `SetTransport`. The following excerpt is adapted from a real project and is provided for reference:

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
