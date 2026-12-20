---
title: "连接对象-通信开发进阶"
url: "https://goframe.org/docs/components/network-gtcp-conn-senior"
markdown_url: "https://goframe.org/docs/components/network-gtcp-conn-senior.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / TCP组件 / TCP组件-连接对象"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在 GoFrame 框架中使用 gtcp 网络组件开发高并发长连接与异步全双工通信程序。本文系统讲解了读写分离与并发安全注意事项、自定义数据格式消息包编解码封装、基于 gtimer 定时器的心跳保活与超时控制机制，并提供完整的服务端与客户端可编译实战代码。"
keywords: ["GoFrame", "GoFrame框架", "gtcp", "gtcp.Conn", "TCP长连接", "异步通信", "全双工通信", "SendPkg", "RecvPkg", "gtimer", "心跳保活", "并发安全", "消息分发", "网络编程", "Socket"]
---

# 连接对象-通信开发进阶

## 开发进阶

针对于短连接而言，每一次发送接收数据即关闭连接，连接的处理逻辑比较简单，但频繁建连会降低通信效率。在大多数的 `TCP` 通信场景中，往往是使用长连接操作，并采用异步全双工的 `TCP` 通信模式，即收发过程完全异步解耦。在这种场景下，同一个 `gtcp.Conn` 连接对象可能同时处于并发写与持续读的状态，此时同步请求响应式的 `SendRecv` / `SendRecvPkg` 在逻辑上将会失效——因为在同一业务逻辑中发送完数据后立即读取，可能读到的是其他异步消息或另一个写操作的响应结果。

因此，无论服务端还是客户端，都应该在独立的异步循环中由单个 `goroutine` 专门负责调用 `Recv*` 方法读取数据，并通过 `switch...case...` 根据消息类型进行业务分发处理；而发送数据时则可以在任意业务 `goroutine` 中直接调用 `Send*` / `SendPkg` 方法。

:::tip
在异步全双工模式下：
1. 读取操作建议由单个 `goroutine` 统一负责循环调用 `Recv*`（因 `gtcp.Conn` 内部维护了 `*bufio.Reader` 读缓冲）；
2. 写入操作可在多个 `goroutine` 中并发调用 `Send` / `SendPkg`（底层不带应用层写缓冲，直接调用 `net.Conn.Write`），但每条完整消息包应一次性发送。
:::

## 使用示例

下面通过一个完整的示例来说明如何在程序中实现异步全双工长连接通信。示例假设当前项目 `go.mod` 中的模块名为 `demo`，目录结构如下：

```text
demo/
├── go.mod
├── types/
│   └── types.go
├── funcs/
│   └── funcs.go
├── server/
│   └── gtcp_common_server.go
└── client/
    └── gtcp_common_client.go
```

1. `types/types.go`

定义通信的数据格式，随后通过 `SendPkg` / `RecvPkg` 方法传输消息包。

为简化示例代码复杂度，这里使用 `JSON` 格式传递数据。在对消息包体积和性能要求较高的场景中，数据字段可自行采用二进制或 `protobuf` 封装解析。此外，即使使用 `JSON` 格式，实际项目中 `Act` 字段也常使用常量或 `uint8` 枚举值以减小消息包体积，这里为便于演示直接使用字符串。

```go
package types

type Msg struct {
	Act  string // 操作指令
	Data string // 业务数据
}
```

2. `funcs/funcs.go`

封装自定义数据格式的发送与接收辅助方法，便于统一处理编码与解析：

```go
package funcs

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/net/gtcp"

	"demo/types" // 请将 demo 替换为您的 go.mod 模块名
)

// SendPkg 自定义格式发送消息包
func SendPkg(conn *gtcp.Conn, act string, data ...string) error {
	s := ""
	if len(data) > 0 {
		s = data[0]
	}
	msg, err := json.Marshal(types.Msg{
		Act:  act,
		Data: s,
	})
	if err != nil {
		return err
	}
	return conn.SendPkg(msg)
}

// RecvPkg 自定义格式接收消息包
func RecvPkg(conn *gtcp.Conn) (msg *types.Msg, err error) {
	data, err := conn.RecvPkg()
	if err != nil {
		return nil, err
	}
	msg = &types.Msg{}
	if err = json.Unmarshal(data, msg); err != nil {
		return nil, fmt.Errorf("invalid package structure: %s", err.Error())
	}
	return msg, nil
}
```

3. `server/gtcp_common_server.go`

通信服务端。在该示例中，服务端不主动断开连接，而是在客户端连接 `10` 秒后通过 `gtimer.SetTimeout` 向客户端发送 `doexit` 指令，通知客户端主动关闭连接以结束演示：

