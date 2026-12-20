---
title: "TCP组件-连接对象"
url: "https://goframe.org/docs/components/network-gtcp-conn"
markdown_url: "https://goframe.org/docs/components/network-gtcp-conn.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / TCP组件 / TCP组件-连接对象"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中 gtcp 模块提供的核心连接对象 Conn 的接口定义与使用方法，全面覆盖连接创建、数据写入与错误重试、按长度及按行或指定分隔符读取、读写超时与缓冲区等待时间控制等能力，并通过简单收发、回显服务与原始 HTTP 客户端三个示例展示实战用法。"
keywords: ["GoFrame", "GoFrame框架", "gtcp", "TCP连接对象", "gtcp.Conn", "NewConn", "NewConnTLS", "NewConnKeyCrt", "Recv", "RecvLine", "RecvTill", "Send", "SendRecv", "SetDeadlineRecv", "SetDeadlineSend", "SetBufferWaitRecv", "网络编程"]
---

# TCP组件-连接对象

## 基本介绍

`gtcp` 模块提供了简便易用的 `gtcp.Conn` 连接操作对象（内部嵌套继承标准库 `net.Conn`）。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
type Retry struct {
	Count    int           // 重试次数
	Interval time.Duration // 重试间隔（默认 100ms）
}

type Conn
    func NewConn(addr string, timeout ...time.Duration) (*Conn, error)
    func NewConnByNetConn(conn net.Conn) *Conn
    func NewConnKeyCrt(addr, crtFile, keyFile string) (*Conn, error)
    func NewConnTLS(addr string, tlsConfig *tls.Config) (*Conn, error)
    func (c *Conn) Close() error
    func (c *Conn) LocalAddr() net.Addr
    func (c *Conn) Recv(length int, retry ...Retry) ([]byte, error)
    func (c *Conn) RecvLine(retry ...Retry) ([]byte, error)
    func (c *Conn) RecvTill(til []byte, retry ...Retry) ([]byte, error)
    func (c *Conn) RecvWithTimeout(length int, timeout time.Duration, retry ...Retry) (data []byte, err error)
    func (c *Conn) RemoteAddr() net.Addr
    func (c *Conn) Send(data []byte, retry ...Retry) error
    func (c *Conn) SendRecv(data []byte, length int, retry ...Retry) ([]byte, error)
    func (c *Conn) SendRecvWithTimeout(data []byte, length int, timeout time.Duration, retry ...Retry) ([]byte, error)
    func (c *Conn) SendWithTimeout(data []byte, timeout time.Duration, retry ...Retry) (err error)
    func (c *Conn) SetBufferWaitRecv(bufferWaitDuration time.Duration)
    func (c *Conn) SetDeadline(t time.Time) (err error)
    func (c *Conn) SetDeadlineRecv(t time.Time) (err error)
    func (c *Conn) SetDeadlineSend(t time.Time) (err error)
```

:::tip
`gtcp.Conn` 还提供了基于简单协议的消息包收发方法（`SendPkg` / `RecvPkg` 系列），详细说明请参阅下一章节 [连接对象-消息包处理](https://goframe.org/docs/components/network-gtcp-conn-package)。
:::

## 写入操作

`TCP` 通信写入操作由 `Send` 方法实现，并提供了错误重试机制，由第二个非必需参数 `retry` 指定。需要注意的是，`Send` 方法不带任何应用层缓冲机制，也就是说每调用一次 `Send` 方法将会立即调用底层的 `TCP Write` 方法写入数据（缓冲机制依靠操作系统底层实现）。因此，如果需要进行输出缓冲控制，请在业务层进行处理。

在进行 `TCP` 写入时，可靠的通信场景下往往是一写一读，即 `Send` 成功之后接着便开始 `Recv` 获取目标的反馈结果。因此 `gtcp.Conn` 也提供了方便的 `SendRecv` 方法。

## 读取操作

`TCP` 通信读取操作由 `Recv` 方法实现，同时也提供了错误重试机制，由第二个非必需参数 `retry` 指定。`Recv` 方法内部使用 `bufio.Reader` 实现读取缓冲控制，读取数据时可通过 `length` 参数控制读取行为：

- `length > 0`：阻塞读取，直到读取满指定 `length` 字节的数据后立即返回（最常用）；
- `length < 0`：读取当前连接中所有可读的缓冲区数据，直至缓冲区在等待间隔（默认 `1ms`，可通过 `SetBufferWaitRecv` 调整）内无更多可读数据后返回；
- `length = 0`：从当前缓冲区读取一次数据后立即返回。

除了按长度读取，`gtcp.Conn` 还提供了按边界读取的便捷方法：

- `RecvLine`：持续读取数据直到遇到换行符 `\n`（返回结果不包含末尾的 `\n`）；
- `RecvTill`：持续读取数据直到匹配到指定的字节序列 `til`（返回结果包含末尾的 `til`）。

如果使用 `Recv(-1)` 读取所有缓冲区可读数据（长度不定，如果发送的数据包较大可能会被分片截断），需要注意粘包与拆包解析问题，容易产生非完整包的情况，此时业务层需要根据既定的数据包结构自行处理包的完整性。推荐使用后续介绍的简单协议，通过 `SendPkg` / `RecvPkg` 来实现消息包的发送与接收，具体请查看后续章节。

## 超时处理

`gtcp.Conn` 对 `TCP` 通信的数据写入与读取提供了多种超时控制方式：

- 单次操作超时：通过 `SendWithTimeout`、`RecvWithTimeout`、`SendRecvWithTimeout` 中的 `timeout` 参数指定；
- 连接级截止时间：通过 `SetDeadline`、`SetDeadlineRecv`、`SetDeadlineSend` 分别设置整体、读取或写入的绝对截止时间点；
- 全量读取缓冲等待时长：通过 `SetBufferWaitRecv` 设置使用 `Recv(-1)` 读取全部缓冲数据时的等待超时（默认为 `1ms`，不宜设置过长以免延迟数据返回）。

---

我们接下来通过几个示例来看看如何使用 `gtcp.Conn` 对象。

## 使用示例

### 示例 1：简单使用

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	ctx := gctx.New()

	// Server
	go gtcp.NewServer("127.0.0.1:8999", func(conn *gtcp.Conn) {
		defer conn.Close()
		for {
			data, err := conn.Recv(-1)
			if len(data) > 0 {
				fmt.Println(string(data))
			}
			if err != nil {
				break
			}
		}
	}).Run()

	time.Sleep(time.Second)

	// Client
	conn, err := gtcp.NewConn("127.0.0.1:8999")
	if err != nil {
		panic(err)
	}
	defer conn.Close()
	for i := 0; i < 10000; i++ {
		if err := conn.Send([]byte(gconv.String(i))); err != nil {
			glog.Error(ctx, err)
		}
		time.Sleep(time.Second)
	}
}
```

