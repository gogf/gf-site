---
title: "ORM Transactions - Isolation Levels"
url: "https://goframe.org/en/docs/core/gdb-transaction-isolation-level"
markdown_url: "https://goframe.org/en/docs/core/gdb-transaction-isolation-level.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM事务处理"
published: "2025-03-17"
updated: "2026-12-18"
description: "A comprehensive guide to GoFrame ORM transaction isolation levels, covering dirty reads, non-repeatable reads, and phantom reads, standard SQL isolation levels mapped to Go sql.IsolationLevel constants, configuring isolation via TxOptions in BeginWithOptions and TransactionWithOptions, and practical examples such as e-commerce orders and bank transfers."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "Transaction", "Isolation Level", "Database", "TxOptions", "BeginWithOptions", "TransactionWithOptions", "sql.IsolationLevel", "Dirty Read", "Non-repeatable Read", "Phantom Read", "Read Uncommitted", "Read Committed", "Repeatable Read", "Serializable"]
---

# ORM Transactions - Isolation Levels

Transaction isolation level is a fundamental feature of database transaction processing that defines how isolated one transaction is from concurrent transactions. `GoFrame ORM` supports standard `SQL` transaction isolation levels by reusing the `sql.IsolationLevel` enum from Go's standard `database/sql` package, allowing developers to pick the right balance between consistency and concurrency.

## Basic Concepts

Transaction isolation levels primarily address three concurrency anomalies:

1. **Dirty Read**: A transaction reads data modified by another transaction that has not yet been committed.
2. **Non-repeatable Read**: Reading the same row multiple times within the same transaction produces different values because another committed transaction modified it.
3. **Phantom Read**: Re-executing the same range query within the same transaction returns a different set of rows because another committed transaction inserted or deleted matching rows.

## Types of Isolation Levels

`GoFrame ORM` forwards `gdb.TxOptions.Isolation` (of type `sql.IsolationLevel`) directly to the underlying database driver. Common standard isolation levels are summarized below:

| Isolation Level | Go Constant (`database/sql`) | Dirty Read | Non-repeatable Read | Phantom Read | Description |
|-----------------|------------------------------|------------|---------------------|--------------|-------------|
| Default (`Default`) | `sql.LevelDefault` | Database-dependent | Database-dependent | Database-dependent | Zero value; uses the driver or database default isolation level |
| Read Uncommitted | `sql.LevelReadUncommitted` | Possible | Possible | Possible | Lowest isolation level; allows reading uncommitted changes |
| Read Committed | `sql.LevelReadCommitted` | Not possible | Possible | Possible | Reads only committed data; default for PostgreSQL, Oracle, SQL Server, etc. |
| Repeatable Read | `sql.LevelRepeatableRead` | Not possible | Not possible | Possible | Default for MySQL (InnoDB); guarantees consistent snapshot reads within a transaction |
| Serializable | `sql.LevelSerializable` | Not possible | Not possible | Not possible | Highest isolation level; execution behaves as if fully serialized |

:::note
Go's standard `database/sql` package also defines `sql.LevelWriteCommitted`, `sql.LevelSnapshot`, and `sql.LevelLinearizable`. Support for each constant depends on the underlying database engine and driver.
:::

## Advantages and Application Scenarios

Different isolation levels fit different workloads:

### Read Uncommitted

**Advantages**:
- Best performance with minimal lock overhead
- Highest concurrency

**Application Scenarios**:
- Workloads with very loose data consistency requirements
- Approximate read-only statistical analysis where slight inaccuracy is acceptable
- Extreme throughput requirements where uncommitted reads are tolerable

### Read Committed

**Advantages**:
- Prevents dirty reads
- Strong concurrent performance
- Default level for most relational databases (e.g., PostgreSQL, Oracle, SQL Server)

**Application Scenarios**:
- Applications that must avoid dirty reads while tolerating non-repeatable reads
- General read-heavy web applications
- Workloads balancing moderate consistency with high concurrency

### Repeatable Read

**Advantages**:
- Prevents dirty reads and non-repeatable reads
- Default isolation level for MySQL (InnoDB)
- Guarantees consistent snapshot reads across multiple queries within a transaction

**Application Scenarios**:
- Workflows performing multiple related reads that must see a consistent snapshot
- E-commerce order processing and financial reconciliation
- Business logic with strong consistency requirements

### Serializable

**Advantages**:
- Completely eliminates dirty reads, non-repeatable reads, and phantom reads
- Provides the strongest data consistency guarantee

**Application Scenarios**:
- Mission-critical operations with strict consistency requirements
- Core financial transfers and ledger updates
- Scenarios where data integrity takes precedence over throughput

