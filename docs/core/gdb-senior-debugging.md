---
title: "ORM高级特性-调试模式"
url: "https://goframe.org/docs/core/gdb-senior-debugging"
markdown_url: "https://goframe.org/docs/core/gdb-senior-debugging.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM中的调试模式（Debug Mode），说明如何通过配置文件的debug项或在运行时调用db.SetDebug与db.GetDebug方法动态开关调试模式，并展示包含数据库分组、Schema名称、影响/返回行数、事务ID及错误日志在内的最新SQL日志输出示例，帮助开发者高效定位SQL问题与排查性能瓶颈。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "调试模式", "Debug", "SetDebug", "GetDebug", "SQL日志", "日志输出", "DEBU", "ERRO", "schema", "rows", "txid", "配置示例"]
---

# ORM高级特性-调试模式

## 基本介绍

为便于开发与排查阶段查看底层执行的 `SQL` 语句，`GoFrame ORM` 提供了调试模式（默认关闭）。您可以通过配置文件中的 `debug` 配置项或在代码中调用 `SetDebug` 开启调试模式。开启后，每次数据库操作完成后都会由内置日志对象输出详细的执行日志——正常执行的语句以 `DEBUG`（`[DEBU]`）级别打印，执行返回错误时则以 `ERROR`（`[ERRO]`）级别打印并附带错误详情。

关于日志对象配置与每个日志字段的完整含义，请参考 [ORM高级特性-日志输出](https://goframe.org/docs/core/gdb-senior-logging)。

## 配置文件开启

在 `config.yaml` 中将对应数据库节点的 `debug` 设置为 `true` 即可开启调试模式：

```yaml
database:
  default:
    link:  "mysql:root:12345678@tcp(127.0.0.1:3306)/user"
    debug: true
```

## 代码动态控制

`gdb.DB` 接口提供了并发安全的运行时调试开关方法（内部由 `*gtype.Bool` 实现）：

```go
// SetDebug enables or disables debug mode for SQL logging.
// When enabled, all SQL statements and their execution time are logged.
SetDebug(debug bool)

// GetDebug returns whether debug mode is enabled.
GetDebug() bool
```

调用示例：

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx = gctx.New()
        db  = g.DB()
    )

    // 动态开启调试模式
    db.SetDebug(true)
    fmt.Println("debug mode:", db.GetDebug())

    // 执行查询，将在终端或日志文件中打印 SQL 日志
    _, err := db.Model("user").Ctx(ctx).Where("id", 1).One()
    if err != nil {
        g.Log().Error(ctx, err)
    }

    // 动态关闭调试模式
    db.SetDebug(false)
    fmt.Println("debug mode:", db.GetDebug())
}
```

## 日志输出示例

开启调试模式后，输出的日志内容示例如下（依次包含时间、日志级别、`TraceID`、执行耗时、配置分组、`Schema` 数据库名称、影响/返回行数、事务 ID 及 `SQL` 语句）：

```text
2025-06-18T15:36:08.315+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  4 ms] [default] [user] [rows:0  ] [txid:1] BEGIN (IosolationLevel: Default, ReadOnly: false)
2025-06-18T15:36:08.316+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  0 ms] [default] [user] [rows:0  ] [txid:1] SAVEPOINT `transaction0`
2025-06-18T15:36:08.329+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [ 13 ms] [default] [user] [rows:8  ] [txid:1] SHOW FULL COLUMNS FROM `user`
2025-06-18T15:36:08.330+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:1  ] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2025-06-18T15:36:08.331+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:0  ] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2025-06-18T15:36:08.331+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  0 ms] [default] [user] [rows:1  ] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2025-06-18T15:36:08.332+08:00 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  1 ms] [default] [user] [rows:0  ] [txid:1] COMMIT
```

:::tip
生产环境高并发场景下，持续输出全部 `SQL` 日志会产生较高的 I/O 开销并可能暴露敏感字段内容，建议默认保持 `debug: false`，仅在开发环境或临时线上排障时按需通过配置文件或 `db.SetDebug(true)` 开启。
:::