1. `Server` 端接收到客户端的数据后立即打印到终端上；
2. `Client` 端使用同一个连接对象，在循环中每隔 `1` 秒向服务端发送当前递增的数字。同时，该示例也展示了底层 `Send` 通信并没有使用应用层写缓冲，执行一次 `Send` 即立刻向服务端发送数据；
3. 执行后，可以看到 `Server` 在终端上输出以下信息：

```text
0
1
2
3
4
5
6
7
8
9
10
11
...
```

### 示例 2：回显服务

我们将之前的回显服务改进一下：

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
		if conn, err := gtcp.NewConn("127.0.0.1:8999"); err == nil {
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

该示例程序中，`Client` 每隔 `1` 秒向 `Server` 发送当前的时间信息，`Server` 接收到之后在头部拼接 `"> "` 并回显，`Client` 接收到 `Server` 端返回信息后立即打印到终端。

执行后，输出结果类似如下：

```text
> 2026-12-18 23:25:43 127.0.0.1:34306 127.0.0.1:8999
> 2026-12-18 23:25:44 127.0.0.1:34308 127.0.0.1:8999
> 2026-12-18 23:25:45 127.0.0.1:34312 127.0.0.1:8999
> 2026-12-18 23:25:46 127.0.0.1:34314 127.0.0.1:8999
```

### 示例 3：HTTP 客户端

我们在这个示例中使用 `gtcp` 包实现一个简单的 `HTTP` 客户端，读取并打印百度首页的 `header` 和 `content` 内容：

```go
package main

import (
	"bytes"
	"fmt"

	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	conn, err := gtcp.NewConn("www.baidu.com:80")
	if err != nil {
		panic(err)
	}
	defer conn.Close()

	if err := conn.Send([]byte("GET / HTTP/1.1\r\nHost: www.baidu.com\r\n\r\n")); err != nil {
		panic(err)
	}

	var (
		header        = make([]byte, 0)
		content       = make([]byte, 0)
		contentLength = 0
	)
	for {
		data, err := conn.RecvLine()
		// header 读取，解析文本长度
		if len(data) > 0 {
			array := bytes.Split(data, []byte(": "))
			// 获得页面内容长度
			if contentLength == 0 && len(array) == 2 && bytes.EqualFold([]byte("Content-Length"), array[0]) {
				contentLength = gconv.Int(string(bytes.TrimSpace(array[1])))
			}
			header = append(header, data...)
			header = append(header, '\n')
		}
		// header 读取完毕，读取文本内容
		if contentLength > 0 && len(bytes.TrimSpace(data)) == 0 {
			content, _ = conn.Recv(contentLength)
			break
		}
		if err != nil {
			fmt.Printf("ERROR: %s\n", err.Error())
			break
		}
	}

	if len(header) > 0 {
		fmt.Println(string(header))
	}
	if len(content) > 0 {
		fmt.Println(string(content))
	}
}
```

执行后，输出结果类似如下：

```text
HTTP/1.1 200 OK
Accept-Ranges: bytes
Cache-Control: no-cache
Connection: keep-alive
Content-Length: 2443
Content-Type: text/html
Date: Fri, 18 Dec 2026 04:21:03 GMT
Server: bfe/1.0.8.18
...
(略)
```
