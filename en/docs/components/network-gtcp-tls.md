---
title: "TCP - TLS"
url: "https://goframe.org/en/docs/components/network-gtcp-tls"
markdown_url: "https://goframe.org/en/docs/components/network-gtcp-tls.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Networking / TCP组件"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on implementing secure TLS encrypted network communication with the gtcp module in GoFrame. Explains server and client creation APIs using certificate and key files, proper error handling for NewServerKeyCrt and context-aware logging, plus complete compilable examples including skipping certificate verification for testing."
keywords: ["GoFrame", "GoFrame Framework", "gtcp", "TLS Encryption", "Secure Communication", "Network Communication", "NewServerTLS", "NewServerKeyCrt", "NewConnTLS", "NewConnKeyCrt", "LoadKeyCrt", "InsecureSkipVerify", "TCP Server", "TCP Client", "TLS Certificate"]
---

# TCP - TLS

## Introduction

The `gtcp` module supports `TLS` encrypted communication for both servers and clients, which is essential in scenarios with strict security requirements:

- `TLS` Server Creation: use `NewServerTLS` or `NewServerKeyCrt` (note that `NewServerKeyCrt` returns `(*Server, error)`, so check the error before starting the server);
- `TLS` Client Creation: use `NewConnTLS` or `NewConnKeyCrt`;
- Certificate Loading: use `LoadKeyCrt` to load a `*tls.Config` object from certificate and key files.

## Usage Examples

### Basic TLS Encrypted Communication

Before running the following example, prepare your certificate file `server.crt` and private key file `server.key` in the working directory (you can generate a self-signed test certificate with `openssl`, or use valid CA-signed files):

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	var (
		ctx     = gctx.New()
		address = "127.0.0.1:8999"
		crtFile = "server.crt"
		keyFile = "server.key"
	)

	// TLS Server
	s, err := gtcp.NewServerKeyCrt(address, crtFile, keyFile, func(conn *gtcp.Conn) {
		defer conn.Close()
		for {
			data, err := conn.Recv(-1)
			if len(data) > 0 {
				fmt.Println(string(data))
			}
			if err != nil {
				// If client closes the connection, err will be io.EOF
				g.Log().Error(ctx, err)
				break
			}
		}
	})
	if err != nil {
		panic(err)
	}
	go func() {
		if err := s.Run(); err != nil {
			g.Log().Error(ctx, err)
		}
	}()

	time.Sleep(time.Second)

	// TLS Client
	conn, err := gtcp.NewConnKeyCrt(address, crtFile, keyFile)
	if err != nil {
		panic(err)
	}
	defer conn.Close()
	for i := 0; i < 10; i++ {
		if err := conn.Send([]byte(gconv.String(i))); err != nil {
			g.Log().Error(ctx, err)
		}
		time.Sleep(time.Second)
		if i == 5 {
			conn.Close()
			break
		}
	}

	// Exit after 5 seconds
	time.Sleep(5 * time.Second)
}
```

### Skipping Client Certificate Verification (Testing Only)

If you use a self-signed or expired certificate, running the example above may cause the client to fail certificate verification with an error such as:

```text
panic: x509: certificate has expired or is not yet valid
```

For local testing and demonstration purposes, you can load `*tls.Config` via `gtcp.LoadKeyCrt`, set `tlsConfig.InsecureSkipVerify = true`, and connect using `gtcp.NewConnTLS`:

:::warning
Setting `InsecureSkipVerify = true` skips server certificate verification. Use it only in local development or testing environments; always use valid trusted certificates in production.
:::

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/util/gconv"
)

func main() {
	var (
		ctx     = gctx.New()
		address = "127.0.0.1:8999"
		crtFile = "server.crt"
		keyFile = "server.key"
	)

	// TLS Server
	s, err := gtcp.NewServerKeyCrt(address, crtFile, keyFile, func(conn *gtcp.Conn) {
		defer conn.Close()
		for {
			data, err := conn.Recv(-1)
			if len(data) > 0 {
				fmt.Println(string(data))
			}
			if err != nil {
				// If client closes the connection, err will be io.EOF
				g.Log().Error(ctx, err)
				break
			}
		}
	})
	if err != nil {
		panic(err)
	}
	go func() {
		if err := s.Run(); err != nil {
			g.Log().Error(ctx, err)
		}
	}()

	time.Sleep(time.Second)

	// TLS Client
	tlsConfig, err := gtcp.LoadKeyCrt(crtFile, keyFile)
	if err != nil {
		panic(err)
	}
	tlsConfig.InsecureSkipVerify = true

	conn, err := gtcp.NewConnTLS(address, tlsConfig)
	if err != nil {
		panic(err)
	}
	defer conn.Close()
	for i := 0; i < 10; i++ {
		if err := conn.Send([]byte(gconv.String(i))); err != nil {
			g.Log().Error(ctx, err)
		}
		time.Sleep(time.Second)
		if i == 5 {
			conn.Close()
			break
		}
	}

	// Exit after 5 seconds
	time.Sleep(5 * time.Second)
}
```

After execution, the terminal output looks similar to:

```text
0
1
2
3
4
5
2026-12-18 00:13:12.488 [ERRO] {189cwi9mo40cfp73guzhugo100tnuedg} EOF
Stack:
1. main.main.func1
    /path/to/main.go:30
```

Here, the client closes the connection after sending the `5`th message, so the server receives an `EOF` error when reading data. In production code, `io.EOF` typically indicates a normal client disconnect; the server can simply break out of the loop and close the connection without logging an error.
