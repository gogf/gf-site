---
title: "ORM事务处理-常规操作"
url: "https://goframe.org/docs/core/gdb-transaction-basic"
markdown_url: "https://goframe.org/docs/core/gdb-transaction-basic.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM事务处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中进行 ORM 事务处理的基础操作，包括使用 Begin、BeginWithOptions、Commit 和 Rollback 方法开启、提交和回滚事务，以及通过 tx.GetCtx() 在常规事务中自动传播事务上下文、事务内链式操作与事务作用域查询缓存自动禁用的机制说明。"
keywords: ["GoFrame", "GoFrame框架", "ORM事务处理", "常规事务操作", "Begin", "BeginWithOptions", "Commit", "Rollback", "gdb.TX", "TxOptions", "GetCtx", "事务传播", "链式操作", "查询缓存", "Transaction"]
---

# ORM事务处理-常规操作

常规的事务操作方法为 `Begin`/`BeginWithOptions`/`Commit`/`Rollback`，每一个方法对应特定的事务控制操作。开启事务可以通过执行 `db.Begin(ctx)` 或 `db.BeginWithOptions(ctx, opts)` 方法，返回事务操作接口，类型为 `gdb.TX`。通过该事务对象可以执行后续的数据库操作，并通过 `tx.Commit()` 提交修改或通过 `tx.Rollback()` 回滚修改。

相关方法签名如下：

```go
// 开启事务并返回 gdb.TX 事务对象
Begin(ctx context.Context) (TX, error)

// 使用指定的 TxOptions（隔离级别、只读模式）开启事务并返回 gdb.TX 事务对象
BeginWithOptions(ctx context.Context, opts TxOptions) (TX, error)
```

