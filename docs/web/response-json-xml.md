---
title: "数据返回-JSON/XML"
url: "https://goframe.org/docs/web/response-json-xml"
markdown_url: "https://goframe.org/docs/web/response-json-xml.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 数据返回"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中通过ghttp.Response响应对象实现JSON、JSONP与XML数据格式返回的常用方法与完整示例。涵盖WriteJson、WriteJsonExit、WriteJsonP、WriteJsonPExit、WriteXml和WriteXmlExit六个无返回值方法的准确签名、字符串与字节切片直写行为、序列化异常捕获机制、各自默认设置的Content-Type响应头说明（application/json、application/javascript与text/xml），以及自定义根节点标签与JSONP回调函数参数的获取规则。"
keywords: ["GoFrame", "GoFrame框架", "JSON", "XML", "JSONP", "数据返回", "ghttp.Response", "WriteJson", "WriteJsonExit", "WriteJsonP", "WriteJsonPExit", "WriteXml", "WriteXmlExit", "Content-Type", "HTTP服务器"]
---

# 数据返回-JSON/XML

## 相关方法

```go
func (r *Response) WriteJson(content any)
func (r *Response) WriteJsonExit(content any)
func (r *Response) WriteJsonP(content any)
func (r *Response) WriteJsonPExit(content any)
func (r *Response) WriteXml(content any, rootTag ...string)
func (r *Response) WriteXmlExit(content any, rootTag ...string)
```

`Response` 提供了对 `JSON`、`JSONP` 与 `XML` 数据格式输出的原生支持，特点如下：

1. `WriteJson*` 方法用于返回 `JSON` 格式数据，参数可为任意类型（如 `string`、`[]byte`、`map`、`struct` 等），自动设置响应头 `Content-Type: application/json`。
2. `WriteJsonP*` 方法用于返回 `JSONP` 格式数据，自动设置响应头 `Content-Type: application/javascript`。
3. `WriteXml*` 方法用于返回 `XML` 格式数据，参数可为任意类型，支持通过可选参数 `rootTag` 自定义根节点标签名（默认为 `doc`），自动设置响应头 `Content-Type: text/xml`。
4. 以上 6 个方法均**没有返回值**：当传入 `string` 或 `[]byte` 时将直接原样写入响应缓冲区；传入其他类型时会自动执行序列化，若序列化失败会在内部触发 `panic`，并由框架的异常捕获机制统一转换为 `500` 错误响应。

:::tip
`Write*Exit` 系列方法在写入响应内容后会立即调用 `r.Exit()` 退出当前处理函数，常用于替代 `return` 语句。
:::

## `JSON`

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/json", func(r *ghttp.Request) {
			r.Response.WriteJson(g.Map{
				"id":   1,
				"name": "john",
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，通过 `curl` 工具测试：

```bash
$ curl -i http://127.0.0.1:8199/json
HTTP/1.1 200 OK
Content-Type: application/json
Server: GoFrame HTTP Server
Date: Sun, 05 Jan 2020 02:49:31 GMT
Content-Length: 22

{"id":1,"name":"john"}
```

## `JSONP`

`WriteJsonP` 内部通过 `r.Request.Get("callback")` 获取回调函数名（不限提交方式，包括 `Query`、`Form`、`Body` 等；浏览器 `JSONP` 请求通常通过 `Query` 参数传递 `callback`）。若请求中携带了非空的 `callback` 参数，输出内容会被包裹为 `callback(jsonData)`；若未携带 `callback` 参数，则直接输出 `JSON` 内容。

:::note
如果传给 `WriteJsonP` 的 `content` 参数已经是 `string` 或 `[]byte` 类型，框架会直接将其写入响应而不再执行 `JSON` 序列化与 `callback` 包裹。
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
		group.ALL("/jsonp", func(r *ghttp.Request) {
			r.Response.WriteJsonP(g.Map{
				"id":   1,
				"name": "john",
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，通过 `curl` 工具测试：

```bash
$ curl -i "http://127.0.0.1:8199/jsonp?callback=MyCallback"
HTTP/1.1 200 OK
Content-Type: application/javascript
Server: GoFrame HTTP Server
Date: Sun, 05 Jan 2020 02:50:42 GMT
Content-Length: 34

MyCallback({"id":1,"name":"john"})
```

## `XML`

`WriteXml` 默认使用 `doc` 作为根节点名称，也可以通过第二个可选参数 `rootTag` 指定自定义根节点名称（例如 `r.Response.WriteXml(data, "user")`）。

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
)

func main() {
	s := g.Server()
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/xml", func(r *ghttp.Request) {
			r.Response.Write(`<?xml version="1.0" encoding="UTF-8"?>`)
			r.Response.WriteXml(g.Map{
				"id":   1,
				"name": "john",
			})
		})
	})
	s.SetPort(8199)
	s.Run()
}
```

执行后，通过 `curl` 工具测试：

```bash
$ curl -i http://127.0.0.1:8199/xml
HTTP/1.1 200 OK
Content-Type: text/xml
Server: GoFrame HTTP Server
Date: Sun, 05 Jan 2020 03:00:55 GMT
Content-Length: 76

<?xml version="1.0" encoding="UTF-8"?><doc><id>1</id><name>john</name></doc>
```
