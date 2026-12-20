---
title: "TCP Object - Package"
url: "https://goframe.org/en/docs/components/network-gtcp-conn-package"
markdown_url: "https://goframe.org/en/docs/components/network-gtcp-conn-package.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / TCP组件 / TCP组件-连接对象"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to solving TCP sticky-packet issues with the simple message package protocol in GoFrame's gtcp module. Explains the big-endian length-prefix protocol format, PkgOption header size and automatic max data size deduction rules, and demonstrates SendPkg, RecvPkg, and SendRecvPkg with basic and custom struct reporting examples."
keywords: ["GoFrame", "GoFrame Framework", "TCP", "Sticky Packet", "Packet Framing", "gtcp", "Data Protocol", "Pack and Unpack", "Message Package", "SendPkg", "RecvPkg", "SendRecvPkg", "PkgOption", "HeaderSize", "MaxDataSize", "BigEndian"]
---

# TCP Object - Package

While `gtcp` provides convenient low-level methods for reading and writing connection data, most real-world applications need custom data structures and message framing. Because `TCP` is a byte-stream protocol with no built-in message boundaries, **sticky packets** and **fragmented packets** commonly occur in network communication. To solve this, `gtcp` provides a simple, lightweight package protocol that transparently handles framing and unframing for you.

## Simple Protocol

The lightweight data exchange protocol built into `gtcp` is highly efficient and uses the following wire format:

```text
Data Length (default 16-bit, BigEndian) | Data Field (variable length)
```

1. **Data Length**: defaults to `16` bits (`2` bytes, encoded in `BigEndian`), representing the byte length of the following data payload (excluding the length header itself). You can configure it between `1` and `4` bytes via `PkgOption.HeaderSize`;
2. **Data Field**: variable-length byte payload. With the default `2`-byte header, the maximum payload length is `0xFFFF = 65535` bytes (~`64 KB`); increasing `HeaderSize` allows larger single packages.

If both the client and server use `gtcp`, you do not need to worry about wire-level framing and can focus purely on encoding/decoding the payload. If interoperating with other programming languages, implementing this big-endian length-prefixed protocol is straightforward and low-cost.

:::tip
The data field can also be empty (length `0`), in which case `RecvPkg` returns `nil, nil`.
:::

## Operation Methods

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
type Conn
    func (c *Conn) SendPkg(data []byte, option ...PkgOption) error
    func (c *Conn) SendPkgWithTimeout(data []byte, timeout time.Duration, option ...PkgOption) (err error)
    func (c *Conn) SendRecvPkg(data []byte, option ...PkgOption) ([]byte, error)
    func (c *Conn) SendRecvPkgWithTimeout(data []byte, timeout time.Duration, option ...PkgOption) ([]byte, error)
    func (c *Conn) RecvPkg(option ...PkgOption) (result []byte, err error)
    func (c *Conn) RecvPkgWithTimeout(timeout time.Duration, option ...PkgOption) (data []byte, err error)
```

Package methods follow the same naming pattern as basic connection methods with the `Pkg` suffix added.

The optional `PkgOption` struct configures package framing and validation behavior:

```go
// PkgOption defines options for simple protocol package sending and receiving.
type PkgOption struct {
	// HeaderSize specifies the custom length header size in bytes (1 to 4 bytes; default is 2 bytes).
	HeaderSize int

	// MaxDataSize specifies the maximum allowed payload size in bytes.
	// If left unset (0), it is automatically derived from HeaderSize, up to 0x7FFFFFFF (2147483647 bytes, ~2 GB).
	MaxDataSize int

	// Retry specifies the retry policy on operation failure.
	Retry Retry
}
```

When `MaxDataSize` is not explicitly set (`0`), `getPkgOption` automatically derives the default limit from `HeaderSize`:

| `HeaderSize` (bytes) | Default `MaxDataSize` (hex) | Default Max Payload Size |
| :--- | :--- | :--- |
| `1` | `0xFF` | `255` bytes |
| `2` (default) | `0xFFFF` | `65535` bytes (~`64 KB`) |
| `3` | `0xFFFFFF` | `16777215` bytes (~`16 MB`) |
| `4` (max) | `0x7FFFFFFF` | `2147483647` bytes (`math.MaxInt32`, ~`2 GB`) |

:::note
If `HeaderSize` exceeds `4`, or if an explicitly specified `MaxDataSize` exceeds `0x7FFFFFFF` (`2147483647` bytes), `SendPkg` / `RecvPkg` returns an invalid parameter error. Both communicating peers must use the same `HeaderSize`.
:::

## Usage Examples

### Example 1: Basic Usage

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
			data, err := conn.RecvPkg()
			if err != nil {
				fmt.Println(err)
				break
			}
			fmt.Println("receive:", data)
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
		if err := conn.SendPkg([]byte(gconv.String(i))); err != nil {
			glog.Error(ctx, err)
		}
		time.Sleep(time.Second)
	}
}
```

