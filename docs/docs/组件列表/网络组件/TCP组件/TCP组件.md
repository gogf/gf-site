---
slug: '/docs/components/network-gtcp'
title: 'TCP组件'
sidebar_position: 0
hide_title: true
keywords: [GoFrame,GoFrame框架,gtcp,TCP组件,TCPServer,TCP服务器,网络编程,高并发,NewServer,GetServer,NewServerTLS,NewServerKeyCrt,FreePortAddress,GetListenedAddress,GetListenedPort,Echo服务器]
description: '详细介绍 GoFrame 框架中的 gtcp 网络通信组件，该组件实现了简便易用、轻量级且支持高并发连接的 TCPServer 服务端。本文系统梳理了服务端创建、单例获取、加密通信监听、动态随机空闲端口配置以及实际监听地址与端口查询等核心接口定义，并通过完整的回显服务器示例演示如何快速构建高并发网络服务。'
---

## 基本介绍

`gtcp` 模块实现了简便易用、轻量级的 `TCPServer` 服务端。

**使用方式**：

```go
import "github.com/gogf/gf/v2/net/gtcp"
```

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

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

其中：

1. `GetServer` 使用单例模式，通过给定唯一的名称获取或创建一个单例 `Server`，后续可通过 `SetAddress` 和 `SetHandler` 方法动态修改 `Server` 属性；
2. `NewServer` 直接根据给定参数创建一个 `Server` 对象，并可通过可选参数 `name` 指定实例名称以便单例管理；
3. `NewServerTLS` 与 `NewServerKeyCrt` 用于创建支持 `TLS` 加密通信的 `TCP` 服务端，其中 `NewServerKeyCrt` 会加载证书与私钥文件并返回 `(*Server, error)`；
4. `FreePortAddress`（常量值 `":0"`）用于指示服务端监听随机空闲端口，配合 `GetAddress`、`GetListenedAddress` 与 `GetListenedPort` 可获取配置地址以及服务端启动后实际监听的地址与端口号（未启动监听时 `GetListenedPort` 返回 `-1`）。

## 使用示例

我们通过实现一个简单的 `echo` 服务器来演示 `TCPServer` 的使用：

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

在这个示例中我们使用了 `Send` 和 `Recv` 来发送和接收数据。其中 `Recv` 方法会通过阻塞方式接收数据，直到客户端“发送完毕一条数据”（执行一次 `Send`，底层 `Socket` 通信不带应用层写缓冲实现），或者关闭连接。关于其中的连接对象 `gtcp.Conn` 的介绍，请继续阅读后续章节。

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

每一个客户端发起的 `TCP` 连接，`TCPServer` 都会创建一个 `goroutine` 进行处理，直至 `TCP` 连接断开。由于 `goroutine` 比较轻量级，因此可以支撑很高的并发量。

## 相关文档

import DocCardList from '@theme/DocCardList';

<DocCardList />
