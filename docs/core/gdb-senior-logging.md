---
title: "ORM高级特性-日志输出"
url: "https://goframe.org/docs/core/gdb-senior-logging"
markdown_url: "https://goframe.org/docs/core/gdb-senior-logging.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM组件的日志输出机制与配置方式，涵盖database.logger配置文件Map格式写法、通过DB.SetLogger与DB.GetLogger在代码中自定义日志对象、开启调试模式后的完整SQL日志输出格式拆解（包含耗时、分组、Schema库名、影响/返回行数、事务ID），以及正常执行输出DEBUG级别与出错时输出ERROR级别的日志行为说明。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM日志", "SQL调试", "日志配置", "database.logger", "SetLogger", "GetLogger", "glog", "schema", "rows", "事务ID", "DEBUG日志", "ERROR日志", "数据库驱动", "SQL语句"]
---

# ORM高级特性-日志输出

:::danger
`ORM` 日志的输出，是在提交底层数据库 `driver` 之前，`ORM` 将链式操作或 `SQL` 构成的模板与执行参数进行格式化打印展示，供人工阅读调试。由于底层 `driver` 可能会对提交参数进行二次转换，因此这里的日志输出仅供参考，并不完全等同于底层真正执行的 `SQL` 语句。
:::

## 日志配置

`ORM` 的 `SQL` 日志输出依赖调试模式（`debug: true` 或 `db.SetDebug(true)`）开启，其内部默认使用 `glog.Logger` 对象管理日志。您可以通过配置文件进行配置，也可以通过代码中的 `SetLogger` / `GetLogger` 方法自定义日志对象。更多配置说明请参考 [ORM使用配置](https://goframe.org/docs/core/gdb-config) 及 [ORM使用配置-配置文件](https://goframe.org/docs/core/gdb-config-file) 章节。

以下是一个通过 `config.yaml` 开启 `ORM` 日志输出的正确配置示例：

```yaml
database:
  logger:
    path:   "/var/log/gf-app/sql"
    level:  "all"
    stdout: true
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/user"
    debug:  true
```

:::warning
1. `database.logger` 在框架内部按 `Map` 对象解析（用于调用 `logger.SetConfigWithMap`），**不可写成数组列表项**（不要在 `path` 前加 `-`）；数据库分组（如 `default`）在单节点模式下可写成 `Map`，在主从集群模式下可写成数组列表。
2. 关键字 `logger` 已作为 `ORM` 的日志配置项保留，因此您无法使用 `logger` 作为数据库配置分组名称。
:::

## 代码设置日志对象

`gdb.DB` 接口提供了以下方法用于在运行时自定义或获取当前数据库实例使用的日志对象：

```go
// SetLogger sets a custom logger for database operations.
// The logger must implement glog.ILogger interface.
SetLogger(logger glog.ILogger)

// GetLogger returns the current logger used by this database.
GetLogger() glog.ILogger
```

使用示例：

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/glog"
)

