---
title: "ORM Senior - Table Fields Registration"
url: "https://goframe.org/en/docs/core/gdb-senior-table-fields"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-table-fields.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2026-12-18"
updated: "2026-12-18"
description: "A detailed guide to manual table field metadata registration in GoFrame ORM, covering Core.SetTableFields and TableField definitions, automated generation with gf gen dao -genTable, three key use cases (distributed DB compatibility, offline ToSQL unit testing, cold-start elimination), and cache invalidation interactions with ClearTableFields and ClearCacheAll."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "SetTableFields", "TableField", "Table Metadata", "Metadata Registration", "genTable", "gen dao", "ToSQL", "ClearTableFields", "ClearTableFieldsAll", "ClearCacheAll", "innerMemCache", "Offline SQL"]
---

# ORM Senior - Table Fields Registration

## Introduction

To support field filtering, automatic soft-time maintenance (`created_at`/`updated_at`/`deleted_at`), primary key detection (`WherePri`), and column type conversion, `GoFrame`'s `gdb` module needs each table's column schema metadata. By default, `gdb` queries database catalog metadata automatically on the first access to a table (such as `SHOW FULL COLUMNS FROM ...` on `MySQL`) and caches it permanently inside `Core.innerMemCache`.

To address incompatible metadata queries on customized or distributed databases, enable offline SQL generation without a live database connection, and eliminate cold-start metadata round-trips, `GoFrame` (`v2.9.5+`, further refined in `v2.10`) provides **manual table field metadata registration** via `Core.SetTableFields()`. Pre-registering table definitions populates `gdb`'s internal memory cache directly and bypasses runtime catalog queries altogether.

## Core Method & Data Structure

### `Core.SetTableFields` Signature

```go
func (c *Core) SetTableFields(
    ctx context.Context,
    table string,
    fields map[string]*TableField,
    schema ...string,
) error
```

**Parameters & Behavior:**

| Parameter | Type | Description |
| --- | --- | --- |
| `ctx` | `context.Context` | Context object. |
| `table` | `string` | Target table name (e.g., `"user"`). Driver quote characters are automatically trimmed; an empty string or a multi-table expression containing spaces returns `gcode.CodeInvalidParameter`. |
| `fields` | `map[string]*gdb.TableField` | Map from column name to `*gdb.TableField` metadata definition. |
| `schema` | `...string` | Optional database schema/namespace name; defaults to `db.GetSchema()` when omitted. |

`SetTableFields` stores `fields` in `c.GetInnerMemCache()` with `gcache.DurationNoExpire`, using the exact same cache key format (`group@schema#table`) looked up by `DB.TableFields()`. Once registered, `TableFields()`, `HasField()`, `GetPrimaryKeys()`, and all `Model` chaining operations read directly from memory without querying the database catalog.

### `gdb.TableField` Struct Definition

```go
// TableField is the struct for table field.
type TableField struct {
    // Index is for ordering purpose as map is unordered.
    Index int

    // Name is the field name.
    Name string

    // Type is the field type. Eg: 'int(10) unsigned', 'varchar(64)'.
    Type string

    // Null is whether the field can be null or not.
    Null bool

    // Key is the index information(empty if it's not an index). Eg: PRI, MUL.
    Key string

    // Default is the default value for the field.
    Default any

    // Extra is the extra information. Eg: auto_increment.
    Extra string

    // Comment is the field comment.
    Comment string
}
```

**Field Reference:**

| Field | Type | Description | Typical Examples |
| --- | --- | --- | --- |
| `Index` | `int` | 0-based column position in the table. Because Go maps are unordered, `gdb` relies on `Index` to preserve column order (e.g., in `FieldsEx` and `HasField`). **When defining manually, ensure `Index` is contiguous and unique from `0` to `len(fields)-1`.** | `0`, `1`, `2` |
| `Name` | `string` | Column name (matching the map key). | `"id"`, `"username"` |
| `Type` | `string` | Database column type definition, used by `gdb` for type recognition and argument/result conversion. | `"bigint unsigned"`, `"varchar(64)"`, `"datetime"` |
| `Null` | `bool` | Whether the column allows `NULL` values. | `true` / `false` |
| `Key` | `string` | Index marker (empty if unindexed). `GetPrimaryKeys()` and `WherePri()` identify primary key columns by matching `"PRI"` case-insensitively. | `"PRI"`, `"UNI"`, `"MUL"`, `""` |
| `Default` | `any` | Column default value, or `nil` if none. | `nil`, `""`, `0` |
| `Extra` | `string` | Extra column attributes (e.g., auto-increment flag, SQL Server `IDENTITY`). | `"auto_increment"`, `"IDENTITY"`, `""` |
| `Comment` | `string` | Column comment. | `"User Primary Key"` |

### Related Metadata Helpers

Once registered, the following `Core` / `DB` helpers read directly from the registered metadata:

