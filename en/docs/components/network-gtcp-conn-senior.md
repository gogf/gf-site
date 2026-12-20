---
title: "TCP Object - Senior"
url: "https://goframe.org/en/docs/components/network-gtcp-conn-senior"
markdown_url: "https://goframe.org/en/docs/components/network-gtcp-conn-senior.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / TCP组件 / TCP组件-连接对象"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on building high-concurrency TCP long-lived connections and asynchronous full-duplex communication using gtcp in GoFrame. Covers read/write separation and concurrency safety, custom JSON package encoding helpers, heartbeat keepalive and timeout control via gtimer, and complete compilable GoFrame v2 server and client examples."
keywords: ["GoFrame", "GoFrame Framework", "gtcp", "gtcp.Conn", "TCP Long Connection", "Asynchronous Communication", "Full Duplex Communication", "SendPkg", "RecvPkg", "gtimer", "Heartbeat", "Concurrency Safety", "Message Dispatch", "Network Programming", "Socket"]
---

# TCP Object - Senior

## Advanced Development

With short-lived connections, each request opens and closes a TCP connection—simple to manage, but less efficient under high load. Most `TCP` applications therefore use persistent long-lived connections with an asynchronous full-duplex communication model where sending and receiving are fully decoupled. In this model, a single `gtcp.Conn` may have concurrent writes and continuous reads happening simultaneously, which means synchronous request-response helpers like `SendRecv` / `SendRecvPkg` will no longer match logically—immediately reading after a write could receive an unrelated asynchronous message or the response to a different write.

Therefore, both the server and the client should dedicate a single `goroutine` to continuously read messages via `Recv*` in a loop and dispatch business logic using `switch...case...`, while any goroutine can asynchronously send messages via `Send*` / `SendPkg`.

:::tip
In asynchronous full-duplex mode:
1. Keep all `Recv*` reads inside a single dedicated `goroutine` (since `gtcp.Conn` maintains an internal `*bufio.Reader`);
2. Multiple goroutines can concurrently call `Send` / `SendPkg` (there is no application-level write buffer—writes go directly to `net.Conn.Write`), provided each complete message package is sent in a single call.
:::

## Usage Example

Below is a complete example demonstrating asynchronous full-duplex communication over a persistent connection. It assumes your `go.mod` module name is `demo`, with the following layout:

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

Define the message structure to transmit via `SendPkg` / `RecvPkg`.

To keep the example concise, we use `JSON` for serialization. In bandwidth-sensitive or latency-critical scenarios, you can use custom binary framing or `protobuf` instead. Even with `JSON`, production systems typically represent `Act` as constants or `uint8` enums to shrink packet size; strings are used here for readability.

```go
package types

type Msg struct {
	Act  string // Action / command
	Data string // Payload data
}
```

2. `funcs/funcs.go`

Wrap custom encoding and decoding helpers around `SendPkg` / `RecvPkg`:

```go
package funcs

import (
	"encoding/json"
	"fmt"

	"github.com/gogf/gf/v2/net/gtcp"

	"demo/types" // Replace demo with your go.mod module name
)

// SendPkg sends a message package in custom JSON format.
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

// RecvPkg receives and unmarshals a message package in custom JSON format.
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

Communication server. In this example, the server does not disconnect unilaterally; instead, after `10` seconds it schedules a `gtimer.SetTimeout` job to send a `doexit` command telling the client to close the connection gracefully:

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

	"demo/funcs" // Replace demo with your go.mod module name
	"demo/types"
)

func main() {
	ctx := gctx.New()

	err := gtcp.NewServer("127.0.0.1:8999", func(conn *gtcp.Conn) {
		defer conn.Close()
		// Test message: instruct the client to disconnect after 10 seconds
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

Communication client. Its structure mirrors the server: incoming messages are read in a dedicated `for` loop, while outgoing messages are sent asynchronously via `funcs.SendPkg`.

Heartbeat keepalive is commonly driven by `gtimer`: here, the client sends a `heartbeat` every `1` second via `gtimer.SetInterval` and sends a `hello` message after `3` seconds via `gtimer.SetTimeout`. After `10` seconds, the server sends `doexit`, prompting the client to close the connection and end the session.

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

	"demo/funcs" // Replace demo with your go.mod module name
	"demo/types"
)

func main() {
	ctx := gctx.New()

	conn, err := gtcp.NewConn("127.0.0.1:8999")
	if err != nil {
		panic(err)
	}
	defer conn.Close()

	// Heartbeat message sent every 1 second
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		if err := funcs.SendPkg(conn, "heartbeat"); err != nil {
			glog.Error(ctx, err)
			gtimer.Exit()
		}
	})

	// Test message: send hello to the server after 3 seconds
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

5. Start the server first, then run the client. Output looks similar to:

   - Server output:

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

   - Client output:

     ```text
     2026-12-18 14:59:15.733 {189cwi9mo40cfp73guzhugo100tnuedg} hello response message from [127.0.0.1:8999]: Nice to meet you!
     2026-12-18 14:59:22.698 {189cwi9mo40cfp73guzhugo100tnuedg} exit command from [127.0.0.1:8999]
     ```
