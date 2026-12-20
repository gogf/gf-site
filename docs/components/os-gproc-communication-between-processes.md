---
title: "进程管理-进程通信"
url: "https://goframe.org/docs/components/os-gproc-communication-between-processes"
markdown_url: "https://goframe.org/docs/components/os-gproc-communication-between-processes.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 进程管理-gproc"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架os/gproc组件的进程间通信（IPC）机制与使用方法，对比管道、信号、共享内存与本地Socket通信的优缺点，重点讲解基于本地TCP监听实现的Send与Receive完整函数签名、可选消息分组参数group、MsgRequest请求结构体与MsgResponse响应结构体字段定义，并提供父子进程默认通信与按分组通信的完整可运行示例。"
keywords: ["GoFrame", "GoFrame框架", "进程管理", "进程通信", "gproc", "IPC", "Socket通信", "本地TCP", "MsgRequest", "MsgResponse", "Send", "Receive", "消息分组", "共享内存", "管道", "信号"]
---

# 进程管理-进程通信

:::danger
目前 `gproc` 组件提供的进程通信特性属于实验性特性！
:::

## 基本介绍

> 不要通过共享内存来通信，而应该通过通信来共享内存。

常见的进程通信方式有 `5` 种：`管道/信号/共享内存/共享文件/Socket`，这几种方式通常有着各自比较擅长的使用场景：

- `信号`：信号常用在 `*nix` 系统中，跨平台性比较差，信息传递方式和内容单一。
- `管道`：包括**普通管道**与**命名管道**，这种方式在子父进程通信场景比较常用，跨不同关系进程之间通信不太适用。
- `共享内存/共享文件`：按照并发架构的设计来讲，我们尽可能地少用`锁机制`，包括共享内存（内存锁）/共享文件（文件锁）其实都是需要依靠锁机制才能保证数据流的正确性，因为锁机制带来的维护复杂度往往会比其带来的收益更高。

`gproc` 实现的进程通信主要机制采用的是本地 `TCP Socket`：接收方在首次调用 `Receive` 时自动在本地 `127.0.0.1` 监听一个空闲随机端口，并将 `PID` 与监听端口的映射关系写入临时目录的 `gf_pid_port_mapping` 文件夹下；发送方调用 `Send` 时按目标 `PID` 查询对应端口并通过 `TCP` 发送数据包。这种机制功能稳定且支持任意进程间通信。

## 核心类型与接口

### 消息结构体

`gproc` 定义了进程通信的请求与响应结构体：

```go
// MsgRequest 是进程间通信的消息请求结构体，也是 Receive 的返回值类型。
type MsgRequest struct {
	SenderPid   int    // 发送方进程 PID
	ReceiverPid int    // 接收方进程 PID
	Group       string // 消息分组名称，默认为空字符串 ""
	Data        []byte // 消息数据内容
}

// MsgResponse 是进程间通信的内部响应结构体（接收端返回给发送端的确认结果）。
type MsgResponse struct {
	Code    int    // 1 表示成功；其他值表示错误
	Message string // 响应消息（出错时为错误说明）
	Data    []byte // 响应数据
}
```

### 通信方法

`gproc` 的进程通信 API 非常简便，只需通过以下两个方法实现，且均支持可选的消息分组参数 `group ...string`：

```go
func Send(pid int, data []byte, group ...string) error
func Receive(group ...string) *MsgRequest
```

| 方法签名 | 参数说明 | 返回值与行为说明 |
| --- | --- | --- |
| `Send(pid int, data []byte, group ...string) error` | `pid` 为目标进程 `PID`；`data` 为待发送字节数据；`group` 为可选消息分组名（默认 `""`）。 | 向指定进程发送一条消息（内部基于 `gtcp.PoolConn` 发送，默认最多重试 `3` 次），若目标进程未开启接收监听或目标 `group` 不存在则返回错误。 |
| `Receive(group ...string) *MsgRequest` | `group` 为可选消息分组名（默认 `""`）。 | 首次调用时通过原子操作延迟启动本地 `TCP` 接收服务；为指定 `group` 创建并维护消息队列（单分组队列最大容量 `10000`），当队列为空时该方法将**阻塞**等待并返回 `*MsgRequest`。 |

:::note 注意事项
1. 接收方只有在首次调用 `Receive` 之后才会启动本地 `TCP` 监听服务，并在对应 `group` 上初始化接收队列；如果发送方在接收方调用 `Receive(group)` 之前向该分组发送消息，`Send` 会返回 `group [...] does not exist` 或找不到端口映射的错误。
2. 进程通信的 `PID` 与端口映射文件在 `Unix` 类系统下依次尝试 `/var/tmp`、`/var/run`、`~/.config` 及系统临时目录，在 `Windows` 下依次尝试用户 `.config` 目录与系统临时目录。
:::

## 基本使用示例

下面是一个父子进程使用默认分组进行通信的基本示例：

```go
package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gproc"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	ctx := gctx.New()
	fmt.Printf("%d: I am child? %v\n", gproc.Pid(), gproc.IsChild())
	if gproc.IsChild() {
		gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
			err := gproc.Send(gproc.PPid(), []byte(gtime.Datetime()))
			if err != nil {
				fmt.Printf("send error: %v\n", err)
			}
		})
		select {}
	} else {
		m := gproc.NewManager()
		p := m.NewProcess(os.Args[0], os.Args, os.Environ())
		if _, err := p.Start(ctx); err != nil {
			panic(err)
		}
		for {
			msg := gproc.Receive()
			fmt.Printf("receive from %d (group=%q), data: %s\n", msg.SenderPid, msg.Group, string(msg.Data))
		}
	}
}
```

该示例中，主进程启动时创建了一个子进程，子进程每隔 `1` 秒向主进程发送当前时间，主进程通过 `gproc.Receive()` 阻塞收取 `*gproc.MsgRequest` 并输出到终端。执行后输出类似如下：

```text
29978: I am child? false
29984: I am child? true
receive from 29984 (group=""), data: 2026-05-18 15:01:00
receive from 29984 (group=""), data: 2026-05-18 15:01:01
receive from 29984 (group=""), data: 2026-05-18 15:01:02
...
```

## 分组通信示例

当需要在同一对进程间区分多类业务消息时，可通过可选的 `group` 参数将消息投递至不同接收队列：

```go
package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gproc"
	"github.com/gogf/gf/v2/os/gtimer"
)

const (
	groupHeartbeat = "heartbeat"
	groupMetrics   = "metrics"
)

func main() {
	ctx := gctx.New()
	if gproc.IsChild() {
		// 等待父进程完成分组队列注册与本地监听启动
		time.Sleep(200 * time.Millisecond)
		gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
			_ = gproc.Send(gproc.PPid(), []byte("ping"), groupHeartbeat)
			_ = gproc.Send(gproc.PPid(), []byte("cpu=12%"), groupMetrics)
		})
		select {}
	} else {
		go func() {
			for {
				msg := gproc.Receive(groupHeartbeat)
				fmt.Printf("[%s] from %d: %s\n", msg.Group, msg.SenderPid, string(msg.Data))
			}
		}()
		go func() {
			for {
				msg := gproc.Receive(groupMetrics)
				fmt.Printf("[%s] from %d: %s\n", msg.Group, msg.SenderPid, string(msg.Data))
			}
		}()

		m := gproc.NewManager()
		p := m.NewProcess(os.Args[0], os.Args, os.Environ())
		if _, err := p.Start(ctx); err != nil {
			panic(err)
		}
		select {}
	}
}
```
