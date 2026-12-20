---
title: "Model Query - Partition"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-partition"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-partition.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2026-12-18"
updated: "2026-12-18"
description: "A complete guide to Model.Partition in GoFrame ORM, covering single- and multi-partition SELECT queries, SQL clause placement with As/Join/Count/Group/Clone, driver dialect behavior via FormatPartitionClause, and the critical SELECT-only safety restriction that blocks write operations."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Partition Query", "Model.Partition", "Partitioned Table", "Partition Pruning", "FormatPartitionClause", "MySQL Partition", "Chaining Query", "checkPartitionForWrite", "CodeNotSupported", "SQL Safety", "Database Query"]
---

# Model Query - Partition

## Introduction

When a single database table grows to tens or hundreds of millions of rows, databases commonly use **partitioned tables** (`RANGE`, `HASH`, `LIST`, etc.) to split data across multiple physical partitions. Explicitly targeting specific partitions in a query triggers partition pruning directly, skipping irrelevant partitions and significantly reducing I/O overhead.

The `gdb` module in `GoFrame` provides the `Model.Partition()` chaining method to restrict `SELECT` queries to one or more named partitions.

### Method Signature

```go
// Partition sets Partition name.
// Example:
// dao.User.Ctx(ctx).Partition("p1", "p2", "p3").All()
func (m *Model) Partition(partitions ...string) *Model
```

**Parameters:**

| Parameter | Type | Description |
| --- | --- | --- |
| `partitions` | `...string` | One or more bare partition names (such as `"p0"`, `"p2024"`). Pass bare identifiers without manually wrapping them in backticks (do **not** pass ``"`p0`"``); the driver handles identifier quoting and escaping automatically. Calling `Partition()` with no arguments clears the partition list. |

:::tip
`Partition()` is designed for chaining on `Model`. When reusing a base `Model` across multiple queries with different partitions, pair it with `Safe()` or `Clone()`.
:::

## Basic Usage Examples

### Sample Partitioned Table

Using a `MySQL` `RANGE`-partitioned table by year as an example:

```sql
CREATE TABLE `sales` (
    `id`         int(11) NOT NULL,
    `sales_date` date DEFAULT NULL,
    `amount`     decimal(10,2) DEFAULT NULL,
    `region`     varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
PARTITION BY RANGE (YEAR(`sales_date`)) (
    PARTITION p2022 VALUES LESS THAN (2023),
    PARTITION p2023 VALUES LESS THAN (2024),
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);
```

