---
title: "数据库ORM🔥"
url: "https://goframe.org/docs/core/gdb"
markdown_url: "https://goframe.org/docs/core/gdb.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中由gdb模块实现的数据库ORM组件，涵盖全部12个官方社区数据库驱动的安装与匿名引入方式、连接池与SQL预处理安全机制、分库分表/分区查询/事务传播/表字段元数据注册等核心特性，以及g.DB、gdb.New、gdb.NewByGroup与gdb.Instance四种数据库对象获取方式的区别与用法。"
keywords: ["GoFrame", "GoFrame框架", "数据库ORM", "gdb模块", "数据库驱动", "连接池", "SQL预处理", "MySQL", "PostgreSQL", "SQLite", "分库分表", "分区查询", "事务传播", "表字段元数据", "可观测性", "DAO设计"]
---

# 数据库ORM🔥

## 驱动引入🔥

为了将数据库驱动与框架主库解耦、避免引入不必要的第三方依赖，从 `v2.1` 版本开始，所有的数据库驱动都需要通过社区包按需安装并匿名引入（blank import），在程序初始化阶段自动向 `gdb` 注册。

### 安装与引入示例

以 `MySQL` 为例，首先安装对应的驱动模块：

```bash
go get github.com/gogf/gf/contrib/drivers/mysql/v2@latest
```

然后在项目入口文件（如 `main.go`）顶部匿名导入：

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    // 其他业务包导入
)

