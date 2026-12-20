---
title: "UDP组件-连接对象"
url: "https://goframe.org/docs/components/network-gudp-conn"
markdown_url: "https://goframe.org/docs/components/network-gudp-conn.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / UDP组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架net/gudp网络组件中的服务端连接对象gudp.ServerConn、客户端连接对象gudp.ClientConn以及重试配置结构体gudp.Retry。系统梳理两者在连接设计与发送签名上的差异、完整公开方法列表、UDP数据报边界与缓冲区注意事项、客户端连接复用机制以及超时与失败重试控制，并提供基于ServerConn与ClientConn复用进行多次收发通信的完整可运行Go语言示例代码。"
keywords: ["GoFrame", "GoFrame框架", "gudp", "gudp.ServerConn", "gudp.ClientConn", "gudp.Retry", "NewServerConn", "NewClientConn", "UDP组件", "UDP连接对象", "Send", "SendRecv", "Recv", "SetDeadline", "SetDeadlineRecv", "SetDeadlineSend", "网络编程", "数据报通信"]
---

# UDP组件-连接对象

## 基本介绍

`gudp` 组件针对服务端与客户端的不同通信场景，分别提供了服务端连接对象 `gudp.ServerConn` 与客户端连接对象 `gudp.ClientConn`（在 `GoFrame v2` 中已将连接对象按角色拆分，不再存在单一的 `gudp.Conn` 类型）。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gudp"
```

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp)

### `ServerConn` 与 `ClientConn` 的设计差异

`ServerConn` 与 `ClientConn` 内部均匿名嵌入了包内公共连接实现（底层进一步嵌入标准库 `*net.UDPConn`），因此两者共享数据接收（`Recv`）、超时设置（`SetDeadline`、`SetDeadlineRecv`、`SetDeadlineSend`）以及标准库 `*net.UDPConn` 的全部导出方法（如 `Close`、`LocalAddr`、`RemoteAddr`、`SetReadBuffer`、`SetWriteBuffer` 等），核心区别在于数据发送方式：

- **`gudp.ServerConn`（服务端连接）**：封装监听状态的 `*net.UDPConn`，同一监听端口会收到来自任意客户端的数据报。因此其 `Send` 方法必须显式指定目标客户端地址 `remoteAddr *net.UDPAddr`（底层调用 `WriteToUDP`），该地址可直接从 `Recv` 返回值获取。
- **`gudp.ClientConn`（客户端连接）**：由 `gudp.NewClientConn(remoteAddress, localAddress...)` 创建，底层通过 `net.DialUDP` 将本地套接字与目标远端地址绑定。因此其 `Send` 与 `SendRecv` 方法无需再次传入目标地址（底层直接调用 `Write`）。

:::tip 客户端连接复用说明
虽然 `UDP` 是无连接的传输层协议（服务端不会为每个客户端维护会话连接状态），但 `gudp.NewClientConn` 底层通过 `net.DialUDP` 绑定了目标远端地址。因此，在调用 `Close()` 关闭之前，**同一个 `*gudp.ClientConn` 对象可以反复调用 `Send`、`Recv` 或 `SendRecv` 进行多次数据收发**（复用的同时会保持相同的本地监听端口），无需每次通信都重新创建连接对象。若仅需一次性短通信，也可以直接调用包级工具方法 `gudp.Send` 或 `gudp.SendRecv`。
:::

## 接口列表

### 服务端连接 `gudp.ServerConn`

| 方法签名 | 说明 |
| --- | --- |
| `NewServerConn(listenedConn *net.UDPConn) *ServerConn` | 将已监听的标准库 `*net.UDPConn` 封装为 `*gudp.ServerConn`。使用 `gudp.Server` 时会在 `Run()` 内部自动创建并传入回调函数。 |
| `(*ServerConn).Send(data []byte, remoteAddr *net.UDPAddr, retry ...Retry) error` | 向指定的远端地址 `remoteAddr` 发送 `UDP` 数据报，支持通过可选参数 `retry` 配置失败重试。 |
| `(*ServerConn).Recv(buffer int, retry ...Retry) ([]byte, *net.UDPAddr, error)` | 阻塞接收一条 `UDP` 数据报，返回读取到的数据切片、发送方远端地址 `*net.UDPAddr` 与错误。当 `buffer <= 0` 时使用默认缓冲区大小 `1024` 字节。 |
| `(*ServerConn).SetDeadline(t time.Time) error` | 同时设置连接的读写截止时间（底层调用 `(*net.UDPConn).SetDeadline`）。 |
| `(*ServerConn).SetDeadlineRecv(t time.Time) error` | 设置读取操作的截止时间（底层调用 `(*net.UDPConn).SetReadDeadline`）。 |
| `(*ServerConn).SetDeadlineSend(t time.Time) error` | 设置写入操作的截止时间（底层调用 `(*net.UDPConn).SetWriteDeadline`）。 |

### 客户端连接 `gudp.ClientConn`

| 方法签名 | 说明 |
| --- | --- |
| `NewClientConn(remoteAddress string, localAddress ...string) (*ClientConn, error)` | 创建并绑定到目标地址 `remoteAddress` 的客户端 `UDP` 连接；可选参数 `localAddress` 用于指定本地绑定地址（如 `"127.0.0.1:10000"`），未传时由操作系统自动分配本地端口。 |
| `(*ClientConn).Send(data []byte, retry ...Retry) error` | 向已绑定的远端地址发送 `UDP` 数据报，支持通过可选参数 `retry` 配置失败重试。 |
| `(*ClientConn).SendRecv(data []byte, receive int, retry ...Retry) ([]byte, error)` | 向远端发送数据并阻塞读取响应数据报。`receive` 指定接收缓冲区大小（`<= 0` 时默认为 `1024` 字节），支持可选重试参数 `retry`。 |
| `(*ClientConn).Recv(buffer int, retry ...Retry) ([]byte, *net.UDPAddr, error)` | 阻塞接收远端返回的 `UDP` 数据报，返回数据、远端地址与错误。当 `buffer <= 0` 时使用默认缓冲区大小 `1024` 字节。 |
| `(*ClientConn).SetDeadline(t time.Time) error` | 同时设置连接的读写截止时间。 |
| `(*ClientConn).SetDeadlineRecv(t time.Time) error` | 设置读取操作的截止时间。 |
| `(*ClientConn).SetDeadlineSend(t time.Time) error` | 设置写入操作的截止时间。 |

:::note 关于 `Recv` 缓冲区大小与数据报边界
`UDP` 协议存在明确的数据报（`Datagram`）边界，每次 `Recv` 会读取一个完整的 `UDP` 数据报。若传入的 `buffer`（或 `SendRecv` 的 `receive` 参数）小于实际收到的数据报长度，超出缓冲区部分的剩余字节会被操作系统丢弃。当 `buffer <= 0`（例如传入 `-1`）时，默认分配 `1024` 字节缓冲区；若业务单包可能超过 `1024` 字节，请按实际最大包长显式指定 `buffer`。
:::

### 重试配置 `gudp.Retry`

```go
type Retry struct {
	Count    int           // 最大重试次数
	Interval time.Duration // 重试间隔，为 0 时默认使用 100ms
}
```

- 当 `Send`、`Recv` 或 `SendRecv` 遇到非 `io.EOF` 的错误且传入了 `Retry` 参数时，最多重试 `Count` 次。
- 若未指定 `Interval`（即 `0`），默认重试间隔为 `100ms`（`100 * time.Millisecond`）。
- 若错误为 `io.EOF`（连接已关闭），会立即返回而不进行重试。

## 使用示例

### 服务端与客户端复用连接通信

以下完整示例演示了使用 `gudp.ServerConn` 构建回显服务端，并在客户端创建单个 `*gudp.ClientConn` 复用执行多次 `SendRecv` 通信，同时配合 `SetDeadlineRecv` 与 `gudp.Retry` 进行超时和重试控制：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gudp"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	var (
		ctx    = context.Background()
		logger = g.Log()
	)

	// 1. 启动 UDP 服务端（使用随机空闲端口监听）
	server := gudp.NewServer(gudp.FreePortAddress, func(conn *gudp.ServerConn) {
		defer conn.Close()
		for {
			data, addr, err := conn.Recv(-1)
			if len(data) > 0 {
				if err = conn.Send(append([]byte("> "), data...), addr); err != nil {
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

	// 等待服务端完成端口绑定
	time.Sleep(100 * time.Millisecond)

	// 2. 创建单个 ClientConn 并在 Close 之前复用进行多次收发
	conn, err := gudp.NewClientConn(server.GetListenedAddress())
	if err != nil {
		logger.Fatal(ctx, err)
	}
	defer conn.Close()

	retry := gudp.Retry{
		Count:    3,
		Interval: 100 * time.Millisecond,
	}

	for i := 0; i < 5; i++ {
		// 为本次读取设置超时时间，避免服务端无响应时永久阻塞
		if err = conn.SetDeadlineRecv(time.Now().Add(2 * time.Second)); err != nil {
			logger.Error(ctx, err)
			continue
		}
		reply, err := conn.SendRecv([]byte(gtime.Datetime()), -1, retry)
		if err != nil {
			logger.Error(ctx, err)
		} else {
			fmt.Println(string(reply), conn.LocalAddr(), conn.RemoteAddr())
		}
		time.Sleep(time.Second)
	}
}
```

执行后，输出结果类似如下（可以看到同一 `*gudp.ClientConn` 在多次通信中复用了相同的本地端口）：

```text
> 2026-01-15 10:20:01 127.0.0.1:54321 127.0.0.1:51234
> 2026-01-15 10:20:02 127.0.0.1:54321 127.0.0.1:51234
> 2026-01-15 10:20:03 127.0.0.1:54321 127.0.0.1:51234
> 2026-01-15 10:20:04 127.0.0.1:54321 127.0.0.1:51234
> 2026-01-15 10:20:05 127.0.0.1:54321 127.0.0.1:51234
```
