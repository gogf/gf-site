---
title: "拦截器组件"
url: "https://goframe.org/docs/micro-service/interceptor"
markdown_url: "https://goframe.org/docs/micro-service/interceptor.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "微服务开发"
category: "微服务开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架中 gRPC 拦截器的使用方法和内置拦截器机制。讲解如何在服务端和客户端使用 grpcx.Server.ChainUnary、grpcx.Server.ChainStream、grpcx.Client.ChainUnary 与 grpcx.Client.ChainStream 灵活编排一元和流式拦截器链，避免重复注册内置拦截器。系统梳理 grpcx 全部内置与可选拦截器及默认执行顺序，重点说明 UnaryLogger 日志拦截器以及 v2.10.6 新增的 UnaryTimeout 服务端超时控制拦截器（支持全局 Timeout 与方法级 MethodTimeouts 配置），帮助开发者构建高可用、易观测的 gRPC 微服务。"
keywords: ["GoFrame", "GoFrame框架", "gRPC拦截器", "服务端拦截器", "客户端拦截器", "grpcx组件", "ChainUnary", "ChainStream", "UnaryLogger", "UnaryTimeout", "MethodTimeouts", "链路跟踪", "错误处理", "数据校验", "Panic捕获", "UnaryInterceptor", "StreamInterceptor"]
---

# 拦截器组件

`gRPC` 支持拦截器（Interceptor）特性，允许开发者在 `RPC` 调用前后添加自定义逻辑，从而提高了 `gRPC` 的灵活性和可扩展性。拦截器类似于 `HTTP` 服务中的中间件，分为一元拦截器（Unary Interceptor）和流式拦截器（Stream Interceptor），可用于实现日志记录、超时控制、认证鉴权、链路跟踪、错误处理等通用能力。

## 拦截器使用

### 服务端

服务端使用 `grpcx.Server.ChainUnary` 添加额外的一元拦截器，使用 `grpcx.Server.ChainStream` 添加额外的流式拦截器。拦截器按添加顺序形成拦截器链依次执行：

```go
package main

import (
	"context"

	"google.golang.org/grpc"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
)

// 自定义服务端一元拦截器
func customUnaryServerInterceptor(
	ctx context.Context, req any, info *grpc.UnaryServerInfo, handler grpc.UnaryHandler,
) (any, error) {
	g.Log().Infof(ctx, "server unary invoke: %s", info.FullMethod)
	return handler(ctx, req)
}

// 自定义服务端流式拦截器
func customStreamServerInterceptor(
	srv any, ss grpc.ServerStream, info *grpc.StreamServerInfo, handler grpc.StreamHandler,
) error {
	g.Log().Infof(ss.Context(), "server stream invoke: %s", info.FullMethod)
	return handler(srv, ss)
}

func main() {
	c := grpcx.Server.NewConfig()
	c.Options = append(c.Options,
		grpcx.Server.ChainUnary(
			grpcx.Server.UnaryValidate,
			customUnaryServerInterceptor,
		),
		grpcx.Server.ChainStream(
			customStreamServerInterceptor,
		),
	)
	s := grpcx.Server.New(c)
	// 注册具体的 gRPC 服务控制器，例如：user.Register(s)
	s.Run()
}
```

:::tip
`grpcx.Server.New` 会自动将内置拦截器链放在 `c.Options` 之前，因此自定义拦截器会在内置拦截器链之内执行，无需手动重复注册内置拦截器。
:::

### 客户端

客户端使用 `grpcx.Client.ChainUnary` 添加额外的一元拦截器，使用 `grpcx.Client.ChainStream` 添加额外的流式拦截器，用于在发起 `RPC` 调用前后执行自定义逻辑（如注入认证 Token、记录自定义指标等）：

