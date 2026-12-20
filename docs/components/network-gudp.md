---
title: "UDP组件"
url: "https://goframe.org/docs/components/network-gudp"
markdown_url: "https://goframe.org/docs/components/network-gudp.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / UDP组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架中的net/gudp无连接UDP网络通信组件，详细说明服务端基于gudp.Server与gudp.ServerConn监听和响应数据报、客户端基于可复用的gudp.ClientConn连接对象与包级短连接工具方法发起通信的核心架构与使用方式。完整列出FreePortAddress常量、ServerHandler回调类型及Server全部公开方法，并提供基础监听测试、命名单例管理以及随机空闲端口监听的完整可运行示例代码。"
keywords: ["GoFrame", "GoFrame框架", "UDP组件", "gudp", "UDP协议", "无连接协议", "gudp.Server", "gudp.ServerHandler", "gudp.ServerConn", "gudp.ClientConn", "FreePortAddress", "GetServer", "NewServer", "SetAddress", "SetHandler", "GetListenedAddress", "GetListenedPort", "网络编程"]
---

# UDP组件

## 基本介绍

`UDP`（`User Datagram Protocol`）是一种无连接的传输层协议，提供面向数据报的轻量级、低开销、不可靠信息传送服务。在 `GoFrame` 框架的 `net/gudp` 组件中：

- **服务端**：通过 `gudp.Server` 监听端口，并在回调中使用服务端连接对象 `*gudp.ServerConn` 接收与响应数据报；
- **客户端**：通过客户端连接对象 `*gudp.ClientConn`（支持复用多次收发）或包级短连接工具方法（`gudp.Send`、`gudp.SendRecv`）实现通信。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gudp"
```

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp)

## 常量、类型与服务端接口

### 常量与回调类型

```go
const (
	// FreePortAddress 标记服务端使用操作系统随机分配的空闲端口进行监听
	FreePortAddress = ":0"
)

// ServerHandler 为 UDP 服务端连接处理回调函数类型
type ServerHandler func(conn *ServerConn)
```

### `gudp.Server` 公开方法

| 方法签名 | 说明 |
| --- | --- |
| `GetServer(name ...any) *Server` | 按名称获取或创建一个单例 `*gudp.Server`（未传参或传空字符串时默认名称为 `"default"`）。首次创建时地址为空、回调为 `nil`，后续可通过 `SetAddress` 和 `SetHandler` 配置。 |
| `NewServer(address string, handler ServerHandler, name ...string) *Server` | 使用指定监听地址 `address` 与回调 `handler` 创建一个 `*gudp.Server`；若传入非空可选参数 `name`，同时注册到全局单例映射中，便于后续通过 `GetServer(name)` 获取。 |
| `(*Server).SetAddress(address string)` | 设置或修改服务端监听地址（例如 `"127.0.0.1:8999"` 或 `gudp.FreePortAddress`）。 |
| `(*Server).SetHandler(handler ServerHandler)` | 设置或修改服务端连接处理回调函数 `ServerHandler`。 |
| `(*Server).Run() error` | 校验 `handler` 非空后绑定 `UDP` 地址并阻塞执行 `handler(conn)`。若 `handler` 未定义，返回 `gcode.CodeMissingConfiguration` 错误。 |
| `(*Server).Close() error` | 关闭服务端底层 `UDP` 连接，使服务端立即停止监听（应在服务端成功启动监听后调用）。 |
| `(*Server).GetListenedAddress() string` | 返回当前服务端实际监听的地址字符串；若配置地址包含 `FreePortAddress`（`":0"`），会自动替换为实际分配的端口号。 |
| `(*Server).GetListenedPort() int` | 返回当前服务端实际监听的 `UDP` 端口号；在服务端尚未建立监听连接时返回 `-1`。 |

## 使用示例

### 基础 `UDP` 服务端

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gudp"
)

func main() {
	handler := func(conn *gudp.ServerConn) {
		defer conn.Close()
		for {
			data, addr, err := conn.Recv(-1)
			if len(data) > 0 {
				fmt.Println(string(data), addr.String())
			}
			if err != nil {
				break
			}
		}
	}
	err := gudp.NewServer("127.0.0.1:8999", handler).Run()
	if err != nil {
		fmt.Println(err)
	}
}
```

`gudp.Server.Run()` 是阻塞运行的，且单个监听套接字由 `handler` 同步接收数据报。如果单条消息的业务逻辑耗时较长，建议在 `handler` 读取到 `data` 与 `addr` 后启动独立的 `goroutine` 进行并发处理，以免阻塞后续数据报的接收。

在 `Linux` 下可以使用以下命令向服务端发送 `UDP` 数据进行测试，随后查看服务端是否有输出：

```bash
echo "hello" > /dev/udp/127.0.0.1/8999
```

### 单例管理与随机空闲端口监听

使用 `gudp.GetServer` 可以按名称管理全局唯一的 `UDP` 服务端实例；配合 `gudp.FreePortAddress`（`":0"`）可以让操作系统自动分配空闲端口，并通过 `GetListenedAddress()` / `GetListenedPort()` 获取实际绑定信息：

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/net/gudp"
)

func main() {
	s := gudp.GetServer("demo")
	s.SetAddress("127.0.0.1" + gudp.FreePortAddress)
	s.SetHandler(func(conn *gudp.ServerConn) {
		defer conn.Close()
		for {
			data, addr, err := conn.Recv(-1)
			if len(data) > 0 {
				_ = conn.Send(append([]byte("ok: "), data...), addr)
			}
			if err != nil {
				break
			}
		}
	})

	go func() {
		if err := s.Run(); err != nil {
			fmt.Println(err)
		}
	}()
	defer s.Close()

	time.Sleep(100 * time.Millisecond)
	fmt.Printf("listened address: %s, port: %d\n", s.GetListenedAddress(), s.GetListenedPort())

	resp, err := gudp.SendRecv(s.GetListenedAddress(), []byte("ping"), -1)
	if err != nil {
		fmt.Println(err)
		return
	}
	fmt.Println("response:", string(resp))
}
```

## 相关文档

## 目录导航

- [UDP组件-连接对象](https://goframe.org/docs/components/network-gudp-conn.md)：详细介绍GoFrame框架net/gudp网络组件中的服务端连接对象gudp.ServerConn、客户端连接对象gudp.ClientConn以及重试配置结构体gudp.Retry。系统梳理两者在连接设计与发送签名上的差异、完整公开方法…
- [UDP组件-工具方法](https://goframe.org/docs/components/network-gudp-funcs.md)：全面介绍GoFrame框架net/gudp网络组件提供的包级工具方法与最佳实践，详细讲解用于创建标准库UDP连接的NewNetConn函数、适用于短连接一次性发送与收发请求的Send与SendRecv函数（支持自定义接收缓冲区大小及Ret…
