---
title: "ORM Sharding - Table Sharding"
url: "https://goframe.org/en/docs/core/gdb-sharding-table"
markdown_url: "https://goframe.org/en/docs/core/gdb-sharding-table.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM分库分表"
published: "2025-03-17"
updated: "2026-12-18"
description: "GoFrame ORM Table Sharding provides a simple and efficient horizontal table partitioning solution with a built-in hash-modulo DefaultShardingRule, custom ShardingRule support for time-based or business-key routing, and dynamic table routing via the Hook mechanism to handle large single-table datasets."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Table Sharding", "Horizontal Sharding", "Table Partitioning", "Sharding", "ShardingConfig", "ShardingRule", "DefaultShardingRule", "ShardingValue", "Hook Dynamic Sharding", "Time-Based Sharding", "Large Table Optimization"]
---

# ORM Sharding - Table Sharding

## Basic Introduction

`ORM` Table Sharding is a data partitioning solution provided by `GoFrame ORM` that allows developers to distribute data from a logical table across multiple physical tables. Table sharding is an effective approach to addressing large single-table data volumes, significantly improving query performance and simplifying table maintenance.

## Advantages of Table Sharding

1. **Improved Query Performance**: Reduces single-table data volume, lowers `B+`-tree index depth, and improves query and index efficiency.
2. **Optimized Write Performance**: Spreads write hotspots across tables, reduces lock contention, and increases concurrent write throughput.
3. **Simplified Maintenance and Archival**: Makes per-shard backup, recovery, cleanup, and cold/hot archival easier (such as dropping expired monthly log tables directly).
4. **Overcomes Single-Table Growth Limits**: Avoids performance degradation and rising operational overhead as a single table grows too large.
5. **Reduced Maintenance and Lock Blast Radius**: `DDL` changes or maintenance operations on one sharded table do not block reads and writes on other shard tables.

## Application Scenarios

1. **Large-Scale User Systems**: Hash sharding by user `ID` to handle massive user datasets.
2. **Order Systems**: Sharding by order `ID` or creation time for high-concurrency order writes and historical lookups.
3. **Logging Systems**: Sharding by month or date for high-throughput log ingestion and periodic cleanup.
4. **IoT Data**: Sharding by device `ID` or timestamp for high-frequency sensor telemetry.
5. **Social Media**: Sharding by user `ID` to store large volumes of user-generated posts, messages, and interactions.

## Basic Usage

`GoFrame ORM` provides simple and easy-to-use table sharding `API`s through the `Sharding` and `ShardingValue` methods.

### Sharding Configuration

```go
// Create table sharding configuration
shardingConfig := gdb.ShardingConfig{
    Table: gdb.ShardingTableConfig{
        Enable: true,    // Enable table sharding
        Prefix: "user_", // Table prefix
        Rule: &gdb.DefaultShardingRule{
            TableCount: 4, // Number of sharded tables
        },
    },
}

// Use sharding configuration and sharding value
model := db.Model("user").
    Sharding(shardingConfig).
    ShardingValue(10001) // Sharding value used to calculate the target physical table (typically primary key ID or business key)
```

### Default Sharding Rule

`GoFrame ORM` includes a built-in default sharding rule `DefaultShardingRule`, which determines the target table name based on the hash modulo of the sharding value:

```go
// Default sharding rule implementation
func (r *DefaultShardingRule) TableName(ctx context.Context, config ShardingTableConfig, value any) (string, error) {
    if r.TableCount == 0 {
        return "", gerror.NewCode(
            gcode.CodeInvalidParameter, "table count should not be 0 using DefaultShardingRule when table sharding enabled",
        )
    }
    hashValue, err := getHashValue(value)
    if err != nil {
        return "", err
    }
    tableIndex := hashValue % uint64(r.TableCount)
    return fmt.Sprintf("%s%d", config.Prefix, tableIndex), nil
}
```

## Complete Example

First, using `MySQL` as an example, pre-create multiple physical tables with identical schema structures:

