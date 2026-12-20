---
title: "ORM上下文变量"
url: "https://goframe.org/docs/core/gdb-context"
markdown_url: "https://goframe.org/docs/core/gdb-context.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM组件中context上下文变量的使用方式，包括DB.Ctx与Model.Ctx链式上下文绑定、原生DB.Query请求超时控制、链路跟踪信息透传、标准SQL调试日志输出格式，以及gdb.WithDB、DBFromCtx、WithTX、WithoutTX与TXFromCtx等上下文辅助函数的完整用法。"
keywords: ["GoFrame", "GoFrame框架", "ORM上下文变量", "gdb", "context", "DB.Ctx", "Model.Ctx", "WithDB", "DBFromCtx", "WithTX", "WithoutTX", "TXFromCtx", "请求超时", "链路跟踪", "嵌套事务", "SQL日志"]
---

# ORM上下文变量

`ORM` 全面支持传递自定义的 `context.Context` 上下文变量，用于异步 `IO` 超时控制、上下文信息透传（特别是 `OpenTelemetry` 链路跟踪信息），以及嵌套事务传播。

## 上下文绑定方法

在 `gdb` 中，上下文可以通过以下两种方式传入：

1. **链式绑定方法**：在 `gdb.DB` 接口或 `*gdb.Model` 对象上调用 `Ctx` 方法，返回一个浅拷贝并绑定了该 `ctx` 的新对象（仅对当前链式调用有效，不会污染原始单例对象）：

```go
// gdb.DB 接口方法
type DB interface {
    Ctx(ctx context.Context) DB
    // ...
}

// *gdb.Model 链式方法
func (m *Model) Ctx(ctx context.Context) *Model
```

2. **原生方法直接传参**：`DB.Query`、`DB.Exec`、`DB.Insert`、`DB.Update`、`DB.Delete` 等原生 `DB` 方法直接将 `ctx context.Context` 作为第一个参数传入：

```go
// gdb.DB 原生查询与执行方法签名
Query(ctx context.Context, sql string, args ...any) (Result, error)
Exec(ctx context.Context, sql string, args ...any) (sql.Result, error)
```

## 请求超时控制

以下示例展示了如何通过 `context.WithTimeout` 控制单条 `SQL` 的执行超时时间：

```go
package main

import (
    "context"
    "fmt"
    "time"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    ctx, cancel := context.WithTimeout(context.Background(), time.Second)
    defer cancel()

    // 原生 DB.Query 方法需将 ctx 作为第一个参数传入
    _, err := g.DB().Query(ctx, "SELECT SLEEP(10)")
    fmt.Println(err)
}
```

该示例在数据库端执行 `SLEEP(10)`（耗时 10 秒），而上下文设置了 1 秒超时，因此执行会触发超时中断，输出类似如下：

```text
context deadline exceeded, SELECT SLEEP(10)
```

如果使用 `Model` 链式操作，同样可以通过 `.Ctx(ctx)` 将带超时的上下文绑定到本次查询中：

```go
_, err := g.DB().Model("user").Ctx(ctx).All()
```

## 链路跟踪信息

上下文变量还可以携带链路跟踪信息（例如通过 `gctx.New()` 或 HTTP/gRPC 请求上下文传入），并结合日志组件自动在 `SQL` 日志中输出 `TraceID`（当 `ORM` 开启调试模式时）。具体请参考链路跟踪专题章节：[服务链路跟踪](https://goframe.org/docs/obs/tracing)。

## 模型上下文操作

以下示例演示了通过 `Model.Ctx` 传递带有 `TraceID` 的上下文并开启调试日志后的完整效果：

```go
package main

import (
    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    _, err := g.DB().Model("user").Ctx(ctx).All()
    if err != nil {
        panic(err)
    }
}
```

开启 `debug: true` 执行后，终端日志输出格式形如（由 `Core.writeSqlToLogger` 输出，包含耗时、分组名 `group`、库/模式名 `schema`、影响行数 `rows` 以及可选事务标识 `[txid:N]`）：

```text
2026-01-20 14:32:18.349 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  5 ms] [default] [test] [rows:0  ] SHOW FULL COLUMNS FROM `user`
2026-01-20 14:32:18.354 [DEBU] {38d45cbf2743db16f1062074f7473e5c} [  5 ms] [default] [test] [rows:100] SELECT * FROM `user`
```

:::tip
其中 ``SHOW FULL COLUMNS FROM `user` `` 为 `ORM` 组件首次访问表时自动触发的数据表字段元数据查询，结果会缓存到内存中仅查询一次。如果希望在冷启动、离线测试或特殊数据库场景下跳过该元数据查询，请参考 [ORM高级特性-表字段元数据注册](https://goframe.org/docs/core/gdb-senior-table-fields)。
:::

## 上下文辅助函数

`gdb` 包提供了一组用于将 `DB` 对象与事务 `TX` 对象注入、读取或剥离 `context.Context` 的辅助函数，便于跨层级透传与精细化事务控制：

```go
// 将 DB 对象注入 ctx 并返回新的 context；若 db 为 nil 则原样返回 ctx
func WithDB(ctx context.Context, db DB) context.Context

// 从 ctx 中提取之前注入的 DB 对象；未注入时返回 nil
func DBFromCtx(ctx context.Context) DB

// 将事务对象 tx（按所属分组 group 键存储）及日志 txid 注入 ctx
func WithTX(ctx context.Context, tx TX) context.Context

// 从 ctx 中移除指定分组 group 的事务对象及日志 txid，返回无该事务的新 context
func WithoutTX(ctx context.Context, group string) context.Context

// 从 ctx 中提取指定分组 group 当前活跃（未关闭）的事务对象；不存在或已关闭时返回 nil
func TXFromCtx(ctx context.Context, group string) TX
```

### 使用示例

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

    // 1. 注入与获取 DB 对象
    ctx = gdb.WithDB(ctx, g.DB())
    if db := gdb.DBFromCtx(ctx); db != nil {
        fmt.Println("db group:", db.GetGroup())
    }

    // 2. 在事务闭包中获取或剥离事务上下文
    err := g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
        // 读取当前分组的活跃事务对象
        if currentTx := gdb.TXFromCtx(ctx, g.DB().GetGroup()); currentTx != nil {
            fmt.Println("in active transaction")
        }

        // 若某子操作（如审计日志写入）不希望随外层事务回滚，可先剥离当前分组的事务上下文
        nonTxCtx := gdb.WithoutTX(ctx, g.DB().GetGroup())
        _, err := g.DB().Model("audit_log").Ctx(nonTxCtx).Data(g.Map{
            "action": "create_order",
        }).Insert()
        return err
    })
    if err != nil {
        panic(err)
    }
}
```

## 嵌套事务支持

嵌套事务与事务传播机制依赖 `context.Context` 上下文变量的层级传递，具体请参考章节：[ORM事务处理](https://goframe.org/docs/core/gdb-transaction)。
