---
title: "ORM分库分表-分库特性"
url: "https://goframe.org/docs/core/gdb-sharding-schema"
markdown_url: "https://goframe.org/docs/core/gdb-sharding-schema.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM分库分表"
published: "2025-03-17"
updated: "2026-12-18"
description: "GoFrame ORM 分库特性（Schema Sharding）支持在同一数据库配置分组内按分片值动态路由到不同逻辑数据库（Schema），内置基于哈希取模的 DefaultShardingRule，并支持自定义 ShardingRule 与 Hook 动态路由，同时明确说明当前版本的同实例 Schema 边界限制与跨节点方案。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "分库", "水平分库", "库分片", "Schema分库", "分库分表", "Sharding", "ShardingConfig", "ShardingRule", "DefaultShardingRule", "ShardingValue", "Hook动态分库", "数据库分片"]
---

# ORM分库分表-分库特性

## 基本介绍

`ORM` 分库（`Schema Sharding`）是 `GoFrame ORM` 提供的一种基于逻辑数据库（`Schema`）的数据分片能力，允许开发者将同一个逻辑表的数据按照分片规则路由到**同一数据库实例（或同一配置分组的主从集群）下的多个逻辑数据库（`Schema`）**中进行存储与读写，从而实现业务数据隔离、单库表规模控制与灵活的运维管理。

:::warning 架构范围与使用限制
在 `GoFrame v2.10.6` 中，`Schema` 分库（`ShardingSchemaConfig`）底层是通过 `Core.getSqlDb` 替换当前配置节点的 `node.Name`（即 `Schema`/库名）来实现同实例内的多库切换，**仅支持同一数据库配置分组（同一物理数据库实例或同一主从组）内的多 `Schema` 路由，暂不支持将请求路由到配置文件中不同的物理数据库节点分组**（源码详见 `database/gdb/gdb_model_sharding.go` 中 `getActualSchema` 的说明）。

如果业务需要将数据水平拆分到多台独立的物理数据库服务器或不同配置分组，可以通过以下方式实现：

1. 在配置文件中定义多个独立的数据库配置分组（例如 `db_0`、`db_1`），在业务层根据分片键通过 `g.DB(groupName)` 动态选择目标物理数据库实例；
2. 结合数据库分库中间件/代理（如 `ShardingSphere-Proxy`、`Vitess`、`MyCat` 等）实现透明的跨物理节点分布式分库。
:::

## 分库的优点

1. **逻辑数据隔离**：按租户、业务线或模块划分独立的 `Schema`，天然实现数据结构与业务数据的逻辑隔离，降低误操作与越权访问风险。
2. **控制单库规模与元数据压力**：将大量业务表或分片表分散到多个 `Schema` 中，避免单个数据库下表数量过多导致的元数据管理开销增大。
3. **简化运维与备份恢复**：支持按 `Schema` 维度进行独立的权限控制、数据备份、恢复、迁移和归档，运维粒度更精细。
4. **平滑演进至物理分库**：在业务早期通过同实例多 `Schema` 完成数据切分与路由解耦，后续需要拆分到多台独立物理服务器时，可以更方便地按 `Schema` 整体迁移。
5. **灵活的路由规则扩展**：内置基于哈希取模的 `DefaultShardingRule`，并支持通过 `ShardingRule` 接口自定义任意分库路由逻辑。

## 应用场景

1. **多租户 `SaaS` 平台**：按租户 `ID` 分 `Schema`，确保不同租户的数据逻辑隔离，便于按租户进行独立备份与迁移。
2. **业务线与模块隔离**：按业务线、账户类型或区域标识划分独立 `Schema`，清晰隔离数据边界。
3. **配合分表实现多级分片**：与分表特性结合使用，先按维度路由到不同 `Schema`，再在库内路由到不同物理表，避免单库表数量过度膨胀。
4. **冷热与周期数据归档**：按年份或业务周期划分独立 `Schema`，便于历史数据归档与按库清理。

## 基本使用

`GoFrame ORM` 提供了简洁易用的分库 `API`，通过 `Sharding` 和 `ShardingValue` 方法即可启用 `Schema` 分库功能。