### Single-Partition and Multi-Partition Queries

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    // Query a single partition
    // SELECT * FROM `sales` PARTITION (`p2024`)
    res1, err := g.Model("sales").Ctx(ctx).Partition("p2024").All()
    if err != nil {
        panic(err)
    }
    fmt.Println("p2024 count:", len(res1))

    // Query multiple partitions combined with WHERE and ORDER BY
    // SELECT * FROM `sales` PARTITION (`p2023`,`p2024`) WHERE `region`='North' ORDER BY `id` ASC
    res2, err := g.Model("sales").Ctx(ctx).
        Partition("p2023", "p2024").
        Where("region", "North").
        OrderAsc("id").
        All()
    if err != nil {
        panic(err)
    }
    fmt.Println("p2023+p2024 count:", len(res2))
}
```

## SQL Clause Placement Rules in Complex Queries

When building a `SELECT` statement, `gdb` internally invokes `Model.getPartitionedTableExpression()` to insert the driver's partition clause immediately **after the first table name**—before any table alias (`AS`), `JOIN` clause, or comma-separated table list—keeping compound SQL statements syntactically valid.

The table below shows the generated SQL for common chaining combinations under the `MySQL` driver:

| Scenario | Chaining Example | Generated SQL (MySQL) |
| --- | --- | --- |
| Single partition | `g.Model("user").Partition("p0").All()` | ``SELECT * FROM `user` PARTITION (`p0`)`` |
| Multiple partitions | `g.Model("user").Partition("p0", "p1").All()` | ``SELECT * FROM `user` PARTITION (`p0`,`p1`)`` |
| With table alias `As` | `g.Model("user").Partition("p0").As("u").All()` | ``SELECT * FROM `user` PARTITION (`p0`) AS u`` |
| With `LeftJoin` / `Join` | `g.Model("user").Partition("p0").As("u").LeftJoin("user_detail", "d", "d.uid=u.id").All()` | ``SELECT * FROM `user` PARTITION (`p0`) AS u LEFT JOIN `user_detail` AS `d` ON (d.uid=u.id)`` |
| With comma-separated tables | `g.Model("user,user_detail").Partition("p0").All()` | ``SELECT * FROM `user` PARTITION (`p0`),`user_detail` `` |
| With `Count` | `g.Model("user").Partition("p0").Count()` | ``SELECT COUNT(1) FROM `user` PARTITION (`p0`)`` |
| With `Group` + `Count` | `g.Model("user").Partition("p0").Group("status").Count()` | ``SELECT COUNT(1) FROM (SELECT COUNT(1) FROM `user` PARTITION (`p0`) GROUP BY `status`) count_alias`` |

### Combining with Joins, `Clone`, and `Safe`

```go
// 1. Combining with As and LeftJoin (partition clause is placed right after the primary table name, before AS alias)
// SELECT u.*, d.profile FROM `user` PARTITION (`p0`,`p1`) AS u LEFT JOIN `user_detail` AS `d` ON (d.uid=u.id)
res, err := g.Model("user").Ctx(ctx).
    Partition("p0", "p1").
    As("u").
    LeftJoin("user_detail", "d", "d.uid=u.id").
    Fields("u.*, d.profile").
    All()

// 2. Clone / Safe deep-copy semantics: modifying Partition on a clone does not mutate the original model
baseModel := g.Model("user").Ctx(ctx).Safe().Partition("p0")
p1Model := baseModel.Clone().Partition("p1")

// SELECT * FROM `user` PARTITION (`p0`)
resP0, err := baseModel.All()
// SELECT * FROM `user` PARTITION (`p1`)
resP1, err := p1Model.All()
```

:::note
When executing `SELECT` hooks (`HookSelectInput`), `HookSelectInput.Table` preserves the logical table expression without the `PARTITION` clause (while `HookSelectInput.Sql` contains the full SQL including the clause). This ensures metadata lookups inside hooks (such as `TableFields`) continue to resolve the table name cleanly.
:::

## Driver Dialect Differences (`FormatPartitionClause`)

Because SQL dialects differ substantially in partition selection syntax, the `gdb.DB` interface defines a dialect hook method `FormatPartitionClause`:

```go
// FormatPartitionClause returns the SQL clause that restricts a statement to the
// table partitions named by Model.Partition(), like "PARTITION (p0,p1)" on MySQL,
// or an empty string if the dialect has no such clause.
FormatPartitionClause(partitions []string) string
```

Behavior across official drivers:

| Driver | `FormatPartitionClause` Behavior | Details |
| --- | --- | --- |
| `mysql`, `mariadb`, `tidb`, `oceanbase` (MySQL protocol family) | Returns ``PARTITION (`p0`,`p1`)`` | `mariadb`, `tidb`, and `oceanbase` embed `*mysql.Driver` and inherit this implementation. Each partition name is trimmed of leading/trailing whitespace and quoted with backticks, doubling any embedded backticks (`` ` `` -> `` `` ``) to prevent SQL injection or clause breakout. |
| Other drivers (`pgsql`, `gaussdb`, `dm`, `mssql`, `oracle`, `sqlite`, `sqlitecgo`, `clickhouse`, etc.) | Inherits `Core` default returning `""` | Partition names are safely ignored and no `PARTITION (...)` clause is emitted. For example, `PostgreSQL` would misparse `FROM t PARTITION (p0)` as a table alias `PARTITION` with a column alias `p0` and silently scan every partition; returning an empty string prevents that hazard. |

