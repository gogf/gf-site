---
title: "ORM Interface - Driver"
url: "https://goframe.org/en/docs/core/gdb-interface-driver"
markdown_url: "https://goframe.org/en/docs/core/gdb-interface-driver.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM接口开发"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to developing and registering custom ORM database drivers in GoFrame. Covers embedding *gdb.Core to implement gdb.Driver and gdb.DB, automatic TableFields caching via DriverWrapperDB, and the full set of execution, dialect metadata, and type-conversion extension methods for non-MySQL databases."
keywords: ["GoFrame", "GoFrame Framework", "Database Driver", "Custom Driver", "Interface Development", "Driver Development", "gdb Module", "Driver Interface", "DB Interface", "DriverWrapperDB", "Dialect Extension", "FormatUpsert", "DoFilter", "TableFields", "OrderRandomFunction", "FormatPartitionClause"]
---

# ORM Interface - Driver

The driver architecture of GoFrame's `gdb` component keeps upper-layer `ORM` operations completely uniform: switching to another database requires only changing the driver type in configuration.

With `gdb`'s interface design, developers can integrate third-party databases not natively bundled or customize existing official drivers. Building a `gdb` driver does not mean writing a database wire protocol from scratch—instead, you wrap an existing Go `database/sql` driver and adapt its SQL dialect via `gdb.Driver` and `gdb.DB`.

## Driver Registration

After implementing `gdb.Driver`, register your custom driver with `gdb.Register`:

```go
// Register registers custom database driver to gdb.
func Register(name string, driver Driver) error
```

The driver `name` can be a brand-new name or an existing one (such as `mysql`, `pgsql`, `mssql`, `oracle`, etc.). Registering a driver under an existing name overwrites the previous registration.

:::note Automatic `DriverWrapperDB` Capabilities
Internally, `gdb.Register` wraps your driver with `DriverWrapper` and `DriverWrapperDB` (see `database/gdb/gdb_driver_wrapper.go` and `database/gdb/gdb_driver_wrapper_db.go`), automatically providing:

1. **In-Memory Caching for `TableFields`**: `DriverWrapperDB.TableFields` validates the table name, marks the context as internal metadata SQL, and caches the returned `map[string]*TableField` in `Core`'s `innerMemCache` (keyed by `group@schema#table`, non-expiring for the process lifetime). **Custom drivers do not need to implement their own `TableFields` cache.**
2. **Internal SQL Marking for `Tables`**: `DriverWrapperDB.Tables` injects the internal-SQL context key so metadata queries do not interfere with `CatchSQL`.
3. **Pre-Insert Validation and Conversion in `DoInsert`**: `DriverWrapperDB.DoInsert` rejects empty insert lists and invokes `Core.ConvertDataForRecord` on every record before delegating to the driver's `DoInsert`.
:::

## Driver Implementation

Refer to GoFrame's 12+ official drivers for production reference implementations: [https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers)

When writing a custom driver in an external package, embed `*gdb.Core` and implement `gdb.Driver` (following the same naming and structure as `mysql.Driver` in `contrib/drivers/mysql/mysql.go`):

```go
package mydriver

import (
    "context"
    "database/sql"

    "github.com/gogf/gf/v2/database/gdb"
)

// Driver is a custom database driver embedding *gdb.Core to reuse default DB behavior.
type Driver struct {
    *gdb.Core
}

func init() {
    if err := gdb.Register("mydriver", New()); err != nil {
        panic(err)
    }
}

// New creates and returns a driver implementing gdb.Driver.
func New() gdb.Driver {
    return &Driver{}
}

// New creates and returns a DB instance for the specified Core and ConfigNode.
func (d *Driver) New(core *gdb.Core, node *gdb.ConfigNode) (gdb.DB, error) {
    return &Driver{
        Core: core,
    }, nil
}

// GetChars returns the left and right identifier quote characters for this dialect.
func (d *Driver) GetChars() (charLeft string, charRight string) {
    return "`", "`"
}

// Open creates and returns the underlying standard *sql.DB connection pool.
func (d *Driver) Open(config *gdb.ConfigNode) (*sql.DB, error) {
    // Build the DSN from config and open via sql.Open(...)
    return sql.Open("mysql", config.Link)
}

// Tables retrieves and returns all table names in the current or specified schema.
func (d *Driver) Tables(ctx context.Context, schema ...string) (tables []string, err error) {
    // Query table names using the target database dialect
    return nil, nil
}

// TableFields retrieves and returns field metadata for the specified table.
// Note: DriverWrapperDB automatically caches the returned map in memory.
func (d *Driver) TableFields(
    ctx context.Context, table string, schema ...string,
) (fields map[string]*gdb.TableField, err error) {
    // Query column metadata using the target database dialect and return map[string]*gdb.TableField
    return nil, nil
}
```

:::tip Reusing Compatible Dialects
If your target database is protocol-compatible with an existing official driver (for example, `MariaDB`, `TiDB`, and `OceanBase` with `MySQL`), embed `*mysql.Driver` instead of `*gdb.Core` and override only the differing methods.
:::

## Required Core Interface Methods

Every new database driver should implement at least these 4 core methods:

| Method Signature | Description |
| --- | --- |
| `Open(config *gdb.ConfigNode) (*sql.DB, error)` | Builds the dialect `DSN` from node configuration and opens the underlying `*sql.DB` connection pool. |
| `GetChars() (charLeft string, charRight string)` | Returns the left and right identifier quote characters (e.g., `` "`","`" `` for `MySQL`, `"\""`, `"\""` for `PgSQL`/`Oracle`/`DM`, `"["`, `"]"` for `MSSQL`). |
| `Tables(ctx context.Context, schema ...string) (tables []string, err error)` | Queries and returns all table names in the current or specified schema (also used by `gf gen dao`). |
| `TableFields(ctx context.Context, table string, schema ...string) (map[string]*gdb.TableField, error)` | Queries and returns column metadata (`Index`, `Name`, `Type`, `Null`, `Key`, `Default`, `Extra`, `Comment`); automatically cached by `DriverWrapperDB`. |