After execution, the output is:

```text
receive: [48]
receive: [49]
receive: [50]
receive: [51]
...
```

### Example 2: Custom Data Structure

In most scenarios, you want to transmit custom structured data inside the package payload.

Below is an example where a client reports host node `CPU` and memory usage to a server using `JSON` encoding inside the payload.

:::tip
In production environments, developers often design custom binary protocols or adopt `protobuf` for more compact and efficient serialization.
:::

This example assumes the module name in your `go.mod` is `demo`, with the following layout:

```text
demo/
├── go.mod
├── types/
│   └── types.go
├── server/
│   └── gtcp_monitor_server.go
└── client/
    └── gtcp_monitor_client.go
```

1. `types/types.go`

Data structure definition:

```go
package types

import "github.com/gogf/gf/v2/frame/g"

type NodeInfo struct {
	Cpu      float32 // CPU percentage (%)
	Host     string  // Hostname
	Ip       g.Map   // IP address info (possibly multiple)
	MemUsed  int     // Memory used (bytes)
	MemTotal int     // Total memory (bytes)
	Time     int     // Report timestamp
}
```

2. `server/gtcp_monitor_server.go`

Server:

```go
package main

import (
	"encoding/json"
	"io"

	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"

	"demo/types" // Replace demo with your go.mod module name
)

func main() {
	ctx := gctx.New()

	// Server: receive client package, unmarshal into NodeInfo, and print it
	err := gtcp.NewServer("127.0.0.1:8999", func(conn *gtcp.Conn) {
		defer conn.Close()
		for {
			data, err := conn.RecvPkg()
			if err != nil {
				if err == io.EOF {
					glog.Print(ctx, "client closed")
				} else {
					glog.Error(ctx, err)
				}
				break
			}
			info := &types.NodeInfo{}
			if err := json.Unmarshal(data, info); err != nil {
				glog.Errorf(ctx, "invalid package structure: %s", err.Error())
			} else {
				glog.Print(ctx, info)
				if err := conn.SendPkg([]byte("ok")); err != nil {
					glog.Error(ctx, err)
				}
			}
		}
	}).Run()
	if err != nil {
		glog.Error(ctx, err)
	}
}
```

3. `client/gtcp_monitor_client.go`

Client:

```go
package main

import (
	"encoding/json"
	"io"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gtime"

	"demo/types" // Replace demo with your go.mod module name
)

func main() {
	ctx := gctx.New()

	// Data reporting client
	conn, err := gtcp.NewConn("127.0.0.1:8999")
	if err != nil {
		panic(err)
	}
	defer conn.Close()

	// Serialize payload as JSON
	info, err := json.Marshal(types.NodeInfo{
		Cpu:  float32(66.66),
		Host: "localhost",
		Ip: g.Map{
			"eth0": "192.168.1.100",
			"eth1": "114.114.10.11",
		},
		MemUsed:  15560320,
		MemTotal: 16333788,
		Time:     int(gtime.Timestamp()),
	})
	if err != nil {
		panic(err)
	}

	// Send package and wait for response via SendRecvPkg
	if result, err := conn.SendRecvPkg(info); err != nil {
		if err == io.EOF {
			glog.Print(ctx, "server closed")
		} else {
			glog.Error(ctx, err)
		}
	} else {
		glog.Print(ctx, string(result))
	}
}
```

4. Start the server first, then run the client. Output looks similar to:

   - Client output:

     ```text
     2026-12-18 13:33:25.710 {189cwi9mo40cfp73guzhugo100tnuedg} ok
     ```

   - Server output:

     ```text
     2026-12-18 13:33:25.710 {189cwi9mo40cfp73guzhugo100tnuedg} &{66.66 localhost map[eth0:192.168.1.100 eth1:114.114.10.11] 15560320 16333788 1797600805}
     2026-12-18 13:33:25.710 {189cwi9mo40cfp73guzhugo100tnuedg} client closed
     ```
