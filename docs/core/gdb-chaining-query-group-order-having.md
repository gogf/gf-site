---
title: "ORM查询-分组排序过滤"
url: "https://goframe.org/docs/core/gdb-chaining-query-group-order-having"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-group-order-having.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解GoFrame框架ORM中的分组、排序与结果过滤查询用法，涵盖Group多字段分组、Order单参数与多参数排序、gdb.Raw自定义排序表达式、OrderAsc与OrderDesc快捷排序、OrderRandom多数据库方言随机排序适配，以及Having聚合条件过滤的标准SQL拼装顺序。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "Group", "Order", "OrderAsc", "OrderDesc", "OrderRandom", "OrderRandomFunction", "Having", "gdb.Raw", "分组查询", "排序查询", "随机排序", "条件过滤", "多数据库方言"]
---

# ORM查询-分组排序过滤

## 方法概览

| 方法签名 | 作用说明 |
| --- | --- |
| `Group(groupBy ...string) *Model` | 设置 `GROUP BY` 分组字段，支持传入多个字段或多次链式调用。 |
| `Order(orderBy ...any) *Model` | 设置 `ORDER BY` 排序规则，支持字符串、多参数写法以及 `gdb.Raw` 自定义排序表达式。 |
| `OrderAsc(column string) *Model` | 按指定字段升序（`ASC`）排序。 |
| `OrderDesc(column string) *Model` | 按指定字段降序（`DESC`）排序。 |
| `OrderRandom() *Model` | 随机排序，底层调用驱动的 `OrderRandomFunction()` 自动适配不同数据库方言。 |
| `Having(having any, args ...any) *Model` | 设置 `HAVING` 分组过滤条件，支持占位符参数及子查询。 |

## `Group` 分组查询

`Group` 方法用于指定 `GROUP BY` 分组字段，支持单字段、逗号分隔字段、多参数以及多次链式调用：

```go
// SELECT COUNT(*) total,age FROM `user` GROUP BY `age`
g.Model("user").Fields("COUNT(*) total,age").Group("age").All()

// 多字段分组（支持变长参数或多次调用 Group）
// SELECT `class`,`course`,AVG(`score`) AS `avg_score` FROM `student` GROUP BY `class`,`course`
g.Model("student").Fields("class,course,AVG(score) AS avg_score").Group("class", "course").All()
g.Model("student").Fields("class,course,AVG(score) AS avg_score").Group("class").Group("course").All()
```

## `Order` 排序查询

### 灵活的 `Order` 写法

`Order` 方法支持多种调用方式，包括单字符串、字段与排序方向拆分的双参数、多排序规则组合、多次链式调用，以及使用 `gdb.Raw` 传入自定义原始 `SQL` 排序表达式：

```go
// 1. 单字符串指定多个排序字段
// SELECT * FROM `student` ORDER BY `class` asc,`course` asc,`score` desc
g.Model("student").Order("class asc,course asc,score desc").All()

// 2. 多参数写法：将字段名与排序方向分开传入（自动识别 ASC / DESC，不区分大小写）
// SELECT * FROM `student` ORDER BY `id` desc
g.Model("student").Order("id", "desc").All()

// 3. 传入多个排序片段或多次链式调用
// SELECT * FROM `student` ORDER BY `class` asc,`score` desc
g.Model("student").Order("class asc", "score desc").All()
g.Model("student").Order("class asc").Order("score desc").All()

// 4. 使用 gdb.Raw 自定义排序表达式（原样拼入 ORDER BY，不做字段转义）
// SELECT * FROM `user` ORDER BY field(id, 3,1,2)
g.Model("user").Order(gdb.Raw("field(id, 3,1,2)")).All()
```

### 常用快捷排序方法

`ORM` 同时提供了以下常用快捷排序方法：

```go
// 按照指定字段递增排序
func (m *Model) OrderAsc(column string) *Model
// 按照指定字段递减排序
func (m *Model) OrderDesc(column string) *Model
// 随机排序
func (m *Model) OrderRandom() *Model
```

使用示例：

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

:::tip `OrderRandom()` 多数据库方言自动适配
`OrderRandom()` 内部通过调用数据库驱动实现的 `DB.OrderRandomFunction()` 自动生成对应方言的随机排序函数：

| 数据库驱动 | 生成的随机排序函数 |
| --- | --- |
| `MySQL` / `MariaDB` / `TiDB` / `OceanBase` / `DM` / `ClickHouse`（默认） | `RAND()` |
| `PostgreSQL` / `GaussDB` / `SQLite` / `SQLiteCGO` | `RANDOM()` |
| `Oracle` | `DBMS_RANDOM.VALUE()` |

若在 `SQL Server (MSSQL)` 中需要按行随机排序（`NEWID()`）或使用其他数据库专有随机函数，可以通过 `Order(gdb.Raw("NEWID()"))` 指定原始排序表达式。
:::

## `Having` 条件过滤

`Having` 方法用于对分组聚合结果执行条件过滤，支持直接表达式、`?` 占位符绑定以及子查询（详见 [ORM查询-子查询特性](https://goframe.org/docs/core/gdb-chaining-query-sub-query)）。

无论链式调用中 `Group`、`Having`、`Order` 的书写先后顺序如何，`ORM` 底层均会严格按照标准 `SQL` 子句顺序（`WHERE` -> `GROUP BY` -> `HAVING` -> `ORDER BY` -> `LIMIT`）拼装语句：

```go
// SELECT COUNT(*) total,age FROM `user` GROUP BY `age` HAVING total>100
g.Model("user").Fields("COUNT(*) total,age").Group("age").Having("total>100").All()

// 支持占位符绑定；即使链式调用时先写 Order 再写 Having，生成的 SQL 仍为 GROUP BY ... HAVING ... ORDER BY ...
// SELECT `class`,AVG(`score`) AS `avg_score` FROM `student` GROUP BY `class` HAVING avg_score>60 ORDER BY `class`
g.Model("student").
    Fields("class,AVG(score) AS avg_score").
    Group("class").
    Order("class").
    Having("avg_score>?", 60).
    All()
```
