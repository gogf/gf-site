---
title: "ORM Transaction - Nested"
url: "https://goframe.org/en/docs/core/gdb-transaction-nested"
markdown_url: "https://goframe.org/en/docs/core/gdb-transaction-nested.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM事务处理"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to handling nested transactions with GoFrame ORM, explaining implicit transaction propagation through context, the Transaction Save Point mechanism, differences between db.Begin and tx.Begin, closure-based nesting, custom SavePoint/RollbackTo usage, layered architecture examples, and transaction-scoped query cache disabling."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "Nested Transactions", "Transaction Handling", "Database", "SQL", "Transaction Save Point", "SAVEPOINT", "SavePoint", "RollbackTo", "Rollback", "Closure", "gdb.TX", "PropagationNested", "Query Cache"]
---

# ORM Transaction - Nested

`GoFrame ORM` supports nested database transactions, which are widely used in business applications—especially when multiple business modules call each other and all their database operations must participate in the same transaction. Under the hood, the same transaction object is implicitly propagated and associated across call layers through `context.Context`. Because most database servers do not natively support true nested transactions, the `ORM` layer implements nesting through the `Transaction Save Point` (`SAVEPOINT`) mechanism.

In `GoFrame ORM`, the default transaction propagation behavior for `db.Transaction` is `PropagationNested` (see [ORM Transactions - Propagation](https://goframe.org/en/docs/core/gdb-transaction-propagation)). We strongly recommend using the `Transaction` closure method for nested transactions. For completeness, this guide begins with the low-level manual methods before showing the recommended closure approach.

## 1. Example SQL

A simple example table with two columns, `id` and `name`:

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL COMMENT 'User ID',
  `name` varchar(45) NOT NULL COMMENT 'User Name',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## 2. Manual Operations (Not Recommended)

```go
db := g.DB()
table := "user"

tx, err := db.Begin(ctx)
if err != nil {
	panic(err)
}
if err = tx.Begin(); err != nil {
	panic(err)
}
if _, err = tx.Model(table).Data(g.Map{"id": 1, "name": "john"}).Insert(); err != nil {
	panic(err)
}
if err = tx.Rollback(); err != nil {
	panic(err)
}
if _, err = tx.Model(table).Data(g.Map{"id": 2, "name": "smith"}).Insert(); err != nil {
	panic(err)
}
if err = tx.Commit(); err != nil {
	panic(err)
}
```

### 1. `db.Begin` vs. `tx.Begin`

Notice that both `db.Begin(ctx)` and `tx.Begin()` appear in the nested transaction example. Here is how they differ:

- `db.Begin(ctx)` opens a real transaction on the database server and returns a `gdb.TX` transaction object `tx` (while automatically injecting `tx` into `tx.GetCtx()`). Subsequent operations are managed via `tx` or `tx.GetCtx()`.
- `tx.Begin()` starts a nested transaction level within the current transaction by executing a `SAVEPOINT` statement and incrementing the nesting counter. Savepoints are automatically named `transactionN`, where `N` is the zero-based nesting depth. For example, ``SAVEPOINT `transaction1` `` indicates nesting level `2` (zero-based).
- While the nesting depth is greater than `0`, `tx.Commit()` executes ``RELEASE SAVEPOINT `transactionN` `` and `tx.Rollback()` executes ``ROLLBACK TO SAVEPOINT `transactionN` ``. Only at the outermost level does `Commit()` or `Rollback()` execute the actual `COMMIT` or `ROLLBACK`.

### 2. Detailed SQL Logs

`GoFrame ORM` features comprehensive SQL logging. With debug logging enabled (`db.SetDebug(true)`), you will see the full execution sequence:

```text
2021-05-22 21:12:10.776 [DEBU] [  4 ms] [default] [txid:1] BEGIN
2021-05-22 21:12:10.776 [DEBU] [  0 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:12:10.789 [DEBU] [ 13 ms] [default] [txid:1] SHOW FULL COLUMNS FROM `user`
2021-05-22 21:12:10.790 [DEBU] [  1 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2021-05-22 21:12:10.791 [DEBU] [  1 ms] [default] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2021-05-22 21:12:10.791 [DEBU] [  0 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2021-05-22 21:12:10.792 [DEBU] [  1 ms] [default] [txid:1] COMMIT
```

Here, `[txid:1]` is the transaction ID tracked by the `ORM` component. Concurrent top-level transactions receive distinct transaction IDs, whereas nested transactions within the same top-level transaction share the same transaction ID.

Querying the table afterward shows:

```text
mysql> select * from `user`;
+----+-------+
| id | name  |
+----+-------+
|  2 | smith |
+----+-------+
1 row in set (0.00 sec)
```

The first insert was rolled back to the savepoint, while the second insert was executed and committed.

## 3. Closure Operations (Recommended)

Nested transactions can be implemented cleanly via the `Transaction` closure method (note that the transaction interface parameter type is uppercase `gdb.TX`).

```go
err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	// Nested transaction 1.
	if err := tx.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := tx.Model(table).Ctx(ctx).Data(g.Map{"id": 1, "name": "john"}).Insert()
		return err
	}); err != nil {
		return err
	}
	// Nested transaction 2, panic.
	if err := tx.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := tx.Model(table).Ctx(ctx).Data(g.Map{"id": 2, "name": "smith"}).Insert()
		if err != nil {
			return err
		}
		// Trigger a panic so the nested transaction rolls back automatically,
		// and returning the resulting error rolls back the outer transaction as well.
		panic("error")
	}); err != nil {
		return err
	}
	return nil
})
```

Inside nested closures, you do not need to reference `tx` directly; instead, you can use `db` or generated `dao` objects—which is the standard pattern in real-world projects. Across multi-layer method calls, developers neither have to pass `tx` manually nor worry about whether a transaction is already active—everything is managed automatically via `ctx`. **However, you must ensure the closure's `ctx` is propagated through every layer.** For example:

```go
err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	// Nested transaction 1.
	if err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := db.Model(table).Ctx(ctx).Data(g.Map{"id": 1, "name": "john"}).Insert()
		return err
	}); err != nil {
		return err
	}
	// Nested transaction 2, panic.
	if err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := db.Model(table).Ctx(ctx).Data(g.Map{"id": 2, "name": "smith"}).Insert()
		if err != nil {
			return err
		}
		// Trigger a panic so this nested transaction rolls back automatically.
		panic("error")
	}); err != nil {
		return err
	}
	return nil
})
```

With SQL debug logging enabled, you will see the following execution log:

```text
2021-05-22 21:18:46.672 [DEBU] [  2 ms] [default] [txid:1] BEGIN
2021-05-22 21:18:46.672 [DEBU] [  0 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:18:46.673 [DEBU] [  0 ms] [default] [txid:1] SHOW FULL COLUMNS FROM `user`
2021-05-22 21:18:46.674 [DEBU] [  0 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2021-05-22 21:18:46.674 [DEBU] [  0 ms] [default] [txid:1] RELEASE SAVEPOINT `transaction0`
2021-05-22 21:18:46.675 [DEBU] [  1 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:18:46.675 [DEBU] [  0 ms] [default] [txid:1] INSERT INTO `user`(`name`,`id`) VALUES('smith',2)
2021-05-22 21:18:46.675 [DEBU] [  0 ms] [default] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2021-05-22 21:18:46.676 [DEBU] [  1 ms] [default] [txid:1] ROLLBACK
```

:::warning
If `ctx` is not passed down through every layer, the operation runs outside the transaction context and cannot be rolled back. Consider this erroneous example:

```go
err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
	// Nested transaction 1.
	if err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		_, err := db.Model(table).Ctx(ctx).Data(g.Map{"id": 1, "name": "john"}).Insert()
		return err
	}); err != nil {
		return err
	}
	// Nested transaction 2, panic.
	if err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Wrong: missing .Ctx(ctx) here causes the INSERT to execute outside the transaction!
		_, err := db.Model(table).Data(g.Map{"id": 2, "name": "smith"}).Insert()
		if err != nil {
			return err
		}
		panic("error")
	}); err != nil {
		return err
	}
	return nil
})
```

Inspecting the SQL execution log reveals:

```text
2021-05-22 21:29:38.841 [DEBU] [  3 ms] [default] [txid:1] BEGIN
2021-05-22 21:29:38.842 [DEBU] [  1 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:29:38.843 [DEBU] [  1 ms] [default] [txid:1] SHOW FULL COLUMNS FROM `user`
2021-05-22 21:29:38.845 [DEBU] [  2 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2021-05-22 21:29:38.845 [DEBU] [  0 ms] [default] [txid:1] RELEASE SAVEPOINT `transaction0`
2021-05-22 21:29:38.846 [DEBU] [  1 ms] [default] [txid:1] SAVEPOINT `transaction0`
2021-05-22 21:29:38.847 [DEBU] [  1 ms] [default] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2021-05-22 21:29:38.848 [DEBU] [  0 ms] [default] [txid:1] ROLLBACK TO SAVEPOINT `transaction0`
2021-05-22 21:29:38.848 [DEBU] [  0 ms] [default] [txid:1] ROLLBACK
```

Notice that the second `INSERT` statement (``INSERT INTO `user`(`id`,`name`) VALUES(2,'smith') ``) has no `[txid:1]` prefix, meaning it executed outside the transaction, was committed immediately, and cannot be rolled back.
:::

:::note
Query Cache Behavior in Nested Transactions: When querying with `db.Model(...).Ctx(ctx).Cache(...)` or `dao.Xxx.Ctx(ctx).Cache(...)` (including `PageCache`) inside a transaction or nested transaction, query caching is automatically disabled whenever `ctx` carries an active transaction (detected via `gdb.TXFromCtx`). Even if shared DAO methods enable caching, transactional reads always see the latest uncommitted changes within the current transaction (including nested savepoints), and data read before a savepoint or transaction rollback will never remain in the cache.
:::

## 4. `SavePoint` / `RollbackTo`

Developers can also directly use the `Transaction Save Point` API with custom savepoint names and targeted rollbacks:

```go
tx, err := db.Begin(ctx)
if err != nil {
	panic(err)
}
defer func() {
	if p := recover(); p != nil {
		_ = tx.Rollback()
	}
}()
if _, err = tx.Model(table).Data(g.Map{"id": 1, "name": "john"}).Insert(); err != nil {
	panic(err)
}
if err = tx.SavePoint("MyPoint"); err != nil {
	panic(err)
}
if _, err = tx.Model(table).Data(g.Map{"id": 2, "name": "smith"}).Insert(); err != nil {
	panic(err)
}
if _, err = tx.Model(table).Data(g.Map{"id": 3, "name": "green"}).Insert(); err != nil {
	panic(err)
}
if err = tx.RollbackTo("MyPoint"); err != nil {
	panic(err)
}
if err = tx.Commit(); err != nil {
	panic(err)
}
```

With SQL debug logging enabled, you will see:

```text
2021-05-22 21:38:51.992 [DEBU] [  3 ms] [default] [txid:1] BEGIN
2021-05-22 21:38:52.002 [DEBU] [  9 ms] [default] [txid:1] SHOW FULL COLUMNS FROM `user`
2021-05-22 21:38:52.002 [DEBU] [  0 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(1,'john')
2021-05-22 21:38:52.003 [DEBU] [  1 ms] [default] [txid:1] SAVEPOINT `MyPoint`
2021-05-22 21:38:52.004 [DEBU] [  1 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(2,'smith')
2021-05-22 21:38:52.005 [DEBU] [  1 ms] [default] [txid:1] INSERT INTO `user`(`id`,`name`) VALUES(3,'green')
2021-05-22 21:38:52.006 [DEBU] [  0 ms] [default] [txid:1] ROLLBACK TO SAVEPOINT `MyPoint`
2021-05-22 21:38:52.006 [DEBU] [  0 ms] [default] [txid:1] COMMIT
```

Querying the database afterward gives:

```text
mysql> select * from `user`;
+----+------+
| id | name |
+----+------+
|  1 | john |
+----+------+
1 row in set (0.00 sec)
```

By creating a savepoint named `MyPoint` after the first `Insert`, the two subsequent inserts were rolled back via `RollbackTo("MyPoint")`, so only the first record was committed.

## 5. Reference Example of Nested Transactions in a Project

To keep things simple, consider a user registration workflow that saves basic user info (`user`) and detailed user info (`user_detail`) across two tables in a single transaction. If either operation fails, the entire registration fails. To illustrate cross-DAO and nested service transactions, basic and detailed user persistence are split into two `dao` objects.

Assuming the project follows the standard `GoFrame` three-layer architecture (`controller` - `service` - `dao`), nested transactions look like this:

### `controller`

```go
// HTTP handler for user registration
func (*cUser) Signup(r *ghttp.Request) {
	// ...
	if err := service.User().Signup(r.Context(), userServiceSignupReq); err != nil {
		r.SetError(err)
	}
	// ...
}
```

Receives the `HTTP` request and passes `context.Context` down to the service layer.

### `service`

```go
// Business logic for user registration
func (*userService) Signup(ctx context.Context, r *model.UserServiceSignupReq) error {
	return dao.User.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		if _, err := dao.User.Ctx(ctx).Save(r.UserInfo); err != nil {
			return err
		}
		if _, err := dao.UserDetail.Ctx(ctx).Save(r.UserDetail); err != nil {
			return err
		}
		return nil
	})
}
```

Both `user` and `user_detail` operations participate in the same transaction through the propagated `ctx`. Be sure to pass the closure's `ctx` via `.Ctx(ctx)` to each DAO call. If the closure also calls other `service` methods (which may themselves open a `Transaction`), simply passing `ctx` down automatically triggers nested savepoint transactions:

```go
func (*userService) Signup(ctx context.Context, r *model.UserServiceSignupReq) error {
	return dao.User.Transaction(ctx, func(ctx context.Context, tx gdb.TX) (err error) {
		if _, err = dao.User.Ctx(ctx).Save(r.UserInfo); err != nil {
			return err
		}
		if _, err = dao.UserDetail.Ctx(ctx).Save(r.UserDetail); err != nil {
			return err
		}
		if err = service.XXXA().Call(ctx); err != nil {
			return err
		}
		if err = service.XXXB().Call(ctx); err != nil {
			return err
		}
		if err = service.XXXC().Call(ctx); err != nil {
			return err
		}
		return nil
	})
}
```

### `dao`

The `dao` layer code is automatically generated and maintained by the `gf` CLI tool.
