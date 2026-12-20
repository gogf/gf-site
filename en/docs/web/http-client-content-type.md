---
title: "HTTPClient - ContentType"
url: "https://goframe.org/en/docs/web/http-client-content-type"
markdown_url: "https://goframe.org/en/docs/web/http-client-content-type.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Web Server"
category: "Web Server / HTTPClient"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to customizing request Content-Type in GoFrame's HTTPClient (gclient) using SetContentType, ContentType, ContentJson, and ContentXml. Explains the mime.ParseMediaType-based automatic encoding rules: automatic JSON and XML marshaling for maps and structs even with charset parameters, and URL-encoded form serialization for other media types."
keywords: ["GoFrame", "GoFrame Framework", "HTTPClient", "gclient", "ContentType", "SetContentType", "ContentJson", "ContentXml", "Json Request", "Xml Request", "Custom ContentType", "mime.ParseMediaType", "charset", "PostContent", "NoUrlEncode", "url encode"]
---

# HTTPClient - ContentType

## Methods & Encoding Rules

`gclient.Client` provides both in-place and chainable methods for configuring the `Content-Type` header:

```go
func (c *Client) SetContentType(contentType string) *Client
func (c *Client) ContentType(contentType string) *Client
func (c *Client) ContentJson() *Client
func (c *Client) ContentXml() *Client
```

When encoding request parameters, the client parses the base media type via the standard library `mime.ParseMediaType` (ignoring optional parameters such as `; charset=utf-8`, and falling back to the raw header value if parsing fails) and applies the following rules:

| **Resolved Media Type** | **`string` / `[]byte` Payload** | **`map` / `struct` / Other Types** | **Placement for `GET` Requests** |
| --- | --- | --- | --- |
| `application/json` (including with `charset`) | Sent as-is | Automatically marshaled to `JSON` | Sent as request `Body` |
| `application/xml` (including with `charset`) | Sent as-is | Automatically encoded to `XML` | Sent as request `Body` |
| Any other type (e.g., `application/x-www-form-urlencoded` or unset) | Sent as-is | Converted to `key=value` pairs and URL-encoded (disable with `NoUrlEncode()`) | Appended to URL query string (preserving trailing `#fragment`) |

:::note
`http://order.svc/v1/order` in the examples below illustrates an internal hostname or microservice name. If you want `GoFrame` service discovery to resolve `order.svc`, note that starting in `v2.9.0` service discovery is disabled by default on `gclient` and must be enabled explicitly with `SetDiscovery` or `Discovery`. See [HTTPClient - Service Discovery & Load Balancing](https://goframe.org/en/docs/web/http-client-discovery).
:::

## Example 1: Submit a `JSON` Request

```go
g.Client().ContentJson().PostContent(ctx, "http://order.svc/v1/order", g.Map{
    "uid":         1,
    "sku_id":      10000,
    "amount":      19.99,
    "create_time": "2020-03-26 12:00:00",
})
```

Calling the chainable `ContentJson` method sets `Content-Type` to `application/json` and automatically encodes non-string parameters (such as `g.Map` or structs) into `JSON`:

```json
{"amount":19.99,"create_time":"2020-03-26 12:00:00","sku_id":10000,"uid":1}
```

## Example 2: Submit an `XML` Request

```go
g.Client().ContentXml().PostContent(ctx, "http://order.svc/v1/order", g.Map{
    "uid":         1,
    "sku_id":      10000,
    "amount":      19.99,
    "create_time": "2020-03-26 12:00:00",
})
```

Calling the chainable `ContentXml` method sets `Content-Type` to `application/xml` and automatically encodes non-string parameters into `XML`:

```xml
<doc><amount>19.99</amount><create_time>2020-03-26 12:00:00</create_time><sku_id>10000</sku_id><uid>1</uid></doc>
```

## Example 3: Custom `ContentType`

Use `ContentType` (or `SetContentType`) to specify a custom `Content-Type` header, including extra parameters such as `charset=utf-8`.

### Custom `JSON` / `XML` with `charset`

Because `gclient` extracts the base media type via `mime.ParseMediaType`, headers like `application/json; charset=utf-8` or `application/xml; charset=utf-8` still automatically serialize `map`/`struct` payloads into `JSON` or `XML`, while `string`/`[]byte` payloads are sent directly as-is:

```go
// Passing a map/struct: automatically marshaled to JSON with the custom Content-Type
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

// Passing a pre-encoded JSON string: submitted directly as-is
g.Client().ContentType("application/json; charset=utf-8").PostContent(
    ctx,
    "http://order.svc/v1/order",
    `{"uid":1,"sku_id":10000,"amount":19.99,"create_time":"2020-03-26 12:00:00"}`,
)
```

Submitted request body:

```json
{"uid":1,"sku_id":10000,"amount":19.99,"create_time":"2020-03-26 12:00:00"}
```

Similarly, passing a `g.Map` or struct with `ContentType("application/xml; charset=utf-8")` automatically encodes it to `XML`.

### Custom Form or Other Media Types

When the resolved media type is neither `application/json` nor `application/xml`, `map`/`struct` payloads are automatically URL-encoded:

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

Parameters appended to the query string:

```text
category=1&sku_id=10000
```

To skip automatic URL encoding for form or query parameters, chain `.NoUrlEncode()` (or call `client.SetNoUrlEncode(true)`).
