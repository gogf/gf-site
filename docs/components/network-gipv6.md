---
title: "IPv6工具-gipv6"
url: "https://goframe.org/docs/components/network-gipv6"
markdown_url: "https://goframe.org/docs/components/network-gipv6.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame 框架中 net/gipv6 轻量级网络地址工具组件的完整使用说明，详细介绍 Validate(ip string) bool 方法基于正则表达式对标准完整八组十六进制格式以及前缀、中间、后缀等各类双冒号零压缩格式 IPv6 地址的校验能力，同时给出 IPv4 映射地址、带前缀长度网段、区域标识及带端口格式等边界说明与可直接运行的 Go 语言完整示例代码。"
keywords: ["GoFrame", "GoFrame框架", "gipv6", "IPv6", "IPv6校验", "Validate", "地址校验", "压缩格式IPv6", "标准IPv6", "网络组件", "网络工具", "IP地址验证", "正则校验", "Go语言", "net"]
---

# IPv6工具-gipv6

## 基本介绍

`gipv6` 是一个轻量级的 `IPv6` 地址校验工具包，提供 `Validate` 方法用于快速判断给定字符串是否为合法的 `IPv6` 地址格式，支持标准完整格式以及各类双冒号（`::`）零压缩格式。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gipv6"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/net/gipv6](https://pkg.go.dev/github.com/gogf/gf/v2/net/gipv6)

## 接口说明

### `Validate`

```go
func Validate(ip string) bool
```

- **说明**：基于正则表达式校验 `ip` 是否为合法的 `IPv6` 地址。
- **支持的格式**：
  - **完整 8 组十六进制格式**：每组 1~4 位十六进制字符（不区分大小写），例如 `2001:0db8:85a3:0000:0000:8a2e:0370:7334`、`FE80:0000:0000:0000:0202:B3FF:FE1E:8329`。
  - **前缀压缩格式**：以 `::` 开头，例如 `::`（全零未指定地址）、`::1`（回环地址）、`::ffff:0:1`。
  - **中间压缩格式**：中间使用单次 `::` 省略连续全零段，例如 `2001:db8::1`、`2001:db8:85a3::8a2e:370:7334`。
  - **后缀压缩格式**：以 `::` 结尾，例如 `fe80::`、`2001:db8::`。

:::note 格式边界说明
`gipv6.Validate` 针对纯十六进制分组的 `IPv6` 地址字符串进行校验，以下格式会返回 `false`：

- `IPv4` 地址（如 `192.168.1.1`）或包含点分十进制的 `IPv4` 映射格式（如 `::ffff:192.0.2.1`）；
- 包含多个 `::` 压缩段、超过 8 组或含非十六进制字符的地址；
- 带前缀长度的 `CIDR`（如 `2001:db8::1/64`）、带区域标识（`Zone ID`，如 `fe80::1%eth0`）或带方括号端口的地址（如 `[::1]:8080`）。

如果业务需要解析带 `Zone ID` 或 `IPv4` 映射点分表示的 `IPv6` 地址，可结合 Go 标准库 `net/netip.ParseAddr` 使用。
:::

## 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv6"
)

func main() {
	cases := []string{
		// 标准完整格式
		"2001:0db8:85a3:0000:0000:8a2e:0370:7334",
		"FE80:0000:0000:0000:0202:B3FF:FE1E:8329",
		// 各类零压缩格式
		"::",
		"::1",
		"2001:db8::1",
		"fe80::",
		// 非法或非纯 IPv6 格式
		"192.168.1.1",
		"2001:db8::1::2",
		"2001:db8::1/64",
		"fe80::1%eth0",
		"[::1]:8080",
	}

	for _, ip := range cases {
		fmt.Printf("%-42s -> %v\n", ip, gipv6.Validate(ip))
	}
}
```

执行后，输出结果为：

```text
2001:0db8:85a3:0000:0000:8a2e:0370:7334    -> true
FE80:0000:0000:0000:0202:B3FF:FE1E:8329    -> true
::                                         -> true
::1                                        -> true
2001:db8::1                                -> true
fe80::                                     -> true
192.168.1.1                                -> false
2001:db8::1::2                             -> false
2001:db8::1/64                             -> false
fe80::1%eth0                               -> false
[::1]:8080                                 -> false
```

## 相关组件

- [IPv4工具-gipv4](https://goframe.org/docs/components/network-gipv4)
- [TCP组件](https://goframe.org/docs/components/network-gtcp)
- [UDP组件](https://goframe.org/docs/components/network-gudp)
