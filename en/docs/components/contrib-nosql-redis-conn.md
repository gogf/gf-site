---
title: "Redis - Conn"
url: "https://goframe.org/en/docs/components/contrib-nosql-redis-conn"
markdown_url: "https://goframe.org/en/docs/components/contrib-nosql-redis-conn.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / NoSQL Redis"
published: "2024-11-24"
updated: "2026-12-21"
description: "Detailed guide to advanced features in GoFrame's gredis component, covering dedicated pinned physical connections via Conn and MustConn (supporting MULTI/EXEC, SELECT, and WATCH in single-instance and Sentinel modes since v2.10.3+, plus Cluster mode fallback caveats), full Conn and ConnCommand interfaces, Pub/Sub usage, and raw go-redis UniversalClient access via Client() for Pipeline and PoolStats()."
keywords: ["GoFrame", "GoFrame framework", "gredis", "Redis", "Conn object", "MustConn", "pinned connection", "transaction", "MULTI", "EXEC", "SELECT", "WATCH", "PubSub", "raw client", "Client", "UniversalClient", "Pipeline", "PoolStats"]
---

# Redis - Conn

## `Conn` Object

When you need long-lived connection operations (such as Publish/Subscribe) or need multiple consecutive commands to run on the **same underlying physical connection** (such as connection-stateful commands like `SELECT`, `MULTI`/`EXEC` transactions, or `WATCH`), acquire a `Conn` object from the pool using `Conn` or `MustConn`. Always call `defer conn.Close(ctx)` when finished so subscriptions are closed and the connection is returned to the pool.

Starting from **`v2.10.3+`**, in **single-instance mode** and **Sentinel failover mode** (where the underlying `go-redis` client is `*redis.Client`), `r.Conn(ctx)` pins a **dedicated underlying physical connection** via `client.Conn()` (`StickyConnPool`). All commands executed via `conn.Do(ctx, ...)` on that `Conn` are guaranteed to run on the same physical connection without jumping across connections or polluting the shared pool.

:::warning
1. **Cluster mode caveat**: In `Redis Cluster` mode (underlying `*redis.ClusterClient`), `go-redis` does not support pinning a single dedicated connection. `Conn` does not hold a pinned connection in Cluster mode, and `conn.Do` falls back to the shared cluster pool. **Do NOT rely on `Conn` for single-connection stateful commands like `MULTI`/`EXEC` or `SELECT` in Cluster mode.**
2. **Timeouts and cleanup**: `Conn` checks out a physical connection from the pool and is subject to server idle timeout settings (`timeout`). Always release it promptly via `defer conn.Close(ctx)` to prevent pool exhaustion.
:::

### Interface Definitions and Accessors

`gredis.Redis` provides the following methods to acquire a `Conn`:

```go
// Conn retrieves a connection object from the pool; call conn.Close(ctx) manually when done.
func (r *Redis) Conn(ctx context.Context) (Conn, error)

// MustConn behaves like Conn, but panics if an internal error occurs.
func (r *Redis) MustConn(ctx context.Context) Conn
```

Complete `Conn` and `ConnCommand` interface definitions (from `database/gredis/gredis_adapter.go`):

```go
type Conn interface {
    ConnCommand

    // Do sends a command to the server and returns the reply.
    // It uses json.Marshal for struct/slice/map arguments before sending them to Redis.
    Do(ctx context.Context, command string, args ...any) (result *gvar.Var, err error)

    // Close closes any active PubSub and returns the connection back to the pool.
    Close(ctx context.Context) (err error)
}

type ConnCommand interface {
    // Subscribe subscribes the client to the specified channels.
    Subscribe(ctx context.Context, channel string, channels ...string) ([]*Subscription, error)

    // PSubscribe subscribes the client to channels matching the given glob-style patterns.
    PSubscribe(ctx context.Context, pattern string, patterns ...string) ([]*Subscription, error)

    // ReceiveMessage receives a single subscription message from the Redis server
    // (since v2.10.7, PubSub control replies are skipped automatically; returns an error if not subscribed).
    ReceiveMessage(ctx context.Context) (*Message, error)

    // Receive receives a single raw reply as *gvar.Var from the Redis server.
    Receive(ctx context.Context) (result *gvar.Var, err error)
}
```

### Stateful Commands (`MULTI`/`EXEC` Transactions) `v2.10.3+`

