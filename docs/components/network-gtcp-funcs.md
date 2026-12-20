---
title: "TCP组件-工具方法"
url: "https://goframe.org/docs/components/network-gtcp-funcs"
markdown_url: "https://goframe.org/docs/components/network-gtcp-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / TCP组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中 gtcp 模块提供的各类常用网络工具方法，涵盖标准库连接创建、安全加密客户端连接、短连接数据与消息包收发以及系统空闲端口获取等核心能力。本文对照最新源码列出全部导出函数签名与参数说明，并通过实战示例演示短连接请求与空闲端口分配的具体用法。"
keywords: ["GoFrame", "GoFrame框架", "TCP组件", "gtcp模块", "工具方法", "NewNetConn", "NewNetConnTLS", "NewNetConnKeyCrt", "LoadKeyCrt", "SendRecv", "SendPkg", "GetFreePort", "GetFreePorts", "MustGetFreePort", "网络编程", "短连接"]
---

# TCP组件-工具方法

## 基本介绍

`gtcp` 模块提供了一系列常用的工具方法，用于快速创建标准库连接、执行短连接数据收发以及获取系统空闲端口。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
func GetFreePort() (port int, err error)
func GetFreePorts(count int) (ports []int, err error)
func LoadKeyCrt(crtFile, keyFile string) (*tls.Config, error)
func MustGetFreePort() int
func NewNetConn(address string, timeout ...time.Duration) (net.Conn, error)
func NewNetConnKeyCrt(addr, crtFile, keyFile string, timeout ...time.Duration) (net.Conn, error)
func NewNetConnTLS(address string, tlsConfig *tls.Config, timeout ...time.Duration) (net.Conn, error)
func Send(address string, data []byte, retry ...Retry) error
func SendPkg(address string, data []byte, option ...PkgOption) error
func SendPkgWithTimeout(address string, data []byte, timeout time.Duration, option ...PkgOption) error
func SendRecv(address string, data []byte, length int, retry ...Retry) ([]byte, error)
func SendRecvPkg(address string, data []byte, option ...PkgOption) ([]byte, error)
func SendRecvPkgWithTimeout(address string, data []byte, timeout time.Duration, option ...PkgOption) ([]byte, error)
func SendRecvWithTimeout(address string, data []byte, receive int, timeout time.Duration, retry ...Retry) ([]byte, error)
func SendWithTimeout(address string, data []byte, timeout time.Duration, retry ...Retry) error
```

1. `NewNetConn` 用于简化标准库连接对象 `net.Conn` 的创建，可选参数 `timeout` 用于指定建连超时时间（默认 `30s`）；
2. `NewNetConnTLS` 和 `NewNetConnKeyCrt` 用于创建支持 `TLS` 安全加密通信的 `TCP` 客户端 `net.Conn`，同样支持通过可选参数 `timeout` 指定建连超时时间；`LoadKeyCrt` 用于从证书和私钥文件加载并生成 `*tls.Config` 配置对象；
3. `Send*` 系列方法直接向指定地址建立连接、发送数据（及接收返回结果）后关闭连接，适用于短连接请求的场景；
4. `GetFreePort`、`GetFreePorts` 和 `MustGetFreePort` 用于获取当前系统可用的空闲 `TCP` 端口：
   - `GetFreePort()` 获取一个空闲端口并返回 `(port int, err error)`；
   - `GetFreePorts(count int)` 批量获取指定数量的空闲端口并返回 `(ports []int, err error)`；
   - `MustGetFreePort()` 行为与 `GetFreePort` 相同，但在发生错误时直接 `panic`。

## 使用示例

### 短连接请求示例

以下示例通过 `gtcp.SendRecv` 工具方法直接向指定 `Web` 站点发送原始 `HTTP` 请求头并读取返回结果：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gtcp"
)

func main() {
	data, err := gtcp.SendRecv("www.baidu.com:80", []byte("HEAD / HTTP/1.1\r\nHost: www.baidu.com\r\n\r\n"), -1)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(data))
}
```

在这个示例中，我们通过 `TCP` 访问百度首页，模拟 `HTTP` 请求头信息并获得返回结果。执行后，输出结果类似如下：

```text
HTTP/1.1 200 OK
Accept-Ranges: bytes
Cache-Control: no-cache
Connection: keep-alive
Content-Length: 2443
Content-Type: text/html
Date: Fri, 18 Dec 2026 08:00:00 GMT
Server: bfe/1.0.8.18
```

### 获取系统空闲端口

在单元测试或动态启动本地服务时，可使用 `GetFreePort`、`GetFreePorts` 或 `MustGetFreePort` 快速获取可用端口：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gtcp"
)

func main() {
	port, err := gtcp.GetFreePort()
	if err != nil {
		panic(err)
	}
	fmt.Println("free port:", port)

	ports, err := gtcp.GetFreePorts(2)
	if err != nil {
		panic(err)
	}
	fmt.Println("free ports:", ports)

	fmt.Println("must free port:", gtcp.MustGetFreePort())
}
```

执行后，输出结果类似如下：

```text
free port: 57429
free ports: [57743 57744]
must free port: 57745
```