```sql
CREATE TABLE `user_0` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `user_1` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `user_2` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `user_3` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### Basic `CRUD` Operations

The following example demonstrates basic `CRUD` operations with table sharding enabled:

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
)

// User structure
type User struct {
    Id   int    `json:"id"`
    Name string `json:"name"`
}

func main() {
    // Create table sharding configuration
    shardingConfig := gdb.ShardingConfig{
        Table: gdb.ShardingTableConfig{
            Enable: true,    // Enable table sharding
            Prefix: "user_", // Table prefix
            Rule: &gdb.DefaultShardingRule{
                TableCount: 4, // Number of sharded tables
            },
        },
    }

    // Prepare test data
    user := User{
        Id:   1,
        Name: "John",
    }

    // Create sharded model
    db := g.DB()
    db.SetDebug(true)
    model := db.Model("user").
        Sharding(shardingConfig).
        ShardingValue(user.Id) // Use user ID as sharding value

    // Insert data
    _, err := model.Data(user).Insert()
    if err != nil {
        panic(err)
    }
    // INSERT INTO `user_1`(`id`,`name`) VALUES(1,'John')

    // Query data
    var result User
    err = model.Where("id", user.Id).Scan(&result)
    if err != nil {
        panic(err)
    }
    // SELECT * FROM `user_1` WHERE `id`=1 LIMIT 1
    g.DumpJson(result)

    // Update data
    _, err = model.Data(g.Map{"name": "John Doe"}).
        Where("id", user.Id).
        Update()
    if err != nil {
        panic(err)
    }
    // UPDATE `user_1` SET `name`='John Doe' WHERE `id`=1

    // Delete data
    _, err = model.Where("id", user.Id).Delete()
    if err != nil {
        panic(err)
    }
    // DELETE FROM `user_1` WHERE `id`=1
}
```

### Custom Sharding Rules

You can create custom table sharding rules by implementing the `ShardingRule` interface:

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "context"
    "fmt"
    "time"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gtime"
)

// TimeShardingRule implements time-based table sharding
type TimeShardingRule struct{}

// TableName implements monthly table sharding rule
func (r *TimeShardingRule) TableName(ctx context.Context, config gdb.ShardingTableConfig, value any) (string, error) {
    // Convert sharding value to time.Time
    t, ok := value.(time.Time)
    if !ok {
        return "", fmt.Errorf("sharding value must be time.Time for TimeShardingRule")
    }

    // Generate table name by year and month, e.g., log_202501
    return fmt.Sprintf("%s%04d%02d", config.Prefix, t.Year(), t.Month()), nil
}

// SchemaName implements the schema sharding interface method
func (r *TimeShardingRule) SchemaName(ctx context.Context, config gdb.ShardingSchemaConfig, value any) (string, error) {
    // Schema sharding is not used here; return empty string
    return "", nil
}

func main() {
    // Create time-based table sharding configuration
    shardingConfig := gdb.ShardingConfig{
        Table: gdb.ShardingTableConfig{
            Enable: true,                // Enable table sharding
            Prefix: "log_",              // Table prefix
            Rule:   &TimeShardingRule{}, // Custom sharding rule
        },
    }

    // Current time as sharding value
    now := gtime.Now().Time

    // Create sharded model
    db := g.DB()
    db.SetDebug(true)
    model := db.Model("log").
        Sharding(shardingConfig).
        ShardingValue(now) // Use time as sharding value

    // Insert log data
    _, err := model.Data(g.Map{
        "content": "System startup",
        "level":   "info",
        "time":    now,
    }).Insert()
    if err != nil {
        panic(err)
    }
    // INSERT INTO `log_202503`(`content`,`level`,`time`) VALUES('System startup','info','2025-03-13 12:02:54')
}
```

## Important Considerations

1. **Sharding Value Must Be Provided**: When table sharding is enabled, a sharding value must be provided via `ShardingValue`, otherwise an invalid parameter error is returned.
2. **Sharding Rule Must Be Set**: When table sharding is enabled, `Rule` must be set, otherwise an invalid parameter error is returned.
3. **Cross-Shard Query Limitations**: By default, each query routes to a single sharded table; cross-shard aggregations must be queried and merged at the application layer.
4. **Transaction Limitations**: Table sharding transactions operate within the same database; cross-database sharding transactions require distributed transactions.
5. **Table Structure Consistency**: All sharded tables should maintain identical columns and indexes.

## Advanced Usage

### Using `Hook` for Dynamic Table Sharding

`GoFrame ORM` provides a powerful `Hook` mechanism for flexible dynamic table routing. Note that `gdb.Model` does not have a `GetWhere()` method:

- In the `Select` hook, pass routing keys via `ctx` or inspect `in.Sql` and `in.Args` to set `in.Table`;
- In the `Insert` hook, inspect `in.Data` (`gdb.List`) directly to determine `in.Table`;
- In the `Update` and `Delete` hooks, use `ctx` or inspect `in.Condition` and `in.Args` to set `in.Table`.

```go
package main

