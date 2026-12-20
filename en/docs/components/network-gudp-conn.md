---
title: "UDP - Object"
url: "https://goframe.org/en/docs/components/network-gudp-conn"
markdown_url: "https://goframe.org/en/docs/components/network-gudp-conn.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / UDP组件"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to the connection objects in GoFrame's net/gudp package: server-side gudp.ServerConn, client-side gudp.ClientConn, and the gudp.Retry configuration struct. Covers complete public method signatures, UDP datagram boundaries, connection reuse semantics, deadline and retry controls, and a complete runnable Go example."
keywords: ["GoFrame", "GoFrame Framework", "gudp", "gudp.ServerConn", "gudp.ClientConn", "gudp.Retry", "NewServerConn", "NewClientConn", "UDP Component", "UDP Connection Object", "Send", "SendRecv", "Recv", "SetDeadline", "SetDeadlineRecv", "SetDeadlineSend", "Network Programming", "Datagram Communication"]
---

# UDP - Object

## Introduction

The `gudp` package provides distinct connection objects tailored for server-side and client-side roles: `gudp.ServerConn` and `gudp.ClientConn` (in `GoFrame v2`, connection types are split by role and there is no unified `gudp.Conn` type).

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gudp"
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp)

### Differences Between `ServerConn` and `ClientConn`

