---
title: "ORM高级特性-SQL捕获"
url: "https://goframe.org/docs/core/gdb-senior-catch-sql"
markdown_url: "https://goframe.org/docs/core/gdb-senior-catch-sql.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM中的SQL捕获与SQL生成特性，讲解gdb.CatchSQL捕获闭包内实际执行SQL列表、gdb.ToSQL无提交预估最后一条SQL语句的方法定义与完整示例，并深入说明ToSQL在表字段元数据未缓存时仍会触发一次表结构查询的机制，以及配合Core.SetTableFields实现完全离线ToSQL的方案。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "CatchSQL", "ToSQL", "SQL捕获", "SQL转换", "SQL预览", "离线SQL", "SetTableFields", "表字段元数据", "innerMemCache", "SQL调试", "上下文对象"]
---

# ORM高级特性-SQL捕获

:::warning
需要注意，框架 `SQL` 捕获的原理是：任何 `SQL` 操作生成的 **SQL 语句模板** 加上 **SQL 执行参数**，在被提交给底层数据库引擎前会被框架拦截，并通过框架组件自动格式化生成可供人工阅读的字符串，**仅供参考和调试**，并不是完整提交给底层数据库引擎的 `SQL` 语句。捕获的 `SQL` 语句和 `ORM` 组件开启调试模式后输出的 `SQL` 语句相同，它们由同一格式化组件生成。
:::

## `CatchSQL`

我们可以使用 `gdb.CatchSQL` 方法来捕获指定闭包范围内实际执行的所有 `SQL` 语句列表。该方法的定义如下：

```go
// CatchSQL catches and returns all sql statements that are EXECUTED in given closure function.
// Be caution that, all the following sql statements should use the context object passing by function `f`.
func CatchSQL(ctx context.Context, f func(ctx context.Context) error) (sqlArray []string, err error)
```

可以看到，该方法通过闭包函数执行 `SQL` 操作，闭包中实际执行的所有 `SQL` 语句都将被记录并以 `[]string` 返回。需要注意的是，闭包中执行的 `SQL` 操作都必须传递闭包参数 `ctx` 上下文对象，否则对应的 `SQL` 语句无法被捕获。

使用示例：

`user.sql`

```sql
CREATE TABLE `user` (
    `id`         int(10) unsigned NOT NULL AUTO_INCREMENT,
    `passport`   varchar(45) NULL,
    `password`   char(32) NULL,
    `nickname`   varchar(45) NULL,
    `created_at` datetime NULL,
    `updated_at` datetime NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

`main.go`

```go
package main

import (
    "context"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/gtime"
)

type User struct {
    Id        int
    Passport  string
    Password  string
    Nickname  string
    CreatedAt *gtime.Time
    UpdatedAt *gtime.Time
}

func initUser(ctx context.Context) error {
    _, err := g.Model("user").Ctx(ctx).Data(User{
        Id:       1,
        Passport: "john",
        Password: "12345678",
        Nickname: "John",
    }).Insert()
    return err
}

func main() {
    var ctx = gctx.New()
    sqlArray, err := gdb.CatchSQL(ctx, func(ctx context.Context) error {
        return initUser(ctx)
    })
    if err != nil {
        panic(err)
    }
    g.Dump(sqlArray)
}
```

执行后，终端输出：

```text
[
    "SHOW FULL COLUMNS FROM `user`",
    "INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`created_at`,`updated_at`) VALUES(1,'john','12345678','John','2023-12-19 21:43:57','2023-12-19 21:43:57') ",
]
```

其中首条 ``SHOW FULL COLUMNS FROM `user` `` 是 `ORM` 首次访问 `user` 表时自动发起的表字段元数据查询，查询结果会被永久缓存在进程内存 `Core.innerMemCache` 中，后续对同一张表的操作不会再重复触发该语句。

## `ToSQL`

我们可以通过 `gdb.ToSQL` 将给定的 `ORM` 操作转换为最终的 `SQL` 语句，而不真正提交执行业务 `SQL`。该方法的定义如下：

```go
// ToSQL formats and returns the last one of sql statements in given closure function
// WITHOUT TRULY EXECUTING IT.
// Be caution that, all the following sql statements should use the context object passing by function `f`.
func ToSQL(ctx context.Context, f func(ctx context.Context) error) (sql string, err error)
```

可以看到，该方法通过闭包函数预估 `SQL` 语句：闭包中的所有业务 `SQL` 操作都不会真正提交到数据库，最终只返回最后一条 `SQL` 语句（`string` 类型）。同样地，闭包中的 `SQL` 操作都必须传递闭包传入的 `ctx` 上下文对象，否则无法记录对应的 `SQL` 语句。

使用示例（沿用上文 `user.sql` 表结构）：

`main.go`

```go
package main

