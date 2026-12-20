---
title: "ORM Transactions - Read-Only Mode"
url: "https://goframe.org/en/docs/core/gdb-transaction-readonly"
markdown_url: "https://goframe.org/en/docs/core/gdb-transaction-readonly.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM事务处理"
published: "2025-03-17"
updated: "2026-12-18"
description: "A comprehensive guide to GoFrame ORM transaction read-only mode (ReadOnly), covering BeginWithOptions and TransactionWithOptions with TxOptions, MySQL read-only transaction behavior, master-node connection behavior in gdb, practical reporting and export examples, and a detailed comparison between read-only transactions and the DryRun feature."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "Transaction", "Read-Only Mode", "ReadOnly", "TxOptions", "BeginWithOptions", "TransactionWithOptions", "Database", "Transaction Safety", "Data Consistency", "DryRun", "SetDryRun", "Master-Slave Routing", "Query Cache"]
---

# ORM Transactions - Read-Only Mode

## Basic Introduction

Transaction read-only mode (`ReadOnly`) is a transaction processing feature in `GoFrame ORM` that allows developers to mark a transaction as read-only. Inside a read-only transaction, the database engine forbids any data modification statements (such as `INSERT`, `UPDATE`, and `DELETE`) and only permits read queries. `GoFrame ORM` exposes this via the `ReadOnly` field in `gdb.TxOptions`, forwarding it directly to Go's standard `sql.TxOptions{ReadOnly: opts.ReadOnly}` when starting a transaction.

## Advantages of Read-Only Mode

