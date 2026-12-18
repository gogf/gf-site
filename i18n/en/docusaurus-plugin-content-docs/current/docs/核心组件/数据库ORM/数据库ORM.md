---
slug: '/docs/core/gdb'
title: 'Database ORM🔥'
sidebar_position: 8
hide_title: true
keywords: [GoFrame, GoFrame Framework, Database ORM, gdb Module, Database Driver, Connection Pool, SQL Prepared Statement, MySQL, PostgreSQL, SQLite, Sharding, Partition Query, Transaction Propagation, Table Metadata, Observability, DAO Design]
description: 'A comprehensive overview of the database ORM component implemented by the gdb module in GoFrame, covering installation and blank-import usage for all 12 official community drivers, connection pooling and prepared-statement safety, sharding, partition pruning, transaction propagation, manual table metadata registration, and how g.DB, gdb.New, gdb.NewByGroup, and gdb.Instance differ.'
---

## Driver Registration🔥

To decouple database drivers from the main framework repository and avoid unnecessary third-party dependencies, starting from version `v2.1`, all official database drivers are distributed as standalone community Go modules and must be installed on demand and blank-imported (`import _`) so they register automatically with `gdb` during initialization.

### Installation and Import Example

Taking `MySQL` as an example, install the driver module first:

```bash
go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest
```

Then blank-import the driver at the top of your entry file (such as `main.go`):

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    // Other package imports
)