### 分库配置

```go
// 创建分库配置
shardingConfig := gdb.ShardingConfig{
    Schema: gdb.ShardingSchemaConfig{
        Enable: true,  // 启用分库
        Prefix: "db_", // 分库前缀
        Rule: &gdb.DefaultShardingRule{
            SchemaCount: 2, // 分库数量
        },
    },
}

// 使用分库配置和分片值
model := db.Model("user").
    Sharding(shardingConfig).
    ShardingValue(10001) // 分片值，用于计算数据路由到哪个 Schema
```

### 默认分库规则

`GoFrame ORM` 提供了默认的分库规则 `DefaultShardingRule`，它基于分片值的哈希取模来确定目标 `Schema` 名称：

```go
// 默认分库规则实现
func (r *DefaultShardingRule) SchemaName(ctx context.Context, config ShardingSchemaConfig, value any) (string, error) {
    if r.SchemaCount == 0 {
        return "", gerror.NewCode(
            gcode.CodeInvalidParameter, "schema count should not be 0 using DefaultShardingRule when schema sharding enabled",
        )
    }
    hashValue, err := getHashValue(value)
    if err != nil {
        return "", err
    }
    nodeIndex := hashValue % uint64(r.SchemaCount)
    return fmt.Sprintf("%s%d", config.Prefix, nodeIndex), nil
}
```

## 完整示例

首先，以 `MySQL` 数据库为例，我们需要在**同一数据库实例**中创建多个具有相同表结构的数据库（`Schema`）：

```sql
-- 在同一数据库实例中创建分库所需的 Schema
CREATE DATABASE IF NOT EXISTS `db_0`;
CREATE DATABASE IF NOT EXISTS `db_1`;

-- 在每个 Schema 中创建相同结构的表
-- 在 db_0 中创建表
USE `db_0`;
CREATE TABLE `user` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 在 db_1 中创建表
USE `db_1`;
CREATE TABLE `user` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### 基本 `CRUD` 操作

以下示例展示了如何在分库环境下进行基本的 `CRUD` 操作：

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
    // 创建分库配置
    shardingConfig := gdb.ShardingConfig{
        Schema: gdb.ShardingSchemaConfig{
            Enable: true,  // 启用分库
            Prefix: "db_", // 分库前缀
            Rule: &gdb.DefaultShardingRule{
                SchemaCount: 2, // 分库数量
            },
        },
    }

    // 准备测试数据
    user := User{
        Id:   1,
        Name: "John",
    }

    // 创建分库模型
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
    // INSERT INTO `user`(`id`,`name`) VALUES(1,'John')
    // 注意：实际操作的是同一实例下 db_1 数据库中的 user 表

    // 查询数据
    var result User
    err = model.Where("id", user.Id).Scan(&result)
    if err != nil {
        panic(err)
    }
    // SELECT * FROM `user` WHERE `id`=1 LIMIT 1
    // 注意：实际查询的是 db_1 数据库中的 user 表
    g.DumpJson(result)

    // 更新数据
    _, err = model.Data(g.Map{"name": "John Doe"}).
        Where("id", user.Id).
        Update()
    if err != nil {
        panic(err)
    }
    // UPDATE `user` SET `name`='John Doe' WHERE `id`=1
    // 注意：实际更新的是 db_1 数据库中的 user 表

    // 删除数据
    _, err = model.Where("id", user.Id).Delete()
    if err != nil {
        panic(err)
    }
    // DELETE FROM `user` WHERE `id`=1
    // 注意：实际删除的是 db_1 数据库中的 user 表
}
```

### 自定义分库规则

您可以通过实现 `ShardingRule` 接口来自定义分库规则：

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "context"
    "fmt"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
)

// RegionShardingRule 按地区分库的规则
type RegionShardingRule struct {
    // 地区到 Schema 名称的映射
    RegionMapping map[string]string
}

