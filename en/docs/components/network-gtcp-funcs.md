---
title: "TCP - Methods"
url: "https://goframe.org/en/docs/components/network-gtcp-funcs"
markdown_url: "https://goframe.org/en/docs/components/network-gtcp-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / TCP组件"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed introduction to the common utility methods provided by the gtcp module in GoFrame, covering standard library net.Conn creation, TLS encrypted client connections, short-lived data and package sending/receiving, and system free TCP port allocation. Lists exact exported function signatures and parameter descriptions verified against source code, with practical examples."
keywords: ["GoFrame", "GoFrame Framework", "TCP Component", "gtcp Module", "Utility Methods", "NewNetConn", "NewNetConnTLS", "NewNetConnKeyCrt", "LoadKeyCrt", "SendRecv", "SendPkg", "GetFreePort", "GetFreePorts", "MustGetFreePort", "Network Programming", "Short Connections"]
---

# TCP - Methods

## Introduction

The `gtcp` module provides a set of common utility functions for creating standard library connections, performing short-lived data transfers, and allocating free system TCP ports.

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
func GetFreePort() (port int, err error)
func GetFreePorts(count int) (ports []int, err error)
func LoadKeyCrt(crtFile, keyFile string) (*tls.Config, error)
func MustGetFreePort() int
func NewNetConn(address string, timeout ...time.Duration) (net.Conn, error)
func NewNetConnKeyCrt(addr, crtFile, keyFile string, timeout ...time.Duration) (net.Conn, error)
func NewNetConnTLS(address string, tlsConfig *tls.Config, timeout ...time.Duration) (net.Conn, error)
func Send(address string, data []byte, retry ...Retry) error
func SendPkg(address string, data []byte, option ...PkgOption) error
func SendPkgWithTimeout(address string, data []byte, timeout time.Duration, option ...PkgOption) error
func SendRecv(address string, data []byte, length int, retry ...Retry) ([]byte, error)
func SendRecvPkg(address string, data []byte, option ...PkgOption) ([]byte, error)
func SendRecvPkgWithTimeout(address string, data []byte, timeout time.Duration, option ...PkgOption) ([]byte, error)
func SendRecvWithTimeout(address string, data []byte, receive int, timeout time.Duration, retry ...Retry) ([]byte, error)
func SendWithTimeout(address string, data []byte, timeout time.Duration, retry ...Retry) error
```

1. `NewNetConn` simplifies creating a standard library `net.Conn`, with an optional `timeout` parameter to specify the dial timeout (default `30s`);
2. `NewNetConnTLS` and `NewNetConnKeyCrt` create `TCP` client `net.Conn` connections with `TLS` encryption support, also accepting an optional dial `timeout`; `LoadKeyCrt` loads a `*tls.Config` from certificate and key files;
3. The `Send*` functions dial the given address, send data (and optionally receive the response), and close the connection automatically, making them ideal for short-lived requests;
4. `GetFreePort`, `GetFreePorts`, and `MustGetFreePort` allocate available free `TCP` ports from the operating system:
   - `GetFreePort()` retrieves a single free port and returns `(port int, err error)`;
   - `GetFreePorts(count int)` retrieves the specified number of free ports and returns `(ports []int, err error)`;
   - `MustGetFreePort()` behaves like `GetFreePort` but panics if an error occurs.

## Usage Examples

### Short-Connection Request

The following example uses `gtcp.SendRecv` to send a raw `HTTP` request header to a web server and read the response:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gtcp"
)

func main() {
	data, err := gtcp.SendRecv("www.baidu.com:80", []byte("HEAD / HTTP/1.1\r\nHost: www.baidu.com\r\n\r\n"), -1)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(data))
}
```

In this example, we connect to Baidu's homepage via `TCP`, send a simulated `HTTP` request header, and print the response. Output looks similar to:

```text
HTTP/1.1 200 OK
Accept-Ranges: bytes
Cache-Control: no-cache
Connection: keep-alive
Content-Length: 2443
Content-Type: text/html
Date: Fri, 18 Dec 2026 08:00:00 GMT
Server: bfe/1.0.8.18
```

### Retrieving Free System Ports

In unit tests or when starting local services dynamically, you can use `GetFreePort`, `GetFreePorts`, or `MustGetFreePort` to obtain available ports:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gtcp"
)

func main() {
	port, err := gtcp.GetFreePort()
	if err != nil {
		panic(err)
	}
	fmt.Println("free port:", port)

	ports, err := gtcp.GetFreePorts(2)
	if err != nil {
		panic(err)
	}
	fmt.Println("free ports:", ports)

	fmt.Println("must free port:", gtcp.MustGetFreePort())
}
```

Output looks similar to:

```text
free port: 57429
free ports: [57743 57744]
must free port: 57745
```
