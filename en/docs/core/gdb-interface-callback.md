---
title: "ORM Interface - Callback"
url: "https://goframe.org/en/docs/core/gdb-interface-callback"
markdown_url: "https://goframe.org/en/docs/core/gdb-interface-callback.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM接口开发"
published: "2024-11-24"
updated: "2026-12-18"
description: "When developing custom ORM interfaces in GoFrame, you can embed an official driver such as mysql.Driver and override DoCommit, DoFilter, DoQuery, or DoExec for SQL auditing, logging, and authorization checks. This guide provides a safe DoCommit example and details critical caveats such as nil in.Link during transaction lifecycle calls and read-only slave nodes."
keywords: ["GoFrame", "GoFrame Framework", "ORM Interface", "gdb Interface", "Custom Callback", "DoCommit", "DoFilter", "DoQuery", "DoExec", "SQL Auditing", "Logging", "Authorization", "Database Driver", "mysql.Driver", "DoCommitInput", "Master-Slave"]
---

# ORM Interface - Callback

## Introduction

Custom callback handling is the most common form of `ORM` interface extension. By embedding an existing driver (such as `mysql.Driver`) and **overriding and extending** specific low-level methods, you can inject custom behavior without touching business logic. As shown in the interface relationship diagram ([ORM - Interface](https://goframe.org/en/docs/core/gdb-interface)), all `SQL` statements and transaction operations flow through `DoFilter`, `DoQuery`, `DoExec`, and the unified low-level commit entry point `DoCommit`, allowing you to intercept at the most appropriate layer.

Typical use cases include:

- `SQL` auditing and slow-query recording or alerting;
- Unified authorization, multi-tenant guards, or dangerous `SQL` interception;
- Custom tracing attributes, metrics reporting, or dialect-specific adaptations.

## Example Usage

The following example embeds the official `mysql.Driver` and overrides `DoCommit` to record executed `SQL` statements, latency, timestamp, and error details into a `monitor` table for auditing:

```go
package driver

import (
    "context"

    "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/os/gtime"
)

// MyDriver is an example custom database driver.
// It embeds the official *mysql.Driver and overrides DoCommit so that all
// low-level SQL executions pass through MyDriver.DoCommit before delegating
// to d.Driver.DoCommit.
type MyDriver struct {
    *mysql.Driver
}

var (
    // customDriverName is the custom driver name used for registration.
    customDriverName = "MyDriver"
)

func init() {
    // Register the custom driver during package initialization so it can be referenced in config.
    if err := gdb.Register(customDriverName, &MyDriver{}); err != nil {
        panic(err)
    }
}

// New creates and returns a custom MySQL database object implementing gdb.Driver.
func (d *MyDriver) New(core *gdb.Core, node *gdb.ConfigNode) (gdb.DB, error) {
    return &MyDriver{
        Driver: &mysql.Driver{
            Core: core,
        },
    }, nil
}

// DoCommit is the unified low-level entry point for SQL execution and transaction lifecycle calls.
func (d *MyDriver) DoCommit(ctx context.Context, in gdb.DoCommitInput) (out gdb.DoCommitOutput, err error) {
    tsMilliStart := gtime.TimestampMilli()
    // Call d.Driver.DoCommit instead of d.Core.DoCommit so embedded driver logic is not bypassed.
    out, err = d.Driver.DoCommit(ctx, in)
    tsMilliFinished := gtime.TimestampMilli()

    // Filter operation types to audit.
    // Note: For transaction Begin (SqlTypeBegin), Commit (SqlTypeTXCommit), and Rollback (SqlTypeTXRollback),
    // in.Link is nil (only in.Db or in.Tx is set); never dereference in.Link unconditionally.
    switch in.Type {
    case gdb.SqlTypeExecContext,
        gdb.SqlTypeQueryContext,
        gdb.SqlTypeStmtExecContext,
        gdb.SqlTypeStmtQueryContext,
        gdb.SqlTypeStmtQueryRowContext:
        // Obtain the underlying standard *sql.DB master connection via d.Master():
        // 1. In master-slave setups, read queries have in.Link pointing to a read-only slave node;
        // 2. Calling *sql.DB.ExecContext directly bypasses gdb.DoCommit, avoiding infinite recursion and deadlocks;
        // 3. Keeps audit logs independent of business transaction rollbacks.
        master, masterErr := d.Master()
        if masterErr == nil && master != nil {
            errMsg := ""
            if err != nil {
                errMsg = err.Error()
            }
            _, _ = master.ExecContext(
                ctx,
                "INSERT INTO `monitor`(`sql`,`cost`,`time`,`error`) VALUES(?,?,?,?)",
                gdb.FormatSqlWithArgs(in.Sql, in.Args),
                tsMilliFinished-tsMilliStart,
                gtime.Now().String(),
                errMsg,
            )
        }
    }
    return
}
```

In the example above, `gdb.Register("MyDriver", &MyDriver{})` registers a custom driver name inside `init`. If you want to transparently replace the default `MySQL` driver across your application, register it with `gdb.Register("mysql", &MyDriver{})`.

:::tip
The driver name `mysql` corresponds to `mysql.Driver` in the official driver package `github.com/gogf/gf/contrib/drivers/mysql/v2`.
:::

Because this example registers a new driver name `MyDriver`, specify `MyDriver` as the driver type prefix in your database configuration:

```yaml
database:
  default:
    - link: "MyDriver:root:12345678@tcp(127.0.0.1:3306)/user"
```

## `DoCommitInput` and `SqlType` Reference

When overriding `DoCommit`, be aware of which fields in `DoCommitInput` are populated for each `gdb.SqlType` to prevent nil-pointer panics:

| `gdb.SqlType` Constant | Description | Populated Underlying Field(s) | Can `in.Link` Be `nil`? |
| --- | --- | --- | --- |
| `SqlTypeBegin` | Transaction begin (`BEGIN`) | `in.Db` (`*sql.DB`) | **Yes (`nil`)** |
| `SqlTypeTXCommit` | Transaction commit (`COMMIT`) | `in.Tx` (`*sql.Tx`) | **Yes (`nil`)** |
| `SqlTypeTXRollback` | Transaction rollback (`ROLLBACK`) | `in.Tx` (`*sql.Tx`) | **Yes (`nil`)** |
| `SqlTypeExecContext` | Write execution (`INSERT`/`UPDATE`/`DELETE`, etc.) | `in.Link` | No |
| `SqlTypeQueryContext` | Query execution (`SELECT`, etc.) | `in.Link` | No |
| `SqlTypePrepareContext` | Prepared statement creation | `in.Link` | No |
| `SqlTypeStmtExecContext` | Prepared statement execution | `in.Stmt`, `in.Link` | No |
| `SqlTypeStmtQueryContext` | Prepared statement multi-row query | `in.Stmt`, `in.Link` | No |
| `SqlTypeStmtQueryRowContext` | Prepared statement single-row query | `in.Stmt`, `in.Link` | No |

## Notes

1. **Never Dereference `in.Link` Unconditionally**: During `SqlTypeBegin`, `SqlTypeTXCommit`, and `SqlTypeTXRollback`, `in.Link` is `nil`. Always check `in.Type` or `in.Link != nil` before accessing `in.Link`.
2. **Respect Master-Slave Read/Write Roles**: In master-slave mode, `in.Link` for read queries (`SqlTypeQueryContext`) points to a read-only slave node (`in.Link.IsOnMaster() == false`), so running `INSERT` through `in.Link.ExecContext` will fail. Use `d.Master()` (raw `*sql.DB`) or a dedicated audit database configuration group for writing audit records.
3. **Avoid Infinite Recursion and Deadlocks**: Inside low-level methods (`DoCommit`, `DoQuery`, `DoExec`, `DoFilter`), do not invoke high-level `ORM` methods on the same driver (such as `g.DB().Exec(...)` or `d.Exec(...)`), as they re-enter `DoCommit` and cause infinite recursion or pool deadlocks. Use `in.Link` (after verifying non-`nil` and role) or the raw `*sql.DB` returned by `d.Master()`.
4. **Delegate to the Embedded Driver**: When embedding a concrete driver such as `*mysql.Driver`, call `d.Driver.DoCommit(ctx, in)` rather than `d.Core.DoCommit(ctx, in)` so that driver-specific `DoCommit` implementations (for example in `oracle`, `dm`, or `clickhouse`) are not bypassed.
5. **Convert `error` Arguments to `string`**: Standard `database/sql` `ExecContext` does not accept raw `error` values as query arguments; convert non-`nil` errors via `err.Error()` before passing them.