```go
package main

import (
	"context"

	"google.golang.org/grpc"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/v2/frame/g"
)

// 自定义客户端一元拦截器
func customUnaryClientInterceptor(
	ctx context.Context, method string, req, reply any,
	cc *grpc.ClientConn, invoker grpc.UnaryInvoker, opts ...grpc.CallOption,
) error {
	g.Log().Infof(ctx, "client unary call: %s", method)
	return invoker(ctx, method, req, reply, cc, opts...)
}

// 自定义客户端流式拦截器
func customStreamClientInterceptor(
	ctx context.Context, desc *grpc.StreamDesc, cc *grpc.ClientConn,
	method string, streamer grpc.Streamer, opts ...grpc.CallOption,
) (grpc.ClientStream, error) {
	g.Log().Infof(ctx, "client stream call: %s", method)
	return streamer(ctx, desc, cc, method, opts...)
}

func main() {
	conn := grpcx.Client.MustNewGrpcClientConn(
		"demo",
		grpcx.Client.ChainUnary(customUnaryClientInterceptor),
		grpcx.Client.ChainStream(customStreamClientInterceptor),
	)
	defer conn.Close()
}
```

:::warning 避免重复注册内置客户端拦截器
`grpcx.Client.NewGrpcClientConn` 与 `grpcx.Client.MustNewGrpcClientConn` 已经默认注册了 `grpcx.Client.UnaryTracing`、`grpcx.Client.UnaryError` 和 `grpcx.Client.StreamTracing`。请勿在 `grpcx.Client.ChainUnary` / `grpcx.Client.ChainStream` 中再次传入这些内置拦截器，否则会导致对应拦截器被重复执行（例如 `UnaryTracing` 重复创建 Span）。
:::

## 拦截器列表

框架的 `grpcx` 组件提供了一系列常用的拦截器，部分为内置默认启用，部分可按需手动引入。

| 拦截器 | 使用位置 | 调用类型 | 是否内置 | 功能描述 |
| --- | --- | --- | --- | --- |
| `grpcx.Client.UnaryTracing` | 客户端 | Unary | 是 | 支持基于 OpenTelemetry 的分布式链路跟踪，自动创建并传播 Trace 上下文。 |
| `grpcx.Client.UnaryError` | 客户端 | Unary | 是 | 集成框架 `gerror` 错误处理组件，自动将 `gRPC status` 转换为带错误码的 `gerror`。 |
| `grpcx.Client.StreamTracing` | 客户端 | Stream | 是 | 支持流式 `RPC`（长连接）的分布式链路跟踪。 |
| `grpcx.Server.UnaryTracing` | 服务端 | Unary | 是 | 支持基于 OpenTelemetry 的分布式链路跟踪，自动接收和传播 Trace 上下文。 |
| `(*GrpcServer).UnaryLogger` | 服务端 | Unary | 是 | 内置服务端访问日志与错误日志记录拦截器，受 `AccessLogEnabled`、`ErrorLogEnabled`、`ErrorStack` 等日志配置控制。 |
| `(*GrpcServer).UnaryTimeout` | 服务端 | Unary | 是 | `v2.10.6` 新增。内置服务端一元请求超时控制拦截器，基于 `Timeout` 和 `MethodTimeouts` 生效；未配置超时时直接透传，无额外开销。 |
| `grpcx.Server.UnaryRecover` | 服务端 | Unary | 是 | 自动捕获服务端处理过程中的 `panic` 并转换为 `codes.Internal` 错误，防止服务崩溃。 |
| `grpcx.Server.UnaryAllowNilRes` | 服务端 | Unary | 是 | 允许处理函数返回 `nil` 响应对象（自动转换为 `proto.Message(nil)`），避免序列化空指针异常。 |
| `grpcx.Server.UnaryError` | 服务端 | Unary | 是 | 集成框架 `gerror` 错误处理组件，自动将业务 `gcode` 转换为标准 `gRPC status` 错误。 |
| `grpcx.Server.UnaryValidate` | 服务端 | Unary | 否 | 基于结构体标签的自动数据校验（失败返回 `codes.InvalidArgument`），需通过 `ChainUnary` 手动引入。 |
| `grpcx.Server.StreamTracing` | 服务端 | Stream | 是 | 支持流式 `RPC`（长连接）的分布式链路跟踪。 |

