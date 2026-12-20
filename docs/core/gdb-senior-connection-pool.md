---
title: "ORM高级特性-连接池状态"
url: "https://goframe.org/docs/core/gdb-senior-connection-pool"
markdown_url: "https://goframe.org/docs/core/gdb-senior-connection-pool.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在GoFrame框架中使用DB.Stats方法获取ORM数据库连接池状态，涵盖DB.Stats与StatsItem接口（Node与Stats方法）定义、sql.DBStats核心监控指标说明、ConfigNode连接池配置字段（含v2.10新增的MaxIdleConnTime）以及完整的连接池状态采集与输出示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "连接池", "连接池状态", "DB.Stats", "StatsItem", "sql.DBStats", "ConfigNode", "MaxIdleConnTime", "MaxConnLifeTime", "MaxIdleConnCount", "MaxOpenConnCount", "SetMaxIdleConnTime", "数据库监控"]
---

# ORM高级特性-连接池状态

## 方法与接口定义

我们可以通过 `DB.Stats` 方法获取当前 `ORM` 对象下所有**已建立连接池**的数据库节点的配置信息与实时连接池状态统计。相关方法与接口定义如下：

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

其中：
- `item.Node()` 返回该连接池对应的节点配置 `gdb.ConfigNode`（包含连接地址、角色、超时设置，以及 `MaxIdleConnCount`、`MaxOpenConnCount`、`MaxConnLifeTime` 与 `MaxIdleConnTime` 等连接池参数）。
- `item.Stats()` 返回标准库 `database/sql` 的 `sql.DBStats` 结构，常见监控指标如下：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `MaxOpenConnections` | `int` | 连接池允许打开的最大连接数（`0` 表示无限制）。 |
| `OpenConnections` | `int` | 当前已建立的连接总数（`InUse + Idle`）。 |
| `InUse` | `int` | 当前正在被使用的活跃连接数。 |
| `Idle` | `int` | 当前处于空闲状态的连接数。 |
| `WaitCount` | `int64` | 因达到最大连接数而等待获取连接的总次数。 |
| `WaitDuration` | `time.Duration` | 等待获取连接累计消耗的总时长。 |
| `MaxIdleClosed` | `int64` | 因超过最大空闲连接数（`MaxIdleConnCount`）而被关闭的连接总数。 |
| `MaxIdleTimeClosed` | `int64` | 因空闲时长超过 `MaxIdleConnTime`（对应 `SetConnMaxIdleTime`）而被关闭的连接总数。 |
| `MaxLifetimeClosed` | `int64` | 因存活时长超过 `MaxConnLifeTime`（对应 `SetConnMaxLifetime`）而被关闭的连接总数。 |

:::note
`gdb` 的底层连接池采用**懒加载**机制，仅在节点首次执行数据库操作或调用 `PingMaster()` / `PingSlave()` 后才会建立并缓存到内部连接映射中。因此若尚未发生任何连接操作，直接调用 `db.Stats(ctx)` 将返回空切片。
:::

:::tip
连接池参数既可在配置文件中设置（`maxIdle`、`maxOpen`、`maxLifeTime`、`maxIdleTime`），也可以在初始化连接前通过 `DB` 接口的 `SetMaxIdleConnCount`、`SetMaxOpenConnCount`、`SetMaxConnLifeTime` 与 `SetMaxIdleConnTime` 方法动态配置，详见 [ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file)。
:::

## 使用示例

下面示例演示如何初始化数据库连接、调用 `db.Stats(ctx)` 打印完整节点与连接池信息，以及通过 `StatsItem` 接口读取各项连接池监控指标：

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

    // 也可通过 StatsItem 接口遍历读取各节点与连接池指标（适合接入 Prometheus 等监控系统）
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

执行后，`g.Dump(stats)` 终端输出如下，可以看到每个已建立连接的数据库节点配置及其对应的连接池状态信息：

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