## Using Transaction Isolation Levels in `GoFrame`

`GoFrame ORM` configures transaction isolation levels via the `gdb.TxOptions` struct:

```go
type TxOptions struct {
	// Propagation specifies the transaction propagation behavior.
	// If empty, DefaultTxOptions().Propagation (PropagationNested) is used.
	Propagation Propagation
	// Isolation is the transaction isolation level.
	// If zero (sql.LevelDefault), the driver or database default level is used.
	Isolation sql.IsolationLevel
	// ReadOnly marks the transaction as read-only.
	ReadOnly bool
}
```

The following examples show how to configure isolation levels using `BeginWithOptions` and `TransactionWithOptions`.

### Basic Usage

```go
// Start a transaction with a specific isolation level
tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelReadCommitted,
})
if err != nil {
	// Handle error
	return err
}
// Ensure the transaction rolls back on panic
defer func() {
	if p := recover(); p != nil {
		_ = tx.Rollback()
		panic(p)
	}
}()

// Execute transaction operations (note: tx.Insert does not accept ctx; it uses tx's bound context)
if _, err = tx.Insert("user", g.Map{"name": "john"}); err != nil {
	_ = tx.Rollback()
	return err
}
// SQL: INSERT INTO `user`(`name`) VALUES('john')

// Commit the transaction
if err = tx.Commit(); err != nil {
	_ = tx.Rollback()
	return err
}
```

### Examples Using Different Isolation Levels

#### Read Committed

```go
// Use Read Committed isolation level
tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelReadCommitted,
})
if err != nil {
	return err
}
defer func() {
	if err != nil {
		_ = tx.Rollback()
	}
}()

// Query user balance
balance, err := tx.Model("account").Where("user_id", 1).Value("balance")
if err != nil {
	return err
}
// SQL: SELECT `balance` FROM `account` WHERE `user_id`=1 LIMIT 1

// Update balance
_, err = tx.Model("account").Where("user_id", 1).Update(g.Map{"balance": balance.Int() + 100})
if err != nil {
	return err
}
// SQL: UPDATE `account` SET `balance`=? WHERE `user_id`=1

if err = tx.Commit(); err != nil {
	return err
}
```

#### Repeatable Read

```go
// Use Repeatable Read isolation level (MySQL default)
tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelRepeatableRead,
})
if err != nil {
	return err
}
defer func() {
	if err != nil {
		_ = tx.Rollback()
	}
}()

// First query for user data
user1, err := tx.Model("user").Where("id", 1).One()
if err != nil {
	return err
}
// SQL: SELECT * FROM `user` WHERE `id`=1 LIMIT 1

// ... other operations

// Second query for the same user: under Repeatable Read, even if another transaction modifies
// and commits this row, the snapshot read returns the same result as the first query
user2, err := tx.Model("user").Where("id", 1).One()
if err != nil {
	return err
}
// SQL: SELECT * FROM `user` WHERE `id`=1 LIMIT 1
fmt.Println(user1, user2)

if err = tx.Commit(); err != nil {
	return err
}
```

#### Serializable

```go
// Use Serializable isolation level
tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelSerializable,
})
if err != nil {
	return err
}
defer func() {
	if err != nil {
		_ = tx.Rollback()
	}
}()

// Query all active users
users, err := tx.Model("user").Where("status", "active").All()
if err != nil {
	return err
}
// SQL: SELECT * FROM `user` WHERE `status`='active'
fmt.Println("active users:", len(users))

// At the Serializable level, execution is strictly isolated from concurrent transactions, preventing phantom reads
if err = tx.Commit(); err != nil {
	return err
}
```

### Using Transaction Closure Functions (Recommended)

`GoFrame ORM` provides `TransactionWithOptions` to specify isolation level, propagation behavior, and read-only mode while automatically managing commits and rollbacks:

```go
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelSerializable,
}, func(ctx context.Context, tx gdb.TX) error {
	// Execute transaction operations
	_, err := tx.Insert("user", g.Map{"name": "john"})
	// SQL: INSERT INTO `user`(`name`) VALUES('john')
	if err != nil {
		// Returning an error automatically rolls back the transaction
		return err
	}

	// Returning nil automatically commits the transaction
	return nil
})
```

## Important Considerations

