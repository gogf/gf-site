---
slug: '/docs/core/gdb'
title: '数据库ORM🔥'
sidebar_position: 10
hide_title: true
keywords: [GoFrame, GoFrame框架, 数据库ORM, gdb模块, 数据库驱动, 连接池, SQL预处理, MySQL, PostgreSQL, SQLite, 分库分表, 分区查询, 事务传播, 表字段元数据, 可观测性, DAO设计]
description: '详细介绍GoFrame框架中由gdb模块实现的数据库ORM组件，涵盖全部12个官方社区数据库驱动的安装与匿名引入方式、连接池与SQL预处理安全机制、分库分表/分区查询/事务传播/表字段元数据注册等核心特性，以及g.DB、gdb.New、gdb.NewByGroup与gdb.Instance四种数据库对象获取方式的区别与用法。'
---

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
关于 12 个官方驱动的详细 `link` 配置、类型映射、Upsert、行锁与方言特性差异，请参考专题文档：[ORM驱动支持与特性说明](./ORM驱动支持与特性.md)；驱动源码仓库见：[https://github.com/gogf/gf/tree/master/contrib/drivers](https://github.com/gogf/gf/tree/master/contrib/drivers)。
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

1. 全自动化支持嵌套事务，并支持事务传播行为（`Propagation`）、隔离级别（`Isolation`）与只读模式控制（`TxOptions`），详见 [ORM事务处理](./ORM事务处理/ORM事务处理.md)。
2. 面向接口化设计、易使用易扩展。
3. 官方维护 12 个主流及国产数据库驱动，并易于扩展自定义驱动，详见 [ORM驱动支持与特性说明](./ORM驱动支持与特性.md)。
4. 强大的配置管理，无缝整合框架统一的配置组件。
5. 支持单例模式获取同一配置分组的数据库对象。
6. 支持原生 `SQL` 方法操作、ORM 链式操作两种方式。
7. 支持 `OpenTelemetry` 可观测性：链路跟踪、日志记录、指标上报。
8. 通过 `Scan` 方法自动识别 `Map/Struct` 接收查询结果，自动化查询结果初始化与结构体类型转换。
9. 通过返回结果 `nil` 识别为空，无需 `sql.ErrNoRows` 判断查询数据为空的情况。
10. 全自动化的结构体属性-字段映射，无需显式定义结构体标签即可完成属性-字段映射。
11. 自动化的 `Map/Struct/Slice` 参数字段识别与过滤，大幅简化查询条件输入与结果接收。
12. 完美支持 `GoFrame` 框架层面的 `DAO` 设计，配合 `gf gen dao` 全自动化生成 `DAO/DO/Entity/Table` 代码，极大提高开发效率。
13. 支持分库分表（`Sharding`，详见 [ORM分库分表](./ORM分库分表/ORM分库分表.md)）与分区表裁剪查询（`Partition`，详见 [ORM查询-分区查询](./ORM链式操作/ORM链式操作-数据查询/ORM查询-分区查询.md)）。
14. 支持表字段元数据手动注册（`Core.SetTableFields`，详见 [ORM高级特性-表字段元数据注册](./ORM高级特性/ORM高级特性-表字段元数据注册.md)），便于兼容二开/分布式数据库、离线 `ToSQL` 单测以及消除冷启动元数据查询。
15. 支持调试模式、日志输出、`DryRun`、自定义 `Handler`、自动类型转换、自定义类型转换器等高级特性。
16. 支持查询缓存、软删除、自动化时间维护、模型关联、数据库集群配置（软件主从读写分离）等实用特性。

## 组件关联

![](/markdown/cf10ab2ff4d4b341190d5e5a47692061.png)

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
import DocCardList from '@theme/DocCardList';

<DocCardList />
