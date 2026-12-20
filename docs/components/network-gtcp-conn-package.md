---
title: "连接对象-消息包处理"
url: "https://goframe.org/docs/components/network-gtcp-conn-package"
markdown_url: "https://goframe.org/docs/components/network-gtcp-conn-package.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 网络组件 / TCP组件 / TCP组件-连接对象"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中 gtcp 模块用于解决网络字节流粘包与拆包问题的简单消息包协议与封包解包操作方法。本文完整说明了大端字节序长度头协议结构、PkgOption 头部长度与最大包体大小自动推导规则，并通过基础收发与自定义结构体上报示例演示 SendPkg、RecvPkg 及 SendRecvPkg 的实战应用。"
keywords: ["GoFrame", "GoFrame框架", "TCP", "粘包", "拆包", "gtcp", "数据协议", "封包解包", "消息包", "SendPkg", "RecvPkg", "SendRecvPkg", "PkgOption", "HeaderSize", "MaxDataSize", "BigEndian"]
---

# 连接对象-消息包处理

`gtcp` 提供了许多方便的原生操作连接数据的方法，但是在绝大多数的应用场景中，开发者需要自己设计数据结构并进行封包与解包处理。由于 `TCP` 是面向字节流的协议，本身没有消息边界保护，在复杂的网络通信环境中很容易出现**粘包**与**拆包**的情况。为此，`gtcp` 内置了简单轻量级的数据协议，帮助开发者透明地完成封包和解包，无需关心底层消息边界细节。

## 简单协议

`gtcp` 模块提供的简单轻量级数据交互协议效率非常高，协议格式如下：

```text
数据长度(默认16bit，大端序 BigEndian) | 数据字段(变长)
```

1. **数据长度**：默认为 `16` 位（`2` 字节，大端字节序 `BigEndian` 编码），用于标识后续消息体的数据长度（单位为字节，不包含长度头本身）。可通过 `PkgOption.HeaderSize` 自定义为 `1` ~ `4` 字节；
2. **数据字段**：变长字节流。在默认 `2` 字节头部下，单包最大数据长度为 `0xFFFF = 65535` 字节（约 `64 KB`）；通过增大 `HeaderSize` 可支持更大的单包数据。

简单协议由 `gtcp` 封装实现，如果客户端和服务端都使用 `gtcp` 模块通信，开发者无需关心协议实现细节，只需专注业务数据字段的编码与解析即可。如果需要与其他编程语言对接，只需按照上述长度前缀协议（大端序）实现封包与解包，对接成本极低。

:::tip
数据字段也可以为空（长度为 `0`），此时 `RecvPkg` 会返回 `nil, nil`。
:::

## 操作方法