:::warning
常见问题注意：开启事务操作后，请务必在不需要使用该事务对象时，通过 `Commit` / `Rollback` 操作关闭掉该事务，建议充分利用 `defer` 方法。如果事务使用后不关闭，在应用侧会引起 `goroutine` 不断激增泄露，在数据库侧会引起数据库连接和事务线程数量被打满，以至于后续的数据库请求执行超时。此外，建议尽可能使用后续介绍的 `Transaction` 闭包方法来安全实现事务操作：[ORM事务处理-闭包操作](https://goframe.org/docs/core/gdb-transaction-closure)。
:::

## 一、开启事务操作

```go
db := g.DB()

tx, err := db.Begin(ctx)
if err != nil {
	return err
}
defer func() {
	if err != nil {
		_ = tx.Rollback()
	}
}()
fmt.Println("开启事务操作")
```

如需在开启事务时指定隔离级别或只读模式，可使用 `BeginWithOptions` 并传入 `gdb.TxOptions`（其中 `Isolation` 与 `ReadOnly` 会直接作用于底层数据库事务，`Propagation` 仅对 `TransactionWithOptions` 生效）：

```go
tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelRepeatableRead,
	ReadOnly:  false,
})
if err != nil {
	return err
}
```

事务操作对象 `gdb.TX` 支持常见的查询与 CRUD 操作方法（如 `Query`、`Exec`、`Insert`、`Save`、`Update`、`Delete` 等）以及链式操作入口 `tx.Model`、`tx.Raw`、`tx.With`。需要注意的是，`gdb.TX` 的直接查询/写入方法使用其绑定的上下文（可通过 `tx.Ctx(ctx)` 更新），因此参数列表中**不需要**再传入 `ctx`，这与 `gdb.DB` 的方法签名有所不同。完整接口定义请参考 [API文档](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#TX)。

## 二、事务回滚操作

当事务中的操作发生错误时，应调用 `tx.Rollback()` 回滚当前事务中的所有未提交修改：

```go
tx, err := db.Begin(ctx)
if err != nil {
	return err
}
r, err := tx.Save("user", g.Map{
	"id":   1,
	"name": "john",
})
if err != nil {
	_ = tx.Rollback()
	return err
}
fmt.Println(r)
if err = tx.Commit(); err != nil {
	return err
}
```

## 三、事务提交操作

使用命名返回值配合 `defer` 可以更安全地处理常规事务的提交、回滚以及异常（`panic`）保护：

```go
func SaveUser(ctx context.Context) (err error) {
	tx, err := g.DB().Begin(ctx)
	if err != nil {
		return err
	}
	defer func() {
		if p := recover(); p != nil {
			_ = tx.Rollback()
			panic(p)
		} else if err != nil {
			_ = tx.Rollback()
		} else {
			err = tx.Commit()
		}
	}()

	r, err := tx.Save("user", g.Map{
		"id":   1,
		"name": "john",
	})
	if err != nil {
		return err
	}
	fmt.Println(r)
	return nil
}
```

## 四、事务链式操作

事务操作对象可以通过 `tx.Model` 方法返回一个链式操作 `*gdb.Model` 对象，该对象与 `db.Model` 方法返回值类型相同，只不过其数据库操作绑定在当前事务上执行，可随事务一起提交或回滚。

```go
tx, err := db.Begin(ctx)
if err != nil {
	return err
}
r, err := tx.Model("user").Data(g.Map{"id": 1, "name": "john_1"}).Save()
if err != nil {
	_ = tx.Rollback()
	return err
}
if err = tx.Commit(); err != nil {
	return err
}
fmt.Println(r)
```

其他链式操作请参考 [ORM链式操作(🔥重点🔥)](https://goframe.org/docs/core/gdb-chaining) 章节。

## 五、通过 `tx.GetCtx()` 传播事务

调用 `tx, err := db.Begin(ctx)`（或 `db.BeginWithOptions(ctx, opts)`）开启事务后，框架会自动将当前事务对象 `tx` 及事务日志标识注入到 `tx.GetCtx()` 返回的上下文中。

因此，在常规事务中无需手动传递 `tx` 对象给底层服务或 `DAO` 方法，只需将 `tx.GetCtx()` 传递给 `db.Model(...).Ctx(tx.GetCtx())`、`dao.Xxx.Ctx(tx.GetCtx())`，或传递给子方法中的 `db.Transaction(tx.GetCtx(), ...)` / `db.TransactionWithOptions(tx.GetCtx(), ...)`，即可自动复用当前事务或自动开启嵌套保存点事务：

```go
tx, err := db.Begin(ctx)
if err != nil {
	return err
}
defer func() {
	if err != nil {
		_ = tx.Rollback()
	}
}()

// 获取已自动注入当前事务对象的上下文
txCtx := tx.GetCtx()

// 1. 直接传递给 db.Model / dao.Xxx.Ctx(...)，自动在当前事务中执行
_, err = db.Model("user").Ctx(txCtx).Data(g.Map{
	"id":   1,
	"name": "john",
}).Insert()
if err != nil {
	return err
}

// 2. 传递给 db.Transaction(txCtx, ...)，自动按默认传播策略（PropagationNested）在当前事务中以保存点嵌套执行
err = db.Transaction(txCtx, func(ctx context.Context, innerTx gdb.TX) error {
	_, err := db.Model("user_detail").Ctx(ctx).Data(g.Map{
		"uid":   1,
		"phone": "18010576258",
	}).Insert()
	return err
})
if err != nil {
	return err
}

// 外层提交或回滚会统一决定上述所有操作的最终结果
if err = tx.Commit(); err != nil {
	return err
}
```

:::note
关于事务中的查询缓存：在事务执行期间，无论是通过 `tx.Model(...).Cache(...)` 还是通过携带事务上下文的 `db.Model(...).Ctx(txCtx).Cache(...)`（包括 `PageCache`）执行查询，框架均会自动通过 `gdb.TXFromCtx` 检测到当前处于活跃事务中并**自动禁用查询缓存**。这确保了事务内的查询始终读取当前事务视图中的最新数据，避免读取过期缓存，同时也防止未提交或最终回滚的事务数据污染全局缓存。
:::