import (
    "context"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/gtime"
)

type User struct {
    Id        int
    Passport  string
    Password  string
    Nickname  string
    CreatedAt *gtime.Time
    UpdatedAt *gtime.Time
}

func initUser(ctx context.Context) error {
    _, err := g.Model("user").Ctx(ctx).Data(User{
        Id:       1,
        Passport: "john",
        Password: "12345678",
        Nickname: "John",
    }).Insert()
    return err
}

func main() {
    var ctx = gctx.New()
    sql, err := gdb.ToSQL(ctx, func(ctx context.Context) error {
        return initUser(ctx)
    })
    if err != nil {
        panic(err)
    }
    g.Dump(sql)
}
```

执行后，终端输出：

```text
"INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`created_at`,`updated_at`) VALUES(1,'john','12345678','John','2023-12-19 21:49:21','2023-12-19 21:49:21') "
```

### `ToSQL` 表结构元数据查询与离线使用说明

:::note
虽然 `gdb.ToSQL` 不会真正提交执行业务 `SQL` 语句（内部设置 `CatchSQLManager.DoCommit = false`），但如果目标表的字段元数据尚未缓存在 `Core.innerMemCache` 中，`ORM` 在构建字段过滤、主键识别或软时间维护逻辑时调用 `TableFields()` 仍会**连接数据库执行一次表结构元数据查询**（例如 `MySQL` 下的 ``SHOW FULL COLUMNS FROM `user` ``）。这是因为框架内部为元数据查询注入了 `ctxKeyInternalProducedSQL` 标记，使其在 `ToSQL` 模式下仍然放行执行；而由于 `ToSQL` 仅弹出并返回捕获列表中的最后一条语句，所以返回值中只包含业务 `SQL`。
:::

如果您希望在**完全没有真实数据库连接**的环境下离线调用 `gdb.ToSQL`（例如编写 `SQL` 拼接单元测试、离线 `SQL` 审计或构建工具），可以配合 `Core.SetTableFields` 提前将目标表的字段元数据注册到 `gdb` 内部缓存中，从而彻底跳过数据库元数据查询：

```go
package main

import (
    "context"
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    db, err := gdb.New(gdb.ConfigNode{
        Type: "mysql",
        Host: "127.0.0.1",
        Port: "3306",
        User: "root",
        Pass: "123456",
        Name: "test",
    })
    if err != nil {
        panic(err)
    }

    // 预先注册表字段元数据，避免 ToSQL 触发数据库表结构查询
    err = db.GetCore().SetTableFields(ctx, "user", map[string]*gdb.TableField{
        "id":       {Index: 0, Name: "id", Type: "int(10) unsigned", Key: "PRI"},
        "nickname": {Index: 1, Name: "nickname", Type: "varchar(45)"},
    })
    if err != nil {
        panic(err)
    }

    sqlStr, err := gdb.ToSQL(ctx, func(ctx context.Context) error {
        _, err := db.Model("user").Ctx(ctx).
            Data(g.Map{"nickname": "John"}).
            WherePri(1).
            Update()
        return err
    })
    if err != nil {
        panic(err)
    }
    fmt.Println(sqlStr)
    // 输出：UPDATE `user` SET `nickname`='John' WHERE `id`=1
}
```

关于表字段元数据手动注册以及结合 `gf gen dao -genTable` 自动生成注册代码的完整介绍，请参考 [ORM高级特性-表字段元数据注册](https://goframe.org/docs/core/gdb-senior-table-fields)。
