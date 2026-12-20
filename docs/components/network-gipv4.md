---
title: "IPv4工具-gipv4"
url: "https://goframe.org/docs/components/network-gipv4"
markdown_url: "https://goframe.org/docs/components/network-gipv4.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件"
published: "2026-12-18"
updated: "2026-12-18"
description: "GoFrame 框架中 net/gipv4 网络地址工具组件的完整使用参考文档，全面介绍 IPv4 地址合法性校验与主机端口解析及网段提取（Validate、ParseAddress、GetSegment）、大端序与小端序无符号整型双向转换（IpToLongBigEndian、LongToIpBigEndian、IpToLongLittleEndian、LongToIpLittleEndian，并明确标注 Ip2long 与 Long2ip 已废弃）、本机全部非回环与内网私网地址获取及网段归属判断（GetIpArray、GetIntranetIp、MustGetIntranetIp、GetIntranetIpArray、IsIntranet）、域名与地址的 DNS 正反向查询以及当前主机网卡物理 MAC 地址获取等实用能力。"
keywords: ["GoFrame", "GoFrame框架", "gipv4", "IPv4", "网络工具", "Validate", "ParseAddress", "GetSegment", "IpToLongBigEndian", "LongToIpBigEndian", "IpToLongLittleEndian", "LongToIpLittleEndian", "GetIntranetIp", "IsIntranet", "DNS解析", "MAC地址", "Ip2long"]
---

# IPv4工具-gipv4

## 基本介绍

`gipv4` 组件提供了一系列轻量、实用的 `IPv4` 网络地址处理工具函数，涵盖地址合法性校验与解析、大小端整型转换、本机及内网 `IP` 检测、`DNS` 正反向解析以及网卡 `MAC` 地址获取。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gipv4"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/net/gipv4](https://pkg.go.dev/github.com/gogf/gf/v2/net/gipv4)

## 地址校验与解析

| 方法签名 | 说明 |
| --- | --- |
| `Validate(ip string) bool` | 检查给定字符串 `ip` 是否为合法的 `IPv4` 地址（内部通过 `net.ParseIP` 且 `To4() != nil` 判断，传入 `IPv6` 地址返回 `false`）。 |
| `ParseAddress(address string) (string, int)` | 将 `host:port` 格式地址拆分为主机 `IP`/域名字符串和整型端口（例如 `"192.168.1.1:80"` 返回 `"192.168.1.1", 80`）；解析失败或端口非整数时返回 `("", 0)`。 |
| `GetSegment(ip string) string` | 获取合法 `IPv4` 地址的前三段网段（例如 `"192.168.2.102"` 返回 `"192.168.2"`）；若 `ip` 非法则返回 `""`。 |

