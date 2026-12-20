---
title: "ORM Transactions - Propagation"
url: "https://goframe.org/en/docs/core/gdb-transaction-propagation"
markdown_url: "https://goframe.org/en/docs/core/gdb-transaction-propagation.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM事务处理"
published: "2025-03-17"
updated: "2026-12-18"
description: "A comprehensive guide to GoFrame ORM transaction propagation, covering all 7 propagation behaviors (defaulting to PropagationNested), a quick comparison table, full API signatures for TxOptions, DefaultTxOptions, TransactionWithOptions, WithTX, WithoutTX, and TXFromCtx, plus runnable examples and SQL flows for each mode."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "Transaction", "Transaction Propagation", "Propagation", "PropagationNested", "PropagationRequired", "PropagationSupports", "PropagationRequiresNew", "PropagationNotSupported", "PropagationMandatory", "PropagationNever", "TxOptions", "DefaultTxOptions", "TransactionWithOptions", "WithTX", "WithoutTX", "TXFromCtx"]
---

# ORM Transactions - Propagation

Transaction Propagation is an advanced transaction management mechanism in `GoFrame ORM` that controls transaction boundaries and nesting behavior when transactional methods call one another. In complex business workflows, clearly defining propagation semantics ensures both data consistency and proper error isolation.

## Basic Introduction

Transaction propagation defines how a transactional method behaves depending on whether a transaction already exists in the current call context. `GoFrame ORM` supports 7 propagation behaviors:

| Propagation Type | Constant Value | Behavior When a Transaction Exists | Behavior When No Transaction Exists |
|------------------|----------------|------------------------------------|-------------------------------------|
| `PropagationNested` (Default) | `"NESTED"` | Starts a nested transaction within the current transaction (using `SAVEPOINT`) | Starts a new transaction |
| `PropagationRequired` | `"REQUIRED"` | Joins and reuses the existing transaction (no savepoint created) | Starts a new transaction |
| `PropagationSupports` | `"SUPPORTS"` | Joins the existing transaction | Executes non-transactionally |
| `PropagationRequiresNew` | `"REQUIRES_NEW"` | Suspends the current transaction context (`WithoutTX`) and starts a new independent transaction | Starts a new transaction |
| `PropagationNotSupported` | `"NOT_SUPPORTED"` | Suspends the current transaction context (`WithoutTX`) and executes non-transactionally | Executes non-transactionally |
| `PropagationMandatory` | `"MANDATORY"` | Joins the existing transaction | Returns an error (`gcode.CodeInvalidOperation`) |
| `PropagationNever` | `"NEVER"` | Returns an error (`gcode.CodeInvalidOperation`) | Executes non-transactionally |

:::info
Note: To preserve backward compatibility with previous nested transaction behavior, the default transaction propagation type in `GoFrame ORM` is `PropagationNested` (not `PropagationRequired`). When calling `TransactionWithOptions` with an empty `TxOptions.Propagation` (`""`), GoFrame also defaults it to `DefaultTxOptions().Propagation` (`PropagationNested`).
:::

## Core Types and Function Signatures

All propagation types, option helpers, transaction entry points, and context helpers are defined in package `database/gdb`:

```go
// Propagation defines transaction propagation behavior.
type Propagation string

const (
	// PropagationNested starts a nested transaction if already in a transaction,
	// or behaves like PropagationRequired if not in a transaction.
	// It is the default behavior.
	PropagationNested Propagation = "NESTED"

	// PropagationRequired starts a new transaction if not in a transaction,
	// or uses the existing transaction if already in a transaction.
	PropagationRequired Propagation = "REQUIRED"

	// PropagationSupports executes within the existing transaction if present,
	// otherwise executes without a transaction.
	PropagationSupports Propagation = "SUPPORTS"

	// PropagationRequiresNew starts a new transaction, and suspends the current transaction if one exists.
	PropagationRequiresNew Propagation = "REQUIRES_NEW"

	// PropagationNotSupported executes non-transactionally, suspending any existing transaction.
	PropagationNotSupported Propagation = "NOT_SUPPORTED"

	// PropagationMandatory executes in a transaction, failing if no existing transaction exists.
	PropagationMandatory Propagation = "MANDATORY"

	// PropagationNever executes non-transactionally, failing if in an existing transaction.
	PropagationNever Propagation = "NEVER"
)

// TxOptions defines options for transaction control.
type TxOptions struct {
	// Propagation specifies the propagation behavior.
	// If empty, the propagation of DefaultTxOptions (PropagationNested) is used.
	Propagation Propagation
	// Isolation is the transaction isolation level.
	// If zero, the driver or database's default level is used.
	Isolation sql.IsolationLevel
	// ReadOnly marks the transaction as read-only.
	ReadOnly bool
}

// DefaultTxOptions returns the default transaction options (Propagation: PropagationNested).
func DefaultTxOptions() TxOptions
```

