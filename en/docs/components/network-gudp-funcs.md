---
title: "UDP - Methods"
url: "https://goframe.org/en/docs/components/network-gudp-funcs"
markdown_url: "https://goframe.org/en/docs/components/network-gudp-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / UDP组件"
published: "2024-11-24"
updated: "2026-12-18"
description: "Reference for package-level utility functions in GoFrame's net/gudp component, covering NewNetConn for creating standard library *net.UDPConn connections, Send and SendRecv for short-lived datagram transmission with optional Retry support, and deprecation notices for GetFreePort, GetFreePorts, and MustGetFreePort with the recommended gudp.FreePortAddress (\":0\") alternative."
keywords: ["GoFrame", "GoFrame Framework", "gudp", "UDP Component", "Utility Methods", "NewNetConn", "Send", "SendRecv", "GetFreePort", "GetFreePorts", "MustGetFreePort", "FreePortAddress", "Retry", "UDP Short Connection", "Network Programming", "Datagram Communication", "Deprecated"]
---

# UDP - Methods

## Introduction

The `gudp` package provides convenient package-level utility functions for creating standard library `*net.UDPConn` connections and performing short-lived, one-off `UDP` send and send-receive operations.

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gudp"
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp)

## Utility Functions

| Function Signature | Description |
| --- | --- |
| `NewNetConn(remoteAddress string, localAddress ...string) (*net.UDPConn, error)` | Resolves `remoteAddress` (and optional `localAddress`) and dials via `net.DialUDP`, returning a standard library `*net.UDPConn`. Useful when you need direct access to the underlying `net.UDPConn`. |
| `Send(address string, data []byte, retry ...Retry) error` | **Short-connection send**: opens a `gudp.ClientConn` to `address`, sends `data` (with optional `retry`), and closes the connection immediately afterward. |
| `SendRecv(address string, data []byte, receive int, retry ...Retry) ([]byte, error)` | **Short-connection send & receive**: opens a `gudp.ClientConn` to `address`, sends `data`, blocks to read the response into a buffer of size `receive` (defaults to `1024` bytes when `<= 0`), and closes the connection. Supports optional `retry`. |

:::tip Short-Lived Helpers vs. Reusable Client Connections
`gudp.Send` and `gudp.SendRecv` create and close a new `UDP` socket on every call, making them convenient for infrequent, one-off datagram exchanges. If you want to reuse the same local port across multiple exchanges or configure custom read/write deadlines (`SetDeadline`, `SetDeadlineRecv`, `SetDeadlineSend`), use `gudp.NewClientConn` described in [UDP - Object](https://goframe.org/en/docs/components/network-gudp-conn).
:::

## Deprecated Port Discovery Functions

The following three free-port functions are marked `Deprecated` in `GoFrame` and should be avoided in new code:

| Function Signature | Status | Notes & Replacement |
| --- | --- | --- |
| `GetFreePort() (port int, err error)` | **Deprecated** | Temporarily listens on `:0` to obtain a free `UDP` port and closes it. The returned port may be claimed by another process before your server binds to it. |
| `GetFreePorts(count int) (ports []int, err error)` | **Deprecated** | Returns `count` free `UDP` ports; suffers from the same race condition after the probe sockets close. |
| `MustGetFreePort() (port int)` | **Deprecated** | Same as `GetFreePort`, except it panics if an error occurs. |

:::warning Recommended Alternative
Instead of calling `GetFreePort`, `GetFreePorts`, or `MustGetFreePort`, pass `gudp.FreePortAddress` (`":0"`) directly as the listening address to `gudp.NewServer`. The operating system atomically assigns and binds an available port, which you can then retrieve via `server.GetListenedPort()` or `server.GetListenedAddress()`.
:::

## Usage Example

The following complete example demonstrates listening on `gudp.FreePortAddress`, short-connection calls with `gudp.Send` and `gudp.SendRecv` (including `gudp.Retry`), and direct standard library usage via `gudp.NewNetConn`:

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

	// 1. Start a test server using gudp.FreePortAddress (":0") instead of deprecated GetFreePort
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

	// 2. Short-connection one-way send via gudp.Send
	if err := gudp.Send(serverAddr, []byte("ping")); err != nil {
		logger.Error(ctx, err)
	}

	// 3. Short-connection request/response via gudp.SendRecv with Retry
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

	// 4. Create a standard library *net.UDPConn via gudp.NewNetConn (with optional local address)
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

After execution, the output looks similar to the following:

```text
server listening at: :51842
SendRecv response: echo: hello gudp
NewNetConn response: echo: from net.UDPConn local: 127.0.0.1:59310
```
