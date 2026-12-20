---
title: "ORM Model - Lock"
url: "https://goframe.org/en/docs/core/gdb-chaining-locks"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-locks.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive guide to implementing pessimistic and optimistic locking with GoFrame ORM chaining operations. Covers dialect-adaptive LockShared, exclusive LockUpdate, high-concurrency LockUpdateSkipLocked, the generic Lock method with all 22 predefined lock clause constants, and optimistic version-based locking."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "ORM Chaining Operations", "Pessimistic Lock", "Optimistic Lock", "Lock", "LockUpdate", "LockUpdateSkipLocked", "LockShared", "FOR UPDATE", "SKIP LOCKED", "NOWAIT", "FOR SHARE", "LOCK IN SHARE MODE", "Database Locking", "Transaction Concurrency"]
---

# ORM Model - Lock

A `Pessimistic Lock` assumes that concurrent transactions are likely to modify the data being accessed, so it acquires a lock when reading and blocks conflicting transactions until the lock is released. Relational databases support various pessimistic locking mechanisms, including row locks, table locks, shared (read) locks, and exclusive (write) locks.

An `Optimistic Lock` assumes that concurrent modifications are rare, so it does not lock on read. Instead, it verifies during update (typically via a `version` column) whether another transaction modified the row in the meantime. Optimistic locking is ideal for read-heavy workloads to maximize throughput.

## Pessimistic Locks

`gdb` provides 4 chaining methods for adding pessimistic lock clauses to `SQL` queries:

```go
func (m *Model) Lock(lockClause string) *Model
func (m *Model) LockUpdate() *Model
func (m *Model) LockUpdateSkipLocked() *Model
func (m *Model) LockShared() *Model
```

### `LockShared` (Shared Lock)

`LockShared` places a shared lock on selected rows, preventing other transactions from modifying or deleting them until the current transaction finishes:

```go
g.Model("users").Ctx(ctx).Where("votes > ?", 100).LockShared().All()
```

`LockShared` automatically adapts to the database dialect via `DB.GetLockSharedClause()`:

- **`MySQL` / `MariaDB` / `TiDB` (default)**: emits `LOCK IN SHARE MODE`
  ```sql
  SELECT * FROM `users` WHERE `votes` > 100 LOCK IN SHARE MODE
  ```
- **`PostgreSQL` / `GaussDB`**: emits `FOR SHARE`
  ```sql
  SELECT * FROM "users" WHERE "votes" > 100 FOR SHARE
  ```

:::tip
If you are using `MySQL 8.0+` and prefer the newer `FOR SHARE` syntax explicitly, you can call `Lock(gdb.LockForShare)`.
:::

### `LockUpdate` (Exclusive Lock)

`LockUpdate` emits a `FOR UPDATE` exclusive lock (equivalent to `Lock(gdb.LockForUpdate)`), preventing selected rows from being modified, deleted, or locking-read by other transactions:

```go
g.Model("users").Ctx(ctx).Where("votes > ?", 100).LockUpdate().All()
```

Generated `SQL`:

```sql
SELECT * FROM `users` WHERE `votes` > 100 FOR UPDATE
```

### `LockUpdateSkipLocked` (Skip Locked Rows)

:::tip
Minimum version: `v2.10.0`
:::

`LockUpdateSkipLocked` emits `FOR UPDATE SKIP LOCKED` (equivalent to `Lock(gdb.LockForUpdateSkipLocked)`), skipping rows that are already locked by other transactions instead of blocking. This dramatically improves concurrency in high-contention workloads.

**Basic Usage:**

```go
g.Model("tasks").Ctx(ctx).Where("status", "pending").Limit(10).LockUpdateSkipLocked().All()
```

Generated `SQL`:

```sql
SELECT * FROM `tasks` WHERE `status` = 'pending' LIMIT 10 FOR UPDATE SKIP LOCKED
```

**Use Cases:**

`SKIP LOCKED` is particularly well suited for task queues and work-item distribution. When multiple workers claim pending jobs concurrently:

