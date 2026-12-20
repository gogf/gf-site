---
title: "ORM接口开发"
url: "https://goframe.org/docs/core/gdb-interface"
markdown_url: "https://goframe.org/docs/core/gdb-interface.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM接口开发"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame 框架中 gdb 模块的 ORM 接口开发指南。通过高度可扩展的 DB 与 Driver 接口设计，开发者可以继承 Core 或已有驱动灵活覆盖 DoFilter、DoCommit、DoQuery、DoExec 等底层方法，轻松实现自定义回调处理或接入第三方数据库驱动。"
keywords: ["GoFrame", "GoFrame框架", "ORM接口", "gdb模块", "DB接口", "Driver接口", "Core", "Link接口", "Open方法", "DoFilter", "DoCommit", "DoQuery", "DoExec", "数据库驱动", "自定义实现", "接口扩展"]
---

# ORM接口开发

`gdb` 模块采用了非常灵活且高扩展性的接口设计，开发者可以通过嵌入基础对象 `Core`（或官方驱动结构体），方便地自定义实现或替换 `DB` 接口定义中的任意方法。

## `DB` 接口

接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB)

`DB` 接口是 `ORM` 数据库操作的核心接口，也是我们在业务与驱动开发中最常接触的接口。以下针对二次开发与驱动扩展中最关键的几类方法进行说明：

1. **连接创建方法 `Open`**：
   - 签名：`Open(config *ConfigNode) (*sql.DB, error)`，用于根据节点配置创建特定数据库的底层连接池对象，返回标准库 `*sql.DB`。
2. **`Do*` 系列底层可覆盖方法**：
   - 在 `GoFrame v2` 中，所有 `Do*` 系列方法的**第一个参数均为 `ctx context.Context`**。
   - 除 `DoCommit` 外，其余 `Do*` 方法的**第二个参数为 `link Link`** 接口对象；而 `DoCommit` 的第二个参数为 `in DoCommitInput`，连接对象封装在 `in.Link` 中（注意在事务 `Begin`/`Commit`/`Rollback` 阶段 `in.Link` 为 `nil`，底层对象位于 `in.Db` 或 `in.Tx`）。
   - 在 `master-slave` 主从模式下，`link` 可能指向主节点也可能指向从节点（可通过 `link.IsOnMaster()` 与 `link.IsTransaction()` 判断）。在自定义驱动实现中使用 `link` 时务必注意读写权限，`slave` 节点在大多数主从架构下不可写。
3. **提交前过滤与底层提交执行（`DoFilter` 与 `DoCommit`）**：
   - `DoFilter(ctx context.Context, link Link, sql string, args []any) (newSql string, newArgs []any, err error)`：在每条 `SQL` 提交给底层数据库驱动执行前被调用，用于完成占位符转换、方言分页改写、参数过滤与自定义 `SQL` 改写等预处理。
   - `DoCommit(ctx context.Context, in DoCommitInput) (out DoCommitOutput, err error)`：所有底层 `SQL` 执行、预处理以及事务 `Begin`/`Commit`/`Rollback` 的统一提交入口，可用于统一日志、链路追踪扩展、审计监控与执行拦截。
4. **完整的 `Do*` 内部接口方法列表**（摘自 `database/gdb/gdb.go`）：

```go
DoSelect(ctx context.Context, link Link, sql string, args ...any) (result Result, err error)
DoInsert(ctx context.Context, link Link, table string, data List, option DoInsertOption) (result sql.Result, err error)
DoUpdate(ctx context.Context, link Link, table string, data any, condition string, args ...any) (result sql.Result, err error)
DoDelete(ctx context.Context, link Link, table string, condition string, args ...any) (result sql.Result, err error)
DoQuery(ctx context.Context, link Link, sql string, args ...any) (result Result, err error)
DoExec(ctx context.Context, link Link, sql string, args ...any) (result sql.Result, err error)
DoFilter(ctx context.Context, link Link, sql string, args []any) (newSql string, newArgs []any, err error)
DoCommit(ctx context.Context, in DoCommitInput) (out DoCommitOutput, err error)
DoPrepare(ctx context.Context, link Link, sql string) (*Stmt, error)
```

5. 其他 `DB` 接口方法（`CRUD`、查询、事务、方言特性与类型转换等）详见 `GoDoc` 接口文档或 `database/gdb/gdb.go` 源码。

## `DB` 接口关系

![](https://goframe.org/markdown/1f5e48cc947e21dbed2745f69254935a.png)

`GoFrame ORM Relations`

## `Driver` 接口

接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Driver](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Driver)

开发者自定义的驱动需要实现以下接口：

```go
// Driver is the interface for integrating sql drivers into package gdb.
type Driver interface {
    // New creates and returns a database object for specified database server.
    New(core *Core, node *ConfigNode) (DB, error)
}
```

其中的 `New` 方法用于根据 `Core` 数据库基础对象以及 `ConfigNode` 配置节点创建对应的数据库操作对象，返回对象需要实现 `DB` 接口。由于基础对象 `*gdb.Core` 已经提供了 `DB` 接口的默认实现，开发者只需嵌入 `*gdb.Core`（或已有官方驱动如 `*mysql.Driver`），再按需覆盖对应方法即可。通过 `gdb.Register` 注册后，框架内部会自动使用 `DriverWrapper` / `DriverWrapperDB` 对驱动进行包装，统一提供表字段缓存（`TableFields`）与写入数据转换（`DoInsert`）等增强能力。

## 相关文档

## 目录导航

- [ORM接口开发-回调处理](https://goframe.org/docs/core/gdb-interface-callback.md)：在使用 GoFrame 框架进行 ORM 接口开发时，可通过继承官方驱动（如 mysql.Driver）并覆盖 DoCommit、DoFilter、DoQuery、DoExec 等底层方法实现 SQL 审计、日志记录与鉴权拦截。本文详细演…
- [ORM接口开发-驱动开发](https://goframe.org/docs/core/gdb-interface-driver.md)：在 GoFrame 框架中进行 ORM 数据库驱动开发与注册的完整指南。详细介绍如何通过嵌入 *gdb.Core 实现 gdb.Driver 与 gdb.DB 接口、使用 gdb.Register 注册驱动并享受…