// SchemaName 实现按地区分库的规则
func (r *RegionShardingRule) SchemaName(ctx context.Context, config gdb.ShardingSchemaConfig, value any) (string, error) {
    // 将分片值转换为地区信息
    region, ok := value.(string)
    if !ok {
        return "", fmt.Errorf("sharding value must be string for RegionShardingRule")
    }

    // 获取地区对应的 Schema 名称
    if dbName, exists := r.RegionMapping[region]; exists {
        return dbName, nil
    }

    // 如果没有找到对应的地区，使用默认 Schema
    return config.Prefix + "default", nil
}

// TableName 实现分表规则接口
func (r *RegionShardingRule) TableName(ctx context.Context, config gdb.ShardingTableConfig, value any) (string, error) {
    // 这里不实现分表，返回空字符串
    return "", nil
}

func main() {
    // 创建地区到 Schema 的映射
    regionMapping := map[string]string{
        "east":  "db_east",
        "west":  "db_west",
        "north": "db_north",
        "south": "db_south",
    }

    // 创建按地区分库的配置
    shardingConfig := gdb.ShardingConfig{
        Schema: gdb.ShardingSchemaConfig{
            Enable: true,                                              // 启用分库
            Prefix: "db_",                                             // 分库前缀
            Rule:   &RegionShardingRule{RegionMapping: regionMapping}, // 自定义分库规则
        },
    }

    // 分片值为用户所在地区
    region := "east"

    // 创建分库模型
    db := g.DB()
    db.SetDebug(true)
    model := db.Model("user").
        Sharding(shardingConfig).
        ShardingValue(region) // 使用地区作为分片值

    // 插入用户数据
    _, err := model.Data(g.Map{
        "id":     1001,
        "name":   "John",
        "region": region,
    }).Insert()
    if err != nil {
        panic(err)
    }
    // INSERT INTO `user`(`id`,`name`,`region`) VALUES(1001,'John','east')
    // 注意：实际操作的是同一实例下 db_east 数据库中的 user 表
}
```

### 结合分库分表

`GoFrame ORM` 支持同时配置分库和分表，实现更精细的数据分片：

```go
// 同时配置分库和分表
shardingConfig := gdb.ShardingConfig{
    Schema: gdb.ShardingSchemaConfig{
        Enable: true,  // 启用分库
        Prefix: "db_", // 分库前缀
        Rule: &gdb.DefaultShardingRule{
            SchemaCount: 2, // 分库数量
        },
    },
    Table: gdb.ShardingTableConfig{
        Enable: true,    // 启用分表
        Prefix: "user_", // 分表前缀
        Rule: &gdb.DefaultShardingRule{
            TableCount: 4, // 分表数量
        },
    },
}

// 使用分库分表配置
model := g.DB().Model("user").
    Sharding(shardingConfig).
    ShardingValue(10001) // 同一个分片值用于计算分库和分表
```

## 使用 `Hook` 实现动态分库

`GoFrame ORM` 提供了灵活的 `Hook` 机制，可用于实现更动态的 `Schema` 路由策略。在 `Hook` 回调中：

- `HookSelectInput` 提供 `in.Sql`、`in.Args` 以及上下文 `ctx`，可结合上下文传递的分片键（如租户 `ID`）或解析 `in.Sql`/`in.Args` 来设置 `in.Schema`；
- `HookInsertInput` 提供待写入记录列表 `in.Data`（`gdb.List`），可直接读取分片字段来设置 `in.Schema`；
- `HookUpdateInput` 与 `HookDeleteInput` 提供 `in.Condition` 与 `in.Args`，同样可结合 `ctx` 或条件参数来设置 `in.Schema`。

```go
package main

import (
    "context"
    "database/sql"
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/util/gconv"
)

type tenantCtxKey struct{}

// determineSchemaFromCtx 从上下文中解析目标 Schema
func determineSchemaFromCtx(ctx context.Context) string {
    if tenantId, ok := ctx.Value(tenantCtxKey{}).(int); ok && tenantId > 0 {
        return fmt.Sprintf("db_%d", tenantId%2)
    }
    return ""
}

// determineSchemaFromData 从待写入数据中解析目标 Schema
func determineSchemaFromData(data gdb.List) string {
    if len(data) > 0 {
        if tenantId := gconv.Int(data[0]["tenant_id"]); tenantId > 0 {
            return fmt.Sprintf("db_%d", tenantId%2)
        }
    }
    return ""
}

