---
title: "UDP"
url: "https://goframe.org/en/docs/components/network-gudp"
markdown_url: "https://goframe.org/en/docs/components/network-gudp.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / UDP组件"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to the net/gudp UDP networking component in GoFrame, covering UDP servers built with gudp.Server and gudp.ServerConn as well as client communication via gudp.ClientConn and utility functions. Documents the FreePortAddress constant, ServerHandler type, all public gudp.Server methods, and practical server examples."
keywords: ["GoFrame", "GoFrame Framework", "UDP Component", "gudp", "UDP Protocol", "Connectionless Protocol", "gudp.Server", "gudp.ServerHandler", "gudp.ServerConn", "gudp.ClientConn", "FreePortAddress", "GetServer", "NewServer", "SetAddress", "SetHandler", "GetListenedAddress", "GetListenedPort", "Network Programming"]
---

# UDP

## Introduction

`UDP` (`User Datagram Protocol`) is a connectionless transport layer protocol that provides a lightweight, datagram-oriented, unreliable information delivery service. In GoFrame's `net/gudp` package:

- **Server side**: `gudp.Server` listens on a UDP address and passes a `*gudp.ServerConn` connection object to the handler callback to receive and reply to datagrams.
- **Client side**: Clients communicate using the reusable `*gudp.ClientConn` object or short-lived package-level utility functions (`gudp.Send`, `gudp.SendRecv`).

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gudp"
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gudp)

## Constants, Types, and Server API

### Constant & Handler Type

```go
const (
	// FreePortAddress marks the server to listen on a random free port assigned by the OS.
	FreePortAddress = ":0"
)

// ServerHandler handles the UDP server connection.
type ServerHandler func(conn *ServerConn)
```

### Public Methods of `gudp.Server`

| Method Signature | Description |
| --- | --- |
| `GetServer(name ...any) *Server` | Retrieves or creates a singleton `*gudp.Server` by name (defaults to `"default"` when omitted or empty). Newly created singletons start with an empty address and `nil` handler, configured later via `SetAddress` and `SetHandler`. |
| `NewServer(address string, handler ServerHandler, name ...string) *Server` | Creates a `*gudp.Server` with the given listening `address` and `handler`. If a non-empty optional `name` is provided, the server is also registered for lookup via `GetServer(name)`. |
| `(*Server).SetAddress(address string)` | Sets or updates the server listening address (e.g., `"127.0.0.1:8999"` or `gudp.FreePortAddress`). |
| `(*Server).SetHandler(handler ServerHandler)` | Sets or updates the connection handler callback `ServerHandler`. |
| `(*Server).Run() error` | Validates that `handler` is non-nil, binds the `UDP` socket, and blocks while running `handler(conn)`. Returns a `gcode.CodeMissingConfiguration` error if `handler` is not defined. |
| `(*Server).Close() error` | Closes the underlying `UDP` server connection to shut down listening immediately (should be called after the server has started listening). |
| `(*Server).GetListenedAddress() string` | Returns the listened address string; if the configured address contains `FreePortAddress` (`":0"`), it replaces `":0"` with the actual assigned port. |
| `(*Server).GetListenedPort() int` | Returns the actual bound `UDP` port number, or `-1` if the server has not started listening yet. |

## Usage Examples

### Basic `UDP` Server

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gudp"
)

func main() {
	handler := func(conn *gudp.ServerConn) {
		defer conn.Close()
		for {
			data, addr, err := conn.Recv(-1)
			if len(data) > 0 {
				fmt.Println(string(data), addr.String())
			}
			if err != nil {
				break
			}
		}
	}
	err := gudp.NewServer("127.0.0.1:8999", handler).Run()
	if err != nil {
		fmt.Println(err)
	}
}
```

`gudp.Server.Run()` runs in a blocking manner, and the single listening socket receives datagrams synchronously inside `handler`. For time-consuming packet processing, spawn a goroutine per datagram after reading `data` and `addr` so the receive loop stays responsive.

On `Linux`, you can use the following command to send `UDP` data to the server for testing and verify the server output:

```bash
echo "hello" > /dev/udp/127.0.0.1/8999
```

### Singleton Management & Random Free Port Listening

Use `gudp.GetServer` to manage named singleton `UDP` server instances, and combine it with `gudp.FreePortAddress` (`":0"`) so the operating system automatically assigns an available port, retrieved via `GetListenedAddress()` / `GetListenedPort()`:

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/net/gudp"
)

func main() {
	s := gudp.GetServer("demo")
	s.SetAddress("127.0.0.1" + gudp.FreePortAddress)
	s.SetHandler(func(conn *gudp.ServerConn) {
		defer conn.Close()
		for {
			data, addr, err := conn.Recv(-1)
			if len(data) > 0 {
				_ = conn.Send(append([]byte("ok: "), data...), addr)
			}
			if err != nil {
				break
			}
		}
	})

	go func() {
		if err := s.Run(); err != nil {
			fmt.Println(err)
		}
	}()
	defer s.Close()

	time.Sleep(100 * time.Millisecond)
	fmt.Printf("listened address: %s, port: %d\n", s.GetListenedAddress(), s.GetListenedPort())

	resp, err := gudp.SendRecv(s.GetListenedAddress(), []byte("ping"), -1)
	if err != nil {
		fmt.Println(err)
		return
	}
	fmt.Println("response:", string(resp))
}
```

## Related Documentation

## Directory Index

- [UDP - Object](https://goframe.org/en/docs/components/network-gudp-conn.md): Detailed guide to the connection objects in GoFrame's net/gudp package: server-side gudp.ServerConn, client-side…
- [UDP - Methods](https://goframe.org/en/docs/components/network-gudp-funcs.md): Reference for package-level utility functions in GoFrame's net/gudp component, covering NewNetConn for creating…
