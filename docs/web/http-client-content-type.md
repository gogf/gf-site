---
title: "HTTPClient-自定义ContentType"
url: "https://goframe.org/docs/web/http-client-content-type"
markdown_url: "https://goframe.org/docs/web/http-client-content-type.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架HTTPClient（gclient）中使用SetContentType、ContentType、ContentJson与ContentXml配置请求Content-Type的方法，以及基于mime.ParseMediaType的自动参数编码规则：支持application/json与application/xml（含charset等参数）自动序列化map和struct，其他媒体类型自动表单URL编码。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "gclient", "ContentType", "SetContentType", "ContentJson", "ContentXml", "Json请求", "Xml请求", "自定义ContentType", "mime.ParseMediaType", "charset", "PostContent", "NoUrlEncode", "url encode"]
---

# HTTPClient-自定义ContentType

## 方法列表与编码规则

`gclient.Client` 提供了原地配置与链式调用两类方法设置请求头 `Content-Type`：

```go
func (c *Client) SetContentType(contentType string) *Client
func (c *Client) ContentType(contentType string) *Client
func (c *Client) ContentJson() *Client
func (c *Client) ContentXml() *Client
```

在构造请求参数时，客户端内部会通过标准库 `mime.ParseMediaType` 解析 `Content-Type` 中的基础媒体类型（自动忽略 `; charset=utf-8` 等附加参数；解析失败时回退使用原始头信息），并遵循以下编码规则：

| **解析后的媒体类型** | **`string` / `[]byte` 参数** | **`map` / `struct` 等其他类型参数** | **`GET` 请求发送位置** |
| --- | --- | --- | --- |
| `application/json`（含带 `charset` 参数） | 原样提交 | 自动序列化为 `JSON` 字符串 | 作为请求 `Body` 发送 |
| `application/xml`（含带 `charset` 参数） | 原样提交 | 自动编码为 `XML` 字符串 | 作为请求 `Body` 发送 |
| 其他类型（如 `application/x-www-form-urlencoded` 或未指定） | 原样提交 | 自动转换为表单键值对并执行 `url encode`（可通过 `NoUrlEncode()` 关闭） | 拼接到 URL Query 参数中（保留末尾 `#fragment`） |

:::note
下文示例中的 `http://order.svc/v1/order` 为内网域名或微服务名示例。如果希望通过 `GoFrame` 服务发现机制解析 `order.svc`，请注意自 `v2.9.0` 起 `gclient` 默认关闭服务发现，需显式调用 `SetDiscovery` 或链式 `Discovery` 开启，详见 [HTTPClient-服务发现与负载均衡](https://goframe.org/docs/web/http-client-discovery)。
:::

## 示例1，提交 `JSON` 请求

```go
g.Client().ContentJson().PostContent(ctx, "http://order.svc/v1/order", g.Map{
    "uid":         1,
    "sku_id":      10000,
    "amount":      19.99,
    "create_time": "2020-03-26 12:00:00",
})
```

通过调用 `ContentJson` 链式操作方法，该请求会将 `Content-Type` 设置为 `application/json`，并将 `g.Map` / 结构体等非字符串提交参数自动编码为 `JSON`：

```json
{"amount":19.99,"create_time":"2020-03-26 12:00:00","sku_id":10000,"uid":1}
```

## 示例2，提交 `XML` 请求

```go
g.Client().ContentXml().PostContent(ctx, "http://order.svc/v1/order", g.Map{
    "uid":         1,
    "sku_id":      10000,
    "amount":      19.99,
    "create_time": "2020-03-26 12:00:00",
})
```

通过调用 `ContentXml` 链式操作方法，该请求会将 `Content-Type` 设置为 `application/xml`，并将非字符串提交参数自动编码为 `XML`：

```xml
<doc><amount>19.99</amount><create_time>2020-03-26 12:00:00</create_time><sku_id>10000</sku_id><uid>1</uid></doc>
```

## 示例3，自定义 `ContentType`

我们可以通过 `ContentType`（或 `SetContentType`）方法自定义包含字符集等附加参数的 `Content-Type`。

### 自定义带 `charset` 的 `JSON` / `XML` 请求

客户端通过 `mime.ParseMediaType` 识别出基础媒体类型为 `application/json` 或 `application/xml` 后：
- 若传入 `map` / `struct` 等非字符串参数，依然会自动序列化为 `JSON` 或 `XML`；
- 若传入 `string` / `[]byte` 参数，则会直接将原始内容提交给服务端。

```go
// 传入 map/struct：自动序列化为 JSON 并携带自定义 Content-Type
g.Client().ContentType("application/json; charset=utf-8").PostContent(
    ctx,
    "http://order.svc/v1/order",
    g.Map{
        "uid":         1,
        "sku_id":      10000,
        "amount":      19.99,
        "create_time": "2020-03-26 12:00:00",
    },
)

// 传入已序列化的 JSON 字符串：直接原样提交
g.Client().ContentType("application/json; charset=utf-8").PostContent(
    ctx,
    "http://order.svc/v1/order",
    `{"uid":1,"sku_id":10000,"amount":19.99,"create_time":"2020-03-26 12:00:00"}`,
)
```

提交的请求体如下：

```json
{"uid":1,"sku_id":10000,"amount":19.99,"create_time":"2020-03-26 12:00:00"}
```

同理，自定义 `ContentType("application/xml; charset=utf-8")` 并传入 `g.Map` 或结构体时，也会自动编码为 `XML` 提交。

### 自定义表单或其他媒体类型

当媒体类型不是 `application/json` 或 `application/xml` 时，传入 `map`/`struct` 参数会自动执行 `url encode` 编码：

```go
g.Client().ContentType("application/x-www-form-urlencoded; charset=utf-8").GetContent(
    ctx,
    "http://order.svc/v1/order",
    g.Map{
        "category": 1,
        "sku_id":   10000,
    },
)
```

拼接到查询串中的参数如下：

```text
category=1&sku_id=10000
```

如果不希望客户端对表单或查询参数执行自动 `URL` 编码，可以在请求链中追加 `.NoUrlEncode()`（或调用 `client.SetNoUrlEncode(true)`）。
