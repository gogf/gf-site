---
title: "TCP组件"
url: "https://goframe.org/docs/components/network-gtcp"
markdown_url: "https://goframe.org/docs/components/network-gtcp.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / TCP组件"
published: "2024-10-21"
updated: "2024-11-14"
description: "GoFrame框架中的gtcp模块，该模块实现了简便易用、轻量级的TCPServer服务端。通过使用gtcp，用户可以轻松创建和管理TCP服务，并支持高并发连接。文档中提供了简单的代码示例，以演示如何使用gtcp模块创建一个基本的echo服务器。"
keywords: ["GoFrame", "GoFrame框架", "gtcp", "TCPServer", "服务器", "编程", "网络连接", "轻量级", "并发", "例子"]
---

# TCP组件

## 基本介绍
`gtcp` 模块实现简便易用、轻量级的 `TCPServer` 服务端。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**接口文档**： [https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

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

其中， `GetServer` 使用单例模式通过给定一个唯一的名称获取/创建一个单例 `Server`，后续可通过 `SetAddress` 和 `SetHandler` 方法动态修改Server属性； `NewServer` 则直接根据给定参数创建一个Server对象，并可指定名称。

我们通过实现一个简单的 `echo服务器` 来演示 `TCPServer` 的使用：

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

在这个示例中我们使用了 `Send` 和 `Recv` 来发送和接收数据。其中 `Recv` 方法会通过阻塞方式接收数据，直到客户端”发送完毕一条数据”(执行一次 `Send`，底层Socket通信不带缓冲实现)，或者关闭链接。关于其中的链接对象 `gtcp.Conn` 的介绍，请继续阅读后续章节。

执行之后我们使用 `telnet` 工具来进行测试：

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

每一个客户端发起的TCP链接，TCPServer都会创建一个 `goroutine` 进行处理，直至TCP链接断开。由于goroutine比较轻量级，因此可以支撑很高的并发量。

## 相关文档

## 目录导航

- **[TCP组件-连接对象](https://goframe.org/docs/components/network-gtcp-conn.md)** (3 篇)：此页面介绍了GoFrame框架中的gtcp模块及其提供的TCP连接对象的使用方法。包括如何使用gtcp.Conn进行可靠的TCP通信，处理数据的发送和接收。文中还描述了超时处理机制以及通过简单示例演示如何使用这些功能，展示如何在GoFra…
- [TCP组件-工具方法](https://goframe.org/docs/components/network-gtcp-funcs.md)：GoFrame框架中的gtcp模块和一些常用的工具方法，通过这些方法可以实现TCP连接的创建、TLS安全加密通信以及数据发送和接收的功能，并提供了一个具体示例展示如何通过TCP访问指定的Web站点。
- [TCP组件-TLS加密](https://goframe.org/docs/components/network-gtcp-tls.md)：使用GoFrame框架的gtcp模块在安全性要求较高的环境中实现TLS加密通信。通过提供的示例代码，我们讲解了如何创建TLS服务端和客户端，如何使用证书进行数据加密传输，以及如何处理可能出现的证书过期问题。这对于需要安全传输数据的开发者来…
- [TCP组件-连接池特性](https://goframe.org/docs/components/network-gtcp-connection-pool.md)：GoFrame框架中的gtcp模块连接池特性，通过gtcp.PoolConn实现的连接池具有600秒的固定存活时间，并具备数据发送时的断开重连机制，适用于频繁短链接操作和高连接并发的场景。文章提供了两个示例，演示了连接池的基础使用及断开重…
