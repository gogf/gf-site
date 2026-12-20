---
title: "ORM分库分表-分表特性"
url: "https://goframe.org/docs/core/gdb-sharding-table"
markdown_url: "https://goframe.org/docs/core/gdb-sharding-table.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM分库分表"
published: "2025-03-17"
updated: "2026-12-18"
description: "GoFrame ORM 分表特性（Table Sharding）提供了简单高效的水平表分片能力，内置基于哈希取模的 DefaultShardingRule，支持通过 ShardingRule 接口实现按时间或业务维度自定义分表，并支持结合 Hook 机制实现动态分表路由，轻松应对单表大数据量场景。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "分表", "水平分表", "表分片", "分库分表", "Sharding", "Table Sharding", "ShardingConfig", "ShardingRule", "DefaultShardingRule", "ShardingValue", "Hook动态分表", "按时间分表"]
---

# ORM分库分表-分表特性

## 基本介绍

`ORM` 分表（`Table Sharding`）是 `GoFrame ORM` 提供的一种数据分片解决方案，允许开发者将一个逻辑表的数据分散存储到多个物理表中。分表是解决单表数据量过大问题的有效手段，通过将数据分散到不同的表中，可以显著提高查询性能并简化数据维护。

## 分表的优点

1. **提高查询性能**：通过减少单表数据量，降低 `B+` 树索引深度，提高查询与索引命中效率。
2. **优化写入性能**：分散写入热点，减少单表行锁与表级锁竞争，提高并发写入能力。
3. **简化维护与归档**：便于按分片表进行数据备份、恢复、清理和冷热归档（例如按月直接 `DROP` 过期日志表）。
4. **突破单表数据量限制**：规避单表数据行数过多带来的性能退化与维护成本上升。
5. **降低运维与锁影响范围**：单张分表的 `DDL` 变更或清理维护操作不会阻塞其他分片表的正常读写。

## 应用场景

1. **大规模用户系统**：按用户 `ID` 哈希分表，应对海量用户数据。
2. **订单系统**：按订单 `ID` 或下单时间分表，处理高并发订单写入与历史查询。
3. **日志系统**：按月份或日期分表，便于海量日志的写入与定期清理。
4. **物联网数据**：按设备 `ID` 或时间分表，处理高频传感器采集数据。
5. **社交媒体**：按用户 `ID` 分表，承载用户产生的大量动态、消息与互动记录。

## 基本使用

`GoFrame ORM` 提供了简单易用的分表 `API`，通过 `Sharding` 和 `ShardingValue` 方法即可实现分表功能。

### 分表配置

```go
// 创建分表配置
shardingConfig := gdb.ShardingConfig{
    Table: gdb.ShardingTableConfig{
        Enable: true,    // 启用分表
        Prefix: "user_", // 分表前缀
        Rule: &gdb.DefaultShardingRule{
            TableCount: 4, // 分表数量
        },
    },
}

// 使用分表配置和分片值
model := db.Model("user").
    Sharding(shardingConfig).
    ShardingValue(10001) // 分片值，用于计算数据路由到哪个物理表，通常是主键 ID 或业务分片键
```

### 默认分表规则

`GoFrame ORM` 提供了默认的分表规则 `DefaultShardingRule`，它基于分片值的哈希取模来确定目标表名：

```go
// 默认分表规则实现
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

## 完整示例

首先，以 `MySQL` 数据库为例，我们需要创建相应的数据库表结构。对于分表示例，需要预先创建多个具有相同结构的物理表：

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

### 基本 `CRUD` 操作

以下示例展示了如何在分表环境下进行基本的 `CRUD` 操作：

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
)

// User 用户结构体
type User struct {
    Id   int    `json:"id"`
    Name string `json:"name"`
}

func main() {
    // 创建分表配置
    shardingConfig := gdb.ShardingConfig{
        Table: gdb.ShardingTableConfig{
            Enable: true,    // 启用分表
            Prefix: "user_", // 分表前缀
            Rule: &gdb.DefaultShardingRule{
                TableCount: 4, // 分表数量
            },
        },
    }

    // 准备测试数据
    user := User{
        Id:   1,
        Name: "John",
    }

    // 创建分表模型
    db := g.DB()
    db.SetDebug(true)
    model := db.Model("user").
        Sharding(shardingConfig).
        ShardingValue(user.Id) // 使用用户 ID 作为分片值

    // 插入数据
    _, err := model.Data(user).Insert()
    if err != nil {
        panic(err)
    }
    // INSERT INTO `user_1`(`id`,`name`) VALUES(1,'John')

    // 查询数据
    var result User
    err = model.Where("id", user.Id).Scan(&result)
    if err != nil {
        panic(err)
    }
    // SELECT * FROM `user_1` WHERE `id`=1 LIMIT 1
    g.DumpJson(result)

    // 更新数据
    _, err = model.Data(g.Map{"name": "John Doe"}).
        Where("id", user.Id).
        Update()
    if err != nil {
        panic(err)
    }
    // UPDATE `user_1` SET `name`='John Doe' WHERE `id`=1

    // 删除数据
    _, err = model.Where("id", user.Id).Delete()
    if err != nil {
        panic(err)
    }
    // DELETE FROM `user_1` WHERE `id`=1
}
```

### 自定义分表规则

您可以通过实现 `ShardingRule` 接口来自定义分表规则：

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

// TimeShardingRule 按时间分表的规则
type TimeShardingRule struct{}