func main() {
    // 业务逻辑
}
```

### 官方 12 个驱动速查表

| 数据库 / 驱动模块 | 配置 `type` | 匿名导入路径 | 备注 |
| --- | --- | --- | --- |
| `MySQL` | `mysql` | `github.com/gogf/gf/contrib/drivers/mysql/v2` | 最常用，底层使用 `go-sql-driver/mysql` |
| `MariaDB` | `mariadb` | `github.com/gogf/gf/contrib/drivers/mariadb/v2` | 基于 `MySQL` 协议适配 |
| `TiDB` | `tidb` | `github.com/gogf/gf/contrib/drivers/tidb/v2` | 基于 `MySQL` 协议适配，典型端口 `4000` |
| `OceanBase` | `oceanbase` | `github.com/gogf/gf/contrib/drivers/oceanbase/v2` | MySQL 兼容模式，典型端口 `2881` |
| `PostgreSQL` | `pgsql` | `github.com/gogf/gf/contrib/drivers/pgsql/v2` | 支持 `namespace`（`search_path`）、数组与 `uuid` |
| `GaussDB` / `openGauss` | `gaussdb` | `github.com/gogf/gf/contrib/drivers/gaussdb/v2` | 兼容 `openGauss`，支持 `namespace` 与 `uuid` |
| `达梦 DM` | `dm` | `github.com/gogf/gf/contrib/drivers/dm/v2` | 兼容达梦数据库，支持 IANA 时区自动换算 |
| `SQL Server` | `mssql` | `github.com/gogf/gf/contrib/drivers/mssql/v2` | 支持 `uniqueidentifier` 到 `uuid.UUID` 转换 |
| `Oracle` | `oracle` | `github.com/gogf/gf/contrib/drivers/oracle/v2` | 底层使用 `go-ora/v2`，典型端口 `1521` |
| `SQLite`（纯 Go） | `sqlite` | `github.com/gogf/gf/contrib/drivers/sqlite/v2` | 无需 `CGO`，支持 `loong64` 等多平台 |
| `SQLite`（CGO） | **`sqlite`** | `github.com/gogf/gf/contrib/drivers/sqlitecgo/v2` | 需 `CGO_ENABLED=1`（如 32 位 Windows），配置 `type` 仍为 `sqlite` |
| `ClickHouse` | `clickhouse` | `github.com/gogf/gf/contrib/drivers/clickhouse/v2` | OLAP 列式数据库，底层使用 `clickhouse-go/v2` |

:::tip
关于 12 个官方驱动的详细 `link` 配置、类型映射、Upsert、行锁与方言特性差异，请参考专题文档：[ORM驱动支持与特性说明](https://goframe.org/docs/core/gdb-drivers)；驱动源码仓库见：[https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers)。
:::

## 基本介绍

`GoFrame` 框架的 `ORM` 功能由 `gdb` 模块实现，用于常用关系型数据库的 `ORM` 操作。
:::tip
`gdb` 数据库引擎底层采用了 **连接池设计**，当连接不再使用时会自动由连接池管理复用与回收，因此连接对象不用的时候不需要显式使用 `Close` 方法关闭数据库连接。
:::
:::note
注意：为提高数据库操作安全性，在 `ORM` 操作中不建议直接将参数拼接成 `SQL` 字符串执行，建议使用预处理的方式（充分使用 `?` 占位符）来传递 `SQL` 参数。`gdb` 的底层实现均采用预处理的方式处理开发者传递的参数，以充分保证数据库操作安全性。
:::
**接口文档：**

[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb)

## 组件特性

`GoFrame ORM` 组件具有以下显著特点：

1. 全自动化支持嵌套事务，并支持事务传播行为（`Propagation`）、隔离级别（`Isolation`）与只读模式控制（`TxOptions`），详见 [ORM事务处理](https://goframe.org/docs/core/gdb-transaction)。
2. 面向接口化设计、易使用易扩展。
3. 官方维护 12 个主流及国产数据库驱动，并易于扩展自定义驱动，详见 [ORM驱动支持与特性说明](https://goframe.org/docs/core/gdb-drivers)。
4. 强大的配置管理，无缝整合框架统一的配置组件。
5. 支持单例模式获取同一配置分组的数据库对象。
6. 支持原生 `SQL` 方法操作、ORM 链式操作两种方式。
7. 支持 `OpenTelemetry` 可观测性：链路跟踪、日志记录、指标上报。
8. 通过 `Scan` 方法自动识别 `Map/Struct` 接收查询结果，自动化查询结果初始化与结构体类型转换。
9. 通过返回结果 `nil` 识别为空，无需 `sql.ErrNoRows` 判断查询数据为空的情况。
10. 全自动化的结构体属性-字段映射，无需显式定义结构体标签即可完成属性-字段映射。
11. 自动化的 `Map/Struct/Slice` 参数字段识别与过滤，大幅简化查询条件输入与结果接收。
12. 完美支持 `GoFrame` 框架层面的 `DAO` 设计，配合 `gf gen dao` 全自动化生成 `DAO/DO/Entity/Table` 代码，极大提高开发效率。
13. 支持分库分表（`Sharding`，详见 [ORM分库分表](https://goframe.org/docs/core/gdb-sharding)）与分区表裁剪查询（`Partition`，详见 [ORM查询-分区查询](https://goframe.org/docs/core/gdb-chaining-query-partition)）。
14. 支持表字段元数据手动注册（`Core.SetTableFields`，详见 [ORM高级特性-表字段元数据注册](https://goframe.org/docs/core/gdb-senior-table-fields)），便于兼容二开/分布式数据库、离线 `ToSQL` 单测以及消除冷启动元数据查询。
15. 支持调试模式、日志输出、`DryRun`、自定义 `Handler`、自动类型转换、自定义类型转换器等高级特性。
16. 支持查询缓存、软删除、自动化时间维护、模型关联、数据库集群配置（软件主从读写分离）等实用特性。

## 组件关联

![](https://goframe.org/markdown/cf10ab2ff4d4b341190d5e5a47692061.png)

`GoFrame ORM Dependencies`

## `g.DB` 与 `gdb.New`、`gdb.NewByGroup`、`gdb.Instance`

获取数据库操作对象有四种常见方式，推荐在应用开发中使用 `g.DB` 方法：

1. `g.DB(name ...string)`（**推荐**）：获取框架对象管理模块维护的单例对象，自动整合配置文件组件并支持配置文件解析，最适合业务项目使用。
2. `gdb.New(node gdb.ConfigNode)`：根据给定的单个 `ConfigNode` 节点配置创建一个新的数据库对象（非单例），不依赖全局配置或配置文件。
3. `gdb.NewByGroup(group ...string)`：根据 `gdb` 包全局配置管理中已注册的分组配置（通过 `gdb.SetConfig` / `gdb.SetConfigGroup` / `gdb.AddConfigNode` 注册）创建一个新的数据库对象（非单例），不传参数时默认读取 `default` 分组。
4. `gdb.Instance(name ...string)`：`gdb` 包原生单例管理方法，基于 `gdb` 全局配置按分组名称获取并缓存对应的数据库单例对象（内部调用 `NewByGroup`）。

:::tip
提供多种对象获取方式的原因在于 `GoFrame` 是一个模块化设计的框架，每个模块皆可脱离框架独立使用。
:::
:::warning
**前置条件提示**：无论使用上述哪种方式创建或获取数据库对象，都必须先通过匿名导入引入对应数据库类型的驱动包（例如 `_ "github.com/gogf/gf/contrib/drivers/mysql/v2"`），否则运行时会返回 `cannot find database driver for specified database type "mysql"` 错误。
:::

### `New` 创建数据库对象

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

### `NewByGroup` 按全局配置分组创建对象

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
    // 每次调用都会基于 "user" 分组配置创建新的 DB 对象（非单例）
    db, err := gdb.NewByGroup("user")
    if err != nil {
        panic(err)
    }
    fmt.Println(db.PingMaster())
}
```

### 获取数据库对象单例

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    // 获取默认配置的数据库单例对象（配置文件中分组名称为 "default"）
    db := g.DB()
    _ = db

    // 获取配置文件中分组名称为 "user" 的数据库单例对象
    userDB := g.DB("user")
    _ = userDB

    // 使用 gdb 原生单例管理方法获取数据库对象单例（需先通过 gdb 配置方法注册配置）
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

