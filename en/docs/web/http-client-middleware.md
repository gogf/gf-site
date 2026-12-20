---
title: "HTTPClient - Middleware"
url: "https://goframe.org/en/docs/web/http-client-middleware"
markdown_url: "https://goframe.org/en/docs/web/http-client-middleware.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to GoFrame HTTPClient (gclient) interceptors and middleware. Covers the HandlerFunc signature, Use registration and Next chain execution model, pre-middleware request rewriting and post-middleware response inspection/modification with SetBodyContent, plus a complete compilable server-and-client example demonstrating transparent API signature injection."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "Interceptor", "Middleware", "HandlerFunc", "Use", "Next", "SetBodyContent", "Client Request", "Parameter Validation", "Signature Generation", "API Security", "Request Interception"]
---

# HTTPClient - Middleware

## Introduction

`HTTPClient` provides a powerful interceptor/middleware mechanism that makes global request interception and enrichment straightforward—such as modifying or injecting request parameters, rewriting response payloads, adding authentication signatures, client-side validation, or centralized request logging. The middleware handler type and registration method are defined as follows:

```go
type HandlerFunc = func(c *Client, r *http.Request) (*Response, error)

func (c *Client) Use(handlers ...HandlerFunc) *Client
```

Inside a middleware handler, call `Next` to proceed to the next middleware or execute the underlying HTTP request:

```go
func (c *Client) Next(req *http.Request) (*Response, error)
```

:::tip
Clients created via `g.Client()`, `gclient.New()`, `gclient.NewWithTimeout()`, or `gclient.NewWithHttpClient()` automatically register built-in observability middleware (OpenTelemetry tracing and metrics) and service discovery middleware (see [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery)). Custom middlewares added via `Use` are appended after the built-in ones and execute in an onion model (first registered runs its pre-logic first and its post-logic last). Custom-middleware `gclient.Client` instances can also be injected into the client SDK; see [HTTPClient - Client SDK](https://goframe.org/en/docs/web/http-client-sdk).
:::

## Types of Middleware

Just like `HTTPServer` middleware, `HTTPClient` middleware is categorized into pre-middleware and post-middleware (a single handler can also perform both pre- and post-processing around `c.Next(r)`).

### Pre-middleware

Processing logic runs before `Next`, commonly used to inject headers, rewrite request bodies, or attach request signatures:

```go
c := g.Client()
c.Use(func(c *gclient.Client, r *http.Request) (resp *gclient.Response, err error) {
    // Custom pre-processing logic
    resp, err = c.Next(r)
    return resp, err
})
```

### Post-middleware

Processing logic runs after `Next`, commonly used to inspect status codes, log responses, or transform response bodies. If your post-middleware reads the response body, call `resp.SetBodyContent` to write the modified (or original) bytes back to `resp` so downstream callers can still read the body:

```go
c := g.Client()
c.Use(func(c *gclient.Client, r *http.Request) (resp *gclient.Response, err error) {
    resp, err = c.Next(r)
    if err != nil || resp == nil {
        return resp, err
    }
    // Read and optionally modify the response body, then write it back via SetBodyContent
    bodyBytes := resp.ReadAll()
    // ... inspect, decrypt, or transform bodyBytes as needed ...
    resp.SetBodyContent(bodyBytes)
    return resp, err
})
```

## Usage Example

Below is a complete, runnable example demonstrating how to attach a pre-middleware interceptor that inspects outgoing `JSON` payloads and automatically injects `appid`, `nonce`, `timestamp`, and a sorted-parameter `signature` field for API request signing.

### Server

The server parses the submitted `JSON` payload into a `map` and returns it as `JSON` to the client.

:::note
In production, the server should also verify the signature in its own middleware. Here we echo back the received parameters directly to keep the focus on the client interceptor.
:::

```go
package main

import (
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/ghttp"
)

func main() {
    s := g.Server()
    s.Group("/", func(group *ghttp.RouterGroup) {
        group.ALL("/", func(r *ghttp.Request) {
            r.Response.Write(r.GetMap())
        })
    })
    s.SetPort(8199)
    s.Run()
}
```

### Client

The client registers a pre-middleware via `c.Use`, uses the standard `io` and `encoding/json` packages to read and rewrite the request body with signature fields, and forwards the request with `c.Next(r)`.

```go
package main

import (
    "bytes"
    "encoding/json"
    "fmt"
    "io"
    "net/http"

    "github.com/gogf/gf/v2/container/garray"
    "github.com/gogf/gf/v2/crypto/gmd5"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/net/gclient"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/gtime"
    "github.com/gogf/gf/v2/util/gconv"
    "github.com/gogf/gf/v2/util/guid"
    "github.com/gogf/gf/v2/util/gutil"
)

const (
    appId     = "123"
    appSecret = "456"
)

// Inject unified API signature parameters
func injectSignature(jsonContent []byte) []byte {
    var m map[string]any
    if err := json.Unmarshal(jsonContent, &m); err != nil {
        return jsonContent
    }
    if len(m) > 0 {
        m["appid"] = appId
        m["nonce"] = guid.S()
        m["timestamp"] = gtime.Timestamp()
        var (
            keyArray   = garray.NewSortedStrArrayFrom(gutil.Keys(m))
            sigContent string
        )
        keyArray.Iterator(func(k int, v string) bool {
            sigContent += v
            sigContent += gconv.String(m[v])
            return true
        })
        m["signature"] = gmd5.MustEncryptString(gmd5.MustEncryptString(sigContent) + appSecret)
        if encoded, err := json.Marshal(m); err == nil {
            jsonContent = encoded
        }
    }
    return jsonContent
}

func main() {
    c := g.Client()
    c.Use(func(c *gclient.Client, r *http.Request) (resp *gclient.Response, err error) {
        if r.Body != nil {
            bodyBytes, err := io.ReadAll(r.Body)
            if err != nil {
                return nil, err
            }
            if len(bodyBytes) > 0 {
                // Inject signature parameters and replace the original request body
                bodyBytes = injectSignature(bodyBytes)
                r.Body = io.NopCloser(bytes.NewBuffer(bodyBytes))
                r.ContentLength = int64(len(bodyBytes))
            }
        }
        return c.Next(r)
    })
    content := c.ContentJson().PostContent(gctx.New(), "http://127.0.0.1:8199/", g.Map{
        "name": "goframe",
        "site": "https://goframe.org",
    })
    fmt.Println(content)
}
```

### Run Test

First, start the server:

```bash
$ go run server.go

  SERVER  | DOMAIN  | ADDRESS | METHOD | ROUTE |      HANDLER      | MIDDLEWARE
----------|---------|---------|--------|-------|-------------------|-------------
  default | default | :8199   | ALL    | /     | main.main.func1.1 |
----------|---------|---------|--------|-------|-------------------|-------------

2021-05-18 09:23:41.865 97906: http server started listening on [:8199]
```

Then, run the client:

```bash
$ go run client.go
{"appid":"123","name":"goframe","nonce":"12vd8tx23l6cbfz9k59xehk1002pixfo","signature":"578a90b67bdc63d551d6a18635307ba2","site":"https://goframe.org","timestamp":1621301076}
```

As shown above, the server automatically receives the additional `appid`, `nonce`, `timestamp`, and `signature` fields without cluttering the caller's request code.
