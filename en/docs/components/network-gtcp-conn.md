---
title: "TCP - Object"
url: "https://goframe.org/en/docs/components/network-gtcp-conn"
markdown_url: "https://goframe.org/en/docs/components/network-gtcp-conn.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / TCP组件 / TCP组件-连接对象"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to the gtcp.Conn TCP connection object in GoFrame, covering connection creation, data writing with retry policies, reading by length/line/delimiter, read/write deadlines, and buffer wait control. Includes three practical examples: simple client-server transfer, echo service, and a raw HTTP client."
keywords: ["GoFrame", "GoFrame Framework", "gtcp", "TCP Connection Object", "gtcp.Conn", "NewConn", "NewConnTLS", "NewConnKeyCrt", "Recv", "RecvLine", "RecvTill", "Send", "SendRecv", "SetDeadlineRecv", "SetDeadlineSend", "SetBufferWaitRecv", "Network Programming"]
---

# TCP - Object

## Introduction

The `gtcp` module provides an easy-to-use `gtcp.Conn` connection object (which embeds the standard library `net.Conn`).

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
type Retry struct {
	Count    int           // Retry count
	Interval time.Duration // Retry interval (default 100ms)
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
`gtcp.Conn` also provides simple-protocol package methods (`SendPkg` / `RecvPkg` series). See the next chapter [TCP Object - Package](https://goframe.org/en/docs/components/network-gtcp-conn-package) for details.
:::

## Writing Operations

`TCP` write operations are implemented by the `Send` method, with an optional error retry policy specified by the second parameter `retry`. Note that `Send` does not implement any application-level write buffering: each call to `Send` immediately invokes the underlying `TCP Write` (buffering is handled by the operating system). If you need application-level output buffering, manage it in your business layer.

In reliable request-response communication, a write is commonly followed immediately by a read. For convenience, `gtcp.Conn` provides the `SendRecv` method.

## Reading Operations

`TCP` read operations are implemented by the `Recv` method, which also supports an optional `retry` policy. Internally, `Recv` uses `bufio.Reader` for read buffering, and its behavior is controlled by the `length` parameter:

- `length > 0`: blocks until the exact `length` bytes are received, then returns immediately (most common);
- `length < 0`: reads all available data from the connection buffer until no more data arrives within the buffer wait interval (default `1ms`, configurable via `SetBufferWaitRecv`);
- `length = 0`: reads once from the current buffer and returns immediately.

In addition to length-based reading, `gtcp.Conn` provides delimiter-based methods:

- `RecvLine`: reads data until `\n` is encountered (the returned slice excludes the trailing `\n`);
- `RecvTill`: reads data until the specified byte sequence `til` is matched (the returned slice includes the trailing `til`).

While `Recv(-1)` reads all currently available buffered data (of indeterminate length, and large payloads may be fragmented), you must handle packet framing and sticky/partial packets yourself. For structured messaging, prefer the simple protocol (`SendPkg` / `RecvPkg`) covered in the next chapter.

## Timeout Handling

`gtcp.Conn` supports multiple ways to control read and write timeouts:

- Per-operation timeout: pass `timeout` to `SendWithTimeout`, `RecvWithTimeout`, or `SendRecvWithTimeout`;
- Connection deadlines: call `SetDeadline`, `SetDeadlineRecv`, or `SetDeadlineSend` to set absolute overall, read, or write deadlines;
- Full-buffer read wait duration: call `SetBufferWaitRecv` to configure how long `Recv(-1)` waits for additional buffered data (default `1ms`; avoid setting it too long to prevent latency).

---

Next, let's look at how to use `gtcp.Conn` through several examples.

## Usage Examples

### Example 1: Simple Usage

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

1. The `Server` prints received client data to the terminal immediately;
2. The `Client` reuses a single connection to send an incrementing number every `1` second. This also shows that `Send` has no application-level write buffer—each `Send` transmits immediately;
3. After execution, the `Server` outputs:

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

### Example 2: Echo Service

Let's enhance the previous echo service:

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

In this example, the `Client` sends the current timestamp to the `Server` every `1` second, the `Server` echoes it back prefixed with `"> "`, and the `Client` prints the response along with connection addresses.

Output looks similar to:

```text
> 2026-12-18 23:25:43 127.0.0.1:34306 127.0.0.1:8999
> 2026-12-18 23:25:44 127.0.0.1:34308 127.0.0.1:8999
> 2026-12-18 23:25:45 127.0.0.1:34312 127.0.0.1:8999
> 2026-12-18 23:25:46 127.0.0.1:34314 127.0.0.1:8999
```

### Example 3: HTTP Client

In this example, we use `gtcp` to build a simple `HTTP` client that reads and prints the response `header` and `content` of Baidu's homepage:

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
		// Read headers and parse content length
		if len(data) > 0 {
			array := bytes.Split(data, []byte(": "))
			// Extract page content length
			if contentLength == 0 && len(array) == 2 && bytes.EqualFold([]byte("Content-Length"), array[0]) {
				contentLength = gconv.Int(string(bytes.TrimSpace(array[1])))
			}
			header = append(header, data...)
			header = append(header, '\n')
		}
		// Header finished, read body content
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

Output looks similar to:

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
(truncated)
```
