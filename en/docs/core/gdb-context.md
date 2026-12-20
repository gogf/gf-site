---
title: "ORM - Context"
url: "https://goframe.org/en/docs/core/gdb-context"
markdown_url: "https://goframe.org/en/docs/core/gdb-context.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to context.Context propagation in GoFrame ORM, covering DB.Ctx and Model.Ctx chaining, request timeout control via native DB.Query, distributed trace propagation, standard SQL debug log output format, and context helper functions including gdb.WithDB, DBFromCtx, WithTX, WithoutTX, and TXFromCtx."
keywords: ["GoFrame", "GoFrame Framework", "ORM Context", "gdb", "context", "DB.Ctx", "Model.Ctx", "WithDB", "DBFromCtx", "WithTX", "WithoutTX", "TXFromCtx", "Request Timeout", "Tracing", "Nested Transactions", "SQL Logging"]
---

# ORM - Context

`ORM` fully supports passing custom `context.Context` values for asynchronous `IO` timeout control, context metadata propagation (especially `OpenTelemetry` tracing), and nested transaction propagation.

## Binding Context

In `gdb`, context can be passed in two ways:

1. **Chaining `Ctx` method**: Call `Ctx` on a `gdb.DB` interface or `*gdb.Model` instance to return a shallow copy bound to `ctx` (applies only to the current chain without mutating the shared singleton):

```go
// Method on gdb.DB interface
type DB interface {
    Ctx(ctx context.Context) DB
    // ...
}

// Chaining method on *gdb.Model
func (m *Model) Ctx(ctx context.Context) *Model
```

2. **Direct parameter on raw `DB` methods**: Native `DB` methods such as `DB.Query`, `DB.Exec`, `DB.Insert`, `DB.Update`, and `DB.Delete` accept `ctx context.Context` explicitly as their first argument:

```go
// Native query and execution signatures on gdb.DB
Query(ctx context.Context, sql string, args ...any) (Result, error)
Exec(ctx context.Context, sql string, args ...any) (sql.Result, error)
```

## Request Timeout Control

The example below demonstrates controlling the execution timeout of a single `SQL` query using `context.WithTimeout`:

```go
package main

import (
    "context"
    "fmt"
    "time"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    ctx, cancel := context.WithTimeout(context.Background(), time.Second)
    defer cancel()

    // Native DB.Query takes ctx as its first argument
    _, err := g.DB().Query(ctx, "SELECT SLEEP(10)")
    fmt.Println(err)
}
```

Because `SLEEP(10)` runs for 10 seconds while the context expires after 1 second, the execution times out with output similar to:

```text
context deadline exceeded, SELECT SLEEP(10)
```

For `Model` chaining operations, pass the timeout context via `.Ctx(ctx)`:

```go
_, err := g.DB().Model("user").Ctx(ctx).All()
```

## Trace Information

Context values can also carry tracing spans (for example, created with `gctx.New()` or propagated from HTTP/gRPC requests). When `ORM` debug logging is enabled, the logging component automatically prints the `TraceID` alongside each `SQL` statement. For details, see [Service Tracing](https://goframe.org/en/docs/obs/tracing).

## Model Context Operations

The following example shows passing a `TraceID`-bearing context through `Model.Ctx` with debug logging enabled:

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    _, err := g.DB().Model("user").Ctx(ctx).All()
    if err != nil {
        panic(err)
    }
}
```

With `debug: true`, the terminal log output (formatted by `Core.writeSqlToLogger` with duration, group name, schema name, affected rows, and an optional `[txid:N]` marker when inside a transaction) looks like:

```text
2026-01-20 14:32:18.349 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  5 ms] [default] [test] [rows:0  ] SHOW FULL COLUMNS FROM `user`
2026-01-20 14:32:18.354 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  5 ms] [default] [test] [rows:100] SELECT * FROM `user`
```

:::tip
The ``SHOW FULL COLUMNS FROM `user` `` query is executed automatically by `ORM` on the first access to a table to fetch column metadata and cache it in memory. If you want to skip runtime catalog queries (such as for cold-start optimization, offline testing, or customized databases), see [ORM Senior - Table Fields Registration](https://goframe.org/en/docs/core/gdb-senior-table-fields).
:::

## Context Helper Functions

The `gdb` package exports helper functions for injecting, retrieving, and stripping `DB` and `TX` objects from `context.Context`, enabling clean cross-layer propagation and fine-grained transaction control:

```go
// Injects db into ctx and returns a new context; returns ctx unchanged if db is nil.
func WithDB(ctx context.Context, db DB) context.Context

// Retrieves the DB object previously injected into ctx; returns nil if absent.
func DBFromCtx(ctx context.Context) DB

// Injects tx (keyed by its group name) and its logger txid into ctx.
func WithTX(ctx context.Context, tx TX) context.Context

// Removes the transaction object and logger txid for the specified group from ctx.
func WithoutTX(ctx context.Context, group string) context.Context

// Retrieves the active (non-closed) TX for the specified group from ctx; returns nil if absent or closed.
func TXFromCtx(ctx context.Context, group string) TX
```

### Usage Example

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

    // 1. Inject and retrieve a DB object
    ctx = gdb.WithDB(ctx, g.DB())
    if db := gdb.DBFromCtx(ctx); db != nil {
        fmt.Println("db group:", db.GetGroup())
    }

    // 2. Inspect or detach a transaction inside a transaction closure
    err := g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
        // Retrieve the active transaction for the current group
        if currentTx := gdb.TXFromCtx(ctx, g.DB().GetGroup()); currentTx != nil {
            fmt.Println("in active transaction")
        }

        // Detach the current group's transaction if a sub-operation (e.g., audit logging)
        // must execute non-transactionally and not roll back with the outer transaction
        nonTxCtx := gdb.WithoutTX(ctx, g.DB().GetGroup())
        _, err := g.DB().Model("audit_log").Ctx(nonTxCtx).Data(g.Map{
            "action": "create_order",
        }).Insert()
        return err
    })
    if err != nil {
        panic(err)
    }
}
```

## Nested Transaction Support

Nested transactions and transaction propagation rely on passing `context.Context` down the call stack. For details, see [ORM - Transaction](https://goframe.org/en/docs/core/gdb-transaction).
