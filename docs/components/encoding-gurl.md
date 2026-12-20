---
title: "URL编解码-gurl"
url: "https://goframe.org/docs/components/encoding-gurl"
markdown_url: "https://goframe.org/docs/components/encoding-gurl.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 编码解码"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架中 encoding/gurl 组件的完整使用文档，提供 URL 编解码、RFC 3986 原始编解码、查询参数构建与 URL 组件解析能力。涵盖 Encode、Decode、RawEncode、RawDecode、BuildQuery 与 ParseURL 六个公开接口，重点对比 Encode/Decode 与 RawEncode/RawDecode 对空格及加号处理的差异，并提供完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "gurl", "URL编解码", "URL编码", "URL解码", "Encode", "Decode", "RawEncode", "RawDecode", "BuildQuery", "ParseURL", "RFC 3986", "查询字符串", "URL解析", "编码解码", "Go语言"]
---

# URL编解码-gurl

## 基本介绍

`gurl` 组件基于 `Go` 标准库 `net/url` 封装，提供常用的 `URL` 编码解码、遵循 `RFC 3986` 规范的原始编解码、查询字符串构建以及按组件解析 `URL` 的便捷接口。

**使用方式**：

```go
import "github.com/gogf/gf/v2/encoding/gurl"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gurl](https://pkg.go.dev/github.com/gogf/gf/v2/encoding/gurl)

## 接口列表

| 方法签名 | 说明 |
| --- | --- |
| `Encode(str string) string` | 对字符串进行 `URL` 查询转义（底层调用 `url.QueryEscape`），空格会被编码为 `+`。 |
| `Decode(str string) (string, error)` | `Encode` 的逆操作（底层调用 `url.QueryUnescape`），将 `%XX` 还原为对应字节，并将 `+` 还原为空格；若 `%` 后未紧跟两位十六进制字符则返回错误。 |
| `RawEncode(str string) string` | 遵循 `RFC 3986` 进行 `URL` 编码（类比 `PHP` 的 `rawurlencode`），将空格编码为 `%20` 而非 `+`。 |
| `RawDecode(str string) (string, error)` | `RawEncode` 的逆操作（底层调用 `url.PathUnescape`，类比 `PHP` 的 `rawurldecode`），将 `%XX` 还原为对应字节，并原样保留字面量 `+`。 |
| `BuildQuery(queryData url.Values) string` | 将 `url.Values` 编码为按键名字典序排列的 `URL` 查询字符串（底层调用 `queryData.Encode()`）。 |
| `ParseURL(str string, component int) (map[string]string, error)` | 解析 `URL` 并按位掩码 `component` 返回对应的组件映射。 |

## `Encode`/`Decode` 与 `RawEncode`/`RawDecode` 的差异

两组编解码方法的核心区别在于对空格与 `+` 号的处理方式：

| 方法 | 底层实现 | 空格编码 / 解码行为 | 字面量 `+` 的处理 | 常见适用场景 |
| --- | --- | --- | --- | --- |
| `Encode` | `url.QueryEscape` | 空格编码为 `+` | `+` 编码为 `%2B` | `URL` 查询参数（`application/x-www-form-urlencoded`） |
| `Decode` | `url.QueryUnescape` | `+` 与 `%20` 均解码为空格 | `%2B` 解码为 `+` | 解码由 `Encode` 或表单提交生成的查询字符串 |
| `RawEncode` | `url.QueryEscape` 后将 `+` 替换为 `%20` | 空格编码为 `%20` | `+` 编码为 `%2B` | `RFC 3986` 路径段、`OAuth` / 签名计算等要求空格为 `%20` 的场景 |
| `RawDecode` | `url.PathUnescape` | `%20` 解码为空格 | 字面量 `+` 原样保留，`%2B` 解码为 `+` | 解码 `URL` 路径或由 `RawEncode` 编码的字符串 |

:::note `v2.10.6` 行为修正说明
从 `v2.10.6` 起，`RawDecode` 改为直接调用 `url.PathUnescape`，能够正确保留字符串中的字面量 `+` 号，不再将未编码的 `+` 误转为空格（例如 `gurl.RawDecode("a+b%20c%2Bd")` 返回 `"a+b c+d"`）。
:::

## 使用示例

### 1. `URL` 参数构建（`BuildQuery`）

```go
package main

import (
	"fmt"
	"net/url"

	"github.com/gogf/gf/v2/encoding/gurl"
)