func main() {
    db := g.DB()
    model := db.Model("user").Hook(gdb.HookHandler{
        Select: func(ctx context.Context, in *gdb.HookSelectInput) (result gdb.Result, err error) {
            // 通过上下文动态确定目标 Schema（也可按需解析 in.Sql 与 in.Args）
            if schema := determineSchemaFromCtx(ctx); schema != "" {
                in.Schema = schema
            }
            return in.Next(ctx)
        },
        Insert: func(ctx context.Context, in *gdb.HookInsertInput) (result sql.Result, err error) {
            // 根据待写入数据动态确定目标 Schema
            if schema := determineSchemaFromData(in.Data); schema != "" {
                in.Schema = schema
            }
            return in.Next(ctx)
        },
        Update: func(ctx context.Context, in *gdb.HookUpdateInput) (result sql.Result, err error) {
            // 通过上下文动态确定目标 Schema（也可按需解析 in.Condition 与 in.Args）
            if schema := determineSchemaFromCtx(ctx); schema != "" {
                in.Schema = schema
            }
            return in.Next(ctx)
        },
        Delete: func(ctx context.Context, in *gdb.HookDeleteInput) (result sql.Result, err error) {
            // 通过上下文动态确定目标 Schema（也可按需解析 in.Condition 与 in.Args）
            if schema := determineSchemaFromCtx(ctx); schema != "" {
                in.Schema = schema
            }
            return in.Next(ctx)
        },
    })

    ctx := context.WithValue(context.Background(), tenantCtxKey{}, 1001)
    _, _ = model.Ctx(ctx).Where("id", 1).All()
}
```

:::note
通过 `Hook` 修改 `in.Schema` 时，底层同样调用同一配置分组下的 `SlaveLink(in.Schema)` / `MasterLink(in.Schema)` 切换 `Schema`，因此受限于同一数据库配置分组范围。
:::

关于 `Hook` 特性介绍，请参考章节：[ORM链式操作-Hook特性](https://goframe.org/docs/core/gdb-chaining-hook)

## 注意事项

1. **分片值必须提供**：启用分库后，必须通过 `ShardingValue` 方法提供分片值，否则会返回参数错误。
2. **分库规则必须设置**：启用分库后，必须设置 `Rule` 分库规则，否则会返回参数错误。
3. **同实例多 `Schema` 限制与权限要求**：当前 `Schema` 分库仅支持在同一数据库配置分组（同一物理实例或同一主从集群）内切换 `Schema`，不支持路由到配置文件中的不同物理数据库分组；请确保数据库账号对所有目标 `Schema` 具备相应读写权限，并预先创建好对应的 `Schema` 与表结构。如需跨物理服务器分库，请配置多个数据库分组并通过 `g.DB(groupName)` 路由。
4. **跨库事务限制**：在 `Hook`/`Sharding` 切换 `Schema` 时，底层会根据目标 `Schema` 获取对应连接，因此默认不支持跨多个 `Schema` 或跨物理节点的原子事务；如有强一致需求，需使用分布式事务方案或显式管理同实例跨库事务。
5. **跨库查询限制**：默认情况下，单次查询只会路由到单个目标 `Schema`，如需跨多个 `Schema` 聚合查询，需要在业务层分别查询并合并结果。

## 总结

`GoFrame ORM` 的分库特性（`Schema Sharding`）提供了便捷的同实例多 `Schema` 路由能力，适用于多租户逻辑隔离、业务模块拆分以及结合分表进行多级分片的场景。无论是使用内置的 `DefaultShardingRule`，还是通过 `ShardingRule` 接口与 `Hook` 机制实现自定义路由，`GoFrame` 都提供了统一的 `API` 支持。

在实际架构设计中，请充分评估数据规模与硬件瓶颈：若仅需同实例下的逻辑分库隔离，可直接使用 `ORM` 分库特性；若需要将数据水平扩展到多台物理数据库节点，建议结合多分组配置（`g.DB(groupName)`）或专业分布式数据库/分库代理方案实现。
