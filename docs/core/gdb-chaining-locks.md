---
title: "ORM链式操作-悲观锁 & 乐观锁"
url: "https://goframe.org/docs/core/gdb-chaining-locks"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-locks.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中通过 ORM 链式操作实现悲观锁与乐观锁，涵盖 LockShared 跨数据库方言自适应共享锁、LockUpdate 排他锁、LockUpdateSkipLocked 高并发跳锁以及通用自定义锁方法 Lock 与全部 22 个预定义锁子句常量，并对比各类锁机制的适用场景。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM链式操作", "悲观锁", "乐观锁", "Lock", "LockUpdate", "LockUpdateSkipLocked", "LockShared", "FOR UPDATE", "SKIP LOCKED", "NOWAIT", "FOR SHARE", "LOCK IN SHARE MODE", "数据库锁", "事务并发控制"]
---

# ORM链式操作-悲观锁 & 乐观锁

`悲观锁（Pessimistic Lock）`，顾名思义，就是很悲观：每次读取数据时都假设其他事务可能会修改该数据，因此在读取时即加锁，使其他冲突事务阻塞等待直至锁释放。传统关系型数据库提供了丰富的悲观锁机制，如行锁、表锁、共享锁（读锁）、排他锁（写锁）等。

`乐观锁（Optimistic Lock）`，顾名思义，就是很乐观：每次读取数据时假设期间不会被其他事务修改，因此读取时不加锁，而是在更新时通过版本号（`version`）或状态比对来判断数据是否已被并发修改。乐观锁适用于读多写少的场景，可以显著提高并发吞吐量。

## 悲观锁使用

`gdb` 模块的链式操作提供了 4 个方法帮助您在 `SQL` 查询语句中实现悲观锁：

```go
func (m *Model) Lock(lockClause string) *Model
func (m *Model) LockUpdate() *Model
func (m *Model) LockUpdateSkipLocked() *Model
func (m *Model) LockShared() *Model
```

### `LockShared` 共享锁

`LockShared` 用于在查询时为选中行添加共享锁，防止选中行在当前事务提交前被其他事务修改或删除：

```go
g.Model("users").Ctx(ctx).Where("votes > ?", 100).LockShared().All()
```

`LockShared` 会通过驱动接口 `DB.GetLockSharedClause()` 自动适配不同数据库的方言语法：

- **`MySQL`/`MariaDB`/`TiDB` 等（默认）**：生成 `LOCK IN SHARE MODE`
  ```sql
  SELECT * FROM `users` WHERE `votes` > 100 LOCK IN SHARE MODE
  ```
- **`PostgreSQL`/`GaussDB`**：生成 `FOR SHARE`
  ```sql
  SELECT * FROM "users" WHERE "votes" > 100 FOR SHARE
  ```

:::tip
如果使用 `MySQL 8.0+` 且希望显式使用 `FOR SHARE` 语法，也可以直接调用 `Lock(gdb.LockForShare)`。
:::

### `LockUpdate` 排他锁

`LockUpdate` 用于生成 `FOR UPDATE` 排他锁（等价于 `Lock(gdb.LockForUpdate)`），防止选中行被其他事务修改、删除或加锁读取：

```go
g.Model("users").Ctx(ctx).Where("votes > ?", 100).LockUpdate().All()
```

生成的 `SQL` 语句：

```sql
SELECT * FROM `users` WHERE `votes` > 100 FOR UPDATE
```

### `LockUpdateSkipLocked` 跳过已锁定行

:::tip
版本要求：`v2.10.0`
:::

`LockUpdateSkipLocked` 用于生成 `FOR UPDATE SKIP LOCKED` 锁子句（等价于 `Lock(gdb.LockForUpdateSkipLocked)`），在高并发场景下跳过已被其他事务锁定的行，避免等待阻塞，显著提升吞吐量。

**基本用法：**

```go
g.Model("tasks").Ctx(ctx).Where("status", "pending").Limit(10).LockUpdateSkipLocked().All()
```

生成的 `SQL` 语句：

```sql
SELECT * FROM `tasks` WHERE `status` = 'pending' LIMIT 10 FOR UPDATE SKIP LOCKED
```

**应用场景：**

`SKIP LOCKED` 特别适用于任务队列、工单分配等高并发抢占场景。当多个工作进程同时争抢任务时：

- 使用 `LockUpdate()`：所有进程会排队等待锁释放，导致并发能力受限；
- 使用 `LockUpdateSkipLocked()`：每个进程直接跳过已被其他进程锁定的行，立即获取剩余可用任务并行处理。