Option-aware transaction methods (available on `DB`, `TX`, and `*Model`):

```go
// DB interface method
TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) error

// TX interface method (delegates internally to tx.db.TransactionWithOptions)
TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) error

// Model chaining method
// Note: if m is already bound via tx.Model(...) or m.TX(tx) (m.tx != nil), it directly calls m.tx.Transaction(ctx, f).
func (m *Model) TransactionWithOptions(ctx context.Context, opts TxOptions, f func(ctx context.Context, tx TX) error) (err error)
```

Context transaction helper functions:

```go
// WithTX injects the given transaction object and its logger transaction ID into ctx and returns a new context.
func WithTX(ctx context.Context, tx TX) context.Context

// WithoutTX removes the transaction object and transaction ID for the specified database group from ctx.
func WithoutTX(ctx context.Context, group string) context.Context

// TXFromCtx retrieves the active transaction object for the specified database group from ctx;
// returns nil if absent, closed, or without an underlying *sql.Tx.
func TXFromCtx(ctx context.Context, group string) TX
```

:::note
Interactions with `TxOptions` and Query Caching:
1. `TxOptions.Isolation` and `TxOptions.ReadOnly` only take effect when a **new database transaction is created** (when no outer transaction exists, or under `PropagationRequiresNew`). When joining an existing transaction or creating a savepoint, the outer transaction's isolation level and read-only mode remain in effect.
2. Whenever a query runs inside an active transaction (`m.tx != nil` or `gdb.TXFromCtx(ctx, group) != nil`), `Model.Cache` / `Model.PageCache` query caching is automatically disabled to preserve transactional read consistency and avoid caching rolled-back data. Conversely, under `PropagationNotSupported` or `PropagationNever`, `WithoutTX` clears the transaction from `ctx`, so operations execute non-transactionally.
:::

## Advantages

1. **Flexible Transaction Management**: Choose the exact propagation behavior needed for each business boundary.
2. **Improved Code Reusability**: Service methods declare their own transactional requirements independently of how callers invoke them.
3. **Reduced Lock Contention**: Avoid unnecessarily long transactions by splitting independent or non-transactional work.
4. **Enhanced Error Isolation**: Independent transactions (`PropagationRequiresNew`) or nested savepoints (`PropagationNested`) contain local failures without forcing a full rollback.
5. **Cleaner Complex Business Logic**: Different steps in an orchestrated workflow can combine distinct propagation policies cleanly.

## Application Scenarios

1. **Service Composition**: Decide whether composed service methods share a transaction, isolate via savepoints, or commit independently.
2. **Audit and Activity Logging**: Persist audit records even if the main business transaction rolls back by using `PropagationRequiresNew`.
3. **Batch Processing**: Process items in independent transactions via `PropagationRequiresNew` so one failure does not roll back other items.
4. **Partial Rollback in Nested Flows**: Allow non-critical sub-steps to fail and recover gracefully without aborting the outer transaction via the default `PropagationNested`.
5. **Contract Enforcement**: Guard internal helpers that must run within an existing transaction using `PropagationMandatory`, or forbid transactional execution for slow/external operations using `PropagationNever`.

## Usage Examples

Before running the examples, create the test table:

```sql
CREATE TABLE IF NOT EXISTS `user` (
    id INT PRIMARY KEY,
    username VARCHAR(50)
);
```

:::tip
If you run the following examples one by one, clear the `user` table before running each new example.
:::

### `PropagationNested` (Nested Transaction, Default)