**接口文档**：[https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp](https://pkg.go.dev/github.com/gogf/gf/v2/net/gtcp)

```go
type Conn
    func (c *Conn) SendPkg(data []byte, option ...PkgOption) error
    func (c *Conn) SendPkgWithTimeout(data []byte, timeout time.Duration, option ...PkgOption) (err error)
    func (c *Conn) SendRecvPkg(data []byte, option ...PkgOption) ([]byte, error)
    func (c *Conn) SendRecvPkgWithTimeout(data []byte, timeout time.Duration, option ...PkgOption) ([]byte, error)
    func (c *Conn) RecvPkg(option ...PkgOption) (result []byte, err error)
    func (c *Conn) RecvPkgWithTimeout(timeout time.Duration, option ...PkgOption) (data []byte, err error)
```

可以看到，消息包方法命名是在原有的基本连接操作方法中加上了 `Pkg` 关键词便于区分。

其中，可选参数 `PkgOption` 用于自定义消息包收发策略：

```go
// PkgOption 是简单协议的消息包选项
type PkgOption struct {
	// HeaderSize 自定义长度头大小（单位：字节），默认为 2 字节，取值范围 1~4 字节
	HeaderSize int

	// MaxDataSize 允许收发的最大数据体长度（单位：字节）。
	// 若未手动设置（为 0），则根据 HeaderSize 自动推导默认值，且最大不超过 0x7FFFFFFF（2147483647 字节，约 2 GB）
	MaxDataSize int

	// Retry 失败重试策略
	Retry Retry
}
```

当 `MaxDataSize` 未显式指定（为 `0`）时，源码中 `getPkgOption` 会根据 `HeaderSize` 自动推导默认的最大包体长度：

| `HeaderSize`（字节） | 默认 `MaxDataSize`（十六进制） | 默认最大数据体大小 |
| :--- | :--- | :--- |
| `1` | `0xFF` | `255` 字节 |
| `2`（默认） | `0xFFFF` | `65535` 字节（约 `64 KB`） |
| `3` | `0xFFFFFF` | `16777215` 字节（约 `16 MB`） |
| `4`（最大） | `0x7FFFFFFF` | `2147483647` 字节（`math.MaxInt32`，约 `2 GB`） |

:::note
如果 `HeaderSize` 超过 `4`，或显式设置的 `MaxDataSize` 超过 `0x7FFFFFFF`（`2147483647` 字节），`SendPkg` / `RecvPkg` 会返回参数无效错误。此外，通信双方必须使用一致的 `HeaderSize` 配置。
:::

## 使用示例

### 示例 1：基本使用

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

这个示例比较简单，执行后，输出结果为：

```text
receive: [48]
receive: [49]
receive: [50]
receive: [51]
...
```

### 示例 2：自定义数据结构

大多数场景下，我们需要对发送的消息自定义数据结构，开发者可以利用数据字段传递任意格式的消息内容。

以下是一个简单的自定义数据结构示例，用于客户端上报当前主机节点的内存及 `CPU` 使用情况。在该示例中，数据字段使用了 `JSON` 格式以便编码与解码。

:::tip
实际生产场景中，开发者往往需要自定义包解析协议，或者采用更紧凑高效的 `protobuf` 二进制协议进行封装与解析。
:::

以下示例假设当前项目 `go.mod` 中的模块名为 `demo`，目录结构如下：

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

数据结构定义：

```go
package types

import "github.com/gogf/gf/v2/frame/g"

type NodeInfo struct {
	Cpu      float32 // CPU 百分比(%)
	Host     string  // 主机名称
	Ip       g.Map   // IP 地址信息（可能多个）
	MemUsed  int     // 内存使用（byte）
	MemTotal int     // 内存总量（byte）
	Time     int     // 上报时间（时间戳）
}
```

2. `server/gtcp_monitor_server.go`

服务端：

```go
package main

import (
	"encoding/json"
	"io"

	"github.com/gogf/gf/v2/net/gtcp"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"

	"demo/types" // 请将 demo 替换为您的 go.mod 模块名
)

func main() {
	ctx := gctx.New()

	// 服务端：接收客户端数据并反序列化为指定数据结构后打印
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

客户端：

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

	"demo/types" // 请将 demo 替换为您的 go.mod 模块名
)

func main() {
	ctx := gctx.New()

	// 数据上报客户端
	conn, err := gtcp.NewConn("127.0.0.1:8999")
	if err != nil {
		panic(err)
	}
	defer conn.Close()

	// 使用 JSON 序列化数据字段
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

	// 使用 SendRecvPkg 发送消息包并接收返回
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

4. 先启动服务端，再运行客户端，输出结果类似如下：

   - 客户端输出结果：

     ```text
     2026-12-18 13:33:25.710 {189cwi9mo40cfp73guzhugo100tnuedg} ok
     ```

   - 服务端输出结果：

     ```text
     2026-12-18 13:33:25.710 {189cwi9mo40cfp73guzhugo100tnuedg} &{66.66 localhost map[eth0:192.168.1.100 eth1:114.114.10.11] 15560320 16333788 1797600805}
     2026-12-18 13:33:25.710 {189cwi9mo40cfp73guzhugo100tnuedg} client closed
     ```
