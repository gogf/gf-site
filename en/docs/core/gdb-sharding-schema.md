---
title: "ORM Sharding - Database Sharding"
url: "https://goframe.org/en/docs/core/gdb-sharding-schema"
markdown_url: "https://goframe.org/en/docs/core/gdb-sharding-schema.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM分库分表"
published: "2025-03-17"
updated: "2026-12-18"
description: "GoFrame ORM Database Sharding (Schema Sharding) routes a logical table across multiple schemas within the same database configuration group using a built-in hash-modulo DefaultShardingRule, custom ShardingRule implementations, or dynamic Hook handlers, with clear guidance on same-instance boundaries and multi-node scaling."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Database Sharding", "Horizontal Sharding", "Schema Sharding", "Sharding", "ShardingConfig", "ShardingRule", "DefaultShardingRule", "ShardingValue", "Dynamic Sharding", "Hook Sharding", "Multi-Tenant"]
---

# ORM Sharding - Database Sharding

## Basic Introduction

`ORM` Database Sharding (`Schema Sharding`) is a schema-based data partitioning feature provided by `GoFrame ORM`. It allows developers to route operations on a logical table to **multiple logical databases (`Schema`s) within the same database instance (or the same master-slave configuration group)**, enabling clean logical isolation, better control over per-schema table counts, and finer-grained database administration.

:::warning Architectural Scope and Limitations
In `GoFrame v2.10.6`, `Schema` sharding (`ShardingSchemaConfig`) works internally by replacing `node.Name` (the target `Schema` name) inside `Core.getSqlDb`. It **only supports switching among multiple `Schema`s within the same database configuration group (the same physical database instance or master-slave group)**, and **does not support routing requests to different physical database configuration groups** defined in your configuration file (see the comment on `getActualSchema` in `database/gdb/gdb_model_sharding.go`).

If your architecture requires distributing data across multiple independent physical database servers or configuration groups, consider one of the following approaches:

1. Define multiple independent database configuration groups in your config file (e.g., `db_0`, `db_1`) and select the target physical instance dynamically in application code via `g.DB(groupName)`;
2. Use a distributed database proxy/middleware (such as `ShardingSphere-Proxy`, `Vitess`, or `MyCat`) for transparent cross-node sharding.
:::

## Advantages of Database Sharding

1. **Logical Data Isolation**: Separating tenants, business lines, or modules into dedicated `Schema`s naturally isolates schemas and data, reducing the risk of cross-tenant errors.
2. **Controlled Single-Schema Scale**: Spreading many tables or sharded tables across multiple `Schema`s prevents metadata overhead caused by having too many tables in a single database.
3. **Simplified Operations and Backup/Restore**: Supports per-`Schema` access control, backup, restoration, migration, and archival with finer operational granularity.
4. **Smooth Path to Physical Sharding**: Partitioning by `Schema` early decouples routing logic from table layout, making it easier to migrate individual `Schema`s to separate physical servers later.
5. **Extensible Routing Rules**: Includes the built-in hash-modulo `DefaultShardingRule` and allows arbitrary routing logic via the `ShardingRule` interface.

## Application Scenarios

1. **Multi-Tenant `SaaS` Platforms**: Sharding by tenant `ID` across `Schema`s to ensure logical data isolation and simplify per-tenant backup or migration.
2. **Business Line and Module Separation**: Assigning dedicated `Schema`s by business line, account type, or regional identifier to maintain clear data boundaries.
3. **Multi-Level Sharding with Table Sharding**: Combining `Schema` sharding with table sharding to route first to a target `Schema` and then to a physical table, avoiding table bloat in a single schema.
4. **Periodic Archival Management**: Partitioning schemas by year or business cycle to simplify cold/hot data separation and cleanup.

## Basic Usage

`GoFrame ORM` provides simple and intuitive `Schema` sharding `API`s through the `Sharding` and `ShardingValue` methods.

### Database Sharding Configuration

```go
// Create database sharding configuration
shardingConfig := gdb.ShardingConfig{
    Schema: gdb.ShardingSchemaConfig{
        Enable: true,  // Enable schema sharding
        Prefix: "db_", // Schema prefix
        Rule: &gdb.DefaultShardingRule{
            SchemaCount: 2, // Number of schema shards
        },
    },
}

// Use sharding configuration and sharding value
model := db.Model("user").
    Sharding(shardingConfig).
    ShardingValue(10001) // Sharding value used to compute the target schema
```

### Default Database Sharding Rule

`GoFrame ORM` includes a built-in default rule `DefaultShardingRule`, which determines the target `Schema` name using the hash modulo of the sharding value:

