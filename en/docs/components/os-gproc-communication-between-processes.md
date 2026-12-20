---
title: "Process - Communication"
url: "https://goframe.org/en/docs/components/os-gproc-communication-between-processes"
markdown_url: "https://goframe.org/en/docs/components/os-gproc-communication-between-processes.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 进程管理-gproc"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to the inter-process communication (IPC) mechanism in GoFrame's os/gproc component. Compares pipes, signals, shared memory, and local sockets, documents the exact local-TCP Send and Receive signatures with the optional group parameter as well as MsgRequest and MsgResponse struct definitions, and provides complete examples for both default and grouped inter-process messaging."
keywords: ["GoFrame", "GoFrame Framework", "Process Management", "Inter-process Communication", "gproc", "IPC", "Socket Communication", "Local TCP", "MsgRequest", "MsgResponse", "Send", "Receive", "Message Group", "Shared Memory", "Pipe", "Signal"]
---

# Process - Communication

:::danger
The inter-process communication feature provided by the `gproc` component is currently experimental!
:::

## Introduction

> Do not communicate by sharing memory; instead, share memory by communicating.

There are `5` common mechanisms for inter-process communication: `pipe / signal / shared memory / shared file / Socket`, each suited to different scenarios:

- `Signal`: Primarily used on `*nix` systems, with limited cross-platform portability and simple payload semantics.
- `Pipe`: Includes **anonymous pipes** and **named pipes**, commonly used for parent-child process communication, and less suitable for unrelated processes.
- `Shared Memory / Shared File`: In concurrent architecture design, we prefer minimizing `lock mechanisms`. Both shared memory (memory locks) and shared files (file locks) rely on locking to preserve data consistency, and the maintenance complexity often outweighs the benefits.

`gproc` implements inter-process communication using local `TCP Sockets`: on the first call to `Receive`, the receiving process starts a local TCP listener on a free port bound to `127.0.0.1` and records the `PID`-to-port mapping under a `gf_pid_port_mapping` directory in a temporary path; when a sender calls `Send`, `gproc` looks up the listening port for the target `PID` and delivers the message packet over `TCP`. This design is reliable and works across arbitrary processes.

## Core Types and APIs

### Message Structs

`gproc` defines the following request and response structs for inter-process communication:

```go
// MsgRequest is the request structure for process communication and the return type of Receive.
type MsgRequest struct {
	SenderPid   int    // Sender PID.
	ReceiverPid int    // Receiver PID.
	Group       string // Message group name, defaulting to "".
	Data        []byte // Request data.
}

// MsgResponse is the internal response structure returned by the receiver to acknowledge a message.
type MsgResponse struct {
	Code    int    // 1: OK; Other: Error.
	Message string // Response message (error detail when Code != 1).
	Data    []byte // Response data.
}
```

### Communication Methods

The `gproc` IPC API consists of two functions, both supporting an optional message group parameter `group ...string`:

```go
func Send(pid int, data []byte, group ...string) error
func Receive(group ...string) *MsgRequest
```

| Signature | Parameters | Return Value & Behavior |
| --- | --- | --- |
| `Send(pid int, data []byte, group ...string) error` | `pid`: target process `PID`; `data`: payload bytes; `group`: optional message group name (default `""`). | Sends a single message to the target process (via `gtcp.PoolConn` with up to `3` retries). Returns an error if the target process is not listening or if the target `group` does not exist. |
| `Receive(group ...string) *MsgRequest` | `group`: optional message group name (default `""`). | Lazily starts the local `TCP` receiver listener on first call (guarded by atomic CAS), initializes a per-group FIFO queue (max capacity `10000`), and **blocks** until a `*MsgRequest` arrives. |

:::note Notes
1. The local `TCP` listener is started lazily when `Receive` is first invoked, and each group's queue is registered when `Receive(group)` is called. If `Send` targets a group before the receiver has called `Receive(group)`, `Send` returns an error such as `group [...] does not exist` or a missing port-mapping error.
2. On Unix-like systems, the `PID`-to-port mapping folder tries `/var/tmp`, `/var/run`, `~/.config`, and the system temp directory in order. On `Windows`, `/var/tmp` and `/var/run` are skipped and `~/.config` followed by the system temp directory are used.
:::

## Basic Usage Example

The following example demonstrates parent-child communication using the default group:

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

In this example, the parent process spawns a child process that sends the current timestamp every second. The parent blocks in `gproc.Receive()` to read each `*gproc.MsgRequest` and prints it to stdout:

```text
29978: I am child? false
29984: I am child? true
receive from 29984 (group=""), data: 2026-05-18 15:01:00
receive from 29984 (group=""), data: 2026-05-18 15:01:01
receive from 29984 (group=""), data: 2026-05-18 15:01:02
...
```

## Grouped Communication Example

When multiple logical message channels are needed between processes, pass the optional `group` argument to route messages to distinct receive queues:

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
		// Wait briefly for the parent to register group queues and start listening.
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