```go
// Retrieve table fields (hits innerMemCache without querying the DB)
fields, err := g.DB().TableFields(ctx, "user")

// Check whether a column exists in the table
exists, err := g.DB().GetCore().HasField(ctx, "user", "nickname")

// Retrieve primary key column names (extracts fields with Key == "PRI")
pks, err := g.DB().GetCore().GetPrimaryKeys(ctx, "user")
```

## Automated Workflow with `gf gen dao -genTable`

Maintaining `map[string]*gdb.TableField` definitions by hand is error-prone and can drift from database schemas. The recommended workflow is enabling `genTable` in the `GoFrame CLI` (`gf gen dao`) to generate table metadata files and registration functions automatically.

### 1. Enable `genTable` via CLI or Config File

**CLI flags:**

```bash
# Use -gt / --genTable to generate table field files (default directory: internal/table)
gf gen dao -gt

# Optionally customize the output subdirectory with -tp / --tablePath, or overwrite existing files with -v / --overwriteDao
gf gen dao -gt -tp table -v
```

**Configuration file (recommended, `hack/config.yaml`):**

```yaml
gfcli:
  gen:
    dao:
      - link:            "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
        tables:          "user,order"
        path:            "./internal"
        tablePath:       "table"   # Optional, defaults to "table" (./internal/table)
        genTable:        true      # Enable table field metadata file generation
        overwriteDao:    true      # Optional, overwrite generated files on schema changes
        # tplDaoTablePath: ""      # Optional, custom table template file path
```

