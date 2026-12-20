---
title: "ORM Senior - SQL Capture"
url: "https://goframe.org/en/docs/core/gdb-senior-catch-sql"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-catch-sql.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to SQL capture and SQL generation in GoFrame ORM, covering gdb.CatchSQL for recording executed SQL statements within a closure, gdb.ToSQL for previewing the final SQL without committing it, consistent schema and output examples, how ToSQL queries uncached table metadata, and how to pair ToSQL with Core.SetTableFields for completely offline SQL generation."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "CatchSQL", "ToSQL", "SQL Capture", "SQL Generation", "SQL Preview", "Offline SQL", "SetTableFields", "Table Metadata", "innerMemCache", "SQL Debugging", "Context"]
---

# ORM Senior - SQL Capture

:::warning
Please note how `SQL` capture works in the framework: any **SQL statement template** and **SQL execution arguments** produced by ORM operations are intercepted before being submitted to the underlying database engine and automatically formatted into a human-readable string for **reference and debugging purposes only**. It is not the exact raw statement sent to the database engine. Captured `SQL` strings match the statements printed when `ORM` debug mode is enabled, as both are produced by the same formatting component.
:::

## `CatchSQL`

You can use `gdb.CatchSQL` to capture all `SQL` statements actually executed within a given closure. Its signature is:

```go
// CatchSQL catches and returns all sql statements that are EXECUTED in given closure function.
// Be caution that, all the following sql statements should use the context object passing by function `f`.
func CatchSQL(ctx context.Context, f func(ctx context.Context) error) (sqlArray []string, err error)
```

`CatchSQL` runs `SQL` operations inside the closure `f`, records every executed statement, and returns them as a `[]string`. Make sure every `SQL` operation inside the closure uses the `ctx` argument passed into `f`; otherwise, those statements will not be captured.

Example:

`user.sql`

```sql
CREATE TABLE `user` (
    `id`         int(10) unsigned NOT NULL AUTO_INCREMENT,
    `passport`   varchar(45) NULL,
    `password`   char(32) NULL,
    `nickname`   varchar(45) NULL,
    `created_at` datetime NULL,
    `updated_at` datetime NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

`main.go`

```go
package main

import (
    "context"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/gtime"
)

type User struct {
    Id        int
    Passport  string
    Password  string
    Nickname  string
    CreatedAt *gtime.Time
    UpdatedAt *gtime.Time
}

func initUser(ctx context.Context) error {
    _, err := g.Model("user").Ctx(ctx).Data(User{
        Id:       1,
        Passport: "john",
        Password: "12345678",
        Nickname: "John",
    }).Insert()
    return err
}

func main() {
    var ctx = gctx.New()
    sqlArray, err := gdb.CatchSQL(ctx, func(ctx context.Context) error {
        return initUser(ctx)
    })
    if err != nil {
        panic(err)
    }
    g.Dump(sqlArray)
}
```

Terminal output after execution:

```text
[
    "SHOW FULL COLUMNS FROM `user`",
    "INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`created_at`,`updated_at`) VALUES(1,'john','12345678','John','2023-12-19 21:43:57','2023-12-19 21:43:57') ",
]
```

The first statement (``SHOW FULL COLUMNS FROM `user` ``) is the automatic column metadata lookup executed the first time the `user` table is accessed. The metadata is cached permanently in `Core.innerMemCache`, so subsequent operations against the same table will not issue this query again.

## `ToSQL`

You can use `gdb.ToSQL` to format an `ORM` operation into its resulting `SQL` statement without actually committing the business `SQL` to the database. Its signature is:

```go
// ToSQL formats and returns the last one of sql statements in given closure function
// WITHOUT TRULY EXECUTING IT.
// Be caution that, all the following sql statements should use the context object passing by function `f`.
func ToSQL(ctx context.Context, f func(ctx context.Context) error) (sql string, err error)
```

`ToSQL` evaluates all `SQL` operations inside the closure without committing them and returns only the last generated `SQL` statement as a `string`. Again, make sure every `SQL` operation inside the closure uses the `ctx` argument passed into `f`; otherwise, it will not be recorded.

Example (using the same `user.sql` table schema above):

`main.go`

```go
package main

import (
    "context"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/gtime"
)

type User struct {
    Id        int
    Passport  string
    Password  string
    Nickname  string
    CreatedAt *gtime.Time
    UpdatedAt *gtime.Time
}

func initUser(ctx context.Context) error {
    _, err := g.Model("user").Ctx(ctx).Data(User{
        Id:       1,
        Passport: "john",
        Password: "12345678",
        Nickname: "John",
    }).Insert()
    return err
}

func main() {
    var ctx = gctx.New()
    sql, err := gdb.ToSQL(ctx, func(ctx context.Context) error {
        return initUser(ctx)
    })
    if err != nil {
        panic(err)
    }
    g.Dump(sql)
}
```

Terminal output after execution:

```text
"INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`created_at`,`updated_at`) VALUES(1,'john','12345678','John','2023-12-19 21:49:21','2023-12-19 21:49:21') "
```

### Table Metadata Lookup & Offline `ToSQL` Usage

:::note
Although `gdb.ToSQL` does not commit business `SQL` statements (it sets `CatchSQLManager.DoCommit = false`), if the target table's column metadata is not yet cached in `Core.innerMemCache`, `TableFields()` will still **connect to the database once to fetch the table schema** (e.g., ``SHOW FULL COLUMNS FROM `user` `` on `MySQL`) in order to perform field filtering, primary key resolution, and soft-time maintenance. This happens because `DriverWrapperDB.TableFields` marks internal metadata queries with `ctxKeyInternalProducedSQL`, allowing them to execute even inside `ToSQL`. Because `ToSQL` pops and returns only the last captured entry, the returned string still contains only your business `SQL`.
:::

If you need to invoke `gdb.ToSQL` **completely offline without a live database connection** (such as in SQL-builder unit tests or offline SQL auditing tools), pre-register the table's column metadata via `Core.SetTableFields` so `TableFields()` hits `innerMemCache` directly and never connects to the database:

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

    // Pre-register table field metadata so ToSQL does not query the database catalog
    err = db.GetCore().SetTableFields(ctx, "user", map[string]*gdb.TableField{
        "id":       {Index: 0, Name: "id", Type: "int(10) unsigned", Key: "PRI"},
        "nickname": {Index: 1, Name: "nickname", Type: "varchar(45)"},
    })
    if err != nil {
        panic(err)
    }

    sqlStr, err := gdb.ToSQL(ctx, func(ctx context.Context) error {
        _, err := db.Model("user").Ctx(ctx).
            Data(g.Map{"nickname": "John"}).
            WherePri(1).
            Update()
        return err
    })
    if err != nil {
        panic(err)
    }
    fmt.Println(sqlStr)
    // Output: UPDATE `user` SET `nickname`='John' WHERE `id`=1
}
```

For full details on manual table metadata registration and automated code generation with `gf gen dao -genTable`, see [ORM Senior - Table Fields Registration](https://goframe.org/en/docs/core/gdb-senior-table-fields).
