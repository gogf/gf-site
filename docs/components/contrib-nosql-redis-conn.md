---
title: "Redis-高级特性"
url: "https://goframe.org/docs/components/contrib-nosql-redis-conn"
markdown_url: "https://goframe.org/docs/components/contrib-nosql-redis-conn.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / NoSQL Redis"
published: "2024-10-21"
updated: "2026-12-21"
description: "详细介绍GoFrame框架gredis组件的高级特性，包括Conn与MustConn获取独占底层物理连接（v2.10.3+在单实例与哨兵模式下支持MULTI/EXEC、SELECT、WATCH等连接有状态命令及集群模式回退说明）、完整Conn/ConnCommand接口定义、发布/订阅示例，以及通过Client()获取原生go-redis UniversalClient执行Pipeline批量管道与PoolStats()连接池统计。"
keywords: ["GoFrame", "GoFrame框架", "gredis", "Redis", "Conn对象", "MustConn", "独占连接", "事务", "MULTI", "EXEC", "SELECT", "WATCH", "订阅发布", "PubSub", "原始客户端", "Client", "UniversalClient", "Pipeline", "PoolStats"]
---

# Redis-高级特性

## `Conn` 对象

如果需要执行长连接操作（如订阅/发布），或者需要保证多条连续命令在**同一条底层物理连接**上执行（如 `SELECT`、`MULTI`/`EXEC` 事务、`WATCH` 等连接有状态命令），可以通过 `Conn` 或 `MustConn` 方法从连接池获取一个 `Conn` 连接对象进行操作。使用完毕后，必须显式调用 `defer conn.Close(ctx)` 关闭订阅并将连接归还连接池。

从 **`v2.10.3+`** 开始，在 **单实例模式** 与 **主从哨兵模式** 下（底层 `go-redis` 客户端类型为 `*redis.Client`），`r.Conn(ctx)` 会通过 `client.Conn()`（`StickyConnPool`）**固定独占同一条底层物理连接**，确保通过同一个 `conn.Do(ctx, ...)` 发出的有状态命令始终落在该物理连接上，不会串到其他连接，也不会污染共享连接池。

:::warning
1. **集群模式注意**：在 `Redis Cluster` 集群模式下（底层为 `*redis.ClusterClient`），`go-redis` 不支持固定单条物理连接，此时 `Conn` 内部不会持有独占连接，`conn.Do` 会回退至共享集群连接池。因此**请勿在集群模式下依赖 `Conn` 执行 `MULTI`/`EXEC`、`SELECT` 等依赖单连接状态的命令**。
2. **连接超时与资源释放**：`Conn` 持有连接池中的物理连接，受服务端空闲超时（`timeout`）及连接池配置影响，务必通过 `defer conn.Close(ctx)` 及时释放，避免连接池耗尽。
:::

### 接口定义与获取方法

`gredis.Redis` 提供以下获取连接对象的方法：

```go
// 从连接池获取连接对象，不再使用时需手动调用 conn.Close(ctx) 归还连接
func (r *Redis) Conn(ctx context.Context) (Conn, error)

// 与 Conn 相同，但在发生内部错误时直接 panic
func (r *Redis) MustConn(ctx context.Context) Conn
```

`Conn` 与 `ConnCommand` 接口完整定义（见 `database/gredis/gredis_adapter.go`）：

```go
type Conn interface {
    ConnCommand

    // Do 向服务端发送命令并返回结果，写入时自动对 struct/slice/map 做 JSON 序列化
    Do(ctx context.Context, command string, args ...any) (result *gvar.Var, err error)

    // Close 关闭当前 PubSub 订阅并将独占连接归还至连接池
    Close(ctx context.Context) (err error)
}

type ConnCommand interface {
    // Subscribe 订阅一个或多个指定频道
    Subscribe(ctx context.Context, channel string, channels ...string) ([]*Subscription, error)

    // PSubscribe 按通配符模式订阅频道
    PSubscribe(ctx context.Context, pattern string, patterns ...string) ([]*Subscription, error)

    // ReceiveMessage 接收一条订阅消息（v2.10.7 起自动跳过 PubSub 控制类回复；未订阅时返回错误）
    ReceiveMessage(ctx context.Context) (*Message, error)

    // Receive 接收一条原始订阅回复（封装为 *gvar.Var）
    Receive(ctx context.Context) (result *gvar.Var, err error)
}
```

### 连接有状态命令（`MULTI`/`EXEC` 事务）`v2.10.3+`

