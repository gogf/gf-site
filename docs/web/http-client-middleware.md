---
title: "HTTPClient-拦截器/中间件"
url: "https://goframe.org/docs/web/http-client-middleware"
markdown_url: "https://goframe.org/docs/web/http-client-middleware.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中HTTPClient（gclient）拦截器与中间件机制，包括HandlerFunc签名、Use注册与Next链式执行模型、前置中间件修改请求体与后置中间件配合SetBodyContent改写响应体的标准写法，并通过完整的服务端与客户端签名注入可编译示例演示如何安全实现接口参数签名校验。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "gclient", "拦截器", "中间件", "HandlerFunc", "Use", "Next", "SetBodyContent", "客户端请求", "参数校验", "签名生成", "接口安全", "请求拦截"]
---

# HTTPClient-拦截器/中间件

## 基本介绍

`HTTPClient` 支持强大的拦截器/中间件特性，该特性使得对客户端的全局请求拦截及注入成为可能，例如修改/注入提交参数、修改/注入返回参数、统一添加鉴权签名、基于客户端的参数校验或统一日志记录等。中间件的处理器类型与注入方法定义如下：

```go
type HandlerFunc = func(c *Client, r *http.Request) (*Response, error)

func (c *Client) Use(handlers ...HandlerFunc) *Client
```

在中间件中通过 `Next` 方法执行下一个中间件或最终发起 HTTP 请求，`Next` 方法定义如下：

```go
func (c *Client) Next(req *http.Request) (*Response, error)
```

:::tip
通过 `g.Client()`、`gclient.New()`、`gclient.NewWithTimeout()` 或 `gclient.NewWithHttpClient()` 创建的客户端默认已内置注册了可观测性中间件（OpenTelemetry 链路追踪与指标采集）及服务发现中间件（详见 [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)）。开发者通过 `Use` 注册的自定义中间件会按注册顺序追加在内置中间件之后执行，并遵循洋葱模型（先注册的中间件先执行前置逻辑、后执行后置逻辑）。使用客户端 SDK 时也支持注入带自定义中间件的 `gclient.Client`，详见 [HTTPClient-客户端SDK](https://goframe.org/docs/web/http-client-sdk)。
:::

## 中间件类型

`HTTPClient` 中间件功能同 `HTTPServer` 的中间件功能类似，同样分为前置中间件和后置中间件两种（也可在同一个中间件中同时包含前置与后置逻辑）。

### 前置中间件

处理逻辑位于 `Next` 方法之前，常用于注入公共 Header、重写请求参数或生成请求签名，格式形如：

```go
c := g.Client()
c.Use(func(c *gclient.Client, r *http.Request) (resp *gclient.Response, err error) {
    // 自定义前置处理逻辑
    resp, err = c.Next(r)
    return resp, err
})
```

### 后置中间件

处理逻辑位于 `Next` 方法之后，常用于统一检查响应状态码、记录响应日志或改写响应体内容。若在后置中间件中读取了响应体，可以调用 `resp.SetBodyContent` 将处理后的内容（或原始内容）写回 `resp`，确保后续调用方仍能正常读取：

```go
c := g.Client()
c.Use(func(c *gclient.Client, r *http.Request) (resp *gclient.Response, err error) {
    resp, err = c.Next(r)
    if err != nil || resp == nil {
        return resp, err
    }
    // 读取并按需修改响应体，通过 SetBodyContent 写回响应对象
    bodyBytes := resp.ReadAll()
    // ... 对 bodyBytes 进行统一解析、解密或脱敏处理 ...
    resp.SetBodyContent(bodyBytes)
    return resp, err
})
```

## 使用示例

下面通过一个完整的可运行代码示例演示如何使用拦截器：客户端在发起请求前通过前置中间件拦截提交的 `JSON` 数据，自动注入 `appid`、`nonce`、`timestamp` 及基于参数排序计算的 `signature` 签名字段，实现简易的接口参数安全校验。

### 服务端

服务端的逻辑很简单，将客户端提交的 `JSON` 参数按照 `map` 解析后再以 `JSON` 字符串返回给客户端。

:::note
实际生产环境中，服务端通常也需要通过中间件对签名进行校验，此处为了聚焦演示客户端拦截器，直接将服务端接收到的参数原样返回。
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

### 客户端

客户端通过 `c.Use` 注册前置中间件，使用标准库 `io` 与 `encoding/json` 读取并改写请求体，注入签名相关参数后再通过 `c.Next(r)` 发送请求。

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

// 注入统一的接口签名参数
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
                // 注入签名相关参数，修改 Request 原有的提交参数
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

### 运行测试

先运行服务端：

```bash
$ go run server.go

  SERVER  | DOMAIN  | ADDRESS | METHOD | ROUTE |      HANDLER      | MIDDLEWARE
----------|---------|---------|--------|-------|-------------------|-------------
  default | default | :8199   | ALL    | /     | main.main.func1.1 |
----------|---------|---------|--------|-------|-------------------|-------------

2021-05-18 09:23:41.865 97906: http server started listening on [:8199]
```

再运行客户端：

```bash
$ go run client.go
{"appid":"123","name":"goframe","nonce":"12vd8tx23l6cbfz9k59xehk1002pixfo","signature":"578a90b67bdc63d551d6a18635307ba2","site":"https://goframe.org","timestamp":1621301076}
```

可以看到，服务端接收到的参数自动多了几项，包括 `appid`、`nonce`、`timestamp` 与 `signature`，实现了对业务代码无侵入的统一签名参数注入。
