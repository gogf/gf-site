---
title: "ORM查询-子查询特性"
url: "https://goframe.org/docs/core/gdb-chaining-query-sub-query"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-sub-query.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架ORM组件支持的多种子查询特性，包括Where标量与IN子查询、WhereExists与WhereNotExists存在性子查询、Having聚合过滤子查询、From派生表子查询以及LeftJoin/RightJoin/InnerJoin关联子查询的用法与示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "子查询", "Where子查询", "WhereExists", "WhereNotExists", "EXISTS子查询", "Having子查询", "From子查询", "Join子查询", "LeftJoin", "gdb.Raw", "嵌套查询", "数据库查询"]
---

# ORM查询-子查询特性

`ORM` 组件支持多种常见的 `SQL` 子查询语法，包括 `Where` 子查询、`WhereExists` / `WhereNotExists` 子查询、`Having` 子查询、`From` 子查询以及 `Join` 子查询。

## `Where` 子查询

可以在 `Where` 条件中直接传入 `*gdb.Model` 作为子查询（支持标量比较与 `IN` 列表匹配），示例：

```go
// 标量子查询
// SELECT * FROM `orders` WHERE amount > (SELECT AVG(amount) FROM `orders`)
g.Model("orders").Where("amount > ?", g.Model("orders").Fields("AVG(amount)")).Scan(&orders)

// IN 子查询
// SELECT * FROM `user` WHERE id IN (SELECT `user_id` FROM `orders` WHERE `status`=1)
subQuery := g.Model("orders").Fields("user_id").Where("status", 1)
g.Model("user").Where("id IN (?)", subQuery).Scan(&users)
```

## `WhereExists` / `WhereNotExists` 子查询

`ORM` 提供了专用的 `WhereExists` 与 `WhereNotExists` 方法（同时也支持在 `WhereBuilder` 中使用），用于构建 `EXISTS (subQuery)` 与 `NOT EXISTS (subQuery)` 关联子查询：

```go
func (m *Model) WhereExists(subQuery *Model) *Model
func (m *Model) WhereNotExists(subQuery *Model) *Model
```

使用示例：

```go
// EXISTS 子查询：查询存在已支付订单的用户
// SELECT * FROM `user` AS `u` WHERE EXISTS (SELECT 1 FROM `orders` WHERE (user_id = u.id) AND (`status`=1))
subQuery := g.Model("orders").
    Fields("1").
    Where("user_id = ?", gdb.Raw("u.id")).
    Where("status", 1)
g.Model("user").As("u").WhereExists(subQuery).Scan(&users)

// NOT EXISTS 子查询：查询没有任何订单的用户
// SELECT * FROM `user` AS `u` WHERE NOT EXISTS (SELECT 1 FROM `orders` WHERE user_id = u.id)
subQuery2 := g.Model("orders").
    Fields("1").
    Where("user_id = ?", gdb.Raw("u.id"))
g.Model("user").As("u").WhereNotExists(subQuery2).Scan(&users)
```

:::tip
在子查询的 `?` 占位符中引用外部查询字段时，请使用 `gdb.Raw("u.id")` 将字段名原样嵌入 `SQL`，避免被当作字符串绑定参数。更多组合条件用法可参考 [ORM查询-Where条件](https://goframe.org/docs/core/gdb-chaining-query-where)。
:::

## `Having` 子查询

可以在 `Having` 条件中传入 `*gdb.Model` 子查询，示例：

```go
subQuery := g.Model("users").Fields("AVG(age)").WhereLike("name", "name%")
g.Model("users").Fields("AVG(age) as avgage").Group("name").Having("AVG(age) > ?", subQuery).Scan(&results)
// SELECT AVG(age) as avgage FROM `users` GROUP BY `name` HAVING AVG(age) > (SELECT AVG(age) FROM `users` WHERE `name` LIKE 'name%')
```

## `From` 子查询

可以在使用 `Model` 方法构建派生表数据源时传入一个或多个 `*gdb.Model` 子查询，示例：

```go
// 单派生表子查询
// SELECT * FROM (SELECT `name`,`age` FROM `users`) as u WHERE `age`=18
g.Model("? as u", g.Model("users").Fields("name", "age")).Where("age", 18).Scan(&users)

// 多派生表子查询联合查询
// SELECT * FROM (SELECT `name` FROM `users`) as u, (SELECT `name` FROM `pets`) as p
subQuery1 := g.Model("users").Fields("name")
subQuery2 := g.Model("pets").Fields("name")
g.Model("? as u, ? as p", subQuery1, subQuery2).Scan(&users)
```

## `Join` 子查询

`LeftJoin`、`RightJoin`、`InnerJoin` 方法的第一个参数除了支持表名外，也支持直接传入 `SELECT ...` 子查询语句。当第一个参数以 `SELECT ` 开头（不区分大小写，可带或不带外层括号）时，`gdb` 会自动识别为子查询并为其补齐括号及别名：

```go
func (m *Model) LeftJoin(tableOrSubQueryAndJoinConditions ...string) *Model
func (m *Model) RightJoin(tableOrSubQueryAndJoinConditions ...string) *Model
func (m *Model) InnerJoin(tableOrSubQueryAndJoinConditions ...string) *Model
```

使用示例：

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

更多关联查询用法与性能建议请参考 [ORM查询-Join查询](https://goframe.org/docs/core/gdb-chaining-query-join)。

## 相关阅读

- [ORM查询-Where条件](https://goframe.org/docs/core/gdb-chaining-query-where)
- [ORM查询-Join查询](https://goframe.org/docs/core/gdb-chaining-query-join)
- [ORM查询-分组排序过滤](https://goframe.org/docs/core/gdb-chaining-query-group-order-having)
