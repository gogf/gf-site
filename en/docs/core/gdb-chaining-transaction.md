---
title: "ORM Model - Transaction"
url: "https://goframe.org/en/docs/core/gdb-chaining-transaction"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-transaction.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to transactional chaining operations in GoFrame ORM, covering Model.Transaction and Model.TransactionWithOptions signatures and semantics, binding transactions via tx.Model and Model.TX, propagating transaction context through tx.GetCtx(), and automatic query cache disabling within transactions."
keywords: ["GoFrame", "GoFrame Framework", "ORM Chaining", "Transaction Handling", "Transaction", "TransactionWithOptions", "TxOptions", "Model.TX", "gdb.TX", "Begin", "Commit", "Rollback", "GetCtx", "Query Cache", "TXFromCtx"]
---

# ORM Model - Transaction

A `Model` object can be created from a `DB` object, created directly from a `TX` transaction interface (`tx.Model(...)`), or bound to a transaction via the chainable `Model.TX(tx)` method. A `Model` bound to a transaction has the exact same functionality as one created from `DB`, except that all operations execute within that transaction. Once the transaction is committed (`Commit`) or rolled back (`Rollback`), neither the `TX` object nor any `Model` bound to it can be reused; subsequent calls will return an error.

This chapter focuses on transaction methods used in chaining operations. For full coverage of transaction management, please refer to the [ORM - Transaction](https://goframe.org/en/docs/core/gdb-transaction) chapter.

## 1. Method Signatures

Both the `DB` interface and `*Model` provide closure-based transaction methods, and `*Model` additionally provides `TX` for explicitly binding a transaction object:

```go
// Closure transaction methods on DB interface
Transaction(ctx context.Context, f func(ctx context.Context, tx TX) error) error
TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) error

// Closure transaction methods on Model
func (m *Model) Transaction(ctx context.Context, f func(ctx context.Context, tx TX) error) (err error)
func (m *Model) TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) (err error)

// Explicitly bind a transaction object to Model
func (m *Model) TX(tx TX) *Model
```

:::note
Behavior of `Model.Transaction` and `Model.TransactionWithOptions`:
- If `ctx` is `nil`, it automatically falls back to `m.GetCtx()`.
- When the `Model` is not yet explicitly bound to a `TX` (`m.tx == nil`, e.g., `g.Model("user")` or `dao.User.Ctx(ctx)`), it delegates to `m.db.Transaction` / `m.db.TransactionWithOptions`, with full support for `TxOptions` (`Propagation`, `Isolation`, and `ReadOnly`).
- When the `Model` is already bound to a transaction via `tx.Model(...)` or `Model.TX(tx)` (`m.tx != nil`), it directly calls `m.tx.Transaction(ctx, f)` to start a nested savepoint transaction on that `TX`.
:::

## 2. Example 1: Using the `Transaction` Closure (Recommended)

When the closure returns `nil`, the transaction is automatically committed (`Commit`) upon exit; if it returns a non-`nil` error, the transaction is automatically rolled back (`Rollback`).

:::tip
If a `panic` occurs inside the closure, the transaction is also automatically rolled back and the panic is recovered and returned as an `error` to protect data consistency and connection safety.
:::

```go
func Register(ctx context.Context) error {
	return g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Insert basic user data
		result, err := tx.Model("user").Insert(g.Map{
			"name":  "john",
			"score": 100,
		})
		if err != nil {
			return err
		}
		// Retrieve the auto-generated uid from the previous insert
		uid, err := result.LastInsertId()
		if err != nil {
			return err
		}
		// Insert user detail data
		_, err = tx.Model("user_detail").Insert(g.Map{
			"uid":   uid,
			"phone": "18010576258",
		})
		return err
	})
}
```

You can also call `TransactionWithOptions` directly on a `Model` (or `DAO`) to specify transaction options such as isolation level, read-only mode, or propagation behavior:

```go
func RegisterWithOptions(ctx context.Context) error {
	return g.Model("user").TransactionWithOptions(ctx, gdb.TxOptions{
		Isolation:   sql.LevelRepeatableRead,
		Propagation: gdb.PropagationRequired,
	}, func(ctx context.Context, tx gdb.TX) error {
		uid, err := tx.Model("user").InsertAndGetId(g.Map{
			"name":  "john",
			"score": 100,
		})
		if err != nil {
			return err
		}
		_, err = tx.Model("user_detail").Insert(g.Map{
			"uid":   uid,
			"phone": "18010576258",
		})
		return err
	})
}
```

## 3. Example 2: Using `TX` Chaining Operations

You can also explicitly attach a transaction object in chained calls using `Model.TX(tx)`, allowing multiple chained operations to share the same transaction:

```go
func Register(ctx context.Context) (err error) {
	tx, err := g.DB().Begin(ctx)
	if err != nil {
		return err
	}
	// Check panic and return error on exit:
	// commit if nil without panic, otherwise roll back.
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

	// Insert basic user data
	uid, err := AddUserInfo(tx, g.Map{
		"name":  "john",
		"score": 100,
	})
	if err != nil {
		return err
	}
	// Insert user detail data using the uid from the previous insert
	err = AddUserDetail(tx, g.Map{
		"uid":   uid,
		"phone": "18010576259",
	})
	return err
}

func AddUserInfo(tx gdb.TX, data g.Map) (int64, error) {
	result, err := g.Model("user").TX(tx).Data(data).Insert()
	if err != nil {
		return 0, err
	}
	uid, err := result.LastInsertId()
	if err != nil {
		return 0, err
	}
	return uid, nil
}

func AddUserDetail(tx gdb.TX, data g.Map) error {
	_, err := g.Model("user_detail").TX(tx).Data(data).Insert()
	return err
}
```

:::tip
In addition to explicitly binding `tx` with `.TX(tx)`, after calling `tx, err := g.DB().Begin(ctx)`, the active transaction is automatically injected into `tx.GetCtx()`. Therefore, you can also pass `tx.GetCtx()` to `g.Model("user").Ctx(tx.GetCtx())` or `dao.User.Ctx(tx.GetCtx())` to participate in the current transaction without threading `gdb.TX` through every function signature.
:::

## 4. Automatic Query Cache Disabling in Transactions

When a chained `Model` enables query caching via `Cache(...)` or `PageCache(...)`, **query caching is automatically disabled** whenever the query runs inside a transaction.

Specifically, before reading from or writing to the select cache, `GoFrame ORM` checks not only whether the `Model` is directly bound to a transaction (`m.tx != nil`, such as `tx.Model(...)` or `Model.TX(tx)`), but also whether `ctx` carries an active transaction via `gdb.TXFromCtx(ctx, group)` (such as `db.Model(...).Ctx(ctx)` or `dao.Xxx.Ctx(ctx)`). If either condition holds, both cache lookup and cache population are skipped and the query runs directly against the active transaction:

```go
cacheOpt := gdb.CacheOption{
	Duration: time.Second * 10,
	Name:     "user_info_1",
}

err := g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	// 1. Even with Cache(...), because ctx carries an active transaction,
	// this query neither reads from nor writes to the cache.
	one, err := g.Model("user").Ctx(ctx).Cache(cacheOpt).Where("id", 1).One()
	if err != nil {
		return err
	}
	fmt.Println("Before update:", one["name"])

	// 2. Update the row within the same transaction
	_, err = tx.Model("user").Data(g.Map{"name": "john_updated"}).Where("id", 1).Update()
	if err != nil {
		return err
	}

	// 3. Re-query with the same CacheOption; because caching is disabled in the tx scope,
	// this immediately sees the uncommitted update made in step 2.
	one, err = g.Model("user").Ctx(ctx).Cache(cacheOpt).Where("id", 1).One()
	if err != nil {
		return err
	}
	fmt.Println("After update:", one["name"])
	return nil
})
```

This prevents two classic consistency bugs:
1. **No stale cached reads inside transactions**: Queries always read the transaction's own database view (including its uncommitted writes) rather than stale pre-transaction cache entries.
2. **No cache pollution from rolled-back transactions**: Uncommitted rows read inside a transaction that later rolls back are never written into the shared query cache.