If a transaction exists, creates a nested transaction using a database `SAVEPOINT`; otherwise creates a new transaction. Leaving `TxOptions.Propagation` empty resolves to the exact same `PropagationNested` behavior.

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// Execute transaction
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Insert data in the outer transaction
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// Nested transaction - defaults to PropagationNested (using a savepoint)
		err = tx.Transaction(ctx, func(ctx context.Context, tx2 gdb.TX) error {
			// Insert data in the nested transaction
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "nested_user",
			})
			if err != nil {
				return err
			}

			// Simulate an error, causing the nested transaction to roll back to the savepoint
			return fmt.Errorf("nested transaction deliberately failed")
		})

		// Nested transaction rolled back to its savepoint; outer transaction handles the error and continues
		fmt.Println("Nested transaction error:", err)

		// Continue inserting data in the outer transaction
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "outer_after_nested",
		})
		// Outer transaction commits if this insert succeeds
		return err
	})

	if err != nil {
		fmt.Println("Transaction execution failed:", err)
		return
	}

	// Query results
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}

	// Only records with id 1 and 3 exist; id 2 was rolled back
	fmt.Println("Query results:", result)
}
```

The executed `SQL` statements are similar to:

```sql
-- Start outer transaction
BEGIN;
-- Insert outer data
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');

-- Create savepoint (automatically named transaction0 by default)
SAVEPOINT `transaction0`;
-- Insert nested transaction data
INSERT INTO `user`(`id`,`username`) VALUES(2,'nested_user');
-- Nested transaction fails; roll back to savepoint
ROLLBACK TO SAVEPOINT `transaction0`;

-- Continue outer transaction
INSERT INTO `user`(`id`,`username`) VALUES(3,'outer_after_nested');
-- Commit outer transaction
COMMIT;
```

### `PropagationRequired` (Require Transaction)

The key difference between `PropagationRequired` and `PropagationNested` is that `PropagationRequired` joins an existing transaction directly without creating a nested savepoint, and creates a new transaction only when none exists.

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// Execute transaction
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Insert data in the outer transaction
		// Using tx or db.Model(...).Ctx(ctx) inside the closure is equivalent
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// Inner call - explicitly specify PropagationRequired to join the existing transaction
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationRequired,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// Insert data using the same transaction (no SAVEPOINT overhead)
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "inner_user",
			})
			return err
		})

		return err
	})
	if err != nil {
		fmt.Println("Transaction execution failed:", err)
		return
	}

	// Query results
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}

	fmt.Println("Query results:", result)
}
```

The executed `SQL` statements are similar to:

```sql
-- Start outer transaction
BEGIN;
-- Insert outer data
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');
-- Insert inner data (reuses the same transaction without SAVEPOINT)
INSERT INTO `user`(`id`,`username`) VALUES(2,'inner_user');
-- Commit transaction
COMMIT;
```

### `PropagationRequiresNew` (Create New Transaction)

Starts a brand-new independent transaction. If an outer transaction exists, its context is suspended via `WithoutTX`, so commits and rollbacks in the inner transaction are completely independent of the outer transaction.

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// Execute transaction
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Insert data in the outer transaction
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// Use PropagationRequiresNew to create a new independent transaction
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationRequiresNew,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// Insert data in the new transaction
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "new_tx_user",
			})
			if err != nil {
				return err
			}
			// Simulate an error, causing the inner independent transaction to roll back
			return fmt.Errorf("inner transaction deliberately failed")
		})

		// Inner independent transaction failure does not affect the outer transaction
		fmt.Println("Inner transaction error:", err)

		// Continue inserting data in the outer transaction
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "outer_after_error",
		})
		// Outer transaction commits normally
		return err
	})

	if err != nil {
		fmt.Println("Transaction execution failed:", err)
		return
	}

	// Query results
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}

	fmt.Println("Query results:", result)
}
```

The executed `SQL` statements are similar to:

```sql
-- Start outer transaction
BEGIN;
-- Insert outer data
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');

-- Start a new independent transaction (new connection)
BEGIN;
-- Insert inner data (using new transaction)
INSERT INTO `user`(`id`,`username`) VALUES(2,'new_tx_user');
-- Inner independent transaction rolls back
ROLLBACK;

