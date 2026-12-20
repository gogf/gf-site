---
title: "ORM - FAQ"
url: "https://goframe.org/en/docs/core/gdb-faq"
markdown_url: "https://goframe.org/en/docs/core/gdb-faq.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM"
published: "2024-11-24"
updated: "2026-12-18"
description: "Frequently asked questions and solutions for GoFrame ORM (gdb), covering multi-statement SQL file execution, driver bad connection tuning with maxLifeTime and maxIdleTime, dryRun blocking writes, missing database driver imports, WHERE 0=1 from empty slices, MySQL utf8mb4 emoji encoding, and built-in UUID support plus custom converters via gdb.GetConverter."
keywords: ["GoFrame", "GoFrame Framework", "ORM FAQ", "gdb", "Connection Pool", "maxLifeTime", "maxIdleTime", "bad connection", "Database Driver", "dryRun", "WHERE 0=1", "utf8mb4", "UUID", "gdb.GetConverter", "RegisterTypeConverterFunc", "multiStatements"]
---

# ORM - FAQ

## Can `ORM` Execute a SQL File Directly?

1. For security reasons, underlying database drivers typically disallow executing multiple `SQL` statements in a single call by default. You can read the `SQL` file, split it into individual statements by `;`, and execute each statement with `Exec`.
2. Alternatively, if you want the underlying driver to execute multiple `SQL` statements in a single call, enable the corresponding driver option. For `MySQL`, add `multiStatements=true` to `link` or `extra` (see [go-sql-driver/mysql multiStatements](https://github.com/go-sql-driver/mysql#multistatements)):

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test?charset=utf8mb4&parseTime=True&loc=Local&multiStatements=true"
```

## `driver: bad connection`

![](https://goframe.org/markdown/7b384b6f57115b11938d9c0a30dde732.png)

This error usually occurs when an idle connection cached in the local connection pool has already been closed by the database server (or an intermediate proxy/firewall). Check and tune these two connection pool settings:

1. **`maxLifeTime`** (`ConfigNode.MaxConnLifeTime`, default `30s`): Ensure it is shorter than the database server's idle/connection timeout (such as MySQL's `wait_timeout`).
2. **`maxIdleTime`** (`ConfigNode.MaxIdleConnTime`, added in `v2.10`, default `0` meaning no idle timeout): Set `maxIdleTime` in `config.yaml` (also accepts `maxIdleConnTime`) or call `db.SetMaxIdleConnTime(d time.Duration)` in code so idle connections are proactively closed before the server drops them.

For complete connection pool and client settings, see [ORM Configuration - File](https://goframe.org/en/docs/core/gdb-config-file).

## `update/insert` Operations Do Not Take Effect

Check whether dry-run mode (`dryRun`) was accidentally enabled in your configuration file:

```yaml
database:
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/test"
    dryRun: false # Remove this key or explicitly set it to false
```

When `dryRun` is `true` (or any truthy non-empty value), `ORM` executes `SELECT` queries only and skips all `INSERT`/`UPDATE`/`DELETE` writes. Delete the option or set it to `false`.

## `cannot find database driver for specified database type "xxx", did you misspell type name "xxx" or forget importing the database driver?`

The required database driver package has not been imported (or the `type` value in configuration is misspelled).

Starting from `GoFrame v2.1`, all official database drivers are standalone community modules that must be blank-imported in your application entry point (such as `main.go`):

```go
import _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
```

:::tip
If you use the CGO SQLite driver (`contrib/drivers/sqlitecgo/v2`), the registered driver type name is still **`sqlite`**, not `sqlitecgo`.
:::

For import paths and details of all 12 official drivers, see:

- [ORM - Drivers & Features](https://goframe.org/en/docs/core/gdb-drivers)
- [https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers)

## `WHERE 0=1` Appears in `SQL` Statements When `DEBUG` Logging Is Enabled

`WHERE 0=1` is generated when an `IN` condition receives an empty array/slice (length `0`). `ORM` refuses to silently drop empty slice conditions—doing so could turn a filtered query or update/delete into an unfiltered full-table operation—so it emits `0=1` safely.

If your business logic intentionally wants to omit empty slice conditions, explicitly call `OmitEmpty()` or `OmitEmptyWhere()` on the model chain.

## Emoji Encoding Garbled When Querying `MySQL`

![](https://goframe.org/markdown/867e951b823bb2652a6b7d62f70a1ff3.png)

Solution: Set `charset` to `utf8mb4` in `config.yaml` (the default is `utf8`):

```yaml
database:
  default:
    link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test?charset=utf8mb4&parseTime=true&loc=Local"
```

If using discrete fields, set `charset: "utf8mb4"`. Also verify that all three server-side levels in `MySQL` use `utf8mb4`:

- Database charset is `utf8mb4`
- Table charset is `utf8mb4`
- Text column charset is `utf8mb4`

## How to Support `UUID` Database Columns

### 1. Built-In Native `UUID` Support in Official Drivers

The following official drivers already include native `github.com/google/uuid` support **out of the box with no custom converter required**:

- **`pgsql`**: `uuid` maps to `uuid.UUID`; `uuid[]` maps to `[]uuid.UUID`.
- **`gaussdb`**: `uuid` maps to `uuid.UUID`; `uuid[]` maps to `[]uuid.UUID`.
- **`mssql`**: `uniqueidentifier` maps to `uuid.UUID` (automatically handling SQL Server's mixed byte-order wire layout).
- **`clickhouse`**: Writing supports `uuid.UUID` natively.

For complete driver type mappings, see [ORM - Drivers & Features](https://goframe.org/en/docs/core/gdb-drivers).

### 2. Registering Custom `UUID` (or Other Type) Converters Correctly

If you want to convert between `uuid.UUID` and `string` (or other custom types) during `Scan`/`Struct`/`Structs`, or extend conversion behavior for other drivers/column types, register custom converter functions on `gdb`'s converter.

:::warning
**Important**: `Record.Struct`, `Result.Structs`, and `Model.Scan` use **`gdb`'s own isolated converter instance** (returned by `gdb.GetConverter()`), **NOT** the global default converter of the `gconv` package! Calling only `gconv.RegisterTypeConverterFunc(...)` will **NOT** take effect during ORM scanning. You must register converters via **`gdb.GetConverter().RegisterTypeConverterFunc(...)`** (and optionally also register with `gconv.RegisterTypeConverterFunc(...)` if your code invokes `gconv.Struct`/`gconv.Scan` directly).
:::

Register your converters during application startup (for example, in `main` or `init`) and always check the returned `error`:

```go
package main

import (
    "github.com/google/uuid"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/text/gstr"
)

func initUUIDConverters() error {
    converter := gdb.GetConverter()

    if err := converter.RegisterTypeConverterFunc(func(src uuid.UUID) (*string, error) {
        v := src.String()
        return &v, nil
    }); err != nil {
        return err
    }

    if err := converter.RegisterTypeConverterFunc(func(src uuid.UUIDs) (*[]string, error) {
        v := src.Strings()
        return &v, nil
    }); err != nil {
        return err
    }

    if err := converter.RegisterTypeConverterFunc(func(src string) (*uuid.UUID, error) {
        var v uuid.UUID
        src = gstr.Trim(src)
        if src == "" {
            return &v, nil
        }
        var err error
        v, err = uuid.Parse(src)
        return &v, err
    }); err != nil {
        return err
    }

    return nil
}
```