- With `LockUpdate()`: workers serialize and wait for locks to be released, limiting throughput.
- With `LockUpdateSkipLocked()`: each worker skips rows already claimed by other workers and immediately locks the next available tasks in parallel.

**Example: Task Queue Worker**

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

    // Start a transaction
    err := g.DB().Transaction(ctx, func(ctx context.Context, tx gdb.TX) error {
        // Fetch unlocked pending tasks
        records, err := tx.Model("tasks").
            Where("status", "pending").
            Limit(10).
            LockUpdateSkipLocked(). // Skip tasks already locked by other transactions
            All()
        if err != nil {
            return err
        }

        // Process tasks
        for _, record := range records {
            // Mark task as processing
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

**Database Support:**

`FOR UPDATE SKIP LOCKED` is supported by:

- `PostgreSQL 9.5+`
- `Oracle`
- `MySQL 8.0+`
- `MariaDB 10.6+`

:::warning
Verify that your database version supports `SKIP LOCKED` before using `LockUpdateSkipLocked()`; otherwise the database will return a `SQL` execution error.
:::

### `Lock` Custom Lock Clause & Predefined Constants

When you need database-specific locking clauses (such as `NOWAIT`, `WAIT n`, `PostgreSQL`'s `FOR NO KEY UPDATE`/`FOR KEY SHARE`, or `SQL Server`'s `WITH (UPDLOCK)`), use the generic `Model.Lock(lockClause string) *Model` method with either one of `gdb`'s predefined constants or a custom SQL lock clause string.

**Examples:**

```go
// Using predefined constants (recommended for type safety and IDE autocomplete)
g.Model("users").Ctx(ctx).Lock(gdb.LockForUpdateNowait).Where("id", 1).One()
g.Model("users").Ctx(ctx).Lock(gdb.LockForShareSkipLocked).Where("status", "active").All()
g.Model("users").Ctx(ctx).Lock(gdb.LockForNoKeyUpdate).Where("id", 1).One()   // PostgreSQL
g.Model("users").Ctx(ctx).Lock(gdb.LockForUpdateWait10).Where("id", 1).One() // Oracle
g.Model("users").Ctx(ctx).Lock(gdb.LockWithUpdLock).Where("id", 1).One()     // SQL Server

// Passing custom lock clauses
g.Model("users").Ctx(ctx).Lock("FOR UPDATE OF name, email").Where("id", 1).One() // Oracle column-specific lock
g.Model("users").Ctx(ctx).Lock("FOR UPDATE WAIT 15").Where("id", 1).One()        // Oracle custom wait timeout
```

**All 22 Predefined Lock Clause Constants in `gdb`:**

| Category | Constant | SQL Clause | Database Support / Notes |
| --- | --- | --- | --- |
| Common | `gdb.LockForUpdate` | `FOR UPDATE` | Exclusive lock supported by most relational databases |
| Common | `gdb.LockForUpdateSkipLocked` | `FOR UPDATE SKIP LOCKED` | `MySQL 8.0+`, `PostgreSQL 9.5+`, `Oracle`, `MariaDB 10.6+` |
| `MySQL` | `gdb.LockInShareMode` | `LOCK IN SHARE MODE` | `MySQL` legacy shared lock syntax |
| `MySQL` / `PostgreSQL` | `gdb.LockForShare` | `FOR SHARE` | Shared lock on `MySQL 8.0+`, `PostgreSQL`, `GaussDB` |
| `MySQL` / `Oracle` | `gdb.LockForUpdateNowait` | `FOR UPDATE NOWAIT` | Exclusive lock failing immediately if row is locked (`MySQL 8.0+`, `PostgreSQL`, `Oracle`) |
| `PostgreSQL` | `gdb.LockForNoKeyUpdate` | `FOR NO KEY UPDATE` | Weaker exclusive lock that does not block `FOR KEY SHARE` |
| `PostgreSQL` | `gdb.LockForKeyShare` | `FOR KEY SHARE` | Weakest shared lock, locking only key values |
| `PostgreSQL` | `gdb.LockForShareNowait` | `FOR SHARE NOWAIT` | Shared lock with `NOWAIT` |
| `PostgreSQL` | `gdb.LockForShareSkipLocked` | `FOR SHARE SKIP LOCKED` | Shared lock with `SKIP LOCKED` |
| `PostgreSQL` | `gdb.LockForNoKeyUpdateNowait` | `FOR NO KEY UPDATE NOWAIT` | `FOR NO KEY UPDATE` with `NOWAIT` |
| `PostgreSQL` | `gdb.LockForNoKeyUpdateSkipLocked` | `FOR NO KEY UPDATE SKIP LOCKED` | `FOR NO KEY UPDATE` with `SKIP LOCKED` |
| `PostgreSQL` | `gdb.LockForKeyShareNowait` | `FOR KEY SHARE NOWAIT` | `FOR KEY SHARE` with `NOWAIT` |
| `PostgreSQL` | `gdb.LockForKeyShareSkipLocked` | `FOR KEY SHARE SKIP LOCKED` | `FOR KEY SHARE` with `SKIP LOCKED` |
| `Oracle` | `gdb.LockForUpdateWait5` | `FOR UPDATE WAIT 5` | Exclusive lock waiting up to `5` seconds |
| `Oracle` | `gdb.LockForUpdateWait10` | `FOR UPDATE WAIT 10` | Exclusive lock waiting up to `10` seconds |
| `Oracle` | `gdb.LockForUpdateWait30` | `FOR UPDATE WAIT 30` | Exclusive lock waiting up to `30` seconds |
| `SQL Server` | `gdb.LockWithUpdLock` | `WITH (UPDLOCK)` | Update lock table hint |
| `SQL Server` | `gdb.LockWithHoldLock` | `WITH (HOLDLOCK)` | Holds shared lock until transaction ends |
| `SQL Server` | `gdb.LockWithXLock` | `WITH (XLOCK)` | Exclusive lock hint |
| `SQL Server` | `gdb.LockWithTabLock` | `WITH (TABLOCK)` | Table lock hint |
| `SQL Server` | `gdb.LockWithNoLock` | `WITH (NOLOCK)` | No-lock hint (allows dirty reads) |
| `SQL Server` | `gdb.LockWithUpdLockHoldLock` | `WITH (UPDLOCK, HOLDLOCK)` | Combined update and hold lock hint |

:::note
`SQLite` only supports database-level locking and does not support row-level lock clauses.
:::

### Lock Mechanism Comparison

Both `FOR UPDATE` and shared locks (`LOCK IN SHARE MODE` / `FOR SHARE`) prevent selected rows from being modified by concurrent transactions. The key difference is that a shared lock allows other transactions to acquire shared locks and read the same rows, whereas `FOR UPDATE` blocks other locking reads on those rows (ordinary non-locking snapshot reads can still read them).

Consider a counter update where a transaction reads a value and then increments it in a subsequent `UPDATE`: with a shared lock, two concurrent transactions can read the same initial value (and may even deadlock when upgrading to write locks), resulting in a lost update; with `FOR UPDATE`, the second transaction's locking read waits until the first transaction commits, ensuring the counter accurately increments by `+2`.

## Optimistic Locks

Optimistic locking is typically implemented with a numeric `version` column on the table:

1. Read the record together with its current `version`.
2. When updating, increment `version` by `1` while matching the original `version` in the `WHERE` clause.
3. Check the affected row count (e.g., via `UpdateAndGetAffected`): `1` indicates the update succeeded, while `0` indicates another transaction concurrently modified the row so your application can retry or report a conflict.

```go
// Read the record and its current version
record, err := g.Model("account").Ctx(ctx).Where("id", accountId).One()
if err != nil {
    return err
}
oldVersion := record["version"].Int()

// Update only if the version still matches, and increment it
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
    // Version mismatch due to concurrent update; retry or return an error as needed
}
```

## Summary

Neither locking strategy is universally superior; choose based on contention characteristics:

- **Optimistic locking** fits read-heavy workloads with rare write conflicts, avoiding lock overhead and waiting to maximize overall throughput.
- **Pessimistic locking** fits write-heavy or high-contention scenarios requiring strict serialization (such as inventory deduction, balance updates, or task queue claiming), avoiding repeated optimistic retry loops.