1. Higher isolation levels increase lock contention or serialization conflicts and reduce concurrency; choose the level that matches your business needs.
2. Database engines and drivers vary in how they implement and support specific `sql.IsolationLevel` constants; consult your database and driver documentation.
3. `MySQL` (InnoDB) defaults to `Repeatable Read`, whereas `PostgreSQL`, `Oracle`, and `SQL Server` typically default to `Read Committed`.
4. When using higher isolation levels, implement retry handling for deadlocks or serialization failures where appropriate.
5. If `Isolation` is left unset (zero value `sql.LevelDefault`), `GoFrame ORM` uses the database or driver default isolation level.
6. `Isolation` only takes effect when a **new database transaction is started** (e.g., a top-level transaction or `PropagationRequiresNew`). When an inner `TransactionWithOptions` joins an existing transaction (`PropagationRequired`, `PropagationNested`, `PropagationSupports`, `PropagationMandatory`), the outer transaction's isolation level remains in effect.
7. Query caching (`Model.Cache` / `Model.PageCache`) is automatically disabled for all queries executed inside a transaction—including `db.Model(...).Ctx(ctx)` carrying a transaction context—ensuring reads strictly observe the database's transactional isolation view.

## Practical Application Examples

### E-Commerce Order Processing

For arithmetic column updates such as decrementing stock, use `Model.Decrement` / `Model.Increment` or `&gdb.Counter{...}` rather than raw SQL concatenation (note that `gdb.Raw` is a string type `type Raw string`, not a parameterized function).

```go
// Process an order using Repeatable Read isolation level
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelRepeatableRead,
}, func(ctx context.Context, tx gdb.TX) error {
	// 1. Check product stock
	stock, err := tx.Model("product").Where("id", productId).Value("stock")
	// SQL: SELECT `stock` FROM `product` WHERE `id`=? LIMIT 1
	if err != nil {
		return err
	}

	// 2. Verify sufficient stock
	if stock.Int() < quantity {
		return gerror.New("insufficient stock")
	}

	// 3. Create order
	orderId, err := tx.Model("order").InsertAndGetId(g.Map{
		"user_id":    userId,
		"product_id": productId,
		"quantity":   quantity,
		"status":     "pending",
	})
	// SQL: INSERT INTO `order`(`user_id`,`product_id`,`quantity`,`status`) VALUES(?,?,?,'pending')
	if err != nil {
		return err
	}
	fmt.Println("Order created, ID:", orderId)

	// 4. Decrement stock using parameterized Decrement
	_, err = tx.Model("product").Where("id", productId).Decrement("stock", quantity)
	// SQL: UPDATE `product` SET `stock`=`stock`-? WHERE `id`=?
	return err
})
```

### Bank Transfer

```go
// Process a bank transfer using Serializable isolation level
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	Isolation: sql.LevelSerializable,
}, func(ctx context.Context, tx gdb.TX) error {
	// 1. Check source account balance
	sourceBalance, err := tx.Model("account").Where("id", sourceAccountId).Value("balance")
	// SQL: SELECT `balance` FROM `account` WHERE `id`=? LIMIT 1
	if err != nil {
		return err
	}
	if sourceBalance.Float64() < amount {
		return gerror.New("insufficient balance")
	}

	// 2. Deduct from source account
	_, err = tx.Model("account").Where("id", sourceAccountId).Decrement("balance", amount)
	// SQL: UPDATE `account` SET `balance`=`balance`-? WHERE `id`=?
	if err != nil {
		return err
	}

	// 3. Credit target account
	_, err = tx.Model("account").Where("id", targetAccountId).Increment("balance", amount)
	// SQL: UPDATE `account` SET `balance`=`balance`+? WHERE `id`=?
	if err != nil {
		return err
	}

	// 4. Record transaction history
	_, err = tx.Model("transaction").Insert(g.Map{
		"source_account_id": sourceAccountId,
		"target_account_id": targetAccountId,
		"amount":            amount,
		"time":              gtime.Now(),
	})
	// SQL: INSERT INTO `transaction`(`source_account_id`,`target_account_id`,`amount`,`time`) VALUES(?,?,?,?)
	return err
})
```

:::tip
If you need to update multiple counter columns in a single `UPDATE` statement, pass `&gdb.Counter{Field: "stock", Value: -float64(quantity)}` inside the `g.Map` passed to `Data` / `Update`; it generates the same parameterized SQL as `Decrement` / `Increment`.
:::

## Conclusion

Transaction isolation levels are a key concurrency control mechanism. Through `gdb.TxOptions`, `GoFrame ORM` exposes standard `SQL` isolation levels so developers can strike the right balance between data consistency and concurrent performance.

In practice, choose an isolation level suited to your workload:

- For general web applications, `Read Committed` (`sql.LevelReadCommitted`) is usually a solid balance of consistency and throughput.
- For financial ledgers and order processing, `Repeatable Read` (`sql.LevelRepeatableRead`) provides stronger read consistency across queries within a transaction.
- For mission-critical financial transactions requiring strict consistency, consider `Serializable` (`sql.LevelSerializable`) while accounting for performance impact and retry strategies.
