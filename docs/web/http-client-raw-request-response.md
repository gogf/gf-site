---
title: "HTTPClient-请求信息打印"
url: "https://goframe.org/docs/web/http-client-raw-request-response"
markdown_url: "https://goframe.org/docs/web/http-client-raw-request-response.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中gclient HTTP客户端获取和打印原始HTTP请求与响应信息的方法，包括Raw、RawDump、RawRequest和RawResponse，便于开发与接口调试。示例展示如何发送POST请求、及时关闭Response对象，以及当前版本默认User-Agent格式的完整终端输出。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "gclient", "HTTP客户端", "请求信息打印", "原始请求", "原始响应", "Raw", "RawDump", "RawRequest", "RawResponse", "调试", "User-Agent", "HTTP请求", "Web开发"]
---

# HTTPClient-请求信息打印

## 基本介绍

`HTTP` 客户端（`gclient`）支持获取与打印 `HTTP` 请求的原始输入与输出信息，便于日常开发和接口调试，相关方法如下：

```go
func (r *Response) Raw() string
func (r *Response) RawDump()
func (r *Response) RawRequest() string
func (r *Response) RawResponse() string
```

可以看到，这些方法均绑定在 `Response` 对象上，也就是说必须在请求执行完成后才能获取或打印。同时，调用 `RawResponse` / `Raw` / `RawDump` 内部读取响应体后会自动重新包装 `Response.Body`，不会影响后续再次读取响应内容。

## 使用示例

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	response, err := g.Client().Post(
		gctx.New(),
		"https://goframe.org",
		g.Map{
			"name": "john",
		},
	)
	if err != nil {
		panic(err)
	}
	defer response.Close()
	response.RawDump()
}
```

执行后，终端输出类似如下：

```text
+---------------------------------------------+
|                   REQUEST                   |
+---------------------------------------------+
POST / HTTP/1.1
Host: goframe.org
User-Agent: GClient v2.10.6 at my-hostname
Content-Length: 9
Content-Type: application/x-www-form-urlencoded
Accept-Encoding: gzip

name=john

+---------------------------------------------+
|                   RESPONSE                  |
+---------------------------------------------+
HTTP/1.1 405 Method Not Allowed
Connection: close
Transfer-Encoding: chunked
Allow: GET
Cache-Control: no-store
Content-Security-Policy: frame-ancestors 'self'
Content-Type: text/html;charset=UTF-8
Date: Fri, 03 Dec 2021 09:43:29 GMT
Expires: Thu, 01 Jan 1970 00:00:00 GMT
Server: nginx
...
```

:::tip
`gclient` 默认生成的 `User-Agent` 格式为 `GClient <gf.VERSION> at <hostname>`（例如 `GClient v2.10.6 at my-hostname`），如需修改可通过 `SetAgent` 或 `SetHeader("User-Agent", ...)` 自定义。
:::