### 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	fmt.Println("Validate 192.168.1.1:", gipv4.Validate("192.168.1.1"))
	fmt.Println("Validate 256.0.0.1:", gipv4.Validate("256.0.0.1"))
	fmt.Println("Validate ::1:", gipv4.Validate("::1"))

	host, port := gipv4.ParseAddress("192.168.1.1:8080")
	fmt.Printf("ParseAddress: host=%s, port=%d\n", host, port)

	fmt.Println("GetSegment:", gipv4.GetSegment("192.168.2.102"))
}
```

执行后，输出结果为：

```text
Validate 192.168.1.1: true
Validate 256.0.0.1: false
Validate ::1: false
ParseAddress: host=192.168.1.1, port=8080
GetSegment: 192.168.2
```

## 大小端整型互转

`gipv4` 支持按大端序（网络字节序）或小端序在 `IPv4` 点分十进制字符串与 `uint32` 无符号整型之间互转，常用于数据库紧凑存储、IP 区间比对及网络协议编解码：

| 方法签名 | 状态 | 说明 |
| --- | --- | --- |
| `IpToLongBigEndian(ip string) uint32` | 推荐 | 按**大端字节序**将 `IPv4` 字符串转为 `uint32`。传入非法地址或 `IPv6` 地址时安全返回 `0`。 |
| `LongToIpBigEndian(long uint32) string` | 推荐 | 按**大端字节序**将 `uint32` 还原为 `IPv4` 字符串。 |
| `IpToLongLittleEndian(ip string) uint32` | 推荐 | 按**小端字节序**将 `IPv4` 字符串转为 `uint32`。传入非法地址或 `IPv6` 地址时安全返回 `0`。 |
| `LongToIpLittleEndian(long uint32) string` | 推荐 | 按**小端字节序**将 `uint32` 还原为 `IPv4` 字符串。 |
| `Ip2long(ip string) uint32` | **Deprecated（已废弃）** | 内部直接调用 `IpToLongBigEndian`，请改用 `IpToLongBigEndian`。 |
| `Long2ip(long uint32) string` | **Deprecated（已废弃）** | 内部直接调用 `LongToIpBigEndian`，请改用 `LongToIpBigEndian`。 |

:::warning 已废弃方法提示
`gipv4.Ip2long` 与 `gipv4.Long2ip` 已标记为 **Deprecated**。新代码请显式使用 `IpToLongBigEndian` / `LongToIpBigEndian`（或需要小端序时使用 `IpToLongLittleEndian` / `LongToIpLittleEndian`），以明确字节序语义。
:::

### 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	ip := "192.168.1.1"

	big := gipv4.IpToLongBigEndian(ip)
	fmt.Println("BigEndian uint32:", big)
	fmt.Println("BigEndian back:", gipv4.LongToIpBigEndian(big))

	little := gipv4.IpToLongLittleEndian(ip)
	fmt.Println("LittleEndian uint32:", little)
	fmt.Println("LittleEndian back:", gipv4.LongToIpLittleEndian(little))

	// 非 IPv4 地址（包括 IPv6 或非法字符串）均安全返回 0
	fmt.Println("IPv6 to long:", gipv4.IpToLongBigEndian("2001:db8::1"))
}
```

执行后，输出结果为：

```text
BigEndian uint32: 3232235777
BigEndian back: 192.168.1.1
LittleEndian uint32: 16885952
LittleEndian back: 192.168.1.1
IPv6 to long: 0
```

## 本机与内网 `IP` 获取及判断

| 方法签名 | 说明 |
| --- | --- |
| `GetIpArray() (ips []string, err error)` | 获取当前主机所有非回环网卡上的 `IPv4` 地址列表（包含内网与公网地址）。 |
| `GetIntranetIp() (ip string, err error)` | 获取当前主机的第一个内网 `IPv4` 地址（内部调用 `GetIntranetIpArray()`）；若未找到则返回错误 `"no intranet ip found"`。 |
| `MustGetIntranetIp() string` | 与 `GetIntranetIp()` 功能相同，但在发生错误时直接 `panic`。 |
| `GetIntranetIpArray() (ips []string, err error)` | 获取当前主机全部内网 `IPv4` 地址列表。会自动跳过未启用（`FlagUp == 0`）、回环（`FlagLoopback != 0`）以及名称以 `w-` 开头（`warden` 网桥）的网卡。 |
| `IsIntranet(ip string) bool` | 判断给定 `ip` 是否属于内网或回环地址。 |

### `IsIntranet` 识别范围说明

`IsIntranet` 底层基于标准库 `net/netip.ParseAddr` 并返回 `addr.IsPrivate() || addr.IsLoopback()`，覆盖以下地址段：

| 类型 | 地址范围 | 示例 |
| --- | --- | --- |
| `IPv4` A 类私网 | `10.0.0.0/8`（`10.0.0.0` ~ `10.255.255.255`） | `10.0.0.1` |
| `IPv4` B 类私网 | `172.16.0.0/12`（`172.16.0.0` ~ `172.31.255.255`） | `172.16.0.1` |
| `IPv4` C 类私网 | `192.168.0.0/16`（`192.168.0.0` ~ `192.168.255.255`） | `192.168.1.100` |
| 回环地址（`Loopback`） | `127.0.0.0/8`、`::1` | `127.0.0.1`、`::1` |
| `IPv6` 唯一本地地址（`ULA`） | `fc00::/7` | `fc00::1`、`fd00::1` |