**示例：任务队列处理**

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    // 开启事务
    err := g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
        // 获取未被锁定的待处理任务
        records, err := tx.Model("tasks").
            Where("status", "pending").
            Limit(10).
            LockUpdateSkipLocked(). // 跳过已被其他事务锁定的任务
            All()
        if err != nil {
            return err
        }

        // 处理任务
        for _, record := range records {
            // 更新任务状态为处理中
            _, err = tx.Model("tasks").
                Data(g.Map{"status": "processing"}).
                Where("id", record["id"]).
                Update()
            if err != nil {
                return err
            }
        }

        return nil
    })
    if err != nil {
        g.Log().Error(ctx, err)
    }
}
```

**数据库支持：**

`FOR UPDATE SKIP LOCKED` 由以下数据库支持：

- `PostgreSQL 9.5+`
- `Oracle`
- `MySQL 8.0+`
- `MariaDB 10.6+`

:::warning
使用 `LockUpdateSkipLocked()` 前请确认您的数据库版本支持 `SKIP LOCKED` 语法，否则会导致 `SQL` 执行错误。
:::

### `Lock` 自定义锁与预定义常量

当便捷方法无法满足特定数据库的高级锁需求（如 `NOWAIT`、`WAIT n`、`PostgreSQL` 的 `FOR NO KEY UPDATE`/`FOR KEY SHARE`、`SQL Server` 的 `WITH (UPDLOCK)` 等）时，可以使用通用方法 `Model.Lock(lockClause string) *Model`，直接传入 `gdb` 预定义的锁常量或任意数据库支持的锁子句字符串。

**使用示例：**

```go
// 使用预定义常量（推荐，具备类型提示与 IDE 自动补全）
g.Model("users").Ctx(ctx).Lock(gdb.LockForUpdateNowait).Where("id", 1).One()
g.Model("users").Ctx(ctx).Lock(gdb.LockForShareSkipLocked).Where("status", "active").All()
g.Model("users").Ctx(ctx).Lock(gdb.LockForNoKeyUpdate).Where("id", 1).One()   // PostgreSQL
g.Model("users").Ctx(ctx).Lock(gdb.LockForUpdateWait10).Where("id", 1).One() // Oracle
g.Model("users").Ctx(ctx).Lock(gdb.LockWithUpdLock).Where("id", 1).One()     // SQL Server

