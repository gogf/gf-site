---
title: "TCP组件-连接池特性"
url: "https://goframe.org/docs/components/network-gtcp-connection-pool"
markdown_url: "https://goframe.org/docs/components/network-gtcp-connection-pool.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / TCP组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中 gtcp 模块基于 PoolConn 实现的连接池特性，其内部默认连接缓存存活时间为 10 秒，并具备数据发送阶段的自动重连与异常连接销毁机制，非常适合高频短连接及高并发网络通信场景。本文完整列出连接池核心接口，并通过基础复用与连接断开两个示例深入解析其工作原理。"
keywords: ["GoFrame", "GoFrame框架", "TCP连接池", "gtcp模块", "PoolConn", "NewPoolConn", "连接池特性", "短连接操作", "高并发", "断开重连", "IO复用", "RecvTill", "SendRecv", "SendPkg", "网络编程"]
---

# TCP组件-连接池特性

## 基本介绍

`gtcp` 模块提供了连接池的特性，由 `gtcp.PoolConn` 对象实现，连接池内部默认的连接缓存存活时间为 `10` 秒（`defaultPoolExpire = 10 * time.Second`），且内部实现了数据发送时的断开重连机制。连接池非常适合于频繁的短连接操作且连接并发量大的场景。我们接下来使用两个示例来演示一下连接池的作用。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
type PoolConn
    func NewPoolConn(addr string, timeout ...time.Duration) (*PoolConn, error)
    func (c *PoolConn) Close() error
    func (c *PoolConn) Recv(length int, retry ...Retry) ([]byte, error)
    func (c *PoolConn) RecvLine(retry ...Retry) ([]byte, error)
    func (c *PoolConn) RecvPkg(option ...PkgOption) ([]byte, error)
    func (c *PoolConn) RecvPkgWithTimeout(timeout time.Duration, option ...PkgOption) (data []byte, err error)
    func (c *PoolConn) RecvTill(til []byte, retry ...Retry) ([]byte, error)
    func (c *PoolConn) RecvWithTimeout(length int, timeout time.Duration, retry ...Retry) (data []byte, err error)
    func (c *PoolConn) Send(data []byte, retry ...Retry) error
    func (c *PoolConn) SendPkg(data []byte, option ...PkgOption) (err error)
    func (c *PoolConn) SendPkgWithTimeout(data []byte, timeout time.Duration, option ...PkgOption) (err error)
    func (c *PoolConn) SendRecv(data []byte, receive int, retry ...Retry) ([]byte, error)
    func (c *PoolConn) SendRecvPkg(data []byte, option ...PkgOption) ([]byte, error)
    func (c *PoolConn) SendRecvPkgWithTimeout(data []byte, timeout time.Duration, option ...PkgOption) ([]byte, error)
    func (c *PoolConn) SendRecvWithTimeout(data []byte, receive int, timeout time.Duration, retry ...Retry) ([]byte, error)
    func (c *PoolConn) SendWithTimeout(data []byte, timeout time.Duration, retry ...Retry) (err error)
```

由于 `gtcp.PoolConn` 嵌套继承了 `*gtcp.Conn`，因此同时也可以使用 `gtcp.Conn` 的其他方法（如 `LocalAddr`、`RemoteAddr`、`SetDeadline` 等）。

## 示例 1：基本使用

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	ctx := gctx.New()

	// Server
	go gtcp.NewServer("127.0.0.1:8999", func(conn *gtcp.Conn) {
		defer conn.Close()
		for {
			data, err := conn.Recv(-1)
			if len(data) > 0 {
				if err := conn.Send(append([]byte("> "), data...)); err != nil {
					fmt.Println(err)
				}
			}
			if err != nil {
				break
			}
		}
	}).Run()

	time.Sleep(time.Second)

	// Client
	for {
		if conn, err := gtcp.NewPoolConn("127.0.0.1:8999"); err == nil {
			if b, err := conn.SendRecv([]byte(gtime.Datetime()), -1); err == nil {
				fmt.Println(string(b), conn.LocalAddr(), conn.RemoteAddr())
			} else {
				fmt.Println(err)
			}
			conn.Close()
		} else {
			glog.Error(ctx, err)
		}
		time.Sleep(time.Second)
	}
}
```

