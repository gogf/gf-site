---
title: "链路跟踪-HTTP示例-数据操作"
url: "https://goframe.org/docs/obs/tracing-http-example-with-database"
markdown_url: "https://goframe.org/docs/obs/tracing-http-example-with-database.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "服务可观测性"
category: "服务可观测性 / 服务链路跟踪 / 链路跟踪-HTTP示例"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在 GoFrame v2.10.6 中实现 HTTP、MySQL ORM、Redis 缓存与 Logging 的全链路分布式跟踪。提供包含 MySQL/Redis 驱动匿名导入与 defer shutdown(ctx) 的完整可运行客户端与服务端示例，演示通过 Jaeger 快速排查 Redis 连接异常，并对照 v2.10.6 源码准确列出 ORM（db.statement、db.host、db.execution.rows 等）与 Redis（redis.address、redis.db）的最新 Span Attributes 与 Events。"
keywords: ["GoFrame", "GoFrame框架", "链路跟踪", "HTTP示例", "数据库操作", "缓存管理", "ORM", "gdb", "Redis", "gredis", "OTLP", "otlphttp", "db.statement", "redis.address", "Jaeger"]
---

# 链路跟踪-HTTP示例-数据操作

## `HTTP+DB+Redis+Logging`

下面我们通过一个相对完整的综合示例，演示 `HTTP`、`ORM`、`Redis` 与 `Logging` 等常用核心组件的端到端分布式链路跟踪。

完整示例代码地址：[https://github.com/gogf/examples/tree/main/observability/trace/http-with-db](https://github.com/gogf/examples/tree/main/observability/trace/http-with-db)

## 客户端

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

客户端代码简要说明：

1. 首先，客户端通过 `otlphttp.Init` 方法初始化 `OTLP HTTP` 上报（此处对接本地 `Jaeger` 的 `4318` 端口，更多上报方式与生产自定义配置请参考 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)），并调用 `defer shutdown(ctx)` 确保退出前完成数据刷新。
2. 在本示例中，客户端通过 `g.Client()` 在同一条链路下依次向服务端发起了 `3` 次请求：
   1. `/user/insert`：新增一条用户记录，成功后返回用户 ID；
   2. `/user/query`：使用前一个接口返回的用户 ID 查询用户（走 ORM + Redis 缓存）；
   3. `/user/delete`：删除该用户并清除对应的 Redis 缓存。

## 服务端

### 配置文件 `config.yaml`

运行服务端前，请准备好 `MySQL`（含 `user` 表）与 `Redis`，并在服务端同级目录提供 `config.yaml`：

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

### 服务端代码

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

服务端代码简要说明：