func main() {
    var ctx = gctx.New()

    // 方式一：替换为一个独立的自定义 glog.Logger 实例
    customLogger := glog.New()
    if err := customLogger.SetLevelStr("all"); err != nil {
        panic(err)
    }
    customLogger.SetStdoutPrint(true)
    if err := customLogger.SetPath("/var/log/gf-app/sql"); err != nil {
        panic(err)
    }

    db := g.DB()
    db.SetLogger(customLogger)
    db.SetDebug(true)

    // 方式二：获取当前内置的日志对象（默认为 *glog.Logger）
    if logger, ok := db.GetLogger().(*glog.Logger); ok {
        logger.SetHeaderPrint(true)
    }

    _, _ = db.Model("user").Ctx(ctx).Limit(1).All()
}
```

## 日志输出格式详解

开启调试模式后，`ORM` 会在每次 `SQL` 执行完成后通过 `Core.writeSqlToLogger` 输出详尽的日志信息。下面是一段包含嵌套事务及一条执行报错的完整日志示例：

```text
2025-06-18T15:36:08.315+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  4 ms] [default] [user] [rows:0  ] [txid:1] BEGIN (IosolationLevel: Default, ReadOnly: false)
2025-06-18T15:36:08.316+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  0 ms] [default] [user] [rows:0  ] [txid:1] SAVEPOINT `transaction0`
2025-06-18T15:36:08.329+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [ 13 ms] [default] [user] [rows:8  ] [txid:1] SHOW FULL COLUMNS FROM `user`
2025-06-18T15:36:08.330+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:1  ] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2025-06-18T15:36:08.331+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:0  ] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2025-06-18T15:36:08.331+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  0 ms] [default] [user] [rows:1  ] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2025-06-18T15:36:08.332+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:0  ] [txid:1] COMMIT
2025-06-18T15:36:08.340+08:00 [ERRO] {38d45cbf2743db16f1062074f7473e5c} [  2 ms] [default] [user] [rows:0  ] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
Error: Error 1062 (23000): Duplicate entry '2' for key 'user.PRIMARY'
```

可以看到，日志消息体格式为 `[耗时] [分组] [Schema] [rows:行数] [txid:事务ID] SQL`，结合 `glog` 默认头部，一条完整的 `ORM` 日志包含以下几部分信息：

| 序号 | 示例片段 | 说明 |
| --- | --- | --- |
| 1 | `2025-06-18T15:36:08.315+08:00` | 日期及时间，精确到毫秒（默认采用 `glog` 的 RFC3339 毫秒格式，可通过日志配置自定义）。 |
| 2 | `[DEBU]` / `[ERRO]` | **日志级别**。正常执行无误的 `SQL` 以 `DEBUG`（`[DEBU]`）级别输出；当 `SQL` 执行返回错误（`sql.Error != nil`）时，组件会追加 `Error: ...` 错误详情并以 `ERROR`（`[ERRO]`）级别输出。 |
| 3 | `{38d45cbf2743db16f1062074f7473e5c}` | 链路追踪 `TraceID`，来自当前 `ctx` 上下文（用于关联同一请求链路内的多条 `SQL` 日志）。 |
| 4 | `[  4 ms]` | 当前 `SQL` 执行耗时，从客户端发起请求到接收到结果的时间，单位为毫秒。当执行时间不足 `1` 毫秒时展示为 `0 ms`。 |
| 5 | `[default]` | 当前 `SQL` 所处的数据库配置分组名称，默认为 `default`。详见 [ORM使用配置](https://goframe.org/docs/core/gdb-config)。 |
| 6 | `[user]` | 当前 `SQL` 实际执行的**数据库 / Schema 名称**。在使用 `Schema()` 切换库或分库（`Sharding`）路由时，该字段会准确打印实际路由到的目标数据库名称（如 `[db_0]`、`[db_1]`）。 |
| 7 | `[rows:1  ]` | 当前 `SQL` 的**影响行数或返回行数**。对于写入类语句（`INSERT` / `UPDATE` / `DELETE`）表示 `RowsAffected` 影响行数；对于查询类语句（`SELECT` / `SHOW`）表示返回的记录条数。 |
| 8 | `[txid:1]` | 当前 `SQL` 所属的**事务 ID**。如果当前 `SQL` 不属于事务操作，则不输出该字段。详见 [ORM事务处理](https://goframe.org/docs/core/gdb-transaction)。 |
| 9 | `INSERT INTO ...` | 具体执行的 `SQL` 语句（以及出错时换行附加的 `Error: ...` 错误信息）。由于底层使用 `SQL` 预处理，这里的 `SQL` 是组件自动拼接的结果，仅供参考。 |

:::note
`ORM` 的 `SQL` 日志（包括 `[DEBU]` 与 `[ERRO]`）均受调试模式开关（`debug: true` 或 `db.SetDebug(true)`）控制。仅当开启调试模式时才会调用 `writeSqlToLogger` 打印日志；关闭调试模式时，请通过业务代码检查 `ORM` 方法返回的 `error` 并按需记录错误日志。更多关于调试模式的内容请参考 [ORM高级特性-调试模式](https://goframe.org/docs/core/gdb-senior-debugging)。
:::