1. **Enhanced Security**: Enforces read-only semantics at the database engine level to prevent accidental data modifications.
2. **Engine-Level Optimization**: Database engines can optimize read-only transactions—for example, InnoDB can skip assigning transaction IDs (`TRX_ID`) for non-locking read-only transactions, reducing lock contention and internal transaction list overhead.
3. **Reduced Resource Consumption**: Read-only transactions typically consume fewer transaction-tracking resources under high-concurrency read workloads.
4. **Higher Concurrency**: Multiple read-only snapshot transactions can run concurrently without blocking one another.
5. **Compatibility with Proxy-Level Read/Write Splitting**: When an external database proxy middleware inspects read-only transaction attributes, the proxy layer can route read-only transactions to read replicas (see the Important Considerations section below regarding `gdb`'s application-layer connection behavior).

## Application Scenarios

1. **Report Generation**: Run multiple related queries against a consistent snapshot to build complex reports without modifying data.
2. **Data Export**: Ensure cross-table consistency during exports while preventing accidental writes.
3. **Complex Data Queries**: Execute several dependent queries inside a single consistent transactional snapshot.
4. **Read-Only API Endpoints**: Provide transactional consistency guarantees for query-only endpoints.
5. **Data Analysis**: Run analytical queries safely without risk of unintended mutations.
6. **Audit and Log Inspection**: Query historical records and audit trails while guarding against accidental changes.

## Basic Usage

`GoFrame ORM` enables read-only transactions cleanly by passing `gdb.TxOptions{ReadOnly: true}` to `BeginWithOptions` or `TransactionWithOptions`.

### Using `BeginWithOptions`

```go
// Start a read-only transaction
tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
	ReadOnly: true,
})
if err != nil {
	return err
}
// Ensure the transaction rolls back on panic
defer func() {
	if p := recover(); p != nil {
		_ = tx.Rollback()
		panic(p)
	}
}()

// Execute query operations
users, err := tx.Model("user").All()
// SQL: SELECT * FROM `user`
if err != nil {
	_ = tx.Rollback()
	return err
}
fmt.Println("users count:", len(users))

// Attempting a write operation returns a database error
if _, err = tx.Update("user", g.Map{"status": "active"}, "id=1"); err != nil {
	_ = tx.Rollback()
	return err
}

// Commit the transaction
if err = tx.Commit(); err != nil {
	_ = tx.Rollback()
	return err
}
```

### Using `TransactionWithOptions` (Recommended)

```go
// Start a read-only transaction using a closure
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	ReadOnly: true,
}, func(ctx context.Context, tx gdb.TX) error {
	// Execute query operations
	users, err := tx.Model("user").Where("status", "active").All()
	// SQL: SELECT * FROM `user` WHERE `status`='active'
	if err != nil {
		return err
	}

	// Process query results
	fmt.Println("Active users count:", len(users))

	// Attempting a write operation returns an error; returning a non-nil error automatically rolls back the transaction
	_, err = tx.Model("user").Data(g.Map{"login_time": gtime.Now()}).Where("id", 1).Update()
	return err
})
```

### Combining with Isolation Levels and Propagation

`ReadOnly` can be combined with `Isolation` and `Propagation` inside `TxOptions`:

```go
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	ReadOnly:    true,
	Isolation:   sql.LevelRepeatableRead,
	Propagation: gdb.PropagationRequiresNew,
}, func(ctx context.Context, tx gdb.TX) error {
	// Run consistent snapshot queries in a brand-new Repeatable Read read-only transaction
	users, err := tx.Model("user").Where("status", "active").All()
	if err != nil {
		return err
	}
	fmt.Println("Active users count:", len(users))
	return nil
})
```

## Read-Only Transactions in `MySQL`

In `MySQL`, the driver translates `ReadOnly: true` into read-only transaction statements equivalent to the following `SQL` sequence:

```sql
-- Start a read-only transaction
SET TRANSACTION READ ONLY;
START TRANSACTION;

-- Execute query operations
SELECT * FROM user;

-- Attempting a modification fails
UPDATE user SET status = 'active' WHERE id = 1;
-- Error: ERROR 1792 (25006): Cannot execute statement in a READ ONLY transaction.

-- Commit the transaction
COMMIT;
```

## Important Considerations

1. Attempting to execute data modification statements in a read-only transaction immediately produces a database error; returning that error from `TransactionWithOptions` automatically rolls back the transaction.
2. Support for `sql.TxOptions.ReadOnly` varies across databases and drivers (some drivers may ignore or reject the read-only flag); verify your target driver's behavior before relying on it.
3. Read-only transactions enforce transactional read-only semantics and enable engine optimizations, but they are not a substitute for database user permissions (ACL).
4. **Application-Layer Connection Routing in `gdb`**: In GoFrame's `gdb` source (`Core.doBeginCtx`), **all transactions—including those with `ReadOnly: true`—always acquire a connection from `Master()` at the framework layer**. `gdb` itself does **not** automatically route read-only transactions to configured `slave` nodes. To offload read-only transactions to read replicas, you can either:
   - Deploy an external database proxy middleware capable of routing read-only transactions to replicas; or
   - Define a dedicated read-only database configuration group (with the read replica configured as that group's primary node) and start read-only transactions explicitly on `g.DB("readonly")`.
5. `ReadOnly` only takes effect when a **new database transaction is created** (such as a top-level transaction or `PropagationRequiresNew`). If an inner call joins an existing transaction (`PropagationRequired` / `PropagationNested`), the outer transaction's read/write mode remains in effect.
6. Just like regular transactions, `Model.Cache` / `Model.PageCache` query caching is automatically disabled inside read-only transactions (including `db.Model(...).Ctx(ctx)` carrying the transaction context), ensuring every query reads consistently from the database's transactional snapshot.

## Practical Application Examples

### Report Generation

```go
// Generate a sales report within a read-only transaction
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	ReadOnly:  true,
	Isolation: sql.LevelRepeatableRead,
}, func(ctx context.Context, tx gdb.TX) error {
	// 1. Query total sales
	totalSales, err := tx.Model("order").Where("status", "completed").Sum("amount")
	// SQL: SELECT SUM(amount) FROM `order` WHERE `status`='completed'
	if err != nil {
		return err
	}

	// 2. Query sales by product
	productSales, err := tx.Model("order_item").
		Fields("product_id, SUM(quantity) as total_quantity, SUM(amount) as total_amount").
		Group("product_id").
		Order("total_amount DESC").
		All()
	// SQL: SELECT product_id, SUM(quantity) as total_quantity, SUM(amount) as total_amount
	//      FROM `order_item` GROUP BY product_id ORDER BY total_amount DESC
	if err != nil {
		return err
	}

	// 3. Query top customers
	topCustomers, err := tx.Model("order").
		Fields("customer_id, COUNT(*) as order_count, SUM(amount) as total_spent").
		Group("customer_id").
		Order("total_spent DESC").
		Limit(10).
		All()
	// SQL: SELECT customer_id, COUNT(*) as order_count, SUM(amount) as total_spent
	//      FROM `order` GROUP BY customer_id ORDER BY total_spent DESC LIMIT 10
	if err != nil {
		return err
	}

	// Report generation logic...
	fmt.Println(totalSales, len(productSales), len(topCustomers))
	return nil
})
```

### Data Export

```go
// Export user data within a read-only transaction
err := db.TransactionWithOptions(ctx, gdb.TxOptions{
	ReadOnly:  true,
	Isolation: sql.LevelRepeatableRead,
}, func(ctx context.Context, tx gdb.TX) error {
	// Query basic user records
	users, err := tx.Model("user").All()
	// SQL: SELECT * FROM `user`
	if err != nil {
		return err
	}

	// Query related details for each user
	for _, user := range users {
		userId := user["id"]

		// Query user address
		address, err := tx.Model("user_address").Where("user_id", userId).One()
		// SQL: SELECT * FROM `user_address` WHERE `user_id`=?
		if err != nil {
			return err
		}

		// Query user orders
		orders, err := tx.Model("order").Where("user_id", userId).All()
		// SQL: SELECT * FROM `order` WHERE `user_id`=?
		if err != nil {
			return err
		}

		// Data export logic...
		fmt.Println(userId, address, len(orders))
	}

	return nil
})
```

## Differences Between Read-Only Transactions and the `DryRun` Feature

In addition to read-only transactions, `GoFrame ORM` provides the `DryRun` feature (see [ORM Senior - DryRun](https://goframe.org/en/docs/core/gdb-senior-dry-run)). Although both prevent modifying database state, they differ fundamentally in mechanism, use cases, and scope:

### Implementation Mechanism

1. **Read-Only Transaction (`ReadOnly`)**:
   - Implemented at the database engine level via `sql.TxOptions{ReadOnly: true}`.
   - Enforced by the database engine: write attempts immediately return a database error.
   - Enabled per transaction via `gdb.TxOptions.ReadOnly`.

2. **`DryRun` Feature**:
   - Implemented at the `ORM` framework layer as a simulation mechanism.
   - Read queries (`SELECT`) still execute normally against the database, while write executions (`INSERT`, `UPDATE`, `DELETE`, etc.) are intercepted by `GoFrame` and return an empty `SqlResult` without being sent to the database.
   - Can be controlled **per database instance/group** via config field `dryRun: true` or `db.SetDryRun(true)`, or enabled **globally** across all database instances via the CLI flag `--gf.gdb.dryrun=true` or environment variable `GF_GDB_DRYRUN=true`.

### Application Scenarios

1. **Read-Only Transactions are suited for**:
   - Production read workflows requiring consistent cross-query snapshots (reports, exports, reconciliation).
   - Read-only business logic that must be strictly guarded against accidental writes at the database level.
   - High-concurrency read-only workloads paired with an external database proxy or dedicated read-only DB group (`g.DB("readonly")`).

2. **`DryRun` is suited for**:
   - Verifying generated SQL statements in development and testing environments.
   - Debugging write business logic without mutating actual database records.
   - Demo environments or pre-flight dry runs of batch scripts.

### Impact Scope

1. **Read-Only Transaction**:
   - Scoped strictly to the individual transaction instance.
   - Safely coexists with regular read/write transactions on the same database instance.
   - Explicitly enabled per transaction via `ReadOnly: true`.

2. **`DryRun` Feature**:
   - Affects all write operations within its configured scope (both transactional and non-transactional).
   - When configured via `dryRun: true` in a node config or `db.SetDryRun(true)` at runtime, it affects only that **specific database instance** (`c.config.DryRun`).
   - When enabled via `--gf.gdb.dryrun=true` or `GF_GDB_DRYRUN=true`, it **globally** affects all database instances (`allDryRun`).

### Error Handling

1. **Read-Only Transaction**:
   - Attempting a write immediately returns a database error.
   - Returning the error in `TransactionWithOptions` rolls back the transaction.
   - Application code can explicitly catch and handle the error.

2. **`DryRun` Feature**:
   - Write operations do not return an error; they are silently skipped and return an empty `sql.Result`.
   - Application code proceeds as if the write succeeded.
   - Typically paired with `debug: true` SQL logging to inspect generated statements.

### Configuration Methods

1. **Read-Only Transaction**:

   ```go
   // Configured per transaction in code; affects only this transaction
   tx, err := db.BeginWithOptions(ctx, gdb.TxOptions{
   	ReadOnly: true,
   })
   ```

2. **`DryRun` Feature**:

   ```yaml
   # Option 1: Enable for a specific database group in configuration
   database:
     default:
       - link: "mysql:root:password@tcp(127.0.0.1:3306)/db"
         debug: true
         dryRun: true
   ```

   ```go
   // Option 2: Dynamically toggle for a specific database instance in code
   g.DB("default").SetDryRun(true)
   ```

   ```bash
   # Option 3: Enable globally via CLI flag (affects all database instances)
   $ ./app --gf.gdb.dryrun=true

   # Option 4: Enable globally via environment variable (affects all database instances)
   $ export GF_GDB_DRYRUN=true
   $ ./app
   ```

### How to Choose

- Choose **Read-Only Transactions** in **production** when you need multi-query snapshot consistency and database-enforced write protection.
- Choose **`DryRun`** in **development/testing** when you want to inspect generated SQL or simulate write workflows without modifying data.
- Choose **Read-Only Transactions** for **per-transaction** fine-grained control.
- Choose **`DryRun`** to suppress writes **for a specific database instance or across the entire application**.

Both can also be combined—for instance, protecting a development database instance with `db.SetDryRun(true)` while testing read-only transaction rollback behavior in integration tests.

## Conclusion

Transaction read-only mode in `GoFrame ORM` prevents accidental mutations at the database engine level and lets the database apply read-only optimizations.

Consider using read-only transactions when:

- Executing multiple related queries that must share a consistent transactional snapshot (reports, exports, audits).
- Enforcing read-only behavior strictly at the database layer for a transactional workflow.
- If you want read-only transactions routed to read replicas, pair them with an external database proxy or configure a dedicated read-only database group (`g.DB("readonly")`) rather than relying on `gdb` to route transactions to `slave` nodes.
