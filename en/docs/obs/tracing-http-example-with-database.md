---
title: "Tracing HTTP - Data Ops"
url: "https://goframe.org/en/docs/obs/tracing-http-example-with-database"
markdown_url: "https://goframe.org/en/docs/obs/tracing-http-example-with-database.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Observability"
category: "Observability / 服务链路跟踪 / 链路跟踪-HTTP示例"
published: "2024-11-24"
updated: "2026-12-18"
description: "Implement end-to-end distributed tracing across HTTP, MySQL ORM, Redis caching, and Logging in GoFrame v2.10.6. Provides runnable client and server code with required MySQL/Redis blank driver imports and defer shutdown(ctx), demonstrates diagnosing Redis connectivity errors in Jaeger UI, and documents accurate v2.10.6 ORM (db.statement, db.host, db.execution.rows, db.execution.txid) and Redis (redis.address, redis.db) Span Attributes and Events."
keywords: ["GoFrame", "GoFrame Framework", "Tracing", "HTTP Example", "Database Operations", "Cache Management", "ORM", "gdb", "Redis", "gredis", "OTLP", "otlphttp", "db.statement", "redis.address", "Jaeger"]
---

# Tracing HTTP - Data Ops

## `HTTP+DB+Redis+Logging`

Let's walk through a comprehensive example demonstrating end-to-end distributed tracing across `HTTP`, `ORM`, `Redis`, and `Logging`.

