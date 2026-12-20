---
title: "链路跟踪-GRPC示例"
url: "https://goframe.org/docs/obs/tracing-grpc-example"
markdown_url: "https://goframe.org/docs/obs/tracing-grpc-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍如何在 GoFrame v2.10.6 中使用 grpcx、etcd 服务发现、MySQL ORM 与 Redis 缓存开发带分布式链路跟踪的 gRPC 微服务。提供包含服务端 config.yaml、UnaryValidate 参数校验拦截器注册、otlpgrpc.Init 与 defer shutdown(ctx) 的完整可编译代码，并对照 v2.10.6 源码准确说明 gRPC Client 与 Server 的 Span Attributes 与 Events 字段。"
keywords: ["GoFrame", "GoFrame框架", "gRPC", "grpcx", "链路跟踪", "微服务", "客户端", "服务端", "OTLP", "otlpgrpc", "UnaryValidate", "etcd", "缓存适配器", "数据库", "Redis", "Jaeger", "protobuf"]
---

# 链路跟踪-GRPC示例

在本章节中，我们将前文介绍的 `HTTP Client/Server` 综合示例改造为 `gRPC` 微服务，演示如何使用 `GoFrame` 的 `grpcx` 组件开发 `gRPC` 服务端与客户端，并通过 `otlpgrpc` 接入分布式链路跟踪。