```go
// Default database sharding rule implementation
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

## Complete Example

First, using `MySQL` as an example, create multiple databases (`Schema`s) with identical table structures on the **same database instance**:

```sql
-- Create schemas needed for sharding on the same database instance
CREATE DATABASE IF NOT EXISTS `db_0`;
CREATE DATABASE IF NOT EXISTS `db_1`;

-- Create tables with identical structure in each schema
-- Create table in db_0
USE `db_0`;
CREATE TABLE `user` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Create table in db_1
USE `db_1`;
CREATE TABLE `user` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### Basic `CRUD` Operations

The following example demonstrates basic `CRUD` operations with `Schema` sharding enabled:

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
    // Create schema sharding configuration
    shardingConfig := gdb.ShardingConfig{
        Schema: gdb.ShardingSchemaConfig{
            Enable: true,  // Enable schema sharding
            Prefix: "db_", // Schema prefix
            Rule: &gdb.DefaultShardingRule{
                SchemaCount: 2, // Number of schema shards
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
    // INSERT INTO `user`(`id`,`name`) VALUES(1,'John')
    // Note: Executed against the user table in schema db_1 on the same instance

    // Query data
    var result User
    err = model.Where("id", user.Id).Scan(&result)
    if err != nil {
        panic(err)
    }
    // SELECT * FROM `user` WHERE `id`=1 LIMIT 1
    // Note: Queried from the user table in schema db_1
    g.DumpJson(result)

    // Update data
    _, err = model.Data(g.Map{"name": "John Doe"}).
        Where("id", user.Id).
        Update()
    if err != nil {
        panic(err)
    }
    // UPDATE `user` SET `name`='John Doe' WHERE `id`=1
    // Note: Updated in the user table in schema db_1

    // Delete data
    _, err = model.Where("id", user.Id).Delete()
    if err != nil {
        panic(err)
    }
    // DELETE FROM `user` WHERE `id`=1
    // Note: Deleted from the user table in schema db_1
}
```

### Custom Database Sharding Rules

You can implement custom `Schema` sharding rules via the `ShardingRule` interface:

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "context"
    "fmt"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
)

// RegionShardingRule implements region-based schema sharding
type RegionShardingRule struct {
    // Mapping from region to schema name
    RegionMapping map[string]string
}

// SchemaName implements region-based schema sharding rule
func (r *RegionShardingRule) SchemaName(ctx context.Context, config gdb.ShardingSchemaConfig, value any) (string, error) {
    // Convert sharding value to region string
    region, ok := value.(string)
    if !ok {
        return "", fmt.Errorf("sharding value must be string for RegionShardingRule")
    }

    // Look up the schema name corresponding to the region
    if dbName, exists := r.RegionMapping[region]; exists {
        return dbName, nil
    }

    // Fall back to default schema if region is not mapped
    return config.Prefix + "default", nil
}

// TableName implements the table sharding interface method
func (r *RegionShardingRule) TableName(ctx context.Context, config gdb.ShardingTableConfig, value any) (string, error) {
    // Table sharding is not used here; return empty string
    return "", nil
}

func main() {
    // Create mapping from region to schema name
    regionMapping := map[string]string{
        "east":  "db_east",
        "west":  "db_west",
        "north": "db_north",
        "south": "db_south",
    }

    // Create region-based schema sharding configuration
    shardingConfig := gdb.ShardingConfig{
        Schema: gdb.ShardingSchemaConfig{
            Enable: true,                                              // Enable schema sharding
            Prefix: "db_",                                             // Schema prefix
            Rule:   &RegionShardingRule{RegionMapping: regionMapping}, // Custom sharding rule
        },
    }

    // Sharding value is the user's region
    region := "east"

    // Create sharded model
    db := g.DB()
    db.SetDebug(true)
    model := db.Model("user").
        Sharding(shardingConfig).
        ShardingValue(region) // Use region as sharding value

    // Insert user data
    _, err := model.Data(g.Map{
        "id":     1001,
        "name":   "John",
        "region": region,
    }).Insert()
    if err != nil {
        panic(err)
    }
    // INSERT INTO `user`(`id`,`name`,`region`) VALUES(1001,'John','east')
    // Note: Executed against the user table in schema db_east on the same instance
}
```

### Combining Database and Table Sharding

`GoFrame ORM` supports configuring both `Schema` sharding and table sharding simultaneously for multi-level partitioning:

```go
// Configure both schema and table sharding
shardingConfig := gdb.ShardingConfig{
    Schema: gdb.ShardingSchemaConfig{
        Enable: true,  // Enable schema sharding
        Prefix: "db_", // Schema prefix
        Rule: &gdb.DefaultShardingRule{
            SchemaCount: 2, // Number of schema shards
        },
    },
    Table: gdb.ShardingTableConfig{
        Enable: true,    // Enable table sharding
        Prefix: "user_", // Table prefix
        Rule: &gdb.DefaultShardingRule{
            TableCount: 4, // Number of table shards
        },
    },
}

// Use combined schema and table sharding configuration
model := g.DB().Model("user").
    Sharding(shardingConfig).
    ShardingValue(10001) // The same sharding value computes both target schema and table
```

## Using `Hook` for Dynamic Database Sharding

`GoFrame ORM` provides a flexible `Hook` mechanism for dynamic `Schema` routing. Inside `Hook` handlers:

- `HookSelectInput` exposes `in.Sql`, `in.Args`, and `ctx`, allowing you to pass routing keys (such as tenant `ID`) via `ctx` or inspect `in.Sql`/`in.Args` to set `in.Schema`;
- `HookInsertInput` exposes `in.Data` (`gdb.List`), allowing you to inspect the records being inserted to set `in.Schema`;
- `HookUpdateInput` and `HookDeleteInput` expose `in.Condition` and `in.Args`, which can also be combined with `ctx` to determine `in.Schema`.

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

// determineSchemaFromCtx resolves the target schema from context
func determineSchemaFromCtx(ctx context.Context) string {
    if tenantId, ok := ctx.Value(tenantCtxKey{}).(int); ok && tenantId > 0 {
        return fmt.Sprintf("db_%d", tenantId%2)
    }
    return ""
}

// determineSchemaFromData resolves the target schema from inserted records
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
            // Dynamically determine target schema from context (or inspect in.Sql / in.Args)
            if schema := determineSchemaFromCtx(ctx); schema != "" {
                in.Schema = schema
            }
            return in.Next(ctx)
        },
        Insert: func(ctx context.Context, in *gdb.HookInsertInput) (result sql.Result, err error) {
            // Dynamically determine target schema from insert data
            if schema := determineSchemaFromData(in.Data); schema != "" {
                in.Schema = schema
            }
            return in.Next(ctx)
        },
        Update: func(ctx context.Context, in *gdb.HookUpdateInput) (result sql.Result, err error) {
            // Dynamically determine target schema from context (or inspect in.Condition / in.Args)
            if schema := determineSchemaFromCtx(ctx); schema != "" {
                in.Schema = schema
            }
            return in.Next(ctx)
        },
        Delete: func(ctx context.Context, in *gdb.HookDeleteInput) (result sql.Result, err error) {
            // Dynamically determine target schema from context (or inspect in.Condition / in.Args)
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
Modifying `in.Schema` in a `Hook` switches schemas via `SlaveLink(in.Schema)` / `MasterLink(in.Schema)` under the same database configuration group, so it shares the same single-group scope limitation.
:::

For more information about the `Hook` feature, please refer to: [ORM Chain Operations-Hook Feature](https://goframe.org/en/docs/core/gdb-chaining-hook)

## Important Considerations

1. **Sharding Value Must Be Provided**: When `Schema` sharding is enabled, a sharding value must be provided via `ShardingValue`, otherwise an invalid parameter error is returned.
2. **Sharding Rule Must Be Set**: When `Schema` sharding is enabled, `Rule` must be configured, otherwise an invalid parameter error is returned.
3. **Same-Instance Multi-Schema Scope and Privileges**: Current `Schema` sharding only switches schemas within the same database configuration group (same physical instance or master-slave group) and does not route across separate physical database configuration groups. Ensure the configured database user has read/write permissions on all target `Schema`s and that all schemas and tables are pre-created. For cross-server sharding, configure separate database groups and route via `g.DB(groupName)`.
4. **Cross-Schema Transaction Limitations**: When `Hook`/`Sharding` switches `Schema`, `gdb` acquires a link targeting the resolved `Schema`, so atomic transactions spanning multiple schemas or physical nodes are not supported by default; use distributed transactions or explicit transaction handling when strong consistency across schemas is required.
5. **Cross-Schema Query Limitations**: By default, each query routes to a single target `Schema`. Cross-schema aggregations must be queried and merged at the application layer.

## Conclusion

The `Schema Sharding` feature in `GoFrame ORM` offers a convenient same-instance multi-schema routing capability suited for multi-tenant logical isolation, business module separation, and multi-level partitioning combined with table sharding. Whether using the built-in `DefaultShardingRule` or custom routing via `ShardingRule` and `Hook`, `GoFrame` provides a consistent `API`.

In production architecture design, evaluate your data volume and hardware limits carefully: use built-in `Schema` sharding for logical multi-schema routing within a single instance/cluster, and combine multi-group routing (`g.DB(groupName)`) or a dedicated distributed database/proxy when horizontal scaling across physical servers is required.