1. 首先，服务端同样通过 `otlphttp.Init` 初始化 `OTLP HTTP` 链路追踪上报，并使用 `defer shutdown(ctx)` 优雅刷新队列；同时注意必须匿名导入 MySQL 驱动 `_ "github.com/gogf/gf/contrib/drivers/mysql/v2"` 和 Redis 适配器 `_ "github.com/gogf/gf/contrib/nosql/redis/v2"`，否则运行时调用 `g.DB()` 与 `g.Redis()` 将因缺少驱动而报错。
2. 在本示例中，结合了数据库与查询缓存，以便同时展示 `ORM` 和 `Redis` 的链路跟踪节点。
3. 在程序启动时通过以下方式将当前数据库缓存管理的适配器设置为 `Redis`（关于缓存适配器的详细介绍，请参考 [缓存管理-接口设计](https://goframe.org/docs/core/gcache-interface)）：

```go
g.DB().GetCache().SetAdapter(gcache.NewAdapterRedis(g.Redis()))
```

4. 在 `ORM` 操作中，必须通过 `Ctx(ctx)` 将当前请求的上下文传递给 `gdb` 组件，`ORM` 会自动识别上下文中的链路信息并创建数据库执行子 `Span`。
5. 在查询与删除操作中，通过 `Cache` 方法将查询结果缓存到 `Redis` 并在删除时清理对应缓存（`Duration: -1`），详见 [ORM链式操作-查询缓存](https://goframe.org/docs/core/gdb-chaining-query-cache)。

## 效果查看

**启动服务端：**

![](https://goframe.org/markdown/da456bb3ba924d8310f8f2a730f6c883.png)

**启动客户端：**

![](https://goframe.org/markdown/1cdc85405e6cdb92d653df295edf4672.png)

在 `Jaeger` 上查看链路信息：

![](https://goframe.org/markdown/85c062f73b9254973232ec56fa76e1db.png)

可以看到，这次请求总共产生了 `14` 个 `Span`，其中客户端有 `4` 个 `Span`，服务端有 `10` 个 `Span`。图中提示产生了 `3` 个 `errors`，点击详情排查原因：

![](https://goframe.org/markdown/14a27e50c9d458f751a4aca17cb6ecb4.png)

可以看到所有 `Redis` 操作都报了错，点开其中一个 `Redis` `Span` 查看详情：

![](https://goframe.org/markdown/2c59e1b7feaa7094ae74bdcc987bd6a6.png)

原来是本地 `Redis Server` 未启动导致连接失败，使 `ORM` 缓存失效并降级直接查询数据库。启动本地 `Redis Server` 后重新测试：

![](https://goframe.org/markdown/f43bf06efa5da79a21146d9f6d93ceab.png)

重新运行客户端并在 `Jaeger` 中查看：

![](https://goframe.org/markdown/4a9fdf41e5e608907176a5d3e4bfd1ff.png)

![](https://goframe.org/markdown/405329a1897f8cc0c9cc28aba01505d9.png)

此时所有 `Span` 均已正常无报错。

`HTTP Client/Server` 与 `Logging` 组件在前文已做说明，下面重点对照 `GoFrame v2.10.6` 源码介绍 `ORM` 与 `Redis` 组件记录的链路信息。

### ORM 链路信息

#### Attributes/Tags

点击任意一个 `ORM` 链路 `Span`，查看其 `Attributes/Tags` 信息：

![](https://goframe.org/markdown/dd036ffacb33f3750edce3484387fe30.png)

:::note
在 `GoFrame v2.10.6` 中，`gdb` 创建的数据库 `Span` 类型为 `client`（`trace.SpanKindClient`），与 OpenTelemetry 数据库语义约定保持一致（上方历史截图展示的是早期版本的 `internal`）。
:::

除 `gtrace.CommonLabels()` 写入的通用主机属性（`hostname`、`host.name`、`ip.intranet`）外，`ORM` 组件记录的数据库专属属性如下：

| Attribute/Tag | 说明 |
| --- | --- |
| `db.type` | 数据库连接类型，如 `mysql`、`mssql`、`pgsql` 等 |
| `db.statement` | 执行的具体 `SQL` 语句（原 Event `db.execution.sql` 已迁移为标准 Span Attribute；由于底层使用预处理，此处为格式化拼接后的语句，仅供参考） |
| `db.host` | 数据库主机地址（配置非空时记录） |
| `db.port` | 数据库连接端口（配置非空时记录） |
| `db.name` | 数据库名称（配置非空时记录） |
| `db.user` | 数据库用户名（配置非空时记录） |
| `db.link` | 脱敏后的数据库连接串，密码字段会被自动隐藏（非空时记录） |
| `db.group` | 配置文件中的数据库分组名称（非空时记录） |

#### Events/Logs

![](https://goframe.org/markdown/598498f523ea992f53d3cb58fd51eb64.png)

`ORM` 组件记录的事件名称为 `db.execution`，在 `GoFrame v2.10.6` 中包含以下事件属性（原 `db.execution.sql` 已迁至上方 Span Attribute `db.statement`）：

| Event Attribute | 说明 |
| --- | --- |
| `db.execution.cost` | 当前 `SQL` 语句执行耗时，单位为 `ms` 毫秒 |
| `db.execution.rows` | 本次 `SQL` 执行影响的行数（`RowsAffected`） |
| `db.execution.txid` | 数据库事务 ID（仅在事务内执行 `SQL` 时记录） |
| `db.execution.type` | 执行的 `SQL` 操作类型，常见为 `DB.ExecContext`、`DB.QueryContext`、`DB.PrepareContext` 等 |

### Redis 链路信息

#### Attributes/Tags

![](https://goframe.org/markdown/b6acd314e55ef431966734940ea867fe.png)

`Redis` 组件创建的 `Span` 类型为 `client`（`trace.SpanKindClient`）。除通用主机属性（`hostname`、`host.name`、`ip.intranet`）外，在 `GoFrame v2.10.6` 中记录的 `Redis` 专属属性如下：

| Attribute/Tag | 说明 |
| --- | --- |
| `redis.address` | `Redis` 连接地址（包含主机与端口，例如 `127.0.0.1:6379`；取代旧版拆分的 `redis.host` 与 `redis.port`） |
| `redis.db` | `Redis` 操作的数据库编号（整型） |

#### Events/Logs

![](https://goframe.org/markdown/34139be20f62d27fb0a16fd2edf59031.png)

`Redis` 组件记录的事件名称为 `redis.execution`，包含以下事件属性：

| Event Attribute | 说明 |
| --- | --- |
| `redis.execution.command` | `Redis` 执行的命令名称 |
| `redis.execution.arguments` | `Redis` 命令参数（JSON 序列化字符串） |
| `redis.execution.cost` | `Redis` 命令执行耗时，单位为 `ms` 毫秒 |

:::tip
在高频数据库与缓存场景下，如需减少 `ORM` 与 `Redis` 产生的内部 `Span` 数量，可在启动时通过 `--gf.gtrace.tracing.internal=false` 或环境变量 `GF_GTRACE_TRACING_INTERNAL=false` 关闭内部组件追踪。详见 [链路跟踪-OTLP上报与自定义配置](https://goframe.org/docs/obs/tracing-otlp)。
:::