完整示例代码地址：[https://github.com/gogf/examples/tree/main/observability/trace/grpc-with-db](https://github.com/gogf/examples/tree/main/observability/trace/grpc-with-db)

## 目录结构

![](https://goframe.org/markdown/e9fe7410038348854e83de6cb3e35e32.png)

## Protobuf

```protobuf
syntax = "proto3";

package user;

option go_package = "protobuf/user";

// User service for tracing demo.
service User {
  rpc Insert(InsertReq) returns (InsertRes) {}
  rpc Query(QueryReq) returns (QueryRes) {}
  rpc Delete(DeleteReq) returns (DeleteRes) {}
}

message InsertReq {
  string Name = 1; // v: required#Please input user name.
}
message InsertRes {
  int32 Id = 1;
}

message QueryReq {
  int32 Id = 1; // v: min:1#User id is required for querying.
}
message QueryRes {
  int32  Id = 1;
  string Name = 2;
}

message DeleteReq {
  int32 Id = 1; // v: min:1#User id is required for deleting.
}
message DeleteRes {}
```

使用 `gf gen pb` 命令编译该 `proto` 文件，将会生成对应的 `gRPC` 接口文件、数据结构文件以及结构体校验标签（`v:"..."`）。

## GRPC Server

### 服务端配置 `config.yaml`

在运行服务端前，请先启动本地 `etcd`（`127.0.0.1:2379`）、`MySQL`、`Redis` 与 `Jaeger`（`127.0.0.1:4317`），并在服务端目录中创建 `config.yaml`。

:::important
`grpcx.Server.NewConfig()` 在未配置服务名时默认使用 `"default"`。为使客户端通过 `grpcx.Client.MustNewGrpcClientConn("demo")` 正确发现服务，必须在 `config.yaml` 中显式配置 `grpc.name: "demo"`。
:::

```yaml
grpc:
  name: "demo"
  logStdout: true
  errorLogEnabled: true
  accessLogEnabled: true
  errorStack: true

database:
  logger:
    level: "all"
    stdout: true
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    debug: true

redis:
  default:
    address: 127.0.0.1:6379
    db: 0
```

### 服务端代码

```go
package main

import (
	"context"
	"fmt"
	"time"

	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"
	_ "github.com/gogf/gf/contrib/nosql/redis/v2"

	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/contrib/trace/otlpgrpc/v2"
	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcache"
	"github.com/gogf/gf/v2/os/gctx"

	// 本地运行时请替换为当前项目的 module 路径
	"github.com/gogf/examples/observability/trace/grpc-with-db/protobuf/user"
)

type Controller struct {
	user.UnimplementedUserServer
}

const (
	serviceName = "otlp-grpc-server"
	endpoint    = "127.0.0.1:4317"
	traceToken  = ""
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	var ctx = gctx.New()
	shutdown, err := otlpgrpc.Init(serviceName, endpoint, traceToken)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	// Set ORM cache adapter with redis.
	g.DB().GetCache().SetAdapter(gcache.NewAdapterRedis(g.Redis()))

	// Register UnaryValidate interceptor (not enabled by default in grpcx.Server.New).
	c := grpcx.Server.NewConfig()
	c.Options = append(c.Options, grpcx.Server.ChainUnary(
		grpcx.Server.UnaryValidate,
	))
	s := grpcx.Server.New(c)
	user.RegisterUserServer(s.Server, &Controller{})
	s.Run()
}

// Insert is a route handler for inserting user info into database.
func (s *Controller) Insert(ctx context.Context, req *user.InsertReq) (res *user.InsertRes, err error) {
	result, err := g.Model("user").Ctx(ctx).Insert(g.Map{
		"name": req.Name,
	})
	if err != nil {
		return nil, err
	}
	id, _ := result.LastInsertId()
	res = &user.InsertRes{
		Id: int32(id),
	}
	return
}

// Query is a route handler for querying user info. It firstly retrieves the info from redis,
// if there's nothing in the redis, it then does db select.
func (s *Controller) Query(ctx context.Context, req *user.QueryReq) (res *user.QueryRes, err error) {
	err = g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: 5 * time.Second,
		Name:     s.userCacheKey(req.Id),
		Force:    false,
	}).WherePri(req.Id).Scan(&res)
	if err != nil {
		return nil, err
	}
	return
}

// Delete is a route handler for deleting specified user info.
func (s *Controller) Delete(ctx context.Context, req *user.DeleteReq) (res *user.DeleteRes, err error) {
	_, err = g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: -1,
		Name:     s.userCacheKey(req.Id),
		Force:    false,
	}).WherePri(req.Id).Delete()
	if err != nil {
		return nil, err
	}
	return &user.DeleteRes{}, nil
}

func (s *Controller) userCacheKey(id int32) string {
	return fmt.Sprintf(`userInfo:%d`, id)
}
```

服务端代码简要说明：

1. 首先，服务端通过 `otlpgrpc.Init` 方法初始化 `OTLP gRPC` 链路追踪上报（此处对接本地 `Jaeger` 的 `4317` 端口，本地无鉴权时 `traceToken` 传 `""`；如需对接云厂商 APM 或集群 Collector，请参考 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)），并通过 `defer shutdown(ctx)` 确保进程退出前刷新缓冲中的 `Span`。
2. 服务端业务逻辑与前文 `HTTP` 示例完全一致，仅接入层改为 `gRPC` 协议，并通过 `etcd` 注册中心将服务注册为 `config.yaml` 中配置的 `"demo"`。
3. 仍然通过缓存适配器将 `Redis` 注入为 `ORM` 的缓存后端：

```go
g.DB().GetCache().SetAdapter(gcache.NewAdapterRedis(g.Redis()))
```

4. `grpcx.Server.New` 已内置 `UnaryTracing`、`StreamTracing`、`UnaryLogger`、`UnaryTimeout`、`UnaryRecover`、`UnaryAllowNilRes` 与 `UnaryError` 拦截器，但参数校验拦截器 `UnaryValidate` **非默认内置**，因此这里通过 `grpcx.Server.ChainUnary(grpcx.Server.UnaryValidate)` 显式注册，以使 Protobuf 中的 `v:` 校验规则生效。
5. 查询与删除方法均通过 `Cache` 方法联动 `ORM` 与 `Redis` 缓存，删除时调用 `.Delete()` 配合 `Duration: -1` 清理对应缓存。

## GRPC Client

```go
package main

import (
	"github.com/gogf/gf/contrib/registry/etcd/v2"
	"github.com/gogf/gf/contrib/rpc/grpcx/v2"
	"github.com/gogf/gf/contrib/trace/otlpgrpc/v2"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"

	// 本地运行时请替换为当前项目的 module 路径
	"github.com/gogf/examples/observability/trace/grpc-with-db/protobuf/user"
)

const (
	serviceName = "otlp-grpc-client"
	endpoint    = "127.0.0.1:4317"
	traceToken  = ""
)

func main() {
	grpcx.Resolver.Register(etcd.New("127.0.0.1:2379"))

	var ctx = gctx.New()
	shutdown, err := otlpgrpc.Init(serviceName, endpoint, traceToken)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	StartRequests()
}

func StartRequests() {
	ctx, span := gtrace.NewSpan(gctx.New(), "StartRequests")
	defer span.End()

	client := user.NewUserClient(grpcx.Client.MustNewGrpcClientConn("demo"))

	// Baggage.
	ctx = gtrace.SetBaggageValue(ctx, "uid", 100)

	// Insert.
	insertRes, err := client.Insert(ctx, &user.InsertReq{
		Name: "john",
	})
	if err != nil {
		g.Log().Fatalf(ctx, `%+v`, err)
	}
	g.Log().Info(ctx, "insert id:", insertRes.Id)

	// Query.
	queryRes, err := client.Query(ctx, &user.QueryReq{
		Id: insertRes.Id,
	})
	if err != nil {
		g.Log().Errorf(ctx, `%+v`, err)
		return
	}
	g.Log().Info(ctx, "query result:", queryRes)

	// Delete.
	_, err = client.Delete(ctx, &user.DeleteReq{
		Id: insertRes.Id,
	})
	if err != nil {
		g.Log().Errorf(ctx, `%+v`, err)
		return
	}
	g.Log().Info(ctx, "delete id:", insertRes.Id)

	// Delete with error.
	_, err = client.Delete(ctx, &user.DeleteReq{
		Id: -1,
	})
	if err != nil {
		g.Log().Errorf(ctx, `%+v`, err)
		return
	}
	g.Log().Info(ctx, "delete id:", -1)
}
```

客户端代码简要说明：

1. 首先，客户端同样通过 `otlpgrpc.Init` 方法初始化 `OTLP gRPC` 链路追踪上报，并调用 `defer shutdown(ctx)` 确保退出前完成上报刷新。
2. 客户端连接初始化、服务发现与默认链路跟踪拦截器（`UnaryTracing` / `StreamTracing` / `UnaryError`）均已由 `grpcx` 组件封装完毕，开发者只需聚焦业务调用逻辑即可。

## 效果查看

**启动服务端：**

![](https://goframe.org/markdown/3470e30ff88d5fdafcaaa175ed5d40a6.png)

**启动客户端：**

![](https://goframe.org/markdown/3730fb2264d7e19a4990cdf8470c3998.png)

客户端最后一次调用故意传入 `Id: -1`，用于演示服务端 `UnaryValidate` 参数校验报错时的链路展示效果。打开 `Jaeger UI` 查看追踪结果（注：下方历史截图中的服务名为旧版示例名，按上方代码运行时对应服务名为 `otlp-grpc-client` 和 `otlp-grpc-server`）：

![](https://goframe.org/markdown/933c5a2bda5208eaf0b92231923a8334.png)

可以看到本次调用链覆盖客户端与服务端两个服务，产生 `17` 个 `Span`（客户端 `5` 个，服务端 `12` 个），并在最后一次非法删除请求上标记了 `2` 个错误（客户端与服务端各 `1` 个）。点击查看详情：

![](https://goframe.org/markdown/4ebecd20a7894a222dfacffe33ccf262.png)

展开最后一次出错的 `Delete` `Span`：

![](https://goframe.org/markdown/f0e9b3892dbbb628757686a311e8bbf0.png)

可以看到该 `Span` 被标记为错误状态，`rpc.grpc.status_code` 为 `3`（`InvalidArgument`），错误信息明确提示 `User id is required for deleting.`，这是由服务端注册的 `UnaryValidate` 拦截器在校验 `Id: -1`（不满足 `min:1`）时直接拦截返回的。

### GRPC Client

由于 `ORM`、`Redis`、`Logging` 的链路信息已在前文介绍，下面对照 `GoFrame v2.10.6` 源码重点说明 `gRPC Client` 与 `gRPC Server` 记录的链路字段。

#### Attributes

![](https://goframe.org/markdown/273442cb521050b63863e94ac9334d68.png)

除 `gtrace.CommonLabels()` 写入的通用主机属性（`hostname`、`host.name`、`ip.intranet`）外，`gRPC Client` 记录的 RPC 专属属性如下：

| Attribute/Tag | 说明 |
| --- | --- |
| `net.peer.ip` | 请求目标的 IP 地址（当目标地址包含 `host:port` 时记录） |
| `net.peer.port` | 请求目标的端口号 |
| `rpc.grpc.status_code` | `gRPC` 状态码，`0` 表示 `OK` 成功，非 `0` 表示失败（如 `3` 为 `InvalidArgument`） |
| `rpc.service` | `RPC` 服务名称（按 OpenTelemetry RPC 语义约定命名） |
| `rpc.method` | `RPC` 方法名称 |
| `rpc.system` | `RPC` 协议类型，固定为 `grpc` |

#### Events/Logs

![](https://goframe.org/markdown/3ee7778da75473938eb5acd4459304a5.png)

在 `GoFrame v2.10.6` 中，`grpcx` 客户端的一元拦截器（`UnaryClientInterceptor`）记录名为 `grpc.request` 的事件，包含以下事件属性：

| Event | Event Attribute | 说明 |
| --- | --- | --- |
| `grpc.request` | `grpc.request.baggage` | `gRPC` 客户端随请求传递的 `Baggage` 数据 |
| `grpc.request` | `grpc.metadata.outgoing` | `gRPC` 客户端发送的 `Outgoing Metadata` 信息 |

:::note
自 `GoFrame v2.8`（`#3810`）起，为避免敏感业务数据泄露与大消息体造成存储压力，`grpcx` 内置的一元链路拦截器**已移除** `grpc.request.message` 和 `grpc.response.message` 报文记录（上方历史截图可能仍包含旧字段）。流式 RPC（`StreamClientInterceptor` / `StreamServerInterceptor`）在收发消息时仅记录元信息事件 `message`（包含 `message.type`、`message.id` 与 `message.uncompressed_size`），不记录消息正文。
:::

### GRPC Server

#### Attributes

![](https://goframe.org/markdown/b6a1d35aebb050058c9305cfb49a4bff.png)

`GRPC Server` 端的 `Attributes` 字段集合与 `GRPC Client` 保持一致（`span.kind` 为 `server`，`net.peer.ip` 与 `net.peer.port` 记录对端客户端地址），同样包含 `gtrace.CommonLabels()`（`hostname`、`host.name`、`ip.intranet`）与 `rpc.*` 属性。

#### Events/Logs

![](https://goframe.org/markdown/88e292828c1785d7e6bd1ba5af191414.png)

`GRPC Server` 端一元拦截器（`UnaryServerInterceptor`）记录的 `grpc.request` 事件包含以下属性（将客户端的 `grpc.metadata.outgoing` 对应替换为服务端接收到的 `grpc.metadata.incoming`，同样不再记录请求/响应消息体）：

| Event | Event Attribute | 说明 |
| --- | --- | --- |
| `grpc.request` | `grpc.request.baggage` | `gRPC` 服务端从上游上下文提取的 `Baggage` 数据 |
| `grpc.request` | `grpc.metadata.incoming` | `gRPC` 服务端接收到的 `Incoming Metadata` 信息 |