func main() {
    // Business logic
}
```

### Quick Reference of All 12 Official Drivers

| Database / Driver Module | Config `type` | Blank Import Path | Notes |
| --- | --- | --- | --- |
| `MySQL` | `mysql` | `github.com/gogf/gf/contrib/drivers/mysql/v2` | Most common; backed by `go-sql-driver/mysql` |
| `MariaDB` | `mariadb` | `github.com/gogf/gf/contrib/drivers/mariadb/v2` | Adapts over the `MySQL` protocol |
| `TiDB` | `tidb` | `github.com/gogf/gf/contrib/drivers/tidb/v2` | Adapts over the `MySQL` protocol; typical port `4000` |
| `OceanBase` | `oceanbase` | `github.com/gogf/gf/contrib/drivers/oceanbase/v2` | MySQL-compatible mode; typical port `2881` |
| `PostgreSQL` | `pgsql` | `github.com/gogf/gf/contrib/drivers/pgsql/v2` | Supports `namespace` (`search_path`), arrays, and `uuid` |
| `GaussDB` / `openGauss` | `gaussdb` | `github.com/gogf/gf/contrib/drivers/gaussdb/v2` | Compatible with `openGauss`; supports `namespace` and `uuid` |
| `Dameng (DM)` | `dm` | `github.com/gogf/gf/contrib/drivers/dm/v2` | Dameng DB driver with automatic IANA timezone conversion |
| `SQL Server` | `mssql` | `github.com/gogf/gf/contrib/drivers/mssql/v2` | Native `uniqueidentifier` to `uuid.UUID` conversion |
| `Oracle` | `oracle` | `github.com/gogf/gf/contrib/drivers/oracle/v2` | Backed by `go-ora/v2`; typical port `1521` |
| `SQLite` (Pure Go) | `sqlite` | `github.com/gogf/gf/contrib/drivers/sqlite/v2` | No `CGO` required; supports `loong64` and cross-platform builds |
| `SQLite` (CGO) | **`sqlite`** | `github.com/gogf/gf/contrib/drivers/sqlitecgo/v2` | Requires `CGO_ENABLED=1` (e.g., 32-bit Windows); config `type` is still `sqlite` |
| `ClickHouse` | `clickhouse` | `github.com/gogf/gf/contrib/drivers/clickhouse/v2` | OLAP columnar database; backed by `clickhouse-go/v2` |

:::tip
For detailed `link` formats, type mappings, upsert implementations, row locks, and dialect differences across all 12 official drivers, see [ORM - Drivers & Features](./ORM驱动支持与特性.md). Driver source repository: [https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers).
:::

## Introduction

The `ORM` functionality of the `GoFrame` framework is implemented by the `gdb` module, designed for `ORM` operations across common relational databases.
:::tip
The `gdb` database engine uses a **connection pool design** under the hood, where idle connections are managed, reused, and reclaimed automatically. Therefore, you do not need to explicitly call `Close` on the database object after each query.
:::
:::note
Note: To ensure database operation security, never concatenate user inputs directly into `SQL` strings. Always use prepared-statement placeholders (`?`) to pass `SQL` arguments. Internally, `gdb` uses prepared statements for all developer-supplied parameters to protect against SQL injection.
:::
**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb)

## Features

The `GoFrame ORM` component offers the following notable capabilities:

1. Fully automated nested transaction support, along with transaction propagation (`Propagation`), isolation levels (`Isolation`), and read-only mode control (`TxOptions`); see [ORM - Transaction](./ORM事务处理/ORM事务处理.md).
2. Interface-oriented design that is clean to use and straightforward to extend.
3. Official maintenance of 12 mainstream and domestic database drivers, with an extensible driver interface; see [ORM - Drivers & Features](./ORM驱动支持与特性.md).
4. Powerful configuration management integrated seamlessly with the framework's unified configuration component.
5. Singleton management for retrieving database objects by configuration group.
6. Supports both raw `SQL` method calls and fluent ORM chain operations.
7. Native `OpenTelemetry` observability: distributed tracing, structured SQL logging, and metrics reporting.
8. Automatic `Map`/`Struct` target detection via `Scan`, handling result initialization and struct type conversion automatically.
9. Indicates empty query results via `nil` instead of forcing callers to check `sql.ErrNoRows`.
10. Automatic struct-field-to-column mapping without requiring explicit struct tags on every field.
11. Automatic column recognition and filtering for `Map`/`Struct`/`Slice` inputs, simplifying query predicates and writes.
12. Seamless `GoFrame` `DAO` architecture support, paired with `gf gen dao` to auto-generate `DAO`/`DO`/`Entity`/`Table` code.
13. Built-in database and table sharding (`Sharding`, see [ORM - Sharding](./ORM分库分表/ORM分库分表.md)) and partition pruning queries (`Partition`, see [Model Query - Partition](./ORM链式操作/ORM链式操作-数据查询/ORM查询-分区查询.md)).
14. Manual table field metadata registration (`Core.SetTableFields`, see [ORM Senior - Table Fields Registration](./ORM高级特性/ORM高级特性-表字段元数据注册.md)) for customized/distributed databases, offline `ToSQL` unit testing, and eliminating cold-start catalog queries.
15. Rich advanced capabilities including debug mode, SQL logging, `DryRun`, custom `Handler` hooks, automatic type conversion, and custom type converters.
16. Built-in query caching, soft delete, automatic timestamp maintenance, model associations, and software master-slave cluster routing.

## Component Dependencies

![](/markdown/cf10ab2ff4d4b341190d5e5a47692061.png)

`GoFrame ORM Dependencies`

## `g.DB` vs `gdb.New`, `gdb.NewByGroup`, and `gdb.Instance`

There are four ways to obtain a database operation object, with `g.DB` recommended for application development:

1. `g.DB(name ...string)` (**Recommended**): Returns a singleton managed by the framework's `g` object manager, automatically integrating with the configuration file component.
2. `gdb.New(node gdb.ConfigNode)`: Creates a brand-new (non-singleton) database object from a single `ConfigNode` struct without reading global configuration or config files.
3. `gdb.NewByGroup(group ...string)`: Creates a brand-new (non-singleton) database object from a group registered in `gdb`'s package-level configuration (via `gdb.SetConfig`, `gdb.SetConfigGroup`, or `gdb.AddConfigNode`), defaulting to the `default` group when omitted.
4. `gdb.Instance(name ...string)`: Package-native singleton manager that retrieves and caches a database object by group name from `gdb`'s global configuration (calling `NewByGroup` internally).

:::tip
Multiple acquisition methods exist because `GoFrame` is designed modularly so each component can be used standalone.
:::
:::warning
**Prerequisite**: Regardless of which method you use, you must blank-import the corresponding database driver package (for example, `_ "github.com/gogf/gf/contrib/drivers/mysql/v2"`). Otherwise, runtime initialization fails with `cannot find database driver for specified database type "mysql"`.
:::

### Creating a Database Object with `New`

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
)

func main() {
    db, err := gdb.New(gdb.ConfigNode{
        Link: "mysql:root:12345678@tcp(127.0.0.1:3306)/test",
    })
    if err != nil {
        panic(err)
    }
    fmt.Println(db.PingMaster())
}
```

### Creating a Database Object by Group with `NewByGroup`

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
)

func main() {
    err := gdb.SetConfigGroup("user", gdb.ConfigGroup{
        gdb.ConfigNode{
            Link: "mysql:root:12345678@tcp(127.0.0.1:3306)/user",
        },
    })
    if err != nil {
        panic(err)
    }
    // Creates a new DB object from the "user" group configuration on each call (non-singleton)
    db, err := gdb.NewByGroup("user")
    if err != nil {
        panic(err)
    }
    fmt.Println(db.PingMaster())
}
```

### Obtaining a Database Object Singleton

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    // Obtain the singleton DB object for the default group ("default") from config files
    db := g.DB()
    _ = db

    // Obtain the singleton DB object for the "user" group from config files
    userDB := g.DB("user")
    _ = userDB

    // Obtain singleton DB objects via gdb's native manager (requires prior gdb config registration)
    nativeDB, err := gdb.Instance()
    if err != nil {
        panic(err)
    }
    _ = nativeDB

    nativeUserDB, err := gdb.Instance("user")
    if err != nil {
        panic(err)
    }
    _ = nativeUserDB
}
```

## Documentation
import DocCardList from '@theme/DocCardList';

<DocCardList />
