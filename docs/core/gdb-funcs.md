---
title: "ORM方法操作(原生)"
url: "https://goframe.org/docs/core/gdb-funcs"
markdown_url: "https://goframe.org/docs/core/gdb-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM"
published: "2024-10-21"
updated: "2026-12-18"
description: "使用 GoFrame 框架 gdb 模块进行原生 SQL 与基础方法操作的完整指南。基于 GoFrame v2.10.6 源码详解 Query、Exec、Prepare、GetAll/GetOne/GetArray/GetScan、Insert/InsertIgnore/InsertAndGetId/Replace/Save、Update/Delete 及 Close 等核心接口签名、批量写入默认行为与代码示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "原生SQL", "方法操作", "Query", "Exec", "Prepare", "GetAll", "GetOne", "GetArray", "InsertIgnore", "InsertAndGetId", "批量写入", "Close"]
---

# ORM方法操作(原生)

## 方法操作

方法操作直接面向 `gdb.DB` 接口，用于执行原生 `SQL` 或不依赖链式构造的基础 `CRUD` 操作。在 `ORM` 链式操作难以直接表达复杂原生 `SQL` 时，可以交给方法操作来处理。

**接口文档：**

[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#DB)

**常用方法：**

本文档列出最常用的原生方法签名，完整方法列表请以接口文档及 `database/gdb/gdb.go` 源码为准：

```go
// SQL 操作方法
Query(ctx context.Context, sql string, args ...any) (Result, error)
Exec(ctx context.Context, sql string, args ...any) (sql.Result, error)
Prepare(ctx context.Context, sql string, execOnMaster ...bool) (*Stmt, error)

// 数据表记录查询（便捷方法）
GetAll(ctx context.Context, sql string, args ...any) (Result, error)
GetOne(ctx context.Context, sql string, args ...any) (Record, error)
GetValue(ctx context.Context, sql string, args ...any) (Value, error)
GetArray(ctx context.Context, sql string, args ...any) (Array, error)
GetCount(ctx context.Context, sql string, args ...any) (int, error)
GetScan(ctx context.Context, objPointer any, sql string, args ...any) error

// 数据写入操作
Insert(ctx context.Context, table string, data any, batch ...int) (sql.Result, error)
InsertIgnore(ctx context.Context, table string, data any, batch ...int) (sql.Result, error)
InsertAndGetId(ctx context.Context, table string, data any, batch ...int) (int64, error)
Replace(ctx context.Context, table string, data any, batch ...int) (sql.Result, error)
Save(ctx context.Context, table string, data any, batch ...int) (sql.Result, error)

// 数据修改/删除
Update(ctx context.Context, table string, data any, condition any, args ...any) (sql.Result, error)
Delete(ctx context.Context, table string, condition any, args ...any) (sql.Result, error)

// 关闭数据库连接池及关联缓存（按需使用）
Close(ctx context.Context) error
```

**简要说明：**

1. `Query` 是底层数据查询方法，与标准库 `database/sql` 不同，`gdb` 内部会自动扫描 `*sql.Rows` 并返回解析后的 `gdb.Result`（即 `[]Record`）且自动关闭结果集。业务中也可以根据返回形态选用更语义化的 `GetAll`/`GetOne`/`GetValue`/`GetArray`/`GetCount`/`GetScan` 系列方法（其中 `GetArray` 返回 `gdb.Array`，即 `gvar.Vars`）。
2. `Exec` 方法用于执行不返回结果集的写入、更新、删除或 `DDL` 等 `SQL` 操作，返回标准库 `sql.Result`。
3. `Prepare` 方法用于创建预处理语句 `*gdb.Stmt`（封装了标准库 `*sql.Stmt`，具备链路追踪与调试日志能力），可选参数 `execOnMaster` 用于在主从配置下指定是否在主节点创建预处理语句（默认在从节点创建）；使用完成后应调用 `stmt.Close()` 释放资源。
4. `Insert`/`InsertIgnore`/`InsertAndGetId`/`Replace`/`Save` 方法中的 `data` 参数支持 `map`/`struct`/`*struct` 及对应的切片类型（如 `gdb.List`、`[]User` 等）：
   - `InsertIgnore`：在主键或唯一索引冲突时忽略写入（例如 `MySQL` 的 `INSERT IGNORE INTO`）；
   - `InsertAndGetId`：执行写入并直接返回自动生成的主键 `ID`（`int64`）；
   - 当 `data` 传递为切片类型时，自动识别为批量写入操作，此时可选的 `batch` 参数生效。

## 操作示例

### 1. `ORM` 对象与连接关闭

```go
// 获取默认配置的数据库对象（配置名称为 "default"）
db := g.DB()

// 获取配置分组名称为 "user-center" 的数据库对象
db = g.DB("user-center")

// 使用原生单例管理方法获取数据库对象单例
db, err := gdb.Instance()
db, err = gdb.Instance("user-center")

// 通常情况下不需要在每次业务查询后关闭数据库对象：
// 底层采用了连接池设计，会由多个 goroutine 长期复用连接。
// 仅在进程优雅退出或动态销毁配置连接池时，可显式调用 db.Close(ctx) 释放资源：
// err = db.Close(ctx)
```

### 2. 数据写入（`Insert` / `InsertIgnore` / `InsertAndGetId`）

```go
// 普通写入
r, err := db.Insert(ctx, "user", gdb.Map{
    "name": "john",
})

// 冲突时忽略写入（例如主键或唯一索引已存在）
r, err = db.InsertIgnore(ctx, "user", gdb.Map{
    "id":   1000,
    "name": "john",
})

// 写入并直接获取自增主键 ID
lastInsertId, err := db.InsertAndGetId(ctx, "user", gdb.Map{
    "name": "john",
})
```

### 3. 数据查询（列表与预处理）

```go
// 查询多条记录（Query 与 GetAll 均返回 gdb.Result）
list, err := db.GetAll(ctx, "SELECT * FROM user LIMIT 2")
list, err = db.GetAll(ctx, "SELECT * FROM user WHERE age > ? AND name LIKE ?", 18, "%john%")
list, err = db.GetAll(ctx, "SELECT * FROM user WHERE age > ? AND name LIKE ?", g.Slice{18, "%john%"})
list, err = db.Query(ctx, "SELECT * FROM user WHERE status=?", 1)

// 查询单列数组（返回 gdb.Array，即 gvar.Vars）
ids, err := db.GetArray(ctx, "SELECT id FROM user WHERE status=?", 1)

// 使用 Prepare 创建预处理语句（第二个可变参数 execOnMaster 指定是否在主节点执行）
stmt, err := db.Prepare(ctx, "SELECT * FROM user WHERE id=?", false)
if err == nil {
    defer stmt.Close()
    rows, err := stmt.QueryContext(ctx, 1000)
    // ...
    _ = rows
    _ = err
}
```

### 4. 数据查询（单条 / 单值 / `Scan`）

```go
one, err := db.GetOne(ctx, "SELECT * FROM user LIMIT 1")
one, err = db.GetOne(ctx, "SELECT * FROM user WHERE uid=?", 1000)

// 查询单个字段值
name, err := db.GetValue(ctx, "SELECT name FROM user WHERE uid=?", 1000)

// 查询数量
count, err := db.GetCount(ctx, "SELECT * FROM user WHERE status=?", 1)

// 将结果直接扫描到结构体或结构体切片指针中
var user User
err = db.GetScan(ctx, &user, "SELECT * FROM user WHERE uid=?", 1000)
```

### 5. 数据保存（`Save` / `Replace`）

```go
// 存在唯一/主键冲突时更新，否则插入
r, err := db.Save(ctx, "user", gdb.Map{
    "uid":  1,
    "name": "john",
})

// 存在唯一/主键冲突时先删除再重新插入
r, err = db.Replace(ctx, "user", gdb.Map{
    "uid":  1,
    "name": "john",
})
```

### 6. 批量操作

其中可选的 `batch` 参数用于指定批量操作中每次分批写入的记录数。**不传 `batch` 参数时默认值为 `0`，表示不拆分批次，会将切片中的全部记录拼装为单条 `SQL` 一次性批量写入**；当数据量较大时，建议显式传入合适的 `batch` 大小（如 `100`、`500`）以控制单条 `SQL` 的长度与占位符数量：

```go
// 指定每批最多写入 10 条记录（不传最后一个参数时默认为 0，即单条 SQL 全量写入）
_, err := db.Insert(ctx, "user", gdb.List{
    {"name": "john_1"},
    {"name": "john_2"},
    {"name": "john_3"},
    {"name": "john_4"},
}, 10)
```

### 7. 数据更新 / 删除

```go
// UPDATE `user` SET `name`='john' WHERE `uid`=10000
r, err := db.Update(ctx, "user", gdb.Map{"name": "john"}, "uid=?", 10000)
// UPDATE `user` SET `name`='john' WHERE `uid`=10000
r, err = db.Update(ctx, "user", "name='john'", "uid=10000")
// UPDATE `user` SET `name`='john' WHERE `uid`=10000
r, err = db.Update(ctx, "user", "name=?", "uid=?", "john", 10000)

// DELETE FROM `user` WHERE `uid`=10000
r, err = db.Delete(ctx, "user", "uid=?", 10000)
```

注意，条件与数据参数均支持并强烈建议使用预处理占位符模式（使用 `?` 占位符）进行传参，避免 `SQL` 注入风险。
