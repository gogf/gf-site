---
title: "ORM高级特性-空跑特性"
url: "https://goframe.org/docs/core/gdb-senior-dry-run"
markdown_url: "https://goframe.org/docs/core/gdb-senior-dry-run.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM中的空跑（DryRun）特性，启用后读取操作正常执行而写入、更新和删除操作将被忽略并返回空SqlResult。本文完整涵盖config.yaml配置文件开启、命令行参数gf.gdb.dryrun与环境变量GF_GDB_DRYRUN全局控制，以及运行时代码调用db.SetDryRun与db.GetDryRun动态切换的使用方式与注意事项。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "空跑特性", "DryRun", "SetDryRun", "GetDryRun", "GF_GDB_DRYRUN", "gf.gdb.dryrun", "只读不写", "SQL校验", "调试模式", "日志输出", "配置示例"]
---

# ORM高级特性-空跑特性

## 基本介绍

`ORM` 空跑（`DryRun`）特性默认关闭。当空跑特性开启时，所有的读取类操作（`SELECT` 等查询语句）仍会正常提交到数据库执行，而所有的写入、更新、删除类操作（底层通过 `ExecContext` / `Stmt.ExecContext` 执行的 `INSERT`、`UPDATE`、`DELETE` 等语句）会被跳过，直接返回一个空的 `gdb.SqlResult` 而不会真正修改数据库数据。

该特性常与 [调试模式](https://goframe.org/docs/core/gdb-senior-debugging) 和 [日志输出](https://goframe.org/docs/core/gdb-senior-logging) 搭配使用，用于在数据迁移脚本、定时任务或上线演练阶段校验程序即将执行的 `SQL` 语句是否符合预期。

## 配置文件开启

可以通过数据库配置节点的 `dryRun` 配置项开启空跑特性：

```yaml
database:
  default:
    link:   "mysql:root:12345678@tcp(127.0.0.1:3306)/user"
    debug:  true
    dryRun: true
```

## 命令行参数与环境变量开启

空跑特性也支持通过命令行启动参数或环境变量进行**全局开启**（影响所有数据库分组实例）：

1. 命令行启动参数：`gf.gdb.dryrun=true`
2. 环境变量：`GF_GDB_DRYRUN=true`

使用示例：

```bash
$ ./app --gf.gdb.dryrun=true
```

```bash
$ ./app --gf.gdb.dryrun true
```

```bash
$ GF_GDB_DRYRUN=true ./app
```

:::note
框架在 `gdb` 包初始化阶段（`init()`）会通过 `gcmd.GetOptWithEnv("gf.gdb.dryrun", false)` 读取上述全局开关并保存在内部变量 `allDryRun` 中。`GetDryRun()` 的实际判定逻辑为 `c.config.DryRun || allDryRun`，因此当通过命令行参数或环境变量全局启用 `DryRun` 时，所有数据库实例的 `GetDryRun()` 将始终返回 `true`，不会被单实例的 `SetDryRun(false)` 覆盖。
:::

## 代码动态控制

除配置文件和全局启动参数外，`gdb.DB` 接口还提供了以下方法用于在运行时动态修改或查询当前数据库实例的空跑状态：

```go
// SetDryRun enables or disables dry-run mode.
// In dry-run mode, SQL statements are generated but not executed.
SetDryRun(enabled bool)

// GetDryRun returns whether dry-run mode is enabled.
GetDryRun() bool
```

使用示例：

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

    // 查看当前空跑状态
    fmt.Println("dryRun before:", db.GetDryRun())

    // 开启调试模式与空跑模式，便于观察生成的写操作 SQL 而不真正入库
    db.SetDebug(true)
    db.SetDryRun(true)
    fmt.Println("dryRun enabled:", db.GetDryRun())

    // SELECT 查询仍会正常执行，UPDATE 写入操作将被忽略（仅打印调试日志）
    _, err := db.Model("user").Ctx(ctx).
        Data(g.Map{"nickname": "John"}).
        Where("id", 1).
        Update()
    if err != nil {
        panic(err)
    }

    // 恢复关闭空跑模式
    db.SetDryRun(false)
    fmt.Println("dryRun after:", db.GetDryRun())
}
```

:::warning
`SetDryRun` 直接修改的是当前 `gdb.DB` 实例配置节点中的 `DryRun` 字段，作用于该 `DB` 实例的全局生命周期。在多协程并发服务中，请勿针对单个请求在共享单例 `g.DB()` 上反复切换 `SetDryRun`；若仅需按请求或按单次操作获取不执行的 `SQL` 语句，请优先使用 [ORM高级特性-SQL捕获](https://goframe.org/docs/core/gdb-senior-catch-sql) 中的 `gdb.ToSQL`。
:::