// TableName 实现按月份分表的规则
func (r *TimeShardingRule) TableName(ctx context.Context, config gdb.ShardingTableConfig, value any) (string, error) {
    // 将分片值转换为时间
    t, ok := value.(time.Time)
    if !ok {
        return "", fmt.Errorf("sharding value must be time.Time for TimeShardingRule")
    }

    // 按年月生成表名，例如: log_202501
    return fmt.Sprintf("%s%04d%02d", config.Prefix, t.Year(), t.Month()), nil
}

// SchemaName 实现分库规则接口
func (r *TimeShardingRule) SchemaName(ctx context.Context, config gdb.ShardingSchemaConfig, value any) (string, error) {
    // 这里不实现分库，返回空字符串
    return "", nil
}

func main() {
    // 创建按时间分表的配置
    shardingConfig := gdb.ShardingConfig{
        Table: gdb.ShardingTableConfig{
            Enable: true,                // 启用分表
            Prefix: "log_",              // 分表前缀
            Rule:   &TimeShardingRule{}, // 自定义分表规则
        },
    }

    // 当前时间作为分片值
    now := gtime.Now().Time

    // 创建分表模型
    db := g.DB()
    db.SetDebug(true)
    model := db.Model("log").
        Sharding(shardingConfig).
        ShardingValue(now) // 使用时间作为分片值

    // 插入日志数据
    _, err := model.Data(g.Map{
        "content": "系统启动",
        "level":   "info",
        "time":    now,
    }).Insert()
    if err != nil {
        panic(err)
    }
    // INSERT INTO `log_202503`(`content`,`level`,`time`) VALUES('系统启动','info','2025-03-13 12:02:54')
}
```

## 注意事项

1. **分片值必须提供**：启用分表后，必须通过 `ShardingValue` 方法提供分片值，否则会返回参数错误。
2. **分表规则必须设置**：启用分表后，必须设置 `Rule` 分表规则，否则会返回参数错误。
3. **跨分片查询限制**：默认情况下，查询只会路由到单个分片表，如需跨分片聚合查询，需要在业务层分别查询并合并结果。
4. **事务限制**：分表事务只能在同一个数据库内进行，跨库分表事务需要使用分布式事务。
5. **表结构一致性**：所有分片表的字段与索引结构应保持一致。

## 高级用法

### 使用 `Hook` 实现动态分表

`GoFrame ORM` 提供了强大的 `Hook` 机制，可用于实现更灵活的动态分表策略。需要注意，`gdb.Model` 并未提供 `GetWhere()` 方法：

- 在 `Select` 钩子中，可通过 `ctx` 传递路由参数，或直接读取 `in.Sql` 与 `in.Args` 来确定目标分表名并赋值给 `in.Table`；
- 在 `Insert` 钩子中，可直接从 `in.Data`（`gdb.List`）读取分片字段来确定 `in.Table`；
- 在 `Update` 与 `Delete` 钩子中，可结合 `ctx` 或 `in.Condition` 与 `in.Args` 来确定 `in.Table`。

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

// determineTableSuffixFromCtx 从上下文中解析年月后缀（未指定时默认使用当前年月）
func determineTableSuffixFromCtx(ctx context.Context) string {
    if month, ok := ctx.Value(monthCtxKey{}).(string); ok && month != "" {
        return month
    }
    return time.Now().Format("200601")
}

// determineTableSuffixFromData 从插入数据的 time 字段解析年月后缀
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
            // 通过上下文动态确定表名（也可按需解析 in.Sql 与 in.Args）
            in.Table = fmt.Sprintf("log_%s", determineTableSuffixFromCtx(ctx))
            return in.Next(ctx)
        },
        Insert: func(ctx context.Context, in *gdb.HookInsertInput) (result sql.Result, err error) {
            // 根据待写入数据动态确定表名
            in.Table = fmt.Sprintf("log_%s", determineTableSuffixFromData(in.Data))
            return in.Next(ctx)
        },
        Update: func(ctx context.Context, in *gdb.HookUpdateInput) (result sql.Result, err error) {
            // 通过上下文动态确定表名（也可按需解析 in.Condition 与 in.Args）
            in.Table = fmt.Sprintf("log_%s", determineTableSuffixFromCtx(ctx))
            return in.Next(ctx)
        },
        Delete: func(ctx context.Context, in *gdb.HookDeleteInput) (result sql.Result, err error) {
            // 通过上下文动态确定表名（也可按需解析 in.Condition 与 in.Args）
            in.Table = fmt.Sprintf("log_%s", determineTableSuffixFromCtx(ctx))
            return in.Next(ctx)
        },
    })

    ctx := context.WithValue(context.Background(), monthCtxKey{}, "202503")
    _, _ = model.Ctx(ctx).Where("level", "info").All()
}
```

关于 `Hook` 特性介绍，请参考章节：[ORM链式操作-Hook特性](https://goframe.org/docs/core/gdb-chaining-hook)

## 总结

`GoFrame ORM` 的分表特性提供了简单而强大的水平分片解决方案，适用于处理单表大数据量的业务场景。通过合理配置分表策略，可以显著提高系统的查询与写入性能。无论是使用内置的默认分表规则，还是通过 `ShardingRule` 与 `Hook` 实现自定义分表逻辑，`GoFrame` 都提供了灵活的 `API` 支持。

在实际应用中，建议根据业务查询模式选择合适的分片键和分表策略，并注意处理好跨分片查询和事务等问题。
