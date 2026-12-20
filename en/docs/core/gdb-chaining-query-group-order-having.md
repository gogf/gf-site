---
title: "Model Query - Group/Order"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-group-order-having"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-group-order-having.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to grouping, sorting, and result filtering in GoFrame ORM, covering variadic Group clauses, flexible Order syntax including multi-argument and gdb.Raw expressions, OrderAsc/OrderDesc shortcuts, cross-dialect OrderRandom adaptation, and standard SQL clause ordering with Having."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Group", "Order", "OrderAsc", "OrderDesc", "OrderRandom", "OrderRandomFunction", "Having", "gdb.Raw", "Group Query", "Sorting", "Random Order", "Condition Filter", "Multi-Database Dialect"]
---

# Model Query - Group/Order

## Methods Overview

| Method Signature | Description |
| --- | --- |
| `Group(groupBy ...string) *Model` | Sets `GROUP BY` columns; supports multiple arguments or chained calls. |
| `Order(orderBy ...any) *Model` | Sets `ORDER BY` clauses; supports strings, multi-argument syntax, and `gdb.Raw` expressions. |
| `OrderAsc(column string) *Model` | Sorts by the specified column in ascending order (`ASC`). |
| `OrderDesc(column string) *Model` | Sorts by the specified column in descending order (`DESC`). |
| `OrderRandom() *Model` | Sorts randomly using the driver's `OrderRandomFunction()` for dialect adaptation. |
| `Having(having any, args ...any) *Model` | Sets `HAVING` filter conditions with placeholder binding and subquery support. |

## `Group` Grouping Queries

The `Group` method specifies `GROUP BY` columns and supports single columns, comma-separated columns, variadic arguments, and chained calls:

```go
// SELECT COUNT(*) total,age FROM `user` GROUP BY `age`
g.Model("user").Fields("COUNT(*) total,age").Group("age").All()

// Multi-column grouping (variadic arguments or chained Group calls)
// SELECT `class`,`course`,AVG(`score`) AS `avg_score` FROM `student` GROUP BY `class`,`course`
g.Model("student").Fields("class,course,AVG(score) AS avg_score").Group("class", "course").All()
g.Model("student").Fields("class,course,AVG(score) AS avg_score").Group("class").Group("course").All()
```

## `Order` Sorting Queries

### Flexible `Order` Syntax

`Order` supports several calling forms: a single string, separate column and direction arguments, multiple clauses, chained calls, and `gdb.Raw` for unquoted custom `SQL` expressions:

```go
// 1. Single string with multiple sort columns
// SELECT * FROM `student` ORDER BY `class` asc,`course` asc,`score` desc
g.Model("student").Order("class asc,course asc,score desc").All()

// 2. Multi-argument form: column and direction passed separately (recognizes ASC / DESC case-insensitively)
// SELECT * FROM `student` ORDER BY `id` desc
g.Model("student").Order("id", "desc").All()

// 3. Multiple sort fragments or chained calls
// SELECT * FROM `student` ORDER BY `class` asc,`score` desc
g.Model("student").Order("class asc", "score desc").All()
g.Model("student").Order("class asc").Order("score desc").All()

// 4. Custom sorting expression via gdb.Raw (inserted verbatim into ORDER BY without identifier quoting)
// SELECT * FROM `user` ORDER BY field(id, 3,1,2)
g.Model("user").Order(gdb.Raw("field(id, 3,1,2)")).All()
```

### Shortcut Sorting Methods

The `ORM` also provides shortcut sorting methods:

```go
// Sort in ascending order by the specified column
func (m *Model) OrderAsc(column string) *Model
// Sort in descending order by the specified column
func (m *Model) OrderDesc(column string) *Model
// Random sorting
func (m *Model) OrderRandom() *Model
```

Examples:

```go
// SELECT `id`,`title` FROM `article` ORDER BY `created_at` ASC
g.Model("article").Fields("id,title").OrderAsc("created_at").All()

// SELECT `id`,`title` FROM `article` ORDER BY `views` DESC
g.Model("article").Fields("id,title").OrderDesc("views").All()

// MySQL:      SELECT `id`,`title` FROM `article` ORDER BY RAND()
// PostgreSQL: SELECT "id","title" FROM "article" ORDER BY RANDOM()
// Oracle:     SELECT "id","title" FROM "article" ORDER BY DBMS_RANDOM.VALUE()
g.Model("article").Fields("id,title").OrderRandom().All()
```

:::tip Multi-Database Dialect Adaptation for `OrderRandom()`
`OrderRandom()` invokes `DB.OrderRandomFunction()` on the active database driver to emit the dialect-appropriate random ordering function:

| Database Driver | Generated Random Function |
| --- | --- |
| `MySQL` / `MariaDB` / `TiDB` / `OceanBase` / `DM` / `ClickHouse` (default) | `RAND()` |
| `PostgreSQL` / `GaussDB` / `SQLite` / `SQLiteCGO` | `RANDOM()` |
| `Oracle` | `DBMS_RANDOM.VALUE()` |

If you need per-row random sorting with `NEWID()` on `SQL Server (MSSQL)` or another database-specific random expression, use `Order(gdb.Raw("NEWID()"))`.
:::

## `Having` Condition Filtering

The `Having` method filters grouped aggregate results and supports direct expressions, `?` parameter placeholders, and subqueries (see [Model Query - Subquery](https://goframe.org/en/docs/core/gdb-chaining-query-sub-query)).

Regardless of the order in which `Group`, `Having`, and `Order` are chained, the `ORM` always builds clauses in standard `SQL` order (`WHERE` -> `GROUP BY` -> `HAVING` -> `ORDER BY` -> `LIMIT`):

```go
// SELECT COUNT(*) total,age FROM `user` GROUP BY `age` HAVING total>100
g.Model("user").Fields("COUNT(*) total,age").Group("age").Having("total>100").All()

// Supports placeholder binding; even when Order is chained before Having, SQL is emitted as GROUP BY ... HAVING ... ORDER BY ...
// SELECT `class`,AVG(`score`) AS `avg_score` FROM `student` GROUP BY `class` HAVING avg_score>60 ORDER BY `class`
g.Model("student").
    Fields("class,AVG(score) AS avg_score").
    Group("class").
    Order("class").
    Having("avg_score>?", 60).
    All()
```
