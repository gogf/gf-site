---
title: "ORM Transaction - Methods"
url: "https://goframe.org/en/docs/core/gdb-transaction-basic"
markdown_url: "https://goframe.org/en/docs/core/gdb-transaction-basic.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM事务处理"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to basic ORM transaction operations in the GoFrame framework, covering Begin, BeginWithOptions, Commit, and Rollback for starting, committing, and rolling back transactions, automatic transaction propagation via tx.GetCtx(), transactional chaining operations, and automatic query cache disabling within transactions."
keywords: ["GoFrame", "GoFrame Framework", "ORM Transaction", "Basic Transaction", "Begin", "BeginWithOptions", "Commit", "Rollback", "gdb.TX", "TxOptions", "GetCtx", "Transaction Propagation", "Chaining Operations", "Query Cache", "Transaction"]
---

# ORM Transaction - Methods

The standard transaction control methods are `Begin`/`BeginWithOptions`/`Commit`/`Rollback`, where each method corresponds to a specific transaction lifecycle operation. You can start a transaction by calling `db.Begin(ctx)` or `db.BeginWithOptions(ctx, opts)`, which returns a transaction operation interface of type `gdb.TX`. Subsequent database operations can be executed through this object, and changes can be committed via `tx.Commit()` or rolled back via `tx.Rollback()`.

Method signatures:

```go
// Begin starts a new transaction and returns a gdb.TX interface.
Begin(ctx context.Context) (TX, error)

// BeginWithOptions starts a new transaction with the given TxOptions (Isolation, ReadOnly) and returns a gdb.TX interface.
BeginWithOptions(ctx context.Context, opts TxOptions) (TX, error)
```

:::warning
Common Issue to Note: After starting a transaction, make sure you always close it via `Commit` / `Rollback` when it is no longer needed, ideally using `defer`. Failing to close transactions causes goroutine leaks on the application side and exhausts database connections and transaction slots on the server side, leading to timeouts for subsequent requests. Whenever possible, prefer the `Transaction` closure method for safe automatic lifecycle management: [ORM Transaction - Closure](https://goframe.org/en/docs/core/gdb-transaction-closure).
:::

## 1. Starting a Transaction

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
fmt.Println("Transaction started")
```

To specify an isolation level or read-only mode when starting a transaction, use `BeginWithOptions` with `gdb.TxOptions` (note that `Isolation` and `ReadOnly` are applied directly to the underlying database transaction, while `Propagation` only applies to `TransactionWithOptions`):

```go
tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelRepeatableRead,
	ReadOnly:  false,
})
if err != nil {
	return err
}
```

The `gdb.TX` interface provides common query and CRUD methods (such as `Query`, `Exec`, `Insert`, `Save`, `Update`, `Delete`) as well as chaining entry points (`tx.Model`, `tx.Raw`, `tx.With`). Note that direct query/write methods on `gdb.TX` use the context bound to `tx` (which can be updated via `tx.Ctx(ctx)`), so they do **not** take `ctx` as the first parameter, unlike `gdb.DB`. For the complete interface definition, refer to the [API Documentation](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#TX).

## 2. Transaction Rollback

When an error occurs during transactional execution, call `tx.Rollback()` to roll back all uncommitted modifications in the current transaction:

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

## 3. Transaction Commit

Combining a named return error with `defer` provides safer handling for commits, rollbacks, and `panic` protection in manual transactions:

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

## 4. Transactional Chaining Operations

The transaction object can return a chainable `*gdb.Model` via `tx.Model`. It has the same type and capabilities as `db.Model`, except that all operations run on the current transaction and are committed or rolled back together with it.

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

For more chaining operations, please refer to the [ORM - Model 🔥](https://goframe.org/en/docs/core/gdb-chaining) section.

## 5. Propagating Transactions via `tx.GetCtx()`

After calling `tx, err := db.Begin(ctx)` (or `db.BeginWithOptions(ctx, opts)`), GoFrame automatically injects the current transaction object `tx` and its transaction logging ID into the context returned by `tx.GetCtx()`.

As a result, even when using manual transactions, you do not need to pass `tx` explicitly down through service or `DAO` layers. Simply pass `tx.GetCtx()` to `db.Model(...).Ctx(tx.GetCtx())`, `dao.Xxx.Ctx(tx.GetCtx())`, or sub-calls using `db.Transaction(tx.GetCtx(), ...)` / `db.TransactionWithOptions(tx.GetCtx(), ...)` to automatically participate in the current transaction or create nested savepoint transactions:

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

// Retrieve the context that already carries the current transaction object
txCtx := tx.GetCtx()

// 1. Pass directly to db.Model / dao.Xxx.Ctx(...) to run inside the current transaction
_, err = db.Model("user").Ctx(txCtx).Data(g.Map{
	"id":   1,
	"name": "john",
}).Insert()
if err != nil {
	return err
}

// 2. Pass to db.Transaction(txCtx, ...) to automatically run as a nested savepoint transaction (default PropagationNested)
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

// Committing or rolling back the outer transaction governs all operations above
if err = tx.Commit(); err != nil {
	return err
}
```

:::note
Query Cache Behavior in Transactions: While executing inside a transaction, whether querying through `tx.Model(...).Cache(...)` or through a context-bound model `db.Model(...).Ctx(txCtx).Cache(...)` (including `PageCache`), GoFrame automatically detects the active transaction via `gdb.TXFromCtx` and **disables query caching**. This ensures transactional reads always observe the current transaction's own consistent view instead of stale cached rows, and prevents uncommitted or rolled-back transactional reads from polluting the cache.
:::