### 默认执行顺序

- **服务端内置一元拦截器链**（由外到内）：
  `UnaryTracing` -> `(*GrpcServer).UnaryLogger` -> `(*GrpcServer).UnaryTimeout` -> `UnaryRecover` -> `UnaryAllowNilRes` -> `UnaryError` -> 用户通过 `c.Options` 添加的自定义一元拦截器 -> 业务 Handler。
- **服务端内置流式拦截器链**（由外到内）：
  `StreamTracing` -> 用户通过 `c.Options` 添加的自定义流式拦截器 -> 业务 Stream Handler。
- **客户端内置拦截器链**：
  `NewGrpcClientConn` 会将用户通过参数传入的 `opts` 放在内置链之前，随后追加 `ChainUnary(UnaryTracing, UnaryError)` 与 `ChainStream(StreamTracing)`。

## 服务端超时控制（`UnaryTimeout`）

自 `GoFrame v2.10.6` 起，`grpcx` 服务端内置了 `(*GrpcServer).UnaryTimeout` 拦截器，用于统一限制一元 `RPC` 请求在服务端的处理时长。该拦截器已随 `grpcx.Server.New` 自动注册，仅需通过 `GrpcServerConfig` 或配置文件配置超时参数即可生效。

### 配置参数

| 配置字段 | YAML 配置键 | 类型 | 说明 |
| --- | --- | --- | --- |
| `Timeout` | `grpc.timeout` | `time.Duration` | 服务端一元请求的默认最大处理时长；值 `<= 0` 表示不限制。 |
| `MethodTimeouts` | `grpc.methodTimeouts` | `map[string]time.Duration` | 方法级超时配置，键为完整方法名（如 `"/protobuf.Greeter/SayHello"`）；命中时覆盖全局 `Timeout`，值 `<= 0` 表示显式关闭该方法的超时限制。 |

### 使用示例

可以通过配置文件 `config.yaml` 配置（更多服务端配置项请参考 [服务端配置](https://goframe.org/docs/micro-service/config)）：

```yaml
grpc:
  name:    "demo"
  address: ":8000"
  timeout: "5s"
  methodTimeouts:
    "/protobuf.Greeter/SayHello":   "2s"
    "/protobuf.Greeter/LongExport": "0s" # 显式关闭该方法的超时限制
```

也可以在代码中直接通过 `GrpcServerConfig` 设置：

```go
package main

import (
	"time"

	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
)

func main() {
	c := grpcx.Server.NewConfig()
	c.Timeout = 5 * time.Second
	c.MethodTimeouts = map[string]time.Duration{
		"/protobuf.Greeter/SayHello":   2 * time.Second,
		"/protobuf.Greeter/LongExport": 0, // 对特定耗时接口禁用超时限制
	}
	s := grpcx.Server.New(c)
	// 注册服务控制器...
	s.Run()
}
```

### 运行机制与注意事项

1. **零开销透传**：当某次请求最终计算出的有效超时 `<= 0`（既未配置全局 `Timeout`，也未命中大于 `0` 的 `MethodTimeouts`）时，`UnaryTimeout` 会直接调用 `handler(ctx, req)`，不会创建额外的 goroutine 或定时器。
2. **与客户端超时兼容**：拦截器基于传入的 `ctx` 调用 `context.WithTimeout(ctx, timeout)`；如果客户端已经设置了更短的 Deadline，则仍以更短的客户端超时为准。
3. **超时即返回**：开启超时后，业务 Handler 会在独立 goroutine 中执行。即使 Handler 阻塞且未响应 `ctx.Done()`，一旦到达超时时间，服务端也会准时向客户端返回 `codes.DeadlineExceeded` 错误。
4. **协作式取消**：超时触发后，如果业务 Handler 自身没有监听 `ctx.Done()`，该 goroutine 仍会在后台继续运行直至自然返回。因此建议在数据库查询、下游 RPC 调用、循环计算等耗时逻辑中始终透传并尊重 `ctx`。