-- Continue outer transaction
INSERT INTO `user`(`id`,`username`) VALUES(3,'outer_after_error');
-- Commit outer transaction
COMMIT;
```

### `PropagationSupports` (Support Current Transaction)

Joins the existing transaction if one is active; otherwise executes non-transactionally.

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// Scenario 1: Join the outer transaction when one exists
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Insert data in the outer transaction
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// Use PropagationSupports to join the current transaction
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationSupports,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// Insert data within the outer transaction
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "supports_user",
			})
			return err
		})

		return err
	})
	if err != nil {
		fmt.Println("Scenario 1 execution failed:", err)
		return
	}

	// Query results
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}

	fmt.Println("Scenario 1 query results:", result)

	// Clear table
	_, err = db.Exec(ctx, `TRUNCATE TABLE user`)
	if err != nil {
		fmt.Println("Execution failed:", err)
		return
	}

	// Scenario 2: Execute without a transaction when no outer transaction exists
	err = db.TransactionWithOptions(ctx, gdb.TxOptions{
		Propagation: gdb.PropagationSupports,
	}, func(ctx context.Context, tx gdb.TX) error {
		// Insert data non-transactionally
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "non_tx_user",
		})
		return err
	})
	if err != nil {
		fmt.Println("Scenario 2 execution failed:", err)
		return
	}

	// Query results
	result, err = db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}

	fmt.Println("Scenario 2 query results:", result)
}
```

The executed `SQL` statements are similar to:

```sql
-- Scenario 1: With an outer transaction
-- Start outer transaction
BEGIN;
-- Insert outer data
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');
-- Insert inner data (using outer transaction)
INSERT INTO `user`(`id`,`username`) VALUES(2,'supports_user');
-- Commit transaction
COMMIT;

-- Scenario 2: Without an outer transaction
-- Insert data directly without a transaction
INSERT INTO `user`(`id`,`username`) VALUES(3,'non_tx_user');
```

### `PropagationMandatory` (Require Existing Transaction)

Joins the existing transaction if one is active; otherwise returns a `gcode.CodeInvalidOperation` error with message: `"transaction propagation MANDATORY requires an existing transaction"`.

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// Scenario 1: Join the outer transaction when one exists
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Insert data in the outer transaction
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// Use PropagationMandatory to require an active outer transaction
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationMandatory,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// Insert data within the outer transaction
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "mandatory_user",
			})
			return err
		})

		return err
	})

	if err != nil {
		fmt.Println("Scenario 1 execution failed:", err)
		return
	}

	// Query results
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}

	fmt.Println("Scenario 1 query results:", result)

	// Clear table
	_, err = db.Exec(ctx, `TRUNCATE TABLE user`)
	if err != nil {
		fmt.Println("Execution failed:", err)
		return
	}

	// Scenario 2: Return an error immediately when no outer transaction exists
	fmt.Println("Scenario 2: Using PropagationMandatory without an outer transaction")
	err = db.TransactionWithOptions(ctx, gdb.TxOptions{
		Propagation: gdb.PropagationMandatory,
	}, func(ctx context.Context, tx gdb.TX) error {
		// Not executed because no outer transaction exists
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "will_not_insert",
		})
		return err
	})

	// Output: transaction propagation MANDATORY requires an existing transaction
	fmt.Println("Scenario 2 error:", err)
}
```

The executed `SQL` statements and outcome are similar to:

```sql
-- Scenario 1: With an outer transaction
-- Start outer transaction
BEGIN;
-- Insert outer data
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');
-- Insert inner data (using outer transaction)
INSERT INTO `user`(`id`,`username`) VALUES(2,'mandatory_user');
-- Commit transaction
COMMIT;

-- Scenario 2: Without an outer transaction
-- Returns error: "transaction propagation MANDATORY requires an existing transaction"
```

### `PropagationNever` (Forbid Active Transaction)

Executes non-transactionally; if an existing transaction is active, returns a `gcode.CodeInvalidOperation` error with message: `"transaction propagation NEVER cannot run within an existing transaction"`.

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// Scenario 1: Return an error immediately when an outer transaction exists
	fmt.Println("Scenario 1: Using PropagationNever with an outer transaction")
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Insert data in the outer transaction
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "outer_user",
		})
		if err != nil {
			return err
		}

		// Use PropagationNever to forbid running within a transaction
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationNever,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// Not executed because an outer transaction exists
			_, err := tx2.Insert("user", g.Map{
				"id":       2,
				"username": "will_not_insert",
			})
			return err
		})

		// Output: transaction propagation NEVER cannot run within an existing transaction
		fmt.Println("Nested transaction error:", err)

		// Outer transaction ignores the error and commits
		return nil
	})
	if err != nil {
		fmt.Println("Scenario 1 execution failed:", err)
		return
	}

	// Query results
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}
	// Only record with id=1 exists
	fmt.Println("Scenario 1 query results:", result)

	// Clear table
	_, err = db.Exec(ctx, `TRUNCATE TABLE user`)
	if err != nil {
		fmt.Println("Execution failed:", err)
		return
	}

	// Scenario 2: Execute without a transaction when no outer transaction exists
	err = db.TransactionWithOptions(ctx, gdb.TxOptions{
		Propagation: gdb.PropagationNever,
	}, func(ctx context.Context, tx gdb.TX) error {
		// Insert data non-transactionally
		_, err = tx.Insert("user", g.Map{
			"id":       3,
			"username": "non_tx_user",
		})
		return err
	})
	if err != nil {
		fmt.Println("Scenario 2 execution failed:", err)
		return
	}

	// Query results
	result, err = db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}
	// Only record with id=3 exists
	fmt.Println("Scenario 2 query results:", result)
}
```