## Optional Dialect Extension Methods

`*gdb.Core` defaults to `MySQL`-style syntax. When building a non-`MySQL` driver (such as `PostgreSQL`, `Oracle`, `SQL Server`, `DM`, `GaussDB`, `SQLite`, or `ClickHouse`), override the following `DB` methods as needed:

### 1. Execution and Write Overrides

| Method Signature | Description |
| --- | --- |
| `DoFilter(ctx context.Context, link gdb.Link, sql string, args []any) (newSql string, newArgs []any, err error)` | Rewrites SQL and arguments prior to execution, such as converting `?` placeholders to `$1`/`@p1`/`:1` or translating `LIMIT`/`OFFSET` pagination syntax. |
| `DoInsert(ctx context.Context, link gdb.Link, table string, data gdb.List, option gdb.DoInsertOption) (result sql.Result, err error)` | Customizes bulk inserts and `Save`/`Replace`/`InsertIgnore` SQL generation (e.g., `MERGE INTO` on `Oracle`/`MSSQL`/`DM`, or batch inserts on `ClickHouse`). |
| `FormatUpsert(columns []string, list gdb.List, option gdb.DoInsertOption) (string, error)` | Customizes the upsert clause emitted by `Save`. Defaults to MySQL `ON DUPLICATE KEY UPDATE`; `PostgreSQL`/`SQLite` override it to emit `ON CONFLICT (...) DO UPDATE SET ...`. |
| `DoExec(ctx context.Context, link gdb.Link, sql string, args ...any) (result sql.Result, err error)` | Overrides write execution—for instance, appending `RETURNING` on `PostgreSQL`, `OUTPUT INSERTED` on `MSSQL`, or handling identity returns on `Oracle`/`DM` to support `LastInsertId`. |
| `DoCommit(ctx context.Context, in gdb.DoCommitInput) (out gdb.DoCommitOutput, err error)` | Overrides the lowest-level commit entry point for dialect-specific execution, prepared statements, or transaction behavior (see [ORM Interface - Callback](https://goframe.org/en/docs/core/gdb-interface-callback)). |

### 2. Dialect Metadata and Clause Methods

| Method Signature | Default (`Core`) | Description and Typical Overrides |
| --- | --- | --- |
| `OrderRandomFunction() string` | `"RAND()"` | Returns the SQL random ordering function for `Model.OrderRandom()`. `PgSQL`/`SQLite`/`GaussDB` return `"RANDOM()"`; `Oracle` returns `"DBMS_RANDOM.VALUE()"`. |
| `GetBoolLiteral(v bool) string` | `"1"` / `"0"` | Returns the SQL boolean literal. Strict-boolean dialects (`PgSQL`, `GaussDB`, `ClickHouse`) override to return `"true"` / `"false"`. |
| `GetLockSharedClause() string` | `"LOCK IN SHARE MODE"` (`gdb.LockInShareMode`) | Returns the shared row-lock clause emitted by `Model.LockShared()`. `PgSQL`/`GaussDB` override to return `"FOR SHARE"` (`gdb.LockForShare`). |
| `FormatPartitionClause(partitions []string) string` | `""` (empty string) | Returns the partition selection clause emitted by `Model.Partition()`. `mysql.Driver` (and drivers embedding it: `MariaDB`, `TiDB`, `OceanBase`) emits `` PARTITION (`p0`,`p1`) ``; unsupported dialects keep the empty default so SQL is not misparsed. |
| `FoldIdentifier(name string) string` | Returns `name` unchanged | Folds unquoted identifiers to the letter case stored by the database so field names match `TableFields`. `Oracle`/`DM`/`MSSQL` override with `strings.ToUpper(name)`. |
| `GetTableNameForFields(table string) string` | Bare name of the first table | Extracts the table name passed to `TableFields` from a model table expression (e.g., `"user u"` or `"owner.user u"`). `Oracle`/`DM`/`MSSQL` override to preserve qualified `"owner.table"` names. |

### 3. Type Mapping and Value Conversion Methods

| Method Signature | Description |
| --- | --- |
| `CheckLocalTypeForField(ctx context.Context, fieldType string, fieldValue any) (gdb.LocalType, error)` | Maps a database column type string to `gdb.LocalType` (e.g., `LocalTypeInt64`, `LocalTypeJsonb`, `LocalTypeUUID`), used by both runtime conversion and `gf gen dao`. |
| `ConvertValueForField(ctx context.Context, fieldType string, fieldValue any) (any, error)` | Converts a Go value into a driver-compatible argument before writing (`INSERT`/`UPDATE`) according to the target field type. |
| `ConvertValueForLocal(ctx context.Context, fieldType string, fieldValue any) (any, error)` | Converts a value read from the database into an idiomatic Go type according to the database field type name. |
| `ConvertColumnValueForLocal(ctx context.Context, columnType *sql.ColumnType, fieldValue any) (any, error)` | Converts a scanned result-set column value using full `*sql.ColumnType` metadata (defaults to checking `ScanType()` and falling back to `ConvertValueForLocal`; `Oracle`/`DM` override this for types like `NUMBER` whose reported `ScanType` does not reflect actual integer/decimal semantics). |
