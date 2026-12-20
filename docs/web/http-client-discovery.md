---
title: "HTTPClient-服务发现与负载均衡"
url: "https://goframe.org/docs/web/http-client-discovery"
markdown_url: "https://goframe.org/docs/web/http-client-discovery.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / HTTPClient"
published: "2026-12-18"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中HTTPClient（gclient）的服务发现与客户端负载均衡配置方法。重点说明自v2.9.0起的重要行为变更：即使全局调用了gsvc.SetRegistry，gclient默认也不再自动启用服务发现，必须显式调用SetDiscovery或链式Discovery开启。同时介绍使用Discovery(nil)针对单次请求关闭服务发现，以及通过SetBuilder与gsel自定义轮询、随机、加权和最小连接数等负载均衡策略。"
keywords: ["GoFrame", "GoFrame框架", "HTTPClient", "gclient", "服务发现", "负载均衡", "SetDiscovery", "Discovery", "SetBuilder", "gsvc", "gsel", "微服务调用", "RoundRobin", "Random", "Weight", "LeastConnection", "v2.9变更"]
---

# HTTPClient-服务发现与负载均衡

## 基本介绍

`GoFrame` 的 `HTTPClient`（`net/gclient`）内置了服务发现与客户端负载均衡中间件 `internalMiddlewareDiscovery`，配合 `gsvc` 服务注册发现组件与 `gsel` 负载均衡组件，可以直接通过服务名发起 HTTP 请求（例如 `http://user.svc/v1/info`、`http://order.svc/v1/create`），框架会自动完成以下流程：

1. 将请求 URL 的 `Host`（如 `user.svc`）作为服务名，通过 `gsvc.GetAndWatchWithDiscovery` 查询并监听注册中心中的可用节点列表；
2. 节点列表发生变化时自动热更新本地负载均衡选择器（`gsel.Selector`）；
3. 通过配置的负载均衡策略（默认轮询 `RoundRobin`）挑选一个目标实例节点，并将 `r.Host` 与 `r.URL.Host` 替换为该节点的真实网络地址（如 `10.0.0.12:8000`）；
4. 若注册中心未找到对应服务（返回 `gcode.CodeNotFound`），则自动回退为普通直连请求，继续向原始地址发起访问。

关于服务注册中心适配（`etcd`、`consul`、`nacos`、`polaris`、`zookeeper`、`file` 等）及服务端自动注册，请参考 [服务注册发现](https://goframe.org/docs/micro-service/registry-discovery) 与 [服务负载均衡](https://goframe.org/docs/micro-service/load-balance)。

## 重要行为变更（`v2.9.0` 起）

:::warning
**自 `GoFrame v2.9.0`（`#4174`）起，`gclient` 创建客户端时默认 `discovery` 为 `nil`，不再自动读取全局 `gsvc.GetRegistry()` 开启服务发现！**

即使业务代码中已经全局调用了 `gsvc.SetRegistry(...)`，通过 `g.Client()`、`gclient.New()`、`gclient.NewWithTimeout(...)` 或 `gclient.NewWithHttpClient(...)` 创建的客户端也不会默认触发服务发现。如果直接请求 `http://user.svc/...` 而不显式开启服务发现，请求会被当作普通域名解析，进而导致 DNS 解析失败。
:::

**变更原因**：在早期版本中，只要全局注册了 `gsvc.SetRegistry(...)`，项目中所有 `g.Client()` 发出的普通外部 HTTP 请求（如调用第三方 API `https://api.example.com`）也会先向注册中心发起一次多余的服务查询。改为显式开启后，可彻底避免不必要的注册中心查询开销与潜在干扰。

## 核心配置方法

```go
// 为当前客户端实例开启（或关闭）服务发现（原地修改）
func (c *Client) SetDiscovery(discovery gsvc.Discovery)

// 链式方法：克隆当前客户端并为本次请求链设置服务发现；传入 nil 可临时关闭服务发现
func (c *Client) Discovery(discovery gsvc.Discovery) *Client

// 为当前客户端实例设置自定义负载均衡策略构造器
func (c *Client) SetBuilder(builder gsel.Builder)
```

## 开启服务发现

### 1. 客户端级别开启（`SetDiscovery`）

适用于专门调用内部微服务的客户端实例，创建时调用一次 `SetDiscovery` 即可：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	// 1. 初始化全局服务注册发现（支持 etcd、consul、nacos、polaris、zookeeper、file 等）
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	// 2. 创建 HTTP 客户端并显式开启服务发现
	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())

	// 3. 通过服务名直接发起调用
	ctx := gctx.New()
	res := client.GetContent(ctx, "http://user.svc/v1/profile")
	fmt.Println(res)
}
```

也可以直接传入自定义的 `gsvc.Discovery` 实例，而不必依赖全局 `gsvc.SetRegistry`，适合同一个进程需要访问多个不同注册中心的场景：

```go
discoveryA := etcd.New("10.0.0.1:2379")
clientA := g.Client()
clientA.SetDiscovery(discoveryA)
```

### 2. 单次请求链式开启（`Discovery`）

如果不希望修改原有客户端实例，可使用链式方法 `Discovery(...)`（内部会先 `Clone()` 当前客户端）：

```go
client := g.Client()
content := client.Discovery(gsvc.GetRegistry()).GetContent(ctx, "http://order.svc/v1/list")
```

## 单次请求临时关闭服务发现：`Discovery(nil)`

当一个客户端已通过 `SetDiscovery(...)` 开启服务发现，但在某个请求中需要直接访问公网或固定 IP/域名（不希望触发注册中心查询）时，可通过链式调用 `Discovery(nil)` 仅对本次请求临时关闭服务发现：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())

	ctx := gctx.New()
	// 正常通过服务发现调用内部服务
	internalRes := client.GetContent(ctx, "http://user.svc/health")
	fmt.Println("internal:", internalRes)

	// 使用链式 Discovery(nil) 对本次请求临时关闭服务发现（不影响 client 原有配置）
	externalRes := client.Discovery(nil).GetContent(ctx, "https://httpbin.org/get")
	fmt.Println("external:", externalRes)
}
```

