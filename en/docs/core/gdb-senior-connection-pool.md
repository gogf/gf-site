---
title: "ORM Senior - Connection Pool"
url: "https://goframe.org/en/docs/core/gdb-senior-connection-pool"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-connection-pool.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to inspecting ORM database connection pool statistics in GoFrame via DB.Stats, covering the DB.Stats and StatsItem interface definitions (Node and Stats methods), key sql.DBStats monitoring metrics, ConfigNode connection pool fields (including MaxIdleConnTime added in v2.10), and a complete example of collecting and dumping pool statistics."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Connection Pool", "Connection Pool Stats", "DB.Stats", "StatsItem", "sql.DBStats", "ConfigNode", "MaxIdleConnTime", "MaxConnLifeTime", "MaxIdleConnCount", "MaxOpenConnCount", "SetMaxIdleConnTime", "Database Monitoring"]
---

# ORM Senior - Connection Pool

## Method & Interface Definition

You can retrieve the node configuration and live connection pool statistics for all **established** database nodes under an `ORM` instance via `DB.Stats`. The method and interface are defined as follows:

```go
// Stats returns statistics about the database connection pool.
// It includes information like the number of active and idle connections.
Stats(ctx context.Context) []StatsItem

// StatsItem defines the stats information for a configuration node.
type StatsItem interface {
    // Node returns the configuration node info.
    Node() ConfigNode

    // Stats returns the connection stat for current node.
    Stats() sql.DBStats
}
```

Specifically:
- `item.Node()` returns the `gdb.ConfigNode` associated with the pool (including host, role, timeouts, and pool settings such as `MaxIdleConnCount`, `MaxOpenConnCount`, `MaxConnLifeTime`, and `MaxIdleConnTime`).
- `item.Stats()` returns the standard library `database/sql` `sql.DBStats` struct, whose key monitoring metrics are:

| Field | Type | Description |
| --- | --- | --- |
| `MaxOpenConnections` | `int` | Maximum number of open connections allowed in the pool (`0` means unlimited). |
| `OpenConnections` | `int` | Total number of currently established connections (`InUse + Idle`). |
| `InUse` | `int` | Number of connections currently in use. |
| `Idle` | `int` | Number of idle connections in the pool. |
| `WaitCount` | `int64` | Total number of connections waited for when the pool reached its open limit. |
| `WaitDuration` | `time.Duration` | Total cumulative time blocked waiting for a new connection. |
| `MaxIdleClosed` | `int64` | Total number of connections closed due to exceeding `MaxIdleConnCount`. |
| `MaxIdleTimeClosed` | `int64` | Total number of connections closed due to exceeding `MaxIdleConnTime` (`SetConnMaxIdleTime`). |
| `MaxLifetimeClosed` | `int64` | Total number of connections closed due to exceeding `MaxConnLifeTime` (`SetConnMaxLifetime`). |

:::note
Underlying connection pools in `gdb` are **lazily initialized** when a node first executes a query or when `PingMaster()` / `PingSlave()` is called. Calling `db.Stats(ctx)` before any connection has been established returns an empty slice.
:::

:::tip
Connection pool limits can be configured via configuration files (`maxIdle`, `maxOpen`, `maxLifeTime`, `maxIdleTime`) or programmatically before connection creation via `SetMaxIdleConnCount`, `SetMaxOpenConnCount`, `SetMaxConnLifeTime`, and `SetMaxIdleConnTime` on `gdb.DB`. See [ORM - Configuration File](https://goframe.org/en/docs/core/gdb-config-file) for details.
:::

## Usage Example

The following example initializes a database connection, dumps full node and pool details via `db.Stats(ctx)`, and demonstrates iterating over `StatsItem` programmatically for metrics collection:

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var ctx = gctx.New()
    db, err := gdb.New(gdb.ConfigNode{
        Link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test",
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    err = db.PingMaster()
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    stats := db.Stats(ctx)
    g.Dump(stats)

    // You can also iterate over StatsItem for monitoring systems such as Prometheus
    for _, item := range stats {
        node := item.Node()
        pool := item.Stats()
        fmt.Printf(
            "node=%s:%s/%s open=%d inUse=%d idle=%d waitCount=%d\n",
            node.Host, node.Port, node.Name,
            pool.OpenConnections, pool.InUse, pool.Idle, pool.WaitCount,
        )
    }
}
```

After execution, `g.Dump(stats)` produces the following terminal output showing each established database node configuration and its corresponding connection pool statistics:

```text
[
    {
        node:  {
            Host:                 "127.0.0.1",
            Port:                 "3306",
            User:                 "root",
            Pass:                 "12345678",
            Name:                 "test",
            Type:                 "mysql",
            Link:                 "mysql:root:12345678@tcp(127.0.0.1:3306)/test",
            Extra:                "",
            Role:                 "",
            Debug:                false,
            Prefix:               "",
            DryRun:               false,
            Weight:               0,
            Charset:              "utf8",
            Protocol:             "tcp",
            Timezone:             "",
            Namespace:            "",
            MaxIdleConnCount:     0,
            MaxOpenConnCount:     0,
            MaxConnLifeTime:      0,
            MaxIdleConnTime:      0,
            QueryTimeout:         0,
            ExecTimeout:          0,
            TranTimeout:          0,
            PrepareTimeout:       0,
            CreatedAt:            "",
            UpdatedAt:            "",
            DeletedAt:            "",
            TimeMaintainDisabled: false,
        },
        stats: {
            MaxOpenConnections: 0,
            OpenConnections:    1,
            InUse:              0,
            Idle:               1,
            WaitCount:          0,
            WaitDuration:       0,
            MaxIdleClosed:      0,
            MaxIdleTimeClosed:  0,
            MaxLifetimeClosed:  0,
        },
    },
]
```
