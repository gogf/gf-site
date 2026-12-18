---
slug: '/docs/components/network-gtcp'
title: 'TCP'
sidebar_position: 0
hide_title: true
keywords: [GoFrame,GoFrame Framework,gtcp,TCP Component,TCPServer,TCP Server,Network Programming,High Concurrency,NewServer,GetServer,NewServerTLS,NewServerKeyCrt,FreePortAddress,GetListenedAddress,GetListenedPort,Echo Server]
description: "Detailed introduction to the gtcp network communication component in the GoFrame framework, which implements an easy-to-use, lightweight, high-concurrency TCPServer. Covers core APIs including server creation, singleton retrieval, TLS encrypted listening, dynamic free port configuration with FreePortAddress, and querying listened addresses and ports, along with a complete echo server example."
---

## Introduction

The `gtcp` module implements an easy-to-use, lightweight `TCPServer`.

**Usage**:

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**API Documentation**: [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
const (
	// FreePortAddress marks the server listens using random free port.
	FreePortAddress = ":0"
)

type Server
    func GetServer(name ...any) *Server
    func NewServer(address string, handler func(*Conn), name ...string) *Server
    func NewServerKeyCrt(address, crtFile, keyFile string, handler func(*Conn), name ...string) (*Server, error)
    func NewServerTLS(address string, tlsConfig *tls.Config, handler func(*Conn), name ...string) *Server
    func (s *Server) Close() error
    func (s *Server) GetAddress() string
    func (s *Server) GetListenedAddress() string
    func (s *Server) GetListenedPort() int
    func (s *Server) Run() (err error)
    func (s *Server) SetAddress(address string)
    func (s *Server) SetHandler(handler func(*Conn))
    func (s *Server) SetTLSConfig(tlsConfig *tls.Config)
    func (s *Server) SetTLSKeyCrt(crtFile, keyFile string) error
```

Specifically:

1. `GetServer` uses the singleton pattern to retrieve or create a singleton `Server` by a unique name, whose properties can later be modified dynamically via `SetAddress` and `SetHandler`;
2. `NewServer` directly creates a `Server` instance with the given parameters, and optionally accepts a `name` to register it for singleton management;
3. `NewServerTLS` and `NewServerKeyCrt` create TCP servers with `TLS` encryption support; `NewServerKeyCrt` loads the certificate and key files and returns `(*Server, error)`;
4. `FreePortAddress` (`":0"`) tells the server to listen on a random free port. Together with `GetAddress`, `GetListenedAddress`, and `GetListenedPort`, you can inspect the configured address as well as the actual address and port bound after startup (`GetListenedPort` returns `-1` if the server has not started listening yet).

## Usage Example

We demonstrate the usage of `TCPServer` by implementing a simple `echo` server:

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/net/gtcp"
)

func main() {
	err := gtcp.NewServer("127.0.0.1:8999", func(conn *gtcp.Conn) {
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
	if err != nil {
		fmt.Println(err)
	}
}
```

In this example, we use `Send` and `Recv` to send and receive data. The `Recv` method receives data in a blocking manner until the client finishes sending a piece of data (executing `Send` once, without application-level write buffering on the underlying socket) or closes the connection. For details about the connection object `gtcp.Conn`, please continue reading the following chapters.

After running the server, we can test it with `telnet`:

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

For each incoming client `TCP` connection, `TCPServer` spawns a dedicated `goroutine` to handle it until the connection closes. Because goroutines are lightweight, the server can handle very high concurrency.

## Documentation

import DocCardList from '@theme/DocCardList';

<DocCardList />
