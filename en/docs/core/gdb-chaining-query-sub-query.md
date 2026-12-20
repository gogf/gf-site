---
title: "Model Query - Subquery"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-sub-query"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-sub-query.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to subquery features supported by GoFrame ORM, covering scalar and IN subqueries in Where, WhereExists and WhereNotExists existence subqueries, Having aggregate subqueries, From derived-table subqueries, and LeftJoin/RightJoin/InnerJoin subqueries."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Subquery", "Where Subquery", "WhereExists", "WhereNotExists", "EXISTS Subquery", "Having Subquery", "From Subquery", "Join Subquery", "LeftJoin", "gdb.Raw", "Nested Query", "Database Query"]
---

# Model Query - Subquery

The `ORM` component supports multiple `SQL` subquery patterns: `Where` subqueries, `WhereExists` / `WhereNotExists` subqueries, `Having` subqueries, `From` subqueries, and `Join` subqueries.

## `Where` Subquery

You can pass a `*gdb.Model` directly into `Where` as a subquery (for scalar comparisons or `IN` matching):

```go
// Scalar subquery
// SELECT * FROM `orders` WHERE amount > (SELECT AVG(amount) FROM `orders`)
g.Model("orders").Where("amount > ?", g.Model("orders").Fields("AVG(amount)")).Scan(&orders)

// IN subquery
// SELECT * FROM `user` WHERE id IN (SELECT `user_id` FROM `orders` WHERE `status`=1)
subQuery := g.Model("orders").Fields("user_id").Where("status", 1)
g.Model("user").Where("id IN (?)", subQuery).Scan(&users)
```

## `WhereExists` / `WhereNotExists` Subquery

The `ORM` provides dedicated `WhereExists` and `WhereNotExists` methods (also available on `WhereBuilder`) to build `EXISTS (subQuery)` and `NOT EXISTS (subQuery)` correlated subqueries:

```go
func (m *Model) WhereExists(subQuery *Model) *Model
func (m *Model) WhereNotExists(subQuery *Model) *Model
```

Examples:

```go
// EXISTS subquery: find users who have paid orders
// SELECT * FROM `user` AS `u` WHERE EXISTS (SELECT 1 FROM `orders` WHERE (user_id = u.id) AND (`status`=1))
subQuery := g.Model("orders").
    Fields("1").
    Where("user_id = ?", gdb.Raw("u.id")).
    Where("status", 1)
g.Model("user").As("u").WhereExists(subQuery).Scan(&users)

// NOT EXISTS subquery: find users with no orders
// SELECT * FROM `user` AS `u` WHERE NOT EXISTS (SELECT 1 FROM `orders` WHERE user_id = u.id)
subQuery2 := g.Model("orders").
    Fields("1").
    Where("user_id = ?", gdb.Raw("u.id"))
g.Model("user").As("u").WhereNotExists(subQuery2).Scan(&users)
```

:::tip
When referencing an outer query column inside a `?` placeholder of a subquery, wrap it with `gdb.Raw("u.id")` so it is emitted verbatim into the `SQL` rather than bound as a string parameter. See [Model Query - Where](https://goframe.org/en/docs/core/gdb-chaining-query-where) for more condition patterns.
:::

## `Having` Subquery

You can pass a `*gdb.Model` subquery into the `Having` clause:

```go
subQuery := g.Model("users").Fields("AVG(age)").WhereLike("name", "name%")
g.Model("users").Fields("AVG(age) as avgage").Group("name").Having("AVG(age) > ?", subQuery).Scan(&results)
// SELECT AVG(age) as avgage FROM `users` GROUP BY `name` HAVING AVG(age) > (SELECT AVG(age) FROM `users` WHERE `name` LIKE 'name%')
```

## `From` Subquery

You can pass one or more `*gdb.Model` subqueries to `Model` as derived tables in the `FROM` clause:

```go
// Single derived-table subquery
// SELECT * FROM (SELECT `name`,`age` FROM `users`) as u WHERE `age`=18
g.Model("? as u", g.Model("users").Fields("name", "age")).Where("age", 18).Scan(&users)

// Multiple derived-table subqueries
// SELECT * FROM (SELECT `name` FROM `users`) as u, (SELECT `name` FROM `pets`) as p
subQuery1 := g.Model("users").Fields("name")
subQuery2 := g.Model("pets").Fields("name")
g.Model("? as u, ? as p", subQuery1, subQuery2).Scan(&users)
```

## `Join` Subquery

In addition to table names, the first argument of `LeftJoin`, `RightJoin`, and `InnerJoin` accepts a `SELECT ...` subquery string. When the first argument starts with `SELECT ` (case-insensitive, with or without surrounding parentheses), `gdb` automatically recognizes it as a subquery, wraps it in parentheses if needed, and applies the alias and `ON` clause:

```go
func (m *Model) LeftJoin(tableOrSubQueryAndJoinConditions ...string) *Model
func (m *Model) RightJoin(tableOrSubQueryAndJoinConditions ...string) *Model
func (m *Model) InnerJoin(tableOrSubQueryAndJoinConditions ...string) *Model
```

Example:

```go
// SELECT `u`.*,`o`.`total_amount` FROM `user` AS `u`
// LEFT JOIN (SELECT user_id, SUM(amount) AS total_amount FROM orders GROUP BY user_id) AS `o` ON (o.user_id = u.id)
g.Model("user", "u").
    LeftJoin(
        "SELECT user_id, SUM(amount) AS total_amount FROM orders GROUP BY user_id",
        "o",
        "o.user_id = u.id",
    ).
    Fields("u.*, o.total_amount").
    All()
```

For more join examples and performance guidance, see [Model Query - Join](https://goframe.org/en/docs/core/gdb-chaining-query-join).

## Related Reading

- [Model Query - Where](https://goframe.org/en/docs/core/gdb-chaining-query-where)
- [Model Query - Join](https://goframe.org/en/docs/core/gdb-chaining-query-join)
- [Model Query - Group/Order](https://goframe.org/en/docs/core/gdb-chaining-query-group-order-having)