Complete example code: [https://github.com/gogf/examples/tree/main/observability/trace/http-with-db](https://github.com/gogf/examples/tree/main/observability/trace/http-with-db)

## Client

```go
package main

import (
	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/net/gtrace"
	"github.com/gogf/gf/v2/os/gctx"
)

const (
	serviceName = "otlp-http-client"
	endpoint    = "127.0.0.1:4318"
	path        = "/v1/traces"
)

func main() {
	var ctx = gctx.New()
	shutdown, err := otlphttp.Init(serviceName, endpoint, path)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	StartRequests()
}

func StartRequests() {
	ctx, span := gtrace.NewSpan(gctx.New(), "StartRequests")
	defer span.End()

	var (
		err    error
		client = g.Client()
	)
	// Add user info.
	var insertRes = struct {
		ghttp.DefaultHandlerResponse
		Data struct{ Id int64 } `json:"data"`
	}{}
	err = client.PostVar(ctx, "http://127.0.0.1:8199/user/insert", g.Map{
		"name": "john",
	}).Scan(&insertRes)
	if err != nil {
		panic(err)
	}
	g.Log().Info(ctx, "insert result:", insertRes)
	if insertRes.Data.Id == 0 {
		g.Log().Error(ctx, "retrieve empty id string")
		return
	}

	// Query user info.
	var queryRes = struct {
		ghttp.DefaultHandlerResponse
		Data struct{ User gdb.Record } `json:"data"`
	}{}
	err = client.GetVar(ctx, "http://127.0.0.1:8199/user/query", g.Map{
		"id": insertRes.Data.Id,
	}).Scan(&queryRes)
	if err != nil {
		panic(err)
	}
	g.Log().Info(ctx, "query result:", queryRes)

	// Delete user info.
	var deleteRes = struct {
		ghttp.DefaultHandlerResponse
	}{}
	err = client.PostVar(ctx, "http://127.0.0.1:8199/user/delete", g.Map{
		"id": insertRes.Data.Id,
	}).Scan(&deleteRes)
	if err != nil {
		panic(err)
	}
	g.Log().Info(ctx, "delete result:", deleteRes)
}
```

Brief explanation of the client code:

1. First, the client initializes `OTLP HTTP` exporting via `otlphttp.Init` (targeting local `Jaeger` on port `4318`; see [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp) for custom endpoints and production setup) and defers `shutdown(ctx)` to flush buffered spans before exit.
2. Within the same root trace, the HTTP client sends `3` sequential requests to the server:
   1. `/user/insert`: inserts a new user record and returns the generated user ID;
   2. `/user/query`: queries the user by ID (exercising ORM + Redis query cache);
   3. `/user/delete`: deletes the user and invalidates the corresponding Redis cache entry.

## Server

### Configuration File `config.yaml`

Before starting the server, ensure `MySQL` (with a `user` table) and `Redis` are running, and create `config.yaml` alongside the server binary:

```yaml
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

	"github.com/gogf/gf/contrib/trace/otlphttp/v2"
	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/net/ghttp"
	"github.com/gogf/gf/v2/os/gcache"
	"github.com/gogf/gf/v2/os/gctx"
)

type cTrace struct{}

const (
	serviceName = "otlp-http-server"
	endpoint    = "127.0.0.1:4318"
	path        = "/v1/traces"
)

func main() {
	var ctx = gctx.New()
	shutdown, err := otlphttp.Init(serviceName, endpoint, path)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	defer shutdown(ctx)

	// Set ORM cache adapter with redis.
	g.DB().GetCache().SetAdapter(gcache.NewAdapterRedis(g.Redis()))

	// Start HTTP server.
	s := g.Server()
	s.Use(ghttp.MiddlewareHandlerResponse)
	s.Group("/", func(group *ghttp.RouterGroup) {
		group.ALL("/user", new(cTrace))
	})
	s.SetPort(8199)
	s.Run()
}

type InsertReq struct {
	Name string `v:"required#Please input user name."`
}
type InsertRes struct {
	Id int64
}

// Insert is a route handler for inserting user info into database.
func (c *cTrace) Insert(ctx context.Context, req *InsertReq) (res *InsertRes, err error) {
	result, err := g.Model("user").Ctx(ctx).Insert(req)
	if err != nil {
		return nil, err
	}
	id, _ := result.LastInsertId()
	res = &InsertRes{
		Id: id,
	}
	return
}

type QueryReq struct {
	Id int `v:"min:1#User id is required for querying"`
}
type QueryRes struct {
	User gdb.Record
}

// Query is a route handler for querying user info. It firstly retrieves the info from redis,
// if there's nothing in the redis, it then does db select.
func (c *cTrace) Query(ctx context.Context, req *QueryReq) (res *QueryRes, err error) {
	one, err := g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: 5 * time.Second,
		Name:     c.userCacheKey(req.Id),
		Force:    false,
	}).WherePri(req.Id).One()
	if err != nil {
		return nil, err
	}
	res = &QueryRes{
		User: one,
	}
	return
}

type DeleteReq struct {
	Id int `v:"min:1#User id is required for deleting."`
}
type DeleteRes struct{}

// Delete is a route handler for deleting specified user info.
func (c *cTrace) Delete(ctx context.Context, req *DeleteReq) (res *DeleteRes, err error) {
	_, err = g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: -1,
		Name:     c.userCacheKey(req.Id),
		Force:    false,
	}).WherePri(req.Id).Delete()
	if err != nil {
		return nil, err
	}
	return
}

func (c *cTrace) userCacheKey(id int) string {
	return fmt.Sprintf(`userInfo:%d`, id)
}
```

Brief explanation of the server code:

1. First, the server initializes `OTLP HTTP` tracing via `otlphttp.Init` and defers `shutdown(ctx)`. Notice the blank driver imports `_ "github.com/gogf/gf/contrib/drivers/mysql/v2"` and `_ "github.com/gogf/gf/contrib/nosql/redis/v2"`—both are required at runtime so `g.DB()` and `g.Redis()` can resolve their drivers.
2. This example exercises both database queries and ORM query caching so that `ORM` and `Redis` spans appear side by side in the same trace.
3. On startup, the ORM cache adapter is wired to `Redis` (see [Caching - Interface](https://goframe.org/en/docs/core/gcache-interface)):

```go
g.DB().GetCache().SetAdapter(gcache.NewAdapterRedis(g.Redis()))
```

4. Always pass the request context into `ORM` chains via `Ctx(ctx)` so `gdb` detects the active span context and records SQL child spans.
5. `Query` caches results into `Redis` via `Cache(...)`, and `Delete` evicts the cache entry with `Duration: -1` (see [ORM Model - Query Cache](https://goframe.org/en/docs/core/gdb-chaining-query-cache)).

## Viewing Results

**Start the server:**

![](https://goframe.org/markdown/da456bb3ba924d8310f8f2a730f6c883.png)

**Start the client:**

![](https://goframe.org/markdown/1cdc85405e6cdb92d653df295edf4672.png)

Inspecting the trace in `Jaeger`:

![](https://goframe.org/markdown/85c062f73b9254973232ec56fa76e1db.png)

This request produced `14` spans in total (`4` on the client, `10` on the server), with `3` errors highlighted. Click the trace to diagnose:

![](https://goframe.org/markdown/14a27e50c9d458f751a4aca17cb6ecb4.png)

Every `Redis` operation reported an error. Click one of the `Redis` spans for details:

![](https://goframe.org/markdown/2c59e1b7feaa7094ae74bdcc987bd6a6.png)

The error reveals that the local `Redis Server` was not running, causing cache lookups to fail and fall back directly to MySQL. Start the local `Redis Server` and re-run:

![](https://goframe.org/markdown/f43bf06efa5da79a21146d9f6d93ceab.png)

Run the client again and inspect `Jaeger`:

![](https://goframe.org/markdown/4a9fdf41e5e608907176a5d3e4bfd1ff.png)

![](https://goframe.org/markdown/405329a1897f8cc0c9cc28aba01505d9.png)

All spans now succeed with zero errors.

Because `HTTP Client/Server` and `Logging` tracing were covered in previous chapters, below we focus on the `ORM` and `Redis` span fields verified against `GoFrame v2.10.6`.

### ORM Tracing Information

#### Attributes/Tags

Open an `ORM` span to inspect its `Attributes/Tags`:

![](https://goframe.org/markdown/dd036ffacb33f3750edce3484387fe30.png)

:::note
In `GoFrame v2.10.6`, database spans emitted by `gdb` use `span.kind=client` (`trace.SpanKindClient`) following OpenTelemetry database semantic conventions (the older screenshot above shows `internal` from an earlier release).
:::

In addition to common host labels from `gtrace.CommonLabels()` (`hostname`, `host.name`, `ip.intranet`), `ORM` spans record the following database attributes:

| Attribute/Tag | Description |
| --- | --- |
| `db.type` | Database type, such as `mysql`, `mssql`, or `pgsql` |
| `db.statement` | Executed `SQL` statement (migrated from the legacy `db.execution.sql` event to a standard Span Attribute; formatted from prepared parameters for readability) |
| `db.host` | Database host address (recorded when non-empty) |
| `db.port` | Database port (recorded when non-empty) |
| `db.name` | Database schema/name (recorded when non-empty) |
| `db.user` | Database username (recorded when non-empty) |
| `db.link` | Masked database DSN with the password hidden (recorded when non-empty) |
| `db.group` | Database configuration group name (recorded when non-empty) |

#### Events/Logs

![](https://goframe.org/markdown/598498f523ea992f53d3cb58fd51eb64.png)

`ORM` spans emit an event named `db.execution` with the following event attributes in `GoFrame v2.10.6` (note that `db.execution.sql` moved to the `db.statement` Span Attribute above):

| Event Attribute | Description |
| --- | --- |
| `db.execution.cost` | Execution duration of the `SQL` statement in milliseconds (`ms`) |
| `db.execution.rows` | Number of rows affected (`RowsAffected`) |
| `db.execution.txid` | Transaction ID (recorded only when executed inside a transaction) |
| `db.execution.type` | SQL operation type, such as `DB.ExecContext`, `DB.QueryContext`, or `DB.PrepareContext` |

### Redis Tracing Information

#### Attributes/Tags

![](https://goframe.org/markdown/b6acd314e55ef431966734940ea867fe.png)

`Redis` spans use `span.kind=client` (`trace.SpanKindClient`). Alongside common host labels (`hostname`, `host.name`, `ip.intranet`), `GoFrame v2.10.6` records these Redis-specific attributes:

| Attribute/Tag | Description |
| --- | --- |
| `redis.address` | `Redis` connection address including host and port, e.g., `127.0.0.1:6379` (replaces legacy `redis.host` and `redis.port`) |
| `redis.db` | Target `Redis` database index (integer) |

#### Events/Logs

![](https://goframe.org/markdown/34139be20f62d27fb0a16fd2edf59031.png)

`Redis` spans emit an event named `redis.execution` with the following attributes:

| Event Attribute | Description |
| --- | --- |
| `redis.execution.command` | Executed `Redis` command name |
| `redis.execution.arguments` | Command arguments serialized as JSON |
| `redis.execution.cost` | Execution duration of the `Redis` command in milliseconds (`ms`) |

:::tip
In high-throughput database or cache workloads, you can suppress internal `ORM` and `Redis` child spans via `--gf.gtrace.tracing.internal=false` or `GF_GTRACE_TRACING_INTERNAL=false`. See [Tracing - OTLP Reporting and Custom Configuration](https://goframe.org/en/docs/obs/tracing-otlp) for details.
:::