import (
    "context"
    "database/sql"
    "fmt"
    "time"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gtime"
)

type monthCtxKey struct{}

// determineTableSuffixFromCtx extracts the year-month suffix from context (defaults to current year-month)
func determineTableSuffixFromCtx(ctx context.Context) string {
    if month, ok := ctx.Value(monthCtxKey{}).(string); ok && month != "" {
        return month
    }
    return time.Now().Format("200601")
}

// determineTableSuffixFromData extracts the year-month suffix from the "time" field in insert data
func determineTableSuffixFromData(data gdb.List) string {
    if len(data) > 0 {
        if t := gtime.New(data[0]["time"]); t != nil {
            return t.Format("Ym")
        }
    }
    return time.Now().Format("200601")
}

func main() {
    db := g.DB()
    model := db.Model("log").Hook(gdb.HookHandler{
        Select: func(ctx context.Context, in *gdb.HookSelectInput) (result gdb.Result, err error) {
            // Determine target table name from context (or parse in.Sql / in.Args)
            in.Table = fmt.Sprintf("log_%s", determineTableSuffixFromCtx(ctx))
            return in.Next(ctx)
        },
        Insert: func(ctx context.Context, in *gdb.HookInsertInput) (result sql.Result, err error) {
            // Determine target table name from insert data
            in.Table = fmt.Sprintf("log_%s", determineTableSuffixFromData(in.Data))
            return in.Next(ctx)
        },
        Update: func(ctx context.Context, in *gdb.HookUpdateInput) (result sql.Result, err error) {
            // Determine target table name from context (or parse in.Condition / in.Args)
            in.Table = fmt.Sprintf("log_%s", determineTableSuffixFromCtx(ctx))
            return in.Next(ctx)
        },
        Delete: func(ctx context.Context, in *gdb.HookDeleteInput) (result sql.Result, err error) {
            // Determine target table name from context (or parse in.Condition / in.Args)
            in.Table = fmt.Sprintf("log_%s", determineTableSuffixFromCtx(ctx))
            return in.Next(ctx)
        },
    })

    ctx := context.WithValue(context.Background(), monthCtxKey{}, "202503")
    _, _ = model.Ctx(ctx).Where("level", "info").All()
}
```

For more information about the `Hook` feature, please refer to: [ORM Chain Operations-Hook Feature](https://goframe.org/en/docs/core/gdb-chaining-hook)

## Conclusion

The table sharding feature of `GoFrame ORM` provides a simple yet powerful horizontal partitioning solution suited for handling large single-table datasets. Properly designed sharding strategies can significantly improve query and write performance. Whether using the built-in `DefaultShardingRule` or custom logic via `ShardingRule` and `Hook`, `GoFrame` offers flexible `API` support.

In practice, choose appropriate sharding keys and partitioning strategies based on your query patterns, and plan ahead for cross-shard queries and transaction requirements.
