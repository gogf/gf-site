---
title: "TCP"
url: "https://goframe.org/en/docs/components/network-gtcp"
markdown_url: "https://goframe.org/en/docs/components/network-gtcp.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / TCP组件"
published: "2024-11-24"
updated: "2024-11-27"
description: "The gtcp module in the GoFrame framework implements an easy-to-use, lightweight TCPServer. By using gtcp, users can easily create and manage TCP services, supporting high concurrency connections. The documentation provides simple code examples to demonstrate how to create a basic echo server using the gtcp module."
keywords: ["GoFrame", "GoFrame Framework", "gtcp", "TCPServer", "Server", "Programming", "Network Connection", "Lightweight", "Concurrency", "Example"]
---

# TCP

## Introduction
The `gtcp` module implements an easy-to-use, lightweight `TCPServer`.

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
type Server
    func GetServer(name ...interface{}) *Server
    func NewServer(address string, handler func(*Conn), name ...string) *Server
    func NewServerKeyCrt(address, crtFile, keyFile string, handler func(*Conn), name ...string) *Server
    func NewServerTLS(address string, tlsConfig *tls.Config, handler func(*Conn), name ...string) *Server
    func (s *Server) Close() error
    func (s *Server) Run() (err error)
    func (s *Server) SetAddress(address string)
    func (s *Server) SetHandler(handler func(*Conn))
    func (s *Server) SetTLSConfig(tlsConfig *tls.Config)
    func (s *Server) SetTLSKeyCrt(crtFile, keyFile string) error
```

Among them, `GetServer` uses a singleton pattern to obtain/create a singleton `Server` with a given unique name, which can be dynamically modified later via `SetAddress` and `SetHandler` methods; `NewServer` directly creates a Server object based on given parameters, and a name can be specified.

We demonstrate the use of `TCPServer` by implementing a simple `echo server`:

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/net/gtcp"
)

func main() {
    gtcp.NewServer("127.0.0.1:8999", func(conn *gtcp.Conn) {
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
}
```

In this example, we use `Send` and `Recv` to send and receive data. The `Recv` method receives data in a blocking way until the client "finishes sending a piece of data" (executes `Send` once, with no buffering implemented in the underlying socket communication), or closes the connection. For more on the connection object `gtcp.Conn`, please continue reading the following sections.

After execution, we use the `telnet` tool to test:

```bash
john@home:~$ telnet 127.0.0.1 8999
Trying 127.0.0.1...
Connected to 127.0.0.1.
Escape character is '^]'.
hello
> hello
hi there
> hi there
```

For each TCP connection initiated by a client, TCPServer creates a `goroutine` to handle it until the TCP connection is disconnected. Due to the lightweight nature of goroutines, very high levels of concurrency can be supported.

## Documentation

## Directory Index

- **[TCP - Object](https://goframe.org/en/docs/components/network-gtcp-conn.md)** (3 docs): This page introduces the usage of gtcp module and its TCP connection object provided by the GoFrame framework. It…
- [TCP - Methods](https://goframe.org/en/docs/components/network-gtcp-funcs.md): The gtcp module in the GoFrame framework and some common utility methods allow for the creation of TCP connections, TLS…
- [TCP - TLS](https://goframe.org/en/docs/components/network-gtcp-tls.md): Using GoFrame framework's gtcp module to implement TLS encrypted communication in environments with high security…
- [TCP - Connection Pool](https://goframe.org/en/docs/components/network-gtcp-connection-pool.md): The connection pool feature in the gtcp module of the GoFrame framework, implemented via gtcp.PoolConn, has a fixed…
