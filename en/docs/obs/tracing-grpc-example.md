---
title: "Tracing - GRPC Example"
url: "https://goframe.org/en/docs/obs/tracing-grpc-example"
markdown_url: "https://goframe.org/en/docs/obs/tracing-grpc-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪"
published: "2024-11-24"
updated: "2026-12-18"
description: "Build a distributed-traced gRPC microservice using grpcx, etcd service discovery, MySQL ORM, and Redis caching in GoFrame v2.10.6. Includes the required server config.yaml, explicit UnaryValidate interceptor registration, otlpgrpc.Init with defer shutdown(ctx), and accurate v2.10.6 gRPC Client and Server Span Attributes and Events tables."
keywords: ["GoFrame", "GoFrame Framework", "gRPC", "grpcx", "Tracing", "Microservices", "Client", "Server", "OTLP", "otlpgrpc", "UnaryValidate", "etcd", "Cache Adapter", "Database", "Redis", "Jaeger", "protobuf"]
---

# Tracing - GRPC Example

In this chapter, we convert the previous `HTTP Client/Server` example into a `gRPC` microservice using `GoFrame`'s `grpcx` module and export distributed traces via `otlpgrpc`.

Complete example code: [https://github.com/gogf/examples/tree/main/observability/trace/grpc-with-db](https://github.com/gogf/examples/tree/main/observability/trace/grpc-with-db)

## Directory Structure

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

Run `gf gen pb` to compile the `proto` file, generating the `gRPC` service stubs, message structs, and GoFrame struct validation tags (`v:"..."`).

## GRPC Server

### Server Configuration `config.yaml`

Before starting the server, ensure local `etcd` (`127.0.0.1:2379`), `MySQL`, `Redis`, and `Jaeger` (`127.0.0.1:4317`) are running, and create `config.yaml` in the server directory.

:::important
`grpcx.Server.NewConfig()` defaults the service name to `"default"`. To allow the client to discover the server via `grpcx.Client.MustNewGrpcClientConn("demo")`, you must explicitly set `grpc.name: "demo"` in `config.yaml`.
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

### Server Code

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

	// Replace with your local module path when running locally.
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

Brief explanation of the server code:

1. First, the server initializes `OTLP gRPC` exporting via `otlpgrpc.Init` (targeting local `Jaeger` on port `4317`, passing `""` for `traceToken` when unauthenticated; for cloud APM backends or OpenTelemetry Collector configuration, see [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp)) and defers `shutdown(ctx)` so buffered spans are flushed before shutdown.
2. The business logic mirrors the previous `HTTP` example, replacing only the transport layer with `gRPC` and registering the service as `"demo"` in `etcd` per `config.yaml`.
3. `Redis` is wired as the `ORM` cache adapter:

```go
g.DB().GetCache().SetAdapter(gcache.NewAdapterRedis(g.Redis()))
```

4. `grpcx.Server.New` enables `UnaryTracing`, `StreamTracing`, `UnaryLogger`, `UnaryTimeout`, `UnaryRecover`, `UnaryAllowNilRes`, and `UnaryError` by default, whereas `UnaryValidate` is **not built-in by default**. Registering it via `grpcx.Server.ChainUnary(grpcx.Server.UnaryValidate)` activates the `v:` struct validation rules generated from Protobuf.
5. `Query` and `Delete` use `Cache(...)` to integrate `ORM` with `Redis`; `Delete` calls `.Delete()` with `Duration: -1` to remove both the database row and its cached entry.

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

	// Replace with your local module path when running locally.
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

Brief explanation of the client code:

1. First, the client initializes `OTLP gRPC` exporting via `otlpgrpc.Init` and defers `shutdown(ctx)` for graceful flushing.
2. Connection management, service discovery, and default tracing/error interceptors (`UnaryTracing`, `StreamTracing`, `UnaryError`) are all pre-configured by the `grpcx` module—developers only need to invoke RPC methods with `ctx`.

## Viewing Results

**Start the Server:**

![](https://goframe.org/markdown/3470e30ff88d5fdafcaaa175ed5d40a6.png)

**Start the Client:**

![](https://goframe.org/markdown/3730fb2264d7e19a4990cdf8470c3998.png)

The final client call intentionally passes `Id: -1` to demonstrate how a `UnaryValidate` parameter validation error appears in distributed traces. Open `Jaeger UI` to inspect the trace (note: the historical screenshots below show older service names; running the code above displays `otlp-grpc-client` and `otlp-grpc-server`):

![](https://goframe.org/markdown/933c5a2bda5208eaf0b92231923a8334.png)

The trace spans both client and server services with `17` spans (`5` client, `12` server) and `2` error markers (one on the client span and one on the server span for the invalid delete call). Click to expand:

![](https://goframe.org/markdown/4ebecd20a7894a222dfacffe33ccf262.png)

Click the failing `Delete` span:

![](https://goframe.org/markdown/f0e9b3892dbbb628757686a311e8bbf0.png)

The span is marked as an error with `rpc.grpc.status_code=3` (`InvalidArgument`) and the validation message `User id is required for deleting.`, returned directly by the server's `UnaryValidate` interceptor because `Id: -1` violates `min:1`.

### GRPC Client

Since `ORM`, `Redis`, and `Logging` spans were covered in earlier chapters, below we focus on the `gRPC Client` and `gRPC Server` span fields verified against `GoFrame v2.10.6`.

#### Attributes

![](https://goframe.org/markdown/273442cb521050b63863e94ac9334d68.png)

Alongside common host labels from `gtrace.CommonLabels()` (`hostname`, `host.name`, `ip.intranet`), `gRPC Client` records these RPC-specific attributes:

| Attribute/Tag | Description |
| --- | --- |
| `net.peer.ip` | Target peer IP address (recorded when target contains `host:port`) |
| `net.peer.port` | Target peer port |
| `rpc.grpc.status_code` | `gRPC` numeric status code (`0` for `OK`, non-zero for errors such as `3` for `InvalidArgument`) |
| `rpc.service` | `RPC` service name following OpenTelemetry RPC semantic conventions |
| `rpc.method` | `RPC` method name |
| `rpc.system` | `RPC` system identifier, fixed to `grpc` |

#### Events/Logs

![](https://goframe.org/markdown/3ee7778da75473938eb5acd4459304a5.png)

In `GoFrame v2.10.6`, `grpcx`'s `UnaryClientInterceptor` emits a `grpc.request` event with the following attributes:

| Event | Event Attribute | Description |
| --- | --- | --- |
| `grpc.request` | `grpc.request.baggage` | `Baggage` data propagated with the `gRPC` request |
| `grpc.request` | `grpc.metadata.outgoing` | Outgoing `gRPC` request `Metadata` |

:::note
Starting in `GoFrame v2.8` (`#3810`), built-in `grpcx` unary tracing interceptors **removed** `grpc.request.message` and `grpc.response.message` payload logging to avoid exposing sensitive data and inflating trace storage (the historical screenshots above may still show those legacy keys). Streaming interceptors (`StreamClientInterceptor` / `StreamServerInterceptor`) emit lightweight `message` metadata events (`message.type`, `message.id`, `message.uncompressed_size`) without recording message bodies.
:::

### GRPC Server

#### Attributes

![](https://goframe.org/markdown/b6a1d35aebb050058c9305cfb49a4bff.png)

`GRPC Server` records the same attribute keys as `GRPC Client` (`span.kind=server`, with `net.peer.ip` / `net.peer.port` reflecting the caller's peer address), including `gtrace.CommonLabels()` (`hostname`, `host.name`, `ip.intranet`) and `rpc.*` attributes.

#### Events/Logs

![](https://goframe.org/markdown/88e292828c1785d7e6bd1ba5af191414.png)

`GRPC Server`'s `UnaryServerInterceptor` emits a `grpc.request` event with `grpc.metadata.incoming` in place of `grpc.metadata.outgoing` (likewise without recording request or response message bodies):

| Event | Event Attribute | Description |
| --- | --- | --- |
| `grpc.request` | `grpc.request.baggage` | `Baggage` extracted from the incoming `gRPC` request context |
| `grpc.request` | `grpc.metadata.incoming` | Incoming `gRPC` request `Metadata` received by the server |