:::tip
`Discovery(nil)` 是链式克隆方法，仅对本次链式调用返回的新客户端生效，不会修改原 `client` 的 `discovery` 字段，可安全地在并发场景下复用 `client`。
:::

## 客户端负载均衡策略

`HTTPClient` 在完成服务发现后，会使用 `gsel.Builder` 构造负载均衡选择器（`gsel.Selector`）来从多个服务实例中挑选目标节点。

### 内置负载均衡策略一览

`github.com/gogf/gf/v2/net/gsel` 提供以下 4 种内置策略：

| 策略构造方法 | 策略名称 | 说明 |
| --- | --- | --- |
| `gsel.NewBuilderRoundRobin()` | 轮询（**默认**） | 按顺序依次轮询所有可用实例节点，流量分配均匀 |
| `gsel.NewBuilderRandom()` | 随机 | 从可用实例列表中随机选择一个节点 |
| `gsel.NewBuilderWeight()` | 加权 | 按节点 `Metadata` 中的 `gsvc.MDWeight` 权重值按比例随机分发请求 |
| `gsel.NewBuilderLeastConnection()` | 最小连接数 | 优先选择当前正在处理并发请求数最少的实例节点（请求结束通过 `done` 回调自动回收计数） |

### 方式一：全局配置负载均衡策略

调用 `gsel.SetBuilder(...)` 可修改全局默认负载均衡策略，此后新创建的 `gclient.Client` 都会默认继承该策略：

```go
gsel.SetBuilder(gsel.NewBuilderLeastConnection())
```

### 方式二：客户端独立配置负载均衡策略（`SetBuilder`）

通过 `client.SetBuilder(...)` 可以为不同的客户端指定各自独立的负载均衡策略：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsel"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	gsvc.SetRegistry(etcd.New("127.0.0.1:2379"))

	// 客户端 A 使用最小连接数策略
	clientA := g.Client()
	clientA.SetDiscovery(gsvc.GetRegistry())
	clientA.SetBuilder(gsel.NewBuilderLeastConnection())

	// 客户端 B 使用随机策略
	clientB := g.Client()
	clientB.SetDiscovery(gsvc.GetRegistry())
	clientB.SetBuilder(gsel.NewBuilderRandom())

	ctx := gctx.New()
	fmt.Println("user:", clientA.GetContent(ctx, "http://user.svc/v1/info"))
	fmt.Println("order:", clientB.GetContent(ctx, "http://order.svc/v1/info"))
}
```

### 加权负载均衡（`Weight`）注意事项

使用 `gsel.NewBuilderWeight()` 时，需要在服务注册的元数据中通过 `gsvc.MDWeight` 为各实例设置正整数权重（未设置或为 `0` 的节点不会被选中）。

## 完整联调示例（本地文件注册中心）

如果本地尚未部署 `etcd`，可以直接使用内置的文件注册中心 `contrib/registry/file/v2` 快速验证 HTTP 服务发现与轮询负载均衡：

**服务端**（`server.go`，可分别在不同终端启动两个实例，监听不同随机端口）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/file/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	gsvc.SetRegistry(file.New(gfile.Temp("gsvc")))

	s := g.Server("hello.svc")
	s.BindHandler("/ping", func(r *ghttp.Request) {
		r.Response.Write(fmt.Sprintf("pong from port %d", s.GetListenedPort()))
	})
	s.Run()
}
```

**客户端**（`client.go`）：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/contrib/registry/file/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gsel"
	"github.com/gogf/gf/v2/net/gsvc"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	gsvc.SetRegistry(file.New(gfile.Temp("gsvc")))

	client := g.Client()
	client.SetDiscovery(gsvc.GetRegistry())
	client.SetBuilder(gsel.NewBuilderRoundRobin())

	ctx := gctx.New()
	for i := 0; i < 6; i++ {
		fmt.Println(client.GetContent(ctx, "http://hello.svc/ping"))
	}
}
```

## 注意事项

1. **选择器缓存时机**：`net/gclient` 内部会按服务前缀（`service.GetPrefix()`）在包级缓存中保存首次创建的 `gsel.Selector` 实例，因此请在向某个服务发起**首次请求之前**完成 `gsel.SetBuilder` 或 `client.SetBuilder` 配置。
2. **自定义 `http.Client` 兼容性**：通过 `gclient.NewWithHttpClient(httpClient)` 创建客户端时，同样会自动挂载 `internalMiddlewareDiscovery` 中间件，且 `discovery` 默认为 `nil`；如需开启服务发现，同样需显式调用 `SetDiscovery` 或 `Discovery`。
3. **与客户端 SDK 配合使用**：当使用 `contrib/sdk/httpclient/v2` 调用微服务时，只需将配置好 `SetDiscovery` 与 `SetBuilder` 的 `*gclient.Client` 传入 `httpclient.Config.Client` 即可，详见 [HTTPClient-客户端SDK](https://goframe.org/docs/web/http-client-sdk)。
