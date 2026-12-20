---
title: "ORM接口开发-回调处理"
url: "https://goframe.org/docs/core/gdb-interface-callback"
markdown_url: "https://goframe.org/docs/core/gdb-interface-callback.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM接口开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "在使用 GoFrame 框架进行 ORM 接口开发时，可通过继承官方驱动（如 mysql.Driver）并覆盖 DoCommit、DoFilter、DoQuery、DoExec 等底层方法实现 SQL 审计、日志记录与鉴权拦截。本文详细演示安全覆盖 DoCommit 的完整示例，并说明事务阶段 in.Link 为 nil 与主从只读从库等关键注意事项。"
keywords: ["GoFrame", "GoFrame框架", "ORM接口", "gdb接口", "自定义回调", "DoCommit", "DoFilter", "DoQuery", "DoExec", "SQL审计", "日志记录", "鉴权操作", "数据库驱动", "mysql.Driver", "DoCommitInput", "主从读写分离"]
---

# ORM接口开发-回调处理

## 基本介绍

自定义回调处理是最常见的 `ORM` 接口开发方式。开发者只需继承已有驱动（例如 `mysql.Driver`）并对部分底层方法进行**覆盖与扩展**，即可在不侵入业务代码的前提下注入自定义逻辑。参考接口关系图（[ORM接口开发](https://goframe.org/docs/core/gdb-interface)），所有 `SQL` 语句与事务操作在底层都会经过 `DoFilter`、`DoQuery`、`DoExec` 以及统一提交入口 `DoCommit`，开发者可根据场景选择最合适的方法进行拦截扩展。

常见的使用场景包括：

- `SQL` 执行审计与慢查询落库/告警；
- 统一鉴权、多租户字段校验或高危 `SQL` 拦截；
- 自定义链路追踪标签、指标上报或特殊方言兼容。

## 使用示例

以下示例通过继承官方 `mysql.Driver` 并覆盖 `DoCommit` 方法，将实际执行的 `SQL` 语句、耗时、时间与错误信息记录到 `monitor` 表中，用于 `SQL` 审计监控：

```go
package driver

import (
    "context"

    "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/os/gtime"
)

// MyDriver 是一个自定义数据库驱动示例。
// 通过嵌入官方 *mysql.Driver 并重写 DoCommit 方法，
// 使所有底层 SQL 执行先经过 MyDriver.DoCommit，再调用 d.Driver.DoCommit 执行实际操作。
type MyDriver struct {
    *mysql.Driver
}

var (
    // customDriverName 自定义驱动注册名称
    customDriverName = "MyDriver"
)

func init() {
    // 在包初始化函数 init 中注册自定义驱动，随后即可在数据库配置中通过该名称使用
    if err := gdb.Register(customDriverName, &MyDriver{}); err != nil {
        panic(err)
    }
}

// New 创建并返回一个自定义 MySQL 数据库操作对象，实现 gdb.Driver 接口。
func (d *MyDriver) New(core *gdb.Core, node *gdb.ConfigNode) (gdb.DB, error) {
    return &MyDriver{
        Driver: &mysql.Driver{
            Core: core,
        },
    }, nil
}

// DoCommit 是所有底层 SQL 执行及事务提交/回滚的统一入口。
func (d *MyDriver) DoCommit(ctx context.Context, in gdb.DoCommitInput) (out gdb.DoCommitOutput, err error) {
    tsMilliStart := gtime.TimestampMilli()
    // 调用嵌入的 *mysql.Driver.DoCommit，避免跳过官方驱动可能扩展的 DoCommit 逻辑
    out, err = d.Driver.DoCommit(ctx, in)
    tsMilliFinished := gtime.TimestampMilli()

    // 根据 in.Type 过滤需要审计的操作类型。
    // 注意：事务 Begin(SqlTypeBegin)、Commit(SqlTypeTXCommit)、Rollback(SqlTypeTXRollback) 时
    // in.Link 为 nil（仅设置 in.Db 或 in.Tx），切勿无条件访问 in.Link。
    switch in.Type {
    case gdb.SqlTypeExecContext,
        gdb.SqlTypeQueryContext,
        gdb.SqlTypeStmtExecContext,
        gdb.SqlTypeStmtQueryContext,
        gdb.SqlTypeStmtQueryRowContext:
        // 使用 d.Master() 获取底层原生 *sql.DB 主库连接写入审计日志：
        // 1. 主从架构下读查询的 in.Link 指向只读 slave 节点，直接执行 INSERT 会报错；
        // 2. 使用原生 *sql.DB.ExecContext 不会再次进入 gdb.DoCommit，避免无限递归与死锁；
        // 3. 避免审计记录随业务事务回滚而丢失。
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

上述代码在包初始化函数 `init` 中使用 `gdb.Register("MyDriver", &MyDriver{})` 注册了一个自定义名称的驱动。如果希望无感接管所有默认 `MySQL` 连接，也可以通过 `gdb.Register("mysql", &MyDriver{})` 覆盖框架默认的 `mysql` 驱动。

:::tip
驱动名称 `mysql` 对应官方驱动包 `github.com/gogf/gf/contrib/drivers/mysql/v2` 中的 `mysql.Driver`。
:::

由于示例中使用了新的驱动名称 `MyDriver`，在配置文件中配置数据库 `type` 或 `link` 前缀时需要填写该名称，例如：

```yaml
database:
  default:
    - link: "MyDriver:root:12345678@tcp(127.0.0.1:3306)/user"
```

## `DoCommitInput` 与 `SqlType` 说明

在自定义 `DoCommit` 时，务必了解不同 `in.Type`（`gdb.SqlType`）对应的有效字段，避免空指针 `panic`：

| `gdb.SqlType` 常量 | 说明 | 有效底层对象字段 | `in.Link` 是否可能为 `nil` |
| --- | --- | --- | --- |
| `SqlTypeBegin` | 开启事务（`BEGIN`） | `in.Db`（`*sql.DB`） | **是（为 `nil`）** |
| `SqlTypeTXCommit` | 提交事务（`COMMIT`） | `in.Tx`（`*sql.Tx`） | **是（为 `nil`）** |
| `SqlTypeTXRollback` | 回滚事务（`ROLLBACK`） | `in.Tx`（`*sql.Tx`） | **是（为 `nil`）** |
| `SqlTypeExecContext` | 执行写操作（`INSERT`/`UPDATE`/`DELETE` 等） | `in.Link` | 否 |
| `SqlTypeQueryContext` | 执行查询操作（`SELECT` 等） | `in.Link` | 否 |
| `SqlTypePrepareContext` | 创建预处理语句 | `in.Link` | 否 |
| `SqlTypeStmtExecContext` | 预处理语句执行 | `in.Stmt`、`in.Link` | 否 |
| `SqlTypeStmtQueryContext` | 预处理语句查询多行 | `in.Stmt`、`in.Link` | 否 |
| `SqlTypeStmtQueryRowContext` | 预处理语句查询单行 | `in.Stmt`、`in.Link` | 否 |

## 注意事项

1. **严禁无条件解引用 `in.Link`**：事务开启（`SqlTypeBegin`）、提交（`SqlTypeTXCommit`）、回滚（`SqlTypeTXRollback`）进入 `DoCommit` 时，`in.Link` 均为 `nil`。操作 `in.Link` 前必须先判断 `in.Type` 或检查 `in.Link != nil`。
2. **注意主从读写权限**：在主从分离架构下，读查询（`SqlTypeQueryContext`）的 `in.Link` 指向从库（`in.Link.IsOnMaster() == false`），直接通过 `in.Link.ExecContext` 执行写操作会因从库只读而失败。如需在回调中写库（如审计表），应通过 `d.Master()` 获取原生 `*sql.DB` 主库连接，或使用独立的审计数据库配置分组写入（同时注意与 `ctx` 超时/取消的隔离）。
3. **防止递归调用与死锁**：在 `DoCommit`、`DoQuery`、`DoExec`、`DoFilter` 等底层接口方法内部，切勿直接调用当前驱动的高层 `ORM` 方法（例如 `g.DB().Exec(...)` 或 `d.Exec(...)`），否则会再次触发自定义 `DoCommit` 导致无限递归或连接池死锁；应使用 `in.Link`（判断非 `nil` 且满足读写角色）或 `d.Master()` 返回的原生 `*sql.DB` 执行底层操作。
4. **正确调用嵌入驱动的父类方法**：嵌入 `*mysql.Driver` 等具体驱动结构体时，调用父类方法应使用 `d.Driver.DoCommit(ctx, in)` 而非 `d.Core.DoCommit(ctx, in)`，以免跳过父驱动自身的定制逻辑（如 `oracle`/`dm`/`clickhouse` 驱动均重写了 `DoCommit`）。
5. **正确转换 `error` 参数**：使用标准库 `ExecContext` 传参时，不要直接传入 `error` 接口值，应转换为字符串（如 `err.Error()`），否则在 `err != nil` 时会触发 `database/sql` 参数类型不支持错误。