:::note 边界说明
公网地址（如 `8.8.8.8`）、`IPv6` 链路本地地址（如 `fe80::1`）、带掩码的 `CIDR` 表示（如 `10.0.0.1/24`）以及非法地址字符串，调用 `IsIntranet` 均返回 `false`。
:::

### 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	// 判断是否为内网/回环地址
	for _, ip := range []string{"10.0.0.1", "172.16.0.1", "192.168.1.1", "127.0.0.1", "8.8.8.8"} {
		fmt.Printf("IsIntranet(%s) = %v\n", ip, gipv4.IsIntranet(ip))
	}

	// 获取本机全部非回环 IPv4 地址
	ips, err := gipv4.GetIpArray()
	if err != nil {
		panic(err)
	}
	fmt.Println("Host IPv4s:", ips)

	// 获取本机内网 IPv4 地址
	intranetIP, err := gipv4.GetIntranetIp()
	if err != nil {
		fmt.Println("GetIntranetIp err:", err)
	} else {
		fmt.Println("First Intranet IP:", intranetIP)
	}
}
```

示例输出（本机地址随运行环境不同而变化）：

```text
IsIntranet(10.0.0.1) = true
IsIntranet(172.16.0.1) = true
IsIntranet(192.168.1.1) = true
IsIntranet(127.0.0.1) = true
IsIntranet(8.8.8.8) = false
Host IPv4s: [192.168.1.100]
First Intranet IP: 192.168.1.100
```

## `DNS` 解析与反查

| 方法签名 | 说明 |
| --- | --- |
| `GetHostByName(hostname string) (string, error)` | 通过 `net.LookupIP` 查询主机名对应的首个 `IPv4` 地址；若解析成功但结果中无 `IPv4` 记录，返回 `("", nil)`。 |
| `GetHostsByName(hostname string) ([]string, error)` | 通过 `net.LookupIP` 查询主机名对应的全部 `IPv4` 地址切片。 |
| `GetNameByAddr(ipAddress string) (string, error)` | 通过 `net.LookupAddr` 对 `IP` 地址执行反向 `DNS` 查询，返回首个主机名并自动去除末尾的 `"."`。 |

### 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	ip, err := gipv4.GetHostByName("localhost")
	if err != nil {
		panic(err)
	}
	fmt.Println("GetHostByName(localhost):", ip)

	ips, err := gipv4.GetHostsByName("localhost")
	if err != nil {
		panic(err)
	}
	fmt.Println("GetHostsByName(localhost):", ips)

	name, err := gipv4.GetNameByAddr("127.0.0.1")
	if err != nil {
		fmt.Println("GetNameByAddr err:", err)
	} else {
		fmt.Println("GetNameByAddr(127.0.0.1):", name)
	}
}
```

执行后，示例输出为（反查结果依赖本机 `hosts` 或 `DNS` 配置）：

```text
GetHostByName(localhost): 127.0.0.1
GetHostsByName(localhost): [127.0.0.1]
GetNameByAddr(127.0.0.1): localhost
```

## 网卡 `MAC` 地址获取

| 方法签名 | 说明 |
| --- | --- |
| `GetMac() (mac string, err error)` | 获取当前主机的第一个非空网卡物理 `MAC` 地址；若无可用 `MAC` 地址则返回 `("", nil)`。 |
| `GetMacArray() (macs []string, err error)` | 遍历 `net.Interfaces()`，返回当前主机所有非空网卡的 `MAC` 地址切片。 |

### 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gipv4"
)

func main() {
	mac, err := gipv4.GetMac()
	if err != nil {
		panic(err)
	}
	fmt.Println("First MAC:", mac)

	macs, err := gipv4.GetMacArray()
	if err != nil {
		panic(err)
	}
	fmt.Println("MAC count:", len(macs))
}
```

## 相关组件

- [IPv6工具-gipv6](https://goframe.org/docs/components/network-gipv6)
- [TCP组件](https://goframe.org/docs/components/network-gtcp)
- [UDP组件](https://goframe.org/docs/components/network-gudp)