```go
package main

import (
	"context"
	"io"
	"time"

	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gtimer"

	"demo/funcs" // 请将 demo 替换为您的 go.mod 模块名
	"demo/types"
)

func main() {
	ctx := gctx.New()

	err := gtcp.NewServer("127.0.0.1:8999", func(conn *gtcp.Conn) {
		defer conn.Close()
		// 测试消息：10 秒后通知客户端主动退出
		gtimer.SetTimeout(ctx, 10*time.Second, func(ctx context.Context) {
			if err := funcs.SendPkg(conn, "doexit"); err != nil {
				glog.Error(ctx, err)
			}
		})
		for {
			msg, err := funcs.RecvPkg(conn)
			if err != nil {
				if err == io.EOF {
					glog.Print(ctx, "client closed")
				} else {
					glog.Error(ctx, err)
				}
				break
			}
			switch msg.Act {
			case "hello":
				onClientHello(ctx, conn, msg)
			case "heartbeat":
				onClientHeartBeat(ctx, conn, msg)
			default:
				glog.Errorf(ctx, "invalid message: %v", msg)
			}
		}
	}).Run()
	if err != nil {
		glog.Error(ctx, err)
	}
}

func onClientHello(ctx context.Context, conn *gtcp.Conn, msg *types.Msg) {
	glog.Printf(ctx, "hello message from [%s]: %s", conn.RemoteAddr().String(), msg.Data)
	if err := funcs.SendPkg(conn, msg.Act, "Nice to meet you!"); err != nil {
		glog.Error(ctx, err)
	}
}

func onClientHeartBeat(ctx context.Context, conn *gtcp.Conn, msg *types.Msg) {
	glog.Printf(ctx, "heartbeat from [%s]", conn.RemoteAddr().String())
}
```

4. `client/gtcp_common_client.go`

通信客户端。可以看到代码结构与服务端对称：数据接收独立位于 `for` 循环中，各业务逻辑直接调用 `funcs.SendPkg` 异步发送消息包。

心跳保活通常使用 `gtimer` 定时器实现：在该示例中，客户端每隔 `1` 秒通过 `gtimer.SetInterval` 向服务端发送心跳消息，并在 `3` 秒后通过 `gtimer.SetTimeout` 向服务端发送 `hello` 测试消息。客户端连接 `10` 秒后，服务端会下发 `doexit` 消息，客户端收到后主动关闭连接，长连接随之结束。

```go
package main

import (
	"context"
	"io"
	"time"

	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gtimer"

	"demo/funcs" // 请将 demo 替换为您的 go.mod 模块名
	"demo/types"
)

func main() {
	ctx := gctx.New()

	conn, err := gtcp.NewConn("127.0.0.1:8999")
	if err != nil {
		panic(err)
	}
	defer conn.Close()

	// 心跳消息：每隔 1 秒发送一次
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		if err := funcs.SendPkg(conn, "heartbeat"); err != nil {
			glog.Error(ctx, err)
			gtimer.Exit()
		}
	})

	// 测试消息：3 秒后向服务端发送 hello 消息
	gtimer.SetTimeout(ctx, 3*time.Second, func(ctx context.Context) {
		if err := funcs.SendPkg(conn, "hello", "My name's John!"); err != nil {
			glog.Error(ctx, err)
		}
	})

	for {
		msg, err := funcs.RecvPkg(conn)
		if err != nil {
			if err == io.EOF {
				glog.Print(ctx, "server closed")
			}
			break
		}
		switch msg.Act {
		case "hello":
			onServerHello(ctx, conn, msg)
		case "doexit":
			onServerDoExit(ctx, conn, msg)
		case "heartbeat":
			onServerHeartBeat(ctx, conn, msg)
		default:
			glog.Errorf(ctx, "invalid message: %v", msg)
		}
	}
}

func onServerHello(ctx context.Context, conn *gtcp.Conn, msg *types.Msg) {
	glog.Printf(ctx, "hello response message from [%s]: %s", conn.RemoteAddr().String(), msg.Data)
}

func onServerHeartBeat(ctx context.Context, conn *gtcp.Conn, msg *types.Msg) {
	glog.Printf(ctx, "heartbeat from [%s]", conn.RemoteAddr().String())
}

func onServerDoExit(ctx context.Context, conn *gtcp.Conn, msg *types.Msg) {
	glog.Printf(ctx, "exit command from [%s]", conn.RemoteAddr().String())
	conn.Close()
}
```

5. 先启动服务端，再运行客户端，输出结果类似如下：

   - 服务端输出结果：

     ```text
     2026-12-18 14:59:13.732 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:14.732 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:15.733 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:15.733 {189cwi9mo40cfp73guzhugo100tnuedg} hello message from [127.0.0.1:51220]: My name's John!
     2026-12-18 14:59:16.731 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:17.733 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:18.731 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:19.730 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:20.732 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:21.732 {189cwi9mo40cfp73guzhugo100tnuedg} heartbeat from [127.0.0.1:51220]
     2026-12-18 14:59:22.698 {189cwi9mo40cfp73guzhugo100tnuedg} client closed
     ```

   - 客户端输出结果：

     ```text
     2026-12-18 14:59:15.733 {189cwi9mo40cfp73guzhugo100tnuedg} hello response message from [127.0.0.1:8999]: Nice to meet you!
     2026-12-18 14:59:22.698 {189cwi9mo40cfp73guzhugo100tnuedg} exit command from [127.0.0.1:8999]
     ```