## 相关文档

## 目录导航

- **[ORM使用配置](https://goframe.org/docs/core/gdb-config.md)** (3 篇)：在GoFrame框架中进行ORM配置，为开发者提供详细的数据库配置指南，帮助用户更好地使用GoFrame进行数据存储管理。
- **[ORM链式操作(🔥重点🔥)](https://goframe.org/docs/core/gdb-chaining.md)** (34 篇)：全面介绍 GoFrame 框架 gdb 的 ORM 链式操作方式与官方推荐用法，涵盖 db.Model 与 tx.Model 创建链式对象及全部 12 个官方数据库驱动（MySQL、MariaDB、TiDB、OceanBase、Postg…
- [ORM方法操作(原生)](https://goframe.org/docs/core/gdb-funcs.md)：使用 GoFrame 框架 gdb 模块进行原生 SQL 与基础方法操作的完整指南。基于 GoFrame v2.10.6 源码详解 Query、Exec、Prepare、GetAll/GetOne/GetArray/GetScan、Ins…
- **[ORM事务处理](https://goframe.org/docs/core/gdb-transaction.md)** (7 篇)：使用GoFrame框架的ORM组件进行事务操作非常简便且安全，有两种方式：常规操作和闭包操作。常规操作通过Begin开启事务，返回一个事务接口gdb.TX，而闭包操作通过Transaction方法封装事务逻辑，并自动管理事务的关闭，支持嵌…
- **[ORM结果处理](https://goframe.org/docs/core/gdb-result.md)** (3 篇)：使用GoFrame框架中提供的功能进行ORM结果的处理，详细讲解了数据库结果的检索与转换过程，帮助开发者更高效地进行数据操作与管理，提升Web应用的开发效率。
- [ORM时区处理](https://goframe.org/docs/core/gdb-timezone.md)：详细介绍GoFrame框架ORM组件中的时区处理原理与最佳实践，涵盖ConfigNode.Timezone统一多驱动时区配置（支持MySQL/PostgreSQL/GaussDB/MSSQL/达梦DM）、MySQL中loc参数与服务端会话…
- [ORM模型生成](https://goframe.org/docs/core/gdb-model-generating.md)：介绍GoFrame框架基于gf gen dao工具链命令的ORM数据表模型自动生成能力，涵盖自动生成的dao数据访问对象、do数据转化模型、entity数据实体以及通过-genTable选项生成的表字段元数据定义，并关联详细CLI工具文档…
- **[ORM分库分表](https://goframe.org/docs/core/gdb-sharding.md)** (3 篇)：GoFrame ORM分库分表功能提供了灵活高效的数据分片解决方案，支持自定义分库分表规则，轻松实现数据库水平扩展，解决大规模数据存储和高并发访问问题。
- **[ORM高级特性](https://goframe.org/docs/core/gdb-senior.md)** (12 篇)：GoFrame框架的ORM高级特性，主要包括数据库管理和操作的高级功能。这些特性能帮助开发者更高效地处理数据建模、优化查询性能以及简化数据操作流程，进而提高使用GoFrame框架进行开发的效率和质量。
- **[ORM接口开发](https://goframe.org/docs/core/gdb-interface.md)** (3 篇)：GoFrame 框架中 gdb 模块的 ORM 接口开发指南。通过高度可扩展的 DB 与 Driver 接口设计，开发者可以继承 Core 或已有驱动灵活覆盖 DoFilter、DoCommit、DoQuery、DoExec 等底层方法，…
- [ORM上下文变量](https://goframe.org/docs/core/gdb-context.md)：详细介绍GoFrame框架ORM组件中context上下文变量的使用方式，包括DB.Ctx与Model.Ctx链式上下文绑定、原生DB.Query请求超时控制、链路跟踪信息透传、标准SQL调试日志输出格式，以及gdb.WithDB、DBF…
- **[ORM最佳实践](https://goframe.org/docs/core/gdb-practice.md)** (4 篇)：使用GoFrame框架进行数据库操作的最佳实践。GoFrame提供了强大而灵活的数据库组件，支持各种复杂业务项目中的数据库操作。本文档中包含多个最佳实践案例，供开发者参考和学习，帮助您更高效地实现数据库操作。
- [ORM常见问题](https://goframe.org/docs/core/gdb-faq.md)：汇总在GoFrame框架中使用gdb模块进行ORM开发时的常见问题与解决方案，涵盖多条SQL文件执行、driver bad connection连接池与maxIdleTime配置、dryRun导致写操作不生效、未引入数据库驱动报错、空数组…
- [ORM驱动支持与特性说明](https://goframe.org/docs/core/gdb-drivers.md)：一站式汇总GoFrame框架ORM模块官方支持的全部12个数据库驱动包，涵盖mysql、mariadb、tidb、oceanbase、pgsql、gaussdb、dm、mssql、oracle、sqlite、sqlitecgo与click…