In single-instance or Sentinel mode, the dedicated pinned connection backing `Conn` lets you safely execute stateful commands like `MULTI`/`EXEC`, `WATCH`, or `SELECT` without affecting other goroutines sharing the `g.Redis()` pool:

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

    // Acquire a dedicated physical connection and return it to the pool when done
    conn, err := r.Conn(ctx)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    defer conn.Close(ctx)

    // Prepare a probe key to demonstrate the shared pool is unaffected by MULTI
    _, _ = r.Do(ctx, "SET", "tx:probe", "real")
    _, _ = r.Do(ctx, "DEL", "tx:set")

    // Start a transaction on the pinned connection
    if _, err = conn.Do(ctx, "MULTI"); err != nil {
        g.Log().Fatal(ctx, err)
    }

    // Commands issued via the shared client remain unaffected while MULTI is open
    probe, err := r.Do(ctx, "GET", "tx:probe")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("shared client probe:", probe.String())

    // Queue commands and commit the transaction on the same pinned connection
    _, _ = conn.Do(ctx, "SADD", "tx:set", "m1")
    _, _ = conn.Do(ctx, "SADD", "tx:set", "m2")

    res, err := conn.Do(ctx, "EXEC")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("exec results:", res.Strings())
}
```

Terminal output after execution:

```text
shared client probe: real
exec results: [1 1]
```

### Publish/Subscribe

You can implement Publish/Subscribe using `Redis`'s `Conn`. Starting from `v2.10.7`, `conn.ReceiveMessage(ctx)` delegates to `go-redis`'s `PubSub.ReceiveMessage`, automatically skipping `PubSub` control replies (`SUBSCRIBE`/`PSUBSCRIBE`/`UNSUBSCRIBE`/`PUNSUBSCRIBE` confirmations and `Pong` heartbeats) and returning only data messages; if called on an unsubscribed connection, it returns a clear error instead of panicking.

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

After execution, the program blocks and waits for incoming messages.

Open another terminal and publish a message via `redis-cli`:

```bash
$ redis-cli
127.0.0.1:6379> publish channel test
(integer) 1
127.0.0.1:6379>
```

The program terminal immediately prints the received payload:

```text
test
```

## Raw Client `v2.9.4+`

The `Client` method returns the underlying native `Redis` client instance, enabling advanced operations not covered by standard `gredis` interfaces (the 8 operation groups and `Do`).

### Method Signature

```go
func (r *Redis) Client() gredis.RedisRawClient
```

With the official community adapter `github.com/gogf/gf/contrib/nosql/redis/v2`, this returns the underlying `go-redis` client, which can be type-asserted to `goredis.UniversalClient` for direct access to `Pipeline`, `TxPipeline`, `PoolStats()`, and strongly typed `Stream`/`Geo` APIs.

### Usage Example

The example below demonstrates executing a `Pipeline` batch and inspecting runtime connection pool statistics via `PoolStats()`:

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
    // Retrieve the raw client and type-assert to goredis.UniversalClient
    universalClient, ok := r.Client().(goredis.UniversalClient)
    if !ok {
        return errors.New("failed to assert to UniversalClient")
    }

    // Queue commands in a pipeline and keep concrete command handles for reading values
    pipe := universalClient.Pipeline()
    setCmd1 := pipe.Set(ctx, "key1", "value1", 0)
    setCmd2 := pipe.Set(ctx, "key2", "value2", 0)
    getCmd1 := pipe.Get(ctx, "key1")

    // Execute all queued commands
    results, err := pipe.Exec(ctx)
    if err != nil {
        return err
    }

    // Approach 1: Read values directly from saved concrete command handles (recommended)
    fmt.Println("set1:", setCmd1.Val(), "set2:", setCmd2.Val())
    fmt.Println("get1:", getCmd1.Val())

    // Approach 2: Type-assert a goredis.Cmder item from results to its concrete command type
    fmt.Println("get1 via assertion:", results[2].(*goredis.StringCmd).Val())

    // Retrieve runtime connection pool statistics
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

### Use Cases

- **Batch operations**: Use `Pipeline` / `TxPipeline` to reduce network round-trips (RTT) and maximize throughput
- **Connection pool metrics**: Call `universalClient.PoolStats()` to observe total connections, idle connections, hits, misses, and timeouts
- **Unwrapped strongly typed commands**: Use `go-redis` native APIs for `Stream`, `Geo`, `Bitmap`, and `HyperLogLog` (see also [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group#boundaries-and-unwrapped-commands))
- **Other native features**: Access `go-redis` optimistic locking via `Watch`, custom hooks, and other driver-specific capabilities

:::tip
Using the raw client requires familiarity with `github.com/redis/go-redis/v9`. For everyday key-value and standard data structure operations, prefer [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group) or [Redis - Do](https://goframe.org/en/docs/components/contrib-nosql-redis-do-and-serialization) so you automatically benefit from `OpenTelemetry` tracing and convenient `gvar.Var` conversions.
:::