:::tip
In MySQL-family drivers, passing an empty partition name (e.g., `Partition("")` or `Partition("p0", "")`) emits an empty quoted identifier (``PARTITION (``)`` or ``PARTITION (`p0`,``)``) so the database server explicitly rejects the statement rather than silently dropping the empty name and scanning the entire table.
:::

## Critical Safety Constraint: `SELECT` Queries Only

:::danger Common Pitfall: `Model.Partition()` Is Refused on Write Operations
In `GoFrame`, `Model.Partition()` **only applies to `SELECT` queries**—it does **not** emit a `PARTITION (...)` clause on `INSERT`, `UPDATE`, or `DELETE` statements.

To prevent callers from assuming a write is confined to the named partitions and accidentally modifying or deleting rows across **every partition of the table**, any write operation executed on a `Model` carrying `Partition(...)` under a partition-capable driver (such as the MySQL family) is actively blocked by `checkPartitionForWrite` and fails immediately with error code `gcode.CodeNotSupported`.
:::

### Refused Write Operations

Under any driver whose `FormatPartitionClause` returns a non-empty clause, calling any of the following methods on a `Model` with `Partition(...)` set fails before any SQL is sent to the database:

| Category | Refused Methods | Operation Name in Error |
| --- | --- | --- |
| Insert | `Insert()` / `InsertAndGetId()` | `INSERT` |
| Insert Ignore | `InsertIgnore()` | `INSERT IGNORE` |
| Replace | `Replace()` | `REPLACE` |
| Save (Upsert) | `Save()` | `SAVE` |
| Update | `Update()` / `UpdateAndGetAffected()` / `Increment()` / `Decrement()` | `UPDATE` |
| Delete | `Delete()` | `DELETE` |

Example showing how the safety check behaves:

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/errors/gcode"
    "github.com/gogf/gf/v2/errors/gerror"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    // Incorrect usage: write operations with Partition() are refused on MySQL
    _, err := g.Model("sales").Ctx(ctx).Partition("p2024").Where("id", 1).Delete()
    if err != nil {
        fmt.Println("code:", gerror.Code(err) == gcode.CodeNotSupported) // true
        fmt.Println("err :", err)
        // Output: Model.Partition() names the partitions of a SELECT statement only,
        // DELETE is emitted without the clause and would affect every partition
    }
}
```

### Recommended Alternatives for Writes and Model Reuse

1. **Writing, updating, or deleting partitioned data**:
   - Filter explicitly on the partition key in `Where` (for example, `Where("sales_date >= ? AND sales_date < ?", "2024-01-01", "2025-01-01")`), letting the database optimizer prune partitions while guaranteeing exact row-level predicates.
   - If you truly need native `DELETE FROM table PARTITION (p2024) ...` or `UPDATE table PARTITION (p2024) ...` syntax, run it via native `g.DB().Exec(ctx, ...)`.
2. **Reusing a `Model` that had `Partition()` applied**:
   - Create a fresh `Model` instance, or clear the partition list by calling `Partition()` with no arguments before running a write:
     ```go
     // Clear partition names before performing a write
     _, err := model.Clone().Partition().Where("id", 1).Data(g.Map{"amount": 200}).Update()
     ```
3. **Behavior on drivers without partition-clause syntax**:
   - On drivers where `FormatPartitionClause` returns `""` (such as `PostgreSQL` or `SQLite`), `Partition()` has no effect on either reads or writes, so `checkPartitionForWrite` does not refuse writes there.

## Related Documentation

- [Model Query - Methods](https://goframe.org/en/docs/core/gdb-chaining-query-all-one-array-value-count)
- [Model Query - Join](https://goframe.org/en/docs/core/gdb-chaining-query-join)
- [ORM - Drivers & Features](https://goframe.org/en/docs/core/gdb-drivers)
