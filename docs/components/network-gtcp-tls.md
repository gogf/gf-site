---
title: "TCP组件-TLS加密"
url: "https://goframe.org/docs/components/network-gtcp-tls"
markdown_url: "https://goframe.org/docs/components/network-gtcp-tls.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / TCP组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在 GoFrame 框架中使用 gtcp 模块实现安全可靠的 TLS 加密网络通信。本文讲解了通过证书与私钥文件创建加密服务端和客户端的核心接口、正确处理服务端创建返回错误与上下文日志打印的规范写法，并结合完整可编译示例演示自签名或过期证书场景下跳过校验的调试方法。"
keywords: ["GoFrame", "GoFrame框架", "gtcp", "TLS加密", "安全通信", "网络通信", "NewServerTLS", "NewServerKeyCrt", "NewConnTLS", "NewConnKeyCrt", "LoadKeyCrt", "InsecureSkipVerify", "TCP服务器", "TCP客户端", "TLS证书"]
---

# TCP组件-TLS加密

## 基本介绍

`gtcp` 模块支持 `TLS` 加密通信服务端及客户端，在对数据安全性要求较高的场景中非常必要：

- `TLS` 服务端创建：可通过 `NewServerTLS` 或 `NewServerKeyCrt` 方法实现（注意 `NewServerKeyCrt` 返回 `(*Server, error)`，需先检查错误再启动服务）；
- `TLS` 客户端创建：可通过 `NewConnTLS` 或 `NewConnKeyCrt` 方法实现；
- 证书加载：可通过 `LoadKeyCrt` 方法从证书文件与私钥文件加载并生成 `*tls.Config` 配置对象。

## 使用示例

### 基础 TLS 加密通信

运行以下示例前，请在当前目录准备好对应的证书文件 `server.crt` 和私钥文件 `server.key`（可使用 `openssl` 生成测试用的自签名证书，或替换为正式签发的证书路径）：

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
				// 客户端关闭连接时，err 为 io.EOF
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

	// 等待 5 秒后退出
	time.Sleep(5 * time.Second)
}
```

### 跳过客户端证书校验（测试环境）

如果使用的是手动签发的自签名证书或已过期证书，执行上述示例时客户端可能会报证书校验错误，例如：

```text
panic: x509: certificate has expired or is not yet valid
```

为了便于在本地测试环境中调试，可以先通过 `gtcp.LoadKeyCrt` 加载 `*tls.Config`，将 `tlsConfig.InsecureSkipVerify` 设置为 `true` 后，再使用 `gtcp.NewConnTLS` 建立连接：

:::warning
`InsecureSkipVerify = true` 会跳过服务端证书合法性校验，仅建议在本地开发或测试环境中使用，生产环境请务必配置受信任的正式证书。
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
				// 客户端关闭连接时，err 为 io.EOF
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

	// 等待 5 秒后退出
	time.Sleep(5 * time.Second)
}
```

执行后，终端输出结果类似如下：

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

其中客户端在发送第 `5` 条消息后主动关闭了连接，因此服务端在接收数据时获取到了一个 `EOF` 错误。在正式业务中遇到 `io.EOF` 时通常属于正常断开，服务端直接跳出循环并关闭客户端连接即可，无需作为错误日志告警。