Running `gf gen dao` generates one Go file per table under `internal/table` (see [Dao/Do/Entity Generating](https://goframe.org/en/docs/cli/gen-dao) for all generator options).

### 2. Example Generated File (`internal/table/user.go`)

```go
// =================================================================================
// This file is auto-generated by the GoFrame CLI tool. You may modify it as needed.
// =================================================================================

package table

import (
    "context"

    "github.com/gogf/gf/v2/database/gdb"
)

// User defines the fields of table "user" with their properties.
// This map is used internally by GoFrame ORM to understand table structure.
var User = map[string]*gdb.TableField{
    "id": {
        Index:   0,
        Name:    "id",
        Type:    "bigint unsigned",
        Null:    false,
        Key:     "PRI",
        Default: nil,
        Extra:   "auto_increment",
        Comment: "User ID",
    },
    "username": {
        Index:   1,
        Name:    "username",
        Type:    "varchar(64)",
        Null:    false,
        Key:     "UNI",
        Default: "",
        Extra:   "",
        Comment: "Username",
    },
    "created_at": {
        Index:   2,
        Name:    "created_at",
        Type:    "datetime",
        Null:    true,
        Key:     "",
        Default: nil,
        Extra:   "",
        Comment: "Create Time",
    },
    "updated_at": {
        Index:   3,
        Name:    "updated_at",
        Type:    "datetime",
        Null:    true,
        Key:     "",
        Default: nil,
        Extra:   "",
        Comment: "Update Time",
    },
}

// SetUserTableFields registers the table fields definition to the database instance.
// db: database instance that implements gdb.DB interface.
// schema: optional schema/namespace name, especially for databases that support schemas.
func SetUserTableFields(ctx context.Context, db gdb.DB, schema ...string) error {
    return db.GetCore().SetTableFields(ctx, "user", User, schema...)
}
```

### 3. Register During Application Startup

```go
package main

import (
    "context"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"

    "your-module/internal/table"
)

func initTableFields(ctx context.Context) error {
    db := g.DB()
    if err := table.SetUserTableFields(ctx, db); err != nil {
        return err
    }
    // Register additional tables or explicit schemas as needed:
    // if err := table.SetOrderTableFields(ctx, db, "order_db"); err != nil {
    //     return err
    // }
    return nil
}

func main() {
    ctx := gctx.New()
    if err := initTableFields(ctx); err != nil {
        panic(err)
    }
    // Subsequent ORM operations on "user" use the registered metadata directly
}
```

## Three Core Use Cases

### 1. Compatibility with Distributed or Customized Databases

Certain MySQL-compatible distributed databases, sharding proxies, or customized forks exhibit metadata quirks:
- `SHOW FULL COLUMNS FROM ...` may be unsupported or return incomplete metadata (such as missing `Key` primary-key markers or non-standard column types);
- Restricted database accounts may lack privileges to query `information_schema` system views.

Registering accurate `TableField` definitions at startup via `SetTableFields()` bypasses incompatible catalog queries so field filtering, type conversion, soft-time maintenance, and `WherePri` continue functioning reliably.

### 2. Offline SQL Generation and Unit Testing with `gdb.ToSQL()`

When writing unit tests for complex query builders, SQL auditing utilities, or offline SQL generators without a running database server, create a `gdb.DB` instance for the target dialect, register table metadata with `SetTableFields()`, and wrap queries in `gdb.ToSQL()`:

```go
package main

import (
    "context"
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    // 1. Create a MySQL-dialect DB instance (does not open a live network connection)
    db, err := gdb.New(gdb.ConfigNode{
        Type: "mysql",
        Host: "127.0.0.1",
        Port: "3306",
        User: "root",
        Pass: "123456",
        Name: "test",
    })
    if err != nil {
        panic(err)
    }

    // 2. Register table field metadata offline
    err = db.GetCore().SetTableFields(ctx, "user", map[string]*gdb.TableField{
        "id": {
            Index: 0,
            Name:  "id",
            Type:  "bigint unsigned",
            Key:   "PRI",
            Extra: "auto_increment",
        },
        "username": {
            Index: 1,
            Name:  "username",
            Type:  "varchar(64)",
        },
        "status": {
            Index: 2,
            Name:  "status",
            Type:  "tinyint(1)",
        },
    })
    if err != nil {
        panic(err)
    }

    // 3. Build full SQL offline with gdb.ToSQL (field filtering and WherePri work seamlessly)
    sqlStr, err := gdb.ToSQL(ctx, func(ctx context.Context) error {
        _, err := db.Model("user").Ctx(ctx).
            Data(g.Map{
                "username":      "john",
                "status":        1,
                "unknown_field": "will_be_filtered", // Automatically filtered out by registered metadata
            }).
            WherePri(1001). // Resolves primary key column "id" from Key: "PRI"
            Update()
        return err
    })
    if err != nil {
        panic(err)
    }
    fmt.Println(sqlStr)
    // Output: UPDATE `user` SET `username`='john',`status`=1 WHERE `id`=1001
}
```

See [ORM Senior - SQL Capture](https://goframe.org/en/docs/core/gdb-senior-catch-sql) for more details on `ToSQL` and `CatchSQL`.

### 3. Eliminating Cold-Start Metadata Query Overhead

In autoscaling microservices or serverless deployments, freshly started pods hitting dozens of tables concurrently normally incur an initial catalog lookup round-trip per table (even though `GetOrSetFuncLock` deduplicates concurrent lookups for the same table, the first request still pays extra latency and connection usage). Pre-registering hot tables at startup eliminates cold-start catalog queries entirely.

## Cache Invalidation & Interaction Notes

`gdb` maintains two separate cache instances internally:
- `db.GetCache()`: stores SQL query result caches (`Model.Cache` / `Model.PageCache`), optionally backed by distributed adapters like `Redis`.
- `db.GetCore().GetInnerMemCache()`: an in-process memory cache storing internal framework metadata such as table fields (`TableFields`) and table lists (`Tables`).

How each cache-clearing method interacts with both stores:

| Method | Affected Cache Store(s) | Effect on `SetTableFields` Metadata |
| --- | --- | --- |
| `ClearCache(ctx, table)` | Only query result caches for `table` in `db.GetCache()` | **Does not affect** registered table field metadata. |
| `ClearTableFields(ctx, table, schema...)` | Only the specified table's entry in `innerMemCache` | **Removes** the registered/cached metadata for that table; the next access re-queries the database. |
| `ClearTableFieldsAll(ctx)` | All table-field entries in `innerMemCache` for the current DB group | **Removes** all registered/cached table field metadata for the current DB group. |
| `ClearCacheAll(ctx)` | **Both** `db.GetCache()` and `innerMemCache` | **Wipes all table field metadata registered via `SetTableFields` as well!** |

:::caution Important: `ClearCacheAll` Also Clears Registered Table Metadata
Internally, `Core.ClearCacheAll(ctx)` clears both `db.GetCache()` and `c.GetInnerMemCache()`, which removes every table field definition previously registered through `SetTableFields()`.
- When you only intend to invalidate cached query results, prefer `ClearCache(ctx, table)` or named invalidation via `CacheOption{Duration: -1, Name: "..."}`.
- If you must call `ClearCacheAll(ctx)` in an environment relying on manual registration or offline SQL building, **re-register your table fields immediately afterward** (e.g., call `initTableFields(ctx)` again).
:::

### Additional Tips

1. **Match DB group, schema, and table prefix**: The metadata cache key encodes `group@schema#table`. Ensure `SetTableFields` is called on the exact `gdb.DB` group, with the matching `schema` and full physical `table` name (including any configured table `prefix`) used by your queries.
2. **Keep schemas in sync after DDL changes**: Manually registered metadata does not automatically detect `ALTER TABLE` changes. After modifying table schemas, re-run `gf gen dao -gt -v` to regenerate `internal/table` files, or call `ClearTableFields()` to reload from the database.
3. **Keep `Index` contiguous**: When writing `map[string]*gdb.TableField` by hand, ensure `Index` values run contiguously from `0` to `len(fields)-1`, because internal helpers such as `Core.HasField` index directly into a slice of length `len(tableFields)` using `v.Index`.

## Related Documentation

- [ORM Senior - SQL Capture](https://goframe.org/en/docs/core/gdb-senior-catch-sql)
- [ORM Model - Query Cache](https://goframe.org/en/docs/core/gdb-chaining-query-cache)
- [Dao/Do/Entity Generating](https://goframe.org/en/docs/cli/gen-dao)
