---
title: "UDP组件-工具方法"
url: "https://goframe.org/docs/components/network-gudp-funcs"
markdown_url: "https://goframe.org/docs/components/network-gudp-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / UDP组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架net/gudp网络组件提供的包级工具方法与最佳实践，详细讲解用于创建标准库UDP连接的NewNetConn函数、适用于短连接一次性发送与收发请求的Send与SendRecv函数（支持自定义接收缓冲区大小及Retry失败重试配置），同时明确标注源码中已废弃的GetFreePort、GetFreePorts与MustGetFreePort函数及其竞态风险，说明改用gudp.FreePortAddress（\":0\"）由系统自动分配随机空闲端口监听的推荐替代方案，并附带完整可运行代码示例。"
keywords: ["GoFrame", "GoFrame框架", "gudp", "UDP组件", "工具方法", "NewNetConn", "Send", "SendRecv", "GetFreePort", "GetFreePorts", "MustGetFreePort", "FreePortAddress", "Retry", "UDP短连接", "网络编程", "数据报通信", "Deprecated"]
---

# UDP组件-工具方法

## 基本介绍

`gudp` 组件提供了一组简洁的包级工具方法，用于快速创建标准库 `*net.UDPConn` 连接以及发起短连接模式的 `UDP` 单次数据发送与收发请求。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gudp"
```

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp)

## 常用工具方法

| 方法签名 | 说明 |
| --- | --- |
| `NewNetConn(remoteAddress string, localAddress ...string) (*net.UDPConn, error)` | 解析 `remoteAddress`（以及可选的本地绑定地址 `localAddress`）并调用 `net.DialUDP` 创建标准库 `*net.UDPConn` 对象，适用于需要直接操作标准库 `UDP` 连接的场景。 |
| `Send(address string, data []byte, retry ...Retry) error` | **短连接发送**：自动创建到 `address` 的 `gudp.ClientConn`，发送 `data` 后立即关闭连接；支持通过可选参数 `retry` 配置失败重试。 |
| `SendRecv(address string, data []byte, receive int, retry ...Retry) ([]byte, error)` | **短连接收发**：自动创建到 `address` 的 `gudp.ClientConn`，发送 `data` 并阻塞读取响应数据，完成后关闭连接。`receive` 指定接收缓冲区字节数（`<= 0` 时使用默认 `1024` 字节），支持可选参数 `retry`。 |

:::tip 短连接与连接复用的选择
`gudp.Send` 与 `gudp.SendRecv` 每次调用都会新建并关闭底层 `UDP` 连接，适合低频、一次性的短通信场景。如果需要高频复用同一本地端口，或者需要单独配置读写超时（`SetDeadline`、`SetDeadlineRecv`、`SetDeadlineSend`），请使用 [UDP组件-连接对象](https://goframe.org/docs/components/network-gudp-conn) 中的 `gudp.NewClientConn`。
:::

## 已废弃的端口获取方法

以下 `3` 个空闲端口获取函数在源码中均已标记为 `Deprecated`（废弃），不建议在新代码中使用：

| 方法签名 | 状态 | 说明与替代方案 |
| --- | --- | --- |
| `GetFreePort() (port int, err error)` | **已废弃（Deprecated）** | 临时绑定 `:0` 获取一个空闲 `UDP` 端口后关闭监听。返回的端口在业务实际监听前可能被其他进程抢占。 |
| `GetFreePorts(count int) (ports []int, err error)` | **已废弃（Deprecated）** | 批量获取 `count` 个空闲 `UDP` 端口，同样存在端口返回后被抢占的竞态风险。 |
| `MustGetFreePort() (port int)` | **已废弃（Deprecated）** | 功能同 `GetFreePort`，获取失败时直接触发 `panic`。 |

:::warning 推荐替代方案
不要先调用 `GetFreePort` / `GetFreePorts` / `MustGetFreePort` 探测端口再监听。应直接将 `gudp.FreePortAddress`（即 `":0"`）作为监听地址传给 `gudp.NewServer`，由操作系统原子分配并绑定空闲端口，随后通过 `server.GetListenedPort()` 或 `server.GetListenedAddress()` 获取实际监听地址与端口。
:::

## 使用示例

以下完整示例展示了 `gudp.FreePortAddress` 监听、`gudp.Send`、`gudp.SendRecv`（含 `gudp.Retry`）以及 `gudp.NewNetConn` 的典型用法：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gudp"
)

func main() {
	var (
		ctx    = context.Background()
		logger = g.Log()
	)

	// 1. 使用 gudp.FreePortAddress（":0"）启动测试服务端，避免使用已废弃的 GetFreePort
	server := gudp.NewServer(gudp.FreePortAddress, func(conn *gudp.ServerConn) {
		defer conn.Close()
		for {
			data, addr, err := conn.Recv(-1)
			if len(data) > 0 {
				if err = conn.Send(append([]byte("echo: "), data...), addr); err != nil {
					logger.Error(ctx, err)
				}
			}
			if err != nil {
				break
			}
		}
	})
	go func() {
		if err := server.Run(); err != nil {
			logger.Error(ctx, err)
		}
	}()
	defer server.Close()

	time.Sleep(100 * time.Millisecond)
	serverAddr := server.GetListenedAddress()
	fmt.Println("server listening at:", serverAddr)

	// 2. 使用 gudp.Send 进行短连接单向发送
	if err := gudp.Send(serverAddr, []byte("ping")); err != nil {
		logger.Error(ctx, err)
	}

	// 3. 使用 gudp.SendRecv 进行短连接请求与响应（附带重试配置）
	retry := gudp.Retry{
		Count:    2,
		Interval: 50 * time.Millisecond,
	}
	resp, err := gudp.SendRecv(serverAddr, []byte("hello gudp"), -1, retry)
	if err != nil {
		logger.Error(ctx, err)
	} else {
		fmt.Println("SendRecv response:", string(resp))
	}

	// 4. 使用 gudp.NewNetConn 创建标准库 *net.UDPConn（可选绑定本地地址）
	netConn, err := gudp.NewNetConn(serverAddr, "127.0.0.1:0")
	if err != nil {
		logger.Fatal(ctx, err)
	}
	defer netConn.Close()

	_ = netConn.SetDeadline(time.Now().Add(time.Second))
	if _, err = netConn.Write([]byte("from net.UDPConn")); err != nil {
		logger.Fatal(ctx, err)
	}
	buf := make([]byte, 1024)
	n, err := netConn.Read(buf)
	if err != nil {
		logger.Fatal(ctx, err)
	}
	fmt.Println("NewNetConn response:", string(buf[:n]), "local:", netConn.LocalAddr())
}
```

执行后，输出结果类似如下：

```text
server listening at: :51842
SendRecv response: echo: hello gudp
NewNetConn response: echo: from net.UDPConn local: 127.0.0.1:59310
```
