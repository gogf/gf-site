---
title: "TCP - Connection Pool"
url: "https://goframe.org/en/docs/components/network-gtcp-connection-pool"
markdown_url: "https://goframe.org/en/docs/components/network-gtcp-connection-pool.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / TCP组件"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed introduction to the connection pool feature in GoFrame's gtcp module implemented via PoolConn, which caches connections with a default TTL of 10 seconds and provides automatic reconnect on write failure and broken connection disposal. Lists full PoolConn APIs and explains connection reuse and disconnection handling with two complete examples."
keywords: ["GoFrame", "GoFrame Framework", "TCP Connection Pool", "gtcp Module", "PoolConn", "NewPoolConn", "Connection Pool Feature", "Short Connection Operations", "High Concurrency", "Reconnect", "IO Reuse", "RecvTill", "SendRecv", "SendPkg", "Network Programming"]
---

# TCP - Connection Pool

## Introduction

The `gtcp` module provides a connection pool feature implemented by the `gtcp.PoolConn` object. By default, pooled connections have a cached TTL of `10` seconds (`defaultPoolExpire = 10 * time.Second`), and `PoolConn` internally implements automatic reconnection when sending data fails. The connection pool is well suited for scenarios involving frequent short-lived connections and high concurrency. Below we demonstrate how it works through two examples.

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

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

Because `gtcp.PoolConn` embeds `*gtcp.Conn`, you can also call other methods of `gtcp.Conn` (such as `LocalAddr`, `RemoteAddr`, `SetDeadline`, etc.).

## Example 1: Basic Usage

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

In this example, the `Server` runs asynchronously in a new `goroutine` while the `Client` runs in the `main goroutine`. The `Server` acts as an echo server, and the `Client` sends the current timestamp every `1` second and prints the echoed response along with both local and remote addresses.

After execution, the output looks similar to:

```text
> 2026-12-18 23:29:54 127.0.0.1:55876 127.0.0.1:8999
> 2026-12-18 23:29:55 127.0.0.1:55876 127.0.0.1:8999
> 2026-12-18 23:29:56 127.0.0.1:55876 127.0.0.1:8999
> 2026-12-18 23:29:57 127.0.0.1:55876 127.0.0.1:8999
> 2026-12-18 23:29:58 127.0.0.1:55876 127.0.0.1:8999
...
```

As shown, the `Client`'s local port stays the same: each call to `gtcp.NewPoolConn("127.0.0.1:8999")` returns the same reused `gtcp.PoolConn` object, and calling `conn.Close()` does not actually close the underlying connection—it returns the connection to the pool for reuse.

## Example 2: Connection Disconnection Handling

This example demonstrates how the connection pool detects and handles invalid connections when the server closes the connection:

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

After execution, the output looks similar to:

```text
> 2026-12-18 12:56:15 127.0.0.1:59368 127.0.0.1:8999
EOF
> 2026-12-18 12:56:17 127.0.0.1:59376 127.0.0.1:8999
EOF
> 2026-12-18 12:56:19 127.0.0.1:59378 127.0.0.1:8999
EOF
...
```

In this example, the `Server` closes the connection after handling each request. After the first request succeeds, the `Client` obtains the same pooled connection object on the next iteration due to connection reuse. Because the `Server` has already closed its side, the second write appears to succeed locally (the broken state is only detected on the subsequent read), and then the read fails with `EOF` (indicating the peer closed the connection). At this point, `PoolConn` marks the connection status as errored, so calling `Close` destroys the underlying connection instead of returning it to the pool. The next call to `gtcp.NewPoolConn` establishes a fresh `TCP` connection to the `Server`, which is why the `Client`'s local port keeps changing.

Connection `IO` reuse involves subtle state transitions because peer-to-peer network connections can change state passively at any time. When using the `gtcp` connection pool, always discard (`Close`) the `gtcp.PoolConn` object immediately upon a communication error and obtain a fresh one via `gtcp.NewPoolConn` on the next operation.