在这个示例中，`Server` 创建新的 `goroutine` 异步运行，`Client` 在 `main goroutine` 中执行。`Server` 端是一个回显服务器，`Client` 每隔 `1` 秒向 `Server` 端发送当前的时间，经过 `Server` 端回显返回后，在 `Client` 端打印出双方的连接端口信息。

执行后，输出结果类似如下：

```text
> 2026-12-18 23:29:54 127.0.0.1:55876 127.0.0.1:8999
> 2026-12-18 23:29:55 127.0.0.1:55876 127.0.0.1:8999
> 2026-12-18 23:29:56 127.0.0.1:55876 127.0.0.1:8999
> 2026-12-18 23:29:57 127.0.0.1:55876 127.0.0.1:8999
> 2026-12-18 23:29:58 127.0.0.1:55876 127.0.0.1:8999
...
```

可以看到，`Client` 的本地端口一直未变，每一次通过 `gtcp.NewPoolConn("127.0.0.1:8999")` 获得的都是同一个复用的 `gtcp.PoolConn` 连接对象，且每一次调用 `conn.Close()` 时并不是真正关闭底层连接，而是将该对象重新放回连接池中循环使用。

## 示例 2：连接断开情况

这个示例用于展示当服务端主动关闭连接后，连接池如何识别并处理失效的连接对象：

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	ctx := gctx.New()

	// Server
	go gtcp.NewServer("127.0.0.1:8999", func(conn *gtcp.Conn) {
		defer conn.Close()
		for {
			data, err := conn.Recv(-1)
			if len(data) > 0 {
				if err := conn.Send(append([]byte("> "), data...)); err != nil {
					fmt.Println(err)
				}
			}
			if err != nil {
				break
			}
			return
		}
	}).Run()

	time.Sleep(time.Second)

	// Client
	for {
		if conn, err := gtcp.NewPoolConn("127.0.0.1:8999"); err == nil {
			if b, err := conn.SendRecv([]byte(gtime.Datetime()), -1); err == nil {
				fmt.Println(string(b), conn.LocalAddr(), conn.RemoteAddr())
			} else {
				fmt.Println(err)
			}
			conn.Close()
		} else {
			glog.Error(ctx, err)
		}
		time.Sleep(time.Second)
	}
}
```

执行后，输出结果类似如下：

```text
> 2026-12-18 12:56:15 127.0.0.1:59368 127.0.0.1:8999
EOF
> 2026-12-18 12:56:17 127.0.0.1:59376 127.0.0.1:8999
EOF
> 2026-12-18 12:56:19 127.0.0.1:59378 127.0.0.1:8999
EOF
...
```

在这个示例中，`Server` 每处理完毕一条请求之后便关闭连接。`Client` 在第一条请求发送完毕后，由于连接池的 `IO` 复用特性，下一次获取到的将是同一个连接对象。由于 `Server` 连接已主动关闭，第二次请求写入成功（实际上并未成功送达 `Server` 端，需要通过随后的读取操作才能检测到连接错误），但读取失败了（`EOF` 表示对端已关闭连接）。此时 `PoolConn` 会标记连接状态为异常，在 `Client` 执行 `Close` 时销毁该底层连接对象，而不会再放回连接池复用。下一次再通过 `gtcp.NewPoolConn` 获取连接对象时，`Client` 将与 `Server` 建立一个新的 `TCP` 连接进行通信，因此可以看到 `Client` 的本地端口号在不断变化。

连接对象的 `IO` 复用涉及到连接状态的动态变化，由于点对点网络通信本身较为复杂，连接状态随时可能被动发生变更。因此在使用 `gtcp` 连接池特性时，一旦发生通信错误，应立即调用 `Close` 销毁当前 `gtcp.PoolConn` 对象，并在后续请求中重新通过 `gtcp.NewPoolConn` 获取新连接。