在单实例或哨兵模式下，借助 `Conn` 固定独占底层连接的特性，可以安全地执行 `MULTI`/`EXEC`、`WATCH`、`SELECT` 等有状态命令，且不会影响并发使用 `g.Redis()` 共享连接池的其他协程：

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx = gctx.New()
        r   = g.Redis()
    )

    // 获取独占物理连接，使用完毕后必须归还连接池
    conn, err := r.Conn(ctx)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    defer conn.Close(ctx)

    // 准备对照键，用于验证共享连接池不受当前事务影响
    _, _ = r.Do(ctx, "SET", "tx:probe", "real")
    _, _ = r.Do(ctx, "DEL", "tx:set")

    // 在独占连接上开启事务
    if _, err = conn.Do(ctx, "MULTI"); err != nil {
        g.Log().Fatal(ctx, err)
    }

    // 事务开启期间，通过共享客户端发出的命令不受 MULTI 状态影响
    probe, err := r.Do(ctx, "GET", "tx:probe")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("shared client probe:", probe.String())

    // 在同一条独占连接上入队并提交事务命令
    _, _ = conn.Do(ctx, "SADD", "tx:set", "m1")
    _, _ = conn.Do(ctx, "SADD", "tx:set", "m2")

    res, err := conn.Do(ctx, "EXEC")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("exec results:", res.Strings())
}
```

执行后，终端输出：

```text
shared client probe: real
exec results: [1 1]
```

### 订阅/发布

可以通过 `Redis` 的 `Conn` 实现订阅/发布模式。自 `v2.10.7` 起，`conn.ReceiveMessage(ctx)` 底层委托 `go-redis` 的 `PubSub.ReceiveMessage` 实现，会自动忽略 `SUBSCRIBE`/`PSUBSCRIBE`/`UNSUBSCRIBE`/`PUNSUBSCRIBE` 订阅确认与 `Pong` 心跳等 `PubSub` 控制消息，仅返回实际数据消息；若连接尚未订阅就调用 `ReceiveMessage`，将安全返回明确错误而不再触发 `panic`。

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx     = gctx.New()
        channel = "channel"
    )
    conn, err := g.Redis().Conn(ctx)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    defer conn.Close(ctx)

    _, err = conn.Subscribe(ctx, channel)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    for {
        msg, err := conn.ReceiveMessage(ctx)
        if err != nil {
            g.Log().Fatal(ctx, err)
        }
        fmt.Println(msg.Payload)
    }
}
```

执行后，程序将阻塞等待接收消息。

另外打开一个终端通过 `redis-cli` 进入 `Redis Server`，发布一条消息：

```bash
$ redis-cli
127.0.0.1:6379> publish channel test
(integer) 1
127.0.0.1:6379>
```

随后程序终端立即打印出从 `Redis Server` 获取的数据：

```text
test
```

## 原始客户端 `v2.9.4+`

`Client` 方法返回底层的 `Redis` 客户端实例，提供对原生 `Redis` 客户端的直接访问，用于执行标准 `gredis` 接口（8 大分组与 `Do`）未覆盖的高级操作。

### 方法说明

```go
func (r *Redis) Client() gredis.RedisRawClient
```

在使用官方社区适配器 `github.com/gogf/gf/contrib/nosql/redis/v2` 时，该方法返回底层的 `go-redis` 客户端实例，可通过类型断言转换为 `goredis.UniversalClient`，从而直接访问管道（`Pipeline`）、事务管道（`TxPipeline`）、连接池统计（`PoolStats()`）以及 `Stream`/`Geo` 等原生强类型 API。

### 使用示例

以下示例展示如何通过 `Client()` 进行 `Pipeline` 批量管道操作以及读取运行时连接池统计信息 `PoolStats()`：

```go
package main

import (
    "context"
    "errors"
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"
    goredis "github.com/redis/go-redis/v9"

    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func ExampleUsage(ctx context.Context, r *gredis.Redis) error {
    // 获取原始客户端并断言为 goredis.UniversalClient
    universalClient, ok := r.Client().(goredis.UniversalClient)
    if !ok {
        return errors.New("failed to assert to UniversalClient")
    }

    // 使用管道进行批量操作，并保存各命令返回的具象对象用于读取结果
    pipe := universalClient.Pipeline()
    setCmd1 := pipe.Set(ctx, "key1", "value1", 0)
    setCmd2 := pipe.Set(ctx, "key2", "value2", 0)
    getCmd1 := pipe.Get(ctx, "key1")

    // 执行管道中的所有命令
    results, err := pipe.Exec(ctx)
    if err != nil {
        return err
    }

    // 方式一：通过保存的具象命令对象直接读取结果（推荐）
    fmt.Println("set1:", setCmd1.Val(), "set2:", setCmd2.Val())
    fmt.Println("get1:", getCmd1.Val())

    // 方式二：也可对 results 中的 goredis.Cmder 进行具体类型断言
    fmt.Println("get1 via assertion:", results[2].(*goredis.StringCmd).Val())

    // 获取底层连接池运行时统计指标
    stats := universalClient.PoolStats()
    fmt.Printf("pool stats: total=%d idle=%d hits=%d misses=%d\n",
        stats.TotalConns, stats.IdleConns, stats.Hits, stats.Misses)

    return nil
}

func main() {
    ctx := gctx.New()
    if err := ExampleUsage(ctx, g.Redis()); err != nil {
        g.Log().Fatal(ctx, err)
    }
}
```

### 适用场景

- **批量操作**：使用 `Pipeline` / `TxPipeline` 减少网络往返（RTT），大幅提升批量读写性能
- **连接池监控**：调用 `universalClient.PoolStats()` 获取连接池命中数、空闲连接数、总连接数、超时数等运行指标
- **未封装强类型命令**：直接调用 `go-redis` 提供的 `Stream`、`Geo`、`Bitmap`、`HyperLogLog` 等原生强类型 API（亦可参考 [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group#未封装命令边界说明)）
- **其他高级特性**：使用 `go-redis` 的 `Watch` 乐观锁事务、自定义 `Hook` 等原生能力

:::tip
使用原始客户端需要了解 `github.com/redis/go-redis/v9` 的相关 API。常规键值与常见数据结构操作建议优先使用 `gredis` 提供的 [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group) 或 [Redis-命令交互](https://goframe.org/docs/components/contrib-nosql-redis-do-and-serialization)，以自动享受 `OpenTelemetry` 链路追踪和 `gvar.Var` 便捷类型转换。
:::