The executed `SQL` statements and outcome are similar to:

```sql
-- Scenario 1: With an outer transaction
-- Start outer transaction
BEGIN;
-- Insert outer data
INSERT INTO `user`(`id`,`username`) VALUES(1,'outer_user');
-- Returns error: "transaction propagation NEVER cannot run within an existing transaction"
-- Commit outer transaction
COMMIT;

-- Scenario 2: Without an outer transaction
-- Insert data directly without a transaction
INSERT INTO `user`(`id`,`username`) VALUES(3,'non_tx_user');
```

### `PropagationNotSupported` (Execute Without Transaction)

Executes non-transactionally; if a transaction currently exists, suspends it via `WithoutTX` so inner operations execute and commit outside the outer transaction.

```go
package main

import (
	_ "github.com/gogf/gf/contrib/drivers/mysql/v2"

	"context"
	"fmt"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	var (
		ctx = context.Background()
		db  = g.DB()
	)
	db.SetDebug(true)

	// Execute transaction
	err := db.Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
		// Insert data inside the transaction
		_, err := tx.Insert("user", g.Map{
			"id":       1,
			"username": "tx_user",
		})
		if err != nil {
			return err
		}

		// Use PropagationNotSupported to suspend the current transaction
		err = tx.TransactionWithOptions(ctx, gdb.TxOptions{
			Propagation: gdb.PropagationNotSupported,
		}, func(ctx context.Context, tx2 gdb.TX) error {
			// Write data non-transactionally (committed immediately)
			_, err = tx2.Insert("user", g.Map{
				"id":       2,
				"username": "non_tx_user",
			})
			return err
		})
		if err != nil {
			return err
		}

		// Simulate an error, causing the outer transaction to roll back
		return fmt.Errorf("outer transaction deliberately failed")
	})

	fmt.Println("Transaction execution result:", err)

	// Query results
	result, err := db.Model("user").All()
	if err != nil {
		fmt.Println("Query failed:", err)
		return
	}

	// Only id=2 remains because id=1 was rolled back with the outer transaction
	fmt.Println("Query results:", result)
}
```

The executed `SQL` statements are similar to:

```sql
-- Start transaction
BEGIN;
-- Insert transactional data
INSERT INTO `user`(`id`,`username`) VALUES(1,'tx_user');

-- Execute non-transactionally (commits immediately outside the transaction)
INSERT INTO `user`(`id`,`username`) VALUES(2,'non_tx_user');

-- Outer transaction rolls back
ROLLBACK;
```

## Conclusion

Transaction propagation in `GoFrame ORM` provides a flexible mechanism for managing complex transactional boundaries across service calls, improving both system reliability and maintainability.

In practice, choose the propagation mode that fits your business semantics:

1. **Default `PropagationNested`** (the default of `DefaultTxOptions()`, and also used whenever `TxOptions.Propagation` is empty): Automatically uses savepoints for partial rollback inside existing transactions—ideal when nested rollback isolation is desired.
2. **Explicit `PropagationRequired`**: Recommended when you do not need savepoint-level partial rollback and want to reuse the outer transaction directly without `SAVEPOINT` overhead.
3. **`PropagationRequiresNew`**: Use when independent commit/rollback isolation is required (such as audit logging or per-item batch tasks).
4. **`PropagationNotSupported`**: Use when an operation should run outside any active transaction.
5. **`PropagationSupports` / `PropagationMandatory` / `PropagationNever`**: Use to adapt flexibly to caller transaction state or strictly enforce transactional contracts.
