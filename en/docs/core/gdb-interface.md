---
title: "ORM - Interface"
url: "https://goframe.org/en/docs/core/gdb-interface"
markdown_url: "https://goframe.org/en/docs/core/gdb-interface.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM接口开发"
published: "2024-11-24"
updated: "2026-12-18"
description: "A guide to ORM interface development in GoFrame gdb. Through its extensible DB and Driver interface design, developers can embed Core or an existing official driver and override low-level methods like DoFilter, DoCommit, DoQuery, and DoExec to build custom callbacks or integrate third-party database drivers."
keywords: ["GoFrame", "GoFrame Framework", "ORM Interface", "gdb Module", "DB Interface", "Driver Interface", "Core", "Link Interface", "Open Method", "DoFilter", "DoCommit", "DoQuery", "DoExec", "Database Driver", "Custom Implementation", "Interface Extension"]
---

# ORM - Interface

The `gdb` module features a highly flexible and extensible interface design. By embedding the base `*gdb.Core` struct (or an existing official driver struct), developers can easily customize or override any method defined in the `DB` interface.

## `DB` Interface

Interface documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB)

The `DB` interface is the core abstraction for `ORM` operations and the primary extension point for custom callbacks and database drivers. Key methods for interface development include:

1. **Connection creation method `Open`**:
   - Signature: `Open(config *ConfigNode) (*sql.DB, error)`. Creates and returns the underlying standard library `*sql.DB` connection pool for the specified database node configuration.
2. **`Do*` series overridable low-level methods**:
   - In `GoFrame v2`, the **first parameter of every `Do*` method is `ctx context.Context`**.
   - For all `Do*` methods except `DoCommit`, the **second parameter is `link Link`**. For `DoCommit`, the second parameter is `in DoCommitInput`, with the connection object stored in `in.Link` (note that `in.Link` is `nil` during transaction `Begin`/`Commit`/`Rollback`, where `in.Db` or `in.Tx` is populated instead).
   - In `master-slave` mode, `link` may point to either a master node or a slave node (check via `link.IsOnMaster()` and `link.IsTransaction()`). Be mindful of read/write permissions when operating on `link`, as `slave` nodes are typically read-only.
3. **Pre-execution filtering and unified low-level commit (`DoFilter` and `DoCommit`)**:
   - `DoFilter(ctx context.Context, link Link, sql string, args []any) (newSql string, newArgs []any, err error)`: Called before each `SQL` statement is submitted to the underlying database driver, used for placeholder translation, dialect pagination rewriting, argument filtering, and custom `SQL` preprocessing.
   - `DoCommit(ctx context.Context, in DoCommitInput) (out DoCommitOutput, err error)`: The unified commit entry point for all low-level `SQL` executions, prepared statements, and transaction `Begin`/`Commit`/`Rollback` calls, suited for auditing, custom tracing, metrics, and execution interception.
4. **Complete list of internal `Do*` interface methods** (from `database/gdb/gdb.go`):

```go
DoSelect(ctx context.Context, link Link, sql string, args ...any) (result Result, err error)
DoInsert(ctx context.Context, link Link, table string, data List, option DoInsertOption) (result sql.Result, err error)
DoUpdate(ctx context.Context, link Link, table string, data any, condition string, args ...any) (result sql.Result, err error)
DoDelete(ctx context.Context, link Link, table string, condition string, args ...any) (result sql.Result, err error)
DoQuery(ctx context.Context, link Link, sql string, args ...any) (result Result, err error)
DoExec(ctx context.Context, link Link, sql string, args ...any) (result sql.Result, err error)
DoFilter(ctx context.Context, link Link, sql string, args []any) (newSql string, newArgs []any, err error)
DoCommit(ctx context.Context, in DoCommitInput) (out DoCommitOutput, err error)
DoPrepare(ctx context.Context, link Link, sql string) (*Stmt, error)
```

5. For all other `DB` methods (`CRUD`, convenience queries, transactions, dialect hooks, and type conversion), refer to the `GoDoc` documentation or `database/gdb/gdb.go`.

## `DB` Interface Relationships

![](https://goframe.org/markdown/1f5e48cc947e21dbed2745f69254935a.png)

`GoFrame ORM Relations`

## `Driver` Interface

Interface documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Driver](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Driver)

Custom drivers must implement the following interface:

```go
// Driver is the interface for integrating sql drivers into package gdb.
type Driver interface {
    // New creates and returns a database object for specified database server.
    New(core *Core, node *ConfigNode) (DB, error)
}
```

The `New` method constructs a `DB` implementation for the given `*Core` base instance and `*ConfigNode` configuration. Because `*gdb.Core` already provides default implementations for `DB`, developers only need to embed `*gdb.Core` (or an existing official driver such as `*mysql.Driver`) and override the required methods. When registered via `gdb.Register`, `gdb` automatically wraps the driver with `DriverWrapper` / `DriverWrapperDB`, providing built-in in-memory caching for `TableFields` and automatic record value conversion in `DoInsert`.

## Documentation

## Directory Index

- [ORM Interface - Callback](https://goframe.org/en/docs/core/gdb-interface-callback.md): When developing custom ORM interfaces in GoFrame, you can embed an official driver such as mysql.Driver and override…
- [ORM Interface - Driver](https://goframe.org/en/docs/core/gdb-interface-driver.md): A complete guide to developing and registering custom ORM database drivers in GoFrame. Covers embedding *gdb.Core to…