Both `ServerConn` and `ClientConn` embed an unexported common connection wrapper (which in turn embeds the standard library's `*net.UDPConn`). As a result, both share receiving (`Recv`), deadline controls (`SetDeadline`, `SetDeadlineRecv`, `SetDeadlineSend`), and all exported methods of `*net.UDPConn` (such as `Close`, `LocalAddr`, `RemoteAddr`, `SetReadBuffer`, and `SetWriteBuffer`). They differ in how data is sent:

- **`gudp.ServerConn` (Server Connection)**: Wraps a listening `*net.UDPConn` that receives datagrams from arbitrary remote clients on a single local port. Therefore, `(*ServerConn).Send` requires an explicit `remoteAddr *net.UDPAddr` parameter (calling `WriteToUDP` under the hood), typically obtained directly from `Recv`.
- **`gudp.ClientConn` (Client Connection)**: Created by `gudp.NewClientConn(remoteAddress, localAddress...)`, which calls `net.DialUDP` to associate the local UDP socket with the specified remote address. Therefore, `(*ClientConn).Send` and `(*ClientConn).SendRecv` do not take a destination address (calling `Write` under the hood).

:::tip Reusing a Client Connection
Although `UDP` is a connectionless transport protocol (the server does not maintain per-client session state), `gudp.NewClientConn` binds the underlying socket to the target remote address via `net.DialUDP`. Consequently, **a single `*gudp.ClientConn` instance can be reused repeatedly for multiple `Send`, `Recv`, or `SendRecv` calls before `Close()` is called** (preserving the same local ephemeral port across calls) without creating a new connection object for every message. For one-off short-lived exchanges, you can also use the package-level helpers `gudp.Send` or `gudp.SendRecv`.
:::

## API Reference

### Server Connection `gudp.ServerConn`

| Method Signature | Description |
| --- | --- |
| `NewServerConn(listenedConn *net.UDPConn) *ServerConn` | Wraps an already-listening standard library `*net.UDPConn` as a `*gudp.ServerConn`. When using `gudp.Server`, `Run()` creates and passes it to the handler automatically. |
| `(*ServerConn).Send(data []byte, remoteAddr *net.UDPAddr, retry ...Retry) error` | Sends a `UDP` datagram to the specified `remoteAddr`, with optional retry behavior configured via `retry`. |
| `(*ServerConn).Recv(buffer int, retry ...Retry) ([]byte, *net.UDPAddr, error)` | Blocks to receive a `UDP` datagram, returning the received bytes, sender's `*net.UDPAddr`, and any error. Uses the default buffer size of `1024` bytes when `buffer <= 0`. |
| `(*ServerConn).SetDeadline(t time.Time) error` | Sets both read and write deadlines on the connection (delegates to `(*net.UDPConn).SetDeadline`). |
| `(*ServerConn).SetDeadlineRecv(t time.Time) error` | Sets the read deadline on the connection (delegates to `(*net.UDPConn).SetReadDeadline`). |
| `(*ServerConn).SetDeadlineSend(t time.Time) error` | Sets the write deadline on the connection (delegates to `(*net.UDPConn).SetWriteDeadline`). |

### Client Connection `gudp.ClientConn`

| Method Signature | Description |
| --- | --- |
| `NewClientConn(remoteAddress string, localAddress ...string) (*ClientConn, error)` | Creates a client `UDP` connection bound to `remoteAddress`; the optional `localAddress` binds a specific local address (e.g., `"127.0.0.1:10000"`), otherwise the OS assigns an ephemeral local port. |
| `(*ClientConn).Send(data []byte, retry ...Retry) error` | Sends a `UDP` datagram to the bound remote address, with optional retry behavior configured via `retry`. |
| `(*ClientConn).SendRecv(data []byte, receive int, retry ...Retry) ([]byte, error)` | Sends `data` to the remote address and blocks to read the response datagram. `receive` specifies the read buffer size (defaults to `1024` bytes when `<= 0`), with optional `retry`. |
| `(*ClientConn).Recv(buffer int, retry ...Retry) ([]byte, *net.UDPAddr, error)` | Blocks to receive a `UDP` datagram from the remote peer, returning the data, remote address, and error. Uses the default buffer size of `1024` bytes when `buffer <= 0`. |
| `(*ClientConn).SetDeadline(t time.Time) error` | Sets both read and write deadlines on the connection. |
| `(*ClientConn).SetDeadlineRecv(t time.Time) error` | Sets the read deadline on the connection. |
| `(*ClientConn).SetDeadlineSend(t time.Time) error` | Sets the write deadline on the connection. |

:::note `Recv` Buffer Size and Datagram Boundaries
The `UDP` protocol preserves message/datagram boundaries, so each `Recv` call reads a single `UDP` datagram. If the provided `buffer` (or `receive` in `SendRecv`) is smaller than the incoming datagram, the remaining bytes of that datagram are discarded by the operating system. Passing `buffer <= 0` (such as `-1`) uses the default `1024`-byte buffer; if your packets may exceed `1024` bytes, explicitly pass a sufficiently large `buffer` size.
:::

### Retry Options `gudp.Retry`

```go
type Retry struct {
	Count    int           // Max retry count.
	Interval time.Duration // Retry interval; defaults to 100ms when 0.
}
```

- When `Send`, `Recv`, or `SendRecv` encounters an error other than `io.EOF` and a `Retry` option is provided, it retries up to `Count` times.
- When `Interval` is `0`, the default retry interval is `100ms` (`100 * time.Millisecond`).
- When the error is `io.EOF` (connection closed), the method returns immediately without retrying.

## Usage Example

### Reusing a Client Connection with a UDP Echo Server

The following complete example starts a `UDP` echo server using `gudp.ServerConn`, creates a single `*gudp.ClientConn`, and reuses it across multiple `SendRecv` calls with `SetDeadlineRecv` and `gudp.Retry`:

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

	// 1. Start a UDP server listening on a random free port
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

	// Wait briefly for the server to bind the port
	time.Sleep(100 * time.Millisecond)

	// 2. Create a single ClientConn and reuse it for multiple exchanges before Close()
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
		// Set a read deadline for this exchange to avoid blocking indefinitely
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

After execution, the output looks similar to the following (note that the same `*gudp.ClientConn` reuses the same local port across calls):

```text
> 2026-01-15 10:20:01 127.0.0.1:54321 127.0.0.1:51234
> 2026-01-15 10:20:02 127.0.0.1:54321 127.0.0.1:51234
> 2026-01-15 10:20:03 127.0.0.1:54321 127.0.0.1:51234
> 2026-01-15 10:20:04 127.0.0.1:54321 127.0.0.1:51234
> 2026-01-15 10:20:05 127.0.0.1:54321 127.0.0.1:51234
```