func main() {
	// 构建 URL 参数
	values := url.Values{}
	values.Add("name", "gopher")
	values.Add("limit", "20")
	values.Add("page", "7")

	// 生成按键名字典序排序的 URL 查询字符串
	urlStr := gurl.BuildQuery(values)
	fmt.Println(urlStr)
}
```

执行后，输出结果为：

```text
limit=20&name=gopher&page=7
```

### 2. `URL` 查询参数编码与解码（`Encode` / `Decode`）

```go
package main

import (
	"fmt"
	"log"

	"github.com/gogf/gf/v2/encoding/gurl"
)

func main() {
	raw := "https://golang.org/x/crypto?go-get=1 +"

	// 编码字符串以便安全放入 URL 查询参数中（空格编码为 "+"）
	encodeStr := gurl.Encode(raw)
	fmt.Println("Encode:", encodeStr)

	// 进行 URL 解码（"+" 与 "%20" 均还原为空格）
	decodeStr, err := gurl.Decode(encodeStr)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("Decode:", decodeStr)
}
```

执行后，输出结果为：

```text
Encode: https%3A%2F%2Fgolang.org%2Fx%2Fcrypto%3Fgo-get%3D1+%2B
Decode: https://golang.org/x/crypto?go-get=1 +
```

### 3. `RFC 3986` 原始编码与解码（`RawEncode` / `RawDecode`）

```go
package main

import (
	"fmt"
	"log"

	"github.com/gogf/gf/v2/encoding/gurl"
)

func main() {
	raw := "https://golang.org/x/crypto?go-get=1 +"

	// 遵循 RFC 3986 编码（空格编码为 "%20"，"+" 编码为 "%2B"）
	rawEncoded := gurl.RawEncode(raw)
	fmt.Println("RawEncode:", rawEncoded)

	// 还原编码后的字符串
	rawDecoded, err := gurl.RawDecode(rawEncoded)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("RawDecode:", rawDecoded)

	// RawDecode 会原样保留字面量 "+"，仅将 "%20" 解码为空格
	keepPlus, err := gurl.RawDecode("a+b%20c%2Bd")
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("Keep plus:", keepPlus)
}
```

执行后，输出结果为：

```text
RawEncode: https%3A%2F%2Fgolang.org%2Fx%2Fcrypto%3Fgo-get%3D1%20%2B
RawDecode: https://golang.org/x/crypto?go-get=1 +
Keep plus: a+b c+d
```

### 4. 解析 `URL` 组件（`ParseURL`）

`component` 参数支持传入单个常量值或按位或（`|`）组合值，传入 `-1` 表示返回全部组件：

| 参数值 | 返回键名 | 说明 |
| --- | --- | --- |
| `-1` | 全部键名 | 返回以下全部 8 个组件 |
| `1` | `scheme` | 协议方案（如 `http`、`https`） |
| `2` | `host` | 主机名（不含端口） |
| `4` | `port` | 端口号 |
| `8` | `user` | 用户名 |
| `16` | `pass` | 密码 |
| `32` | `path` | 路径 |
| `64` | `query` | 原始查询字符串（不含 `?`） |
| `128` | `fragment` | 锚点片段（不含 `#`） |

```go
package main

import (
	"fmt"
	"log"

	"github.com/gogf/gf/v2/encoding/gurl"
)

func main() {
	rawURL := "http://username:password@127.0.0.1:8199/goods?limit=20&name=gopher#top"

	// 解析全部组件
	data, err := gurl.ParseURL(rawURL, -1)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("scheme:", data["scheme"])
	fmt.Println("user:", data["user"])
	fmt.Println("pass:", data["pass"])
	fmt.Println("host:", data["host"])
	fmt.Println("port:", data["port"])
	fmt.Println("path:", data["path"])
	fmt.Println("query:", data["query"])
	fmt.Println("fragment:", data["fragment"])

	// 按位或组合，仅获取 host(2)、port(4) 与 path(32)
	part, err := gurl.ParseURL(rawURL, 2|4|32)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println("partial:", part)
}
```

执行后，输出结果为：

```text
scheme: http
user: username
pass: password
host: 127.0.0.1
port: 8199
path: /goods
query: limit=20&name=gopher
fragment: top
partial: map[host:127.0.0.1 path:/goods port:8199]
```

## 相关组件

- [HTML编解码-ghtml](https://goframe.org/docs/components/encoding-ghtml)
- [BASE64编解码-gbase64](https://goframe.org/docs/components/encoding-gbase64)
- [字符集转换-gcharset](https://goframe.org/docs/components/encoding-gcharset)