// 传入自定义锁子句
g.Model("users").Ctx(ctx).Lock("FOR UPDATE OF name, email").Where("id", 1).One() // Oracle 指定锁定列
g.Model("users").Ctx(ctx).Lock("FOR UPDATE WAIT 15").Where("id", 1).One()        // Oracle 自定义等待秒数
```

**`gdb` 预定义锁子句常量一览（共 22 个）：**

| 分类 | 常量名 | 对应 `SQL` 锁子句 | 适用数据库 / 说明 |
| --- | --- | --- | --- |
| 通用 | `gdb.LockForUpdate` | `FOR UPDATE` | 主流关系型数据库通用的排他锁 |
| 通用 | `gdb.LockForUpdateSkipLocked` | `FOR UPDATE SKIP LOCKED` | `MySQL 8.0+`、`PostgreSQL 9.5+`、`Oracle`、`MariaDB 10.6+` 跳过已锁定行 |
| `MySQL` | `gdb.LockInShareMode` | `LOCK IN SHARE MODE` | `MySQL` 传统共享锁语法 |
| `MySQL` / `PostgreSQL` | `gdb.LockForShare` | `FOR SHARE` | `MySQL 8.0+`、`PostgreSQL`、`GaussDB` 共享锁 |
| `MySQL` / `Oracle` | `gdb.LockForUpdateNowait` | `FOR UPDATE NOWAIT` | `MySQL 8.0+`、`PostgreSQL`、`Oracle` 获取锁失败时立即报错返回 |
| `PostgreSQL` | `gdb.LockForNoKeyUpdate` | `FOR NO KEY UPDATE` | 弱排他锁，不阻塞 `FOR KEY SHARE` |
| `PostgreSQL` | `gdb.LockForKeyShare` | `FOR KEY SHARE` | 最弱共享锁，仅锁定键值防止被删除或修改主键 |
| `PostgreSQL` | `gdb.LockForShareNowait` | `FOR SHARE NOWAIT` | 共享锁 + 不可获取时立即返回 |
| `PostgreSQL` | `gdb.LockForShareSkipLocked` | `FOR SHARE SKIP LOCKED` | 共享锁 + 跳过已锁定行 |
| `PostgreSQL` | `gdb.LockForNoKeyUpdateNowait` | `FOR NO KEY UPDATE NOWAIT` | 弱排他锁 + 不可获取时立即返回 |
| `PostgreSQL` | `gdb.LockForNoKeyUpdateSkipLocked` | `FOR NO KEY UPDATE SKIP LOCKED` | 弱排他锁 + 跳过已锁定行 |
| `PostgreSQL` | `gdb.LockForKeyShareNowait` | `FOR KEY SHARE NOWAIT` | 键共享锁 + 不可获取时立即返回 |
| `PostgreSQL` | `gdb.LockForKeyShareSkipLocked` | `FOR KEY SHARE SKIP LOCKED` | 键共享锁 + 跳过已锁定行 |
| `Oracle` | `gdb.LockForUpdateWait5` | `FOR UPDATE WAIT 5` | 排他锁，最多等待 `5` 秒 |
| `Oracle` | `gdb.LockForUpdateWait10` | `FOR UPDATE WAIT 10` | 排他锁，最多等待 `10` 秒 |
| `Oracle` | `gdb.LockForUpdateWait30` | `FOR UPDATE WAIT 30` | 排他锁，最多等待 `30` 秒 |
| `SQL Server` | `gdb.LockWithUpdLock` | `WITH (UPDLOCK)` | 更新锁提示 |
| `SQL Server` | `gdb.LockWithHoldLock` | `WITH (HOLDLOCK)` | 将共享锁持有至事务结束 |
| `SQL Server` | `gdb.LockWithXLock` | `WITH (XLOCK)` | 排他锁提示 |
| `SQL Server` | `gdb.LockWithTabLock` | `WITH (TABLOCK)` | 表级锁提示 |
| `SQL Server` | `gdb.LockWithNoLock` | `WITH (NOLOCK)` | 无锁提示（允许脏读） |
| `SQL Server` | `gdb.LockWithUpdLockHoldLock` | `WITH (UPDLOCK, HOLDLOCK)` | 组合更新锁与保持锁提示 |

:::note
`SQLite` 仅支持数据库级锁，不支持行级锁子句。
:::

### 锁机制对比

`FOR UPDATE` 与共享锁（`LOCK IN SHARE MODE` / `FOR SHARE`）都用于保证选中的记录不能被其他事务并发修改，二者的核心区别在于：共享锁不会阻塞其他事务对同一行加共享锁读取，而 `FOR UPDATE` 会阻塞其他锁定性读对锁定行的读取（普通的非锁定快照读仍可读取这些记录）。

以计数器场景为例：一个事务先读取当前值，再在下一条语句中将其加 `1` 并写回。如果使用共享锁，两个并发事务可以同时读到相同的初始值（甚至可能因互相升级排他锁而触发死锁），更新结果不符合预期；而使用 `FOR UPDATE` 排他锁时，第二个事务的锁定读取会阻塞直至第一个事务提交完成，最终计数器能够正确累加 `+2`。

## 乐观锁使用

乐观锁大多基于数据版本号（`version`）机制实现，一般通过为数据表增加一个 `version` 整型字段来完成：

1. 读取数据时，将当前记录的 `version` 版本号一并读出；
2. 执行更新时，将 `version` 加 `1` 并将原版本号作为 `WHERE` 条件一起提交；
3. 检查受影响行数（可通过 `UpdateAndGetAffected` 获取）：若受影响行数为 `1` 则更新成功；若为 `0` 则说明该记录在此期间已被其他事务修改，业务层可选择重试或返回冲突提示。

```go
// 读取数据及当前版本号
record, err := g.Model("account").Ctx(ctx).Where("id", accountId).One()
if err != nil {
    return err
}
oldVersion := record["version"].Int()

// 更新时校验原版本号并递增版本号
affected, err := g.Model("account").Ctx(ctx).
    Data(g.Map{
        "balance": newBalance,
        "version": oldVersion + 1,
    }).
    Where("id", accountId).
    Where("version", oldVersion).
    UpdateAndGetAffected()
if err != nil {
    return err
}
if affected == 0 {
    // 版本号不匹配，说明发生并发修改，按需重试或报错
}
```

## 锁机制总结

悲观锁与乐观锁各有适用场景，并无绝对优劣：

- **乐观锁**适用于读多写少、并发冲突较少的场景，省去了数据库加锁和等待的开销，能够提供更高的整体吞吐量；
- **悲观锁**适用于写多冲突频繁、或强一致性扣减/抢占场景（如库存扣减、余额变更、任务队列表抢占），避免乐观锁频繁冲突导致的大量重试开销。
