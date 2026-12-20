---
title: "ORM Senior - RawSQL"
url: "https://goframe.org/en/docs/core/gdb-senior-raw-sql"
markdown_url: "https://goframe.org/en/docs/core/gdb-senior-raw-sql.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM高级特性"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to the RawSQL feature in GoFrame ORM using the gdb.Raw type, demonstrating how to embed raw SQL fragments and database functions directly into Insert, Update, Select/Where, Fields, Order, and OnDuplicate (Save) chaining operations, while clarifying data type errors caused by plain string values and highlighting SQL injection precautions."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "RawSQL", "SQL Injection", "gdb.Raw", "Insert", "Update", "Select", "Fields", "Order", "OnDuplicate", "Save", "Upsert", "Prepared Statement", "SQL Fragment"]
---

# ORM Senior - RawSQL

To ensure security, `ORM` executes all input parameters using prepared statements underneath to prevent common `SQL` injection attacks. However, in certain scenarios you may want to embed raw `SQL` expressions or database functions (such as `now()`, `FIELD(...)`, `CONCAT(...)`, or arithmetic calculations) directly into the generated `SQL`. You can achieve this with the `RawSQL` feature using the `gdb.Raw` type (defined as `type Raw string`).

Values of type `gdb.Raw` are embedded verbatim as `SQL` fragments into the statement sent to the underlying driver. They are neither converted into string literals nor bound as prepared statement parameters, and in clauses such as `Fields` and `Order` they are not wrapped in identifier quotes.

:::warning
`gdb.Raw` bypasses prepared statement parameterization and automatic escaping. **Never concatenate untrusted user input into `gdb.Raw`**, as doing so introduces `SQL` injection vulnerabilities.
:::

## Using `RawSQL` in `Insert`

Without `gdb.Raw`, `"id+2"` and `"now()"` are bound as ordinary string parameters:

```go
// INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`create_time`) VALUES('id+2','john','123456','JohnGuo','now()')
g.Model("user").Data(g.Map{
    "id":          "id+2",
    "passport":    "john",
    "password":    "123456",
    "nickname":    "JohnGuo",
    "create_time": "now()",
}).Insert()
// Execution fails (e.g., in MySQL strict mode): string literals 'id+2' / 'now()' cannot be written
// into integer or datetime/timestamp columns, e.g.:
// Error 1366 (HY000): Incorrect integer value: 'id+2' for column 'id'
// Error 1292 (22000): Incorrect datetime value: 'now()' for column 'create_time'
```

After refactoring with `gdb.Raw`, `id+2` and `now()` are embedded directly as an `SQL` expression and function call:

```go
// INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`create_time`) VALUES(id+2,'john','123456','JohnGuo',now())
g.Model("user").Data(g.Map{
    "id":          gdb.Raw("id+2"),
    "passport":    "john",
    "password":    "123456",
    "nickname":    "JohnGuo",
    "create_time": gdb.Raw("now()"),
}).Insert()
```

## Using `RawSQL` in `Update`

Without `gdb.Raw`, `"login_count+1"` and `"now()"` are assigned as string literals to the target columns:

```go
// UPDATE `user` SET `login_count`='login_count+1',`update_time`='now()' WHERE `id`=1
g.Model("user").Data(g.Map{
    "login_count": "login_count+1",
    "update_time": "now()",
}).Where("id", 1).Update()
// Execution fails (e.g., in MySQL strict mode): column type mismatch when assigning
// string literals 'login_count+1' / 'now()' to integer or datetime/timestamp columns
```

After refactoring with `gdb.Raw`:

```go
// UPDATE `user` SET `login_count`=login_count+1,`update_time`=now() WHERE `id`=1
g.Model("user").Data(g.Map{
    "login_count": gdb.Raw("login_count+1"),
    "update_time": gdb.Raw("now()"),
}).Where("id", 1).Update()
```

## Using `RawSQL` in `Select` / `Where`

Without `gdb.Raw`, the time function `"now()"` is bound as a plain string parameter:

```go
// SELECT * FROM `user` WHERE `created_at`<'now()'
g.Model("user").WhereLT("created_at", "now()").All()
```

After refactoring with `gdb.Raw`:

```go
// SELECT * FROM `user` WHERE `created_at`<now()
g.Model("user").WhereLT("created_at", gdb.Raw("now()")).All()
```

## Using `RawSQL` in `Fields`

`Model.Fields()` supports passing `gdb.Raw` (or `*gdb.Raw`) as a single argument, bypassing table column filtering and identifier quoting. This is useful for constant projections (such as existence checks with `SELECT 1`) or custom `SQL` column expressions:

```go
// SELECT 1 FROM `user` WHERE `id`=2 LIMIT 1
g.Model("user").Fields(gdb.Raw("1")).Where("id", 2).One()

// SELECT CONCAT(`passport`, '-', `nickname`) AS `display_name` FROM `user`
g.Model("user").Fields(gdb.Raw("CONCAT(`passport`, '-', `nickname`) AS `display_name`")).All()

// When combining regular columns with raw expressions, chain multiple Fields calls:
// SELECT `id`,1 AS `flag` FROM `user`
g.Model("user").Fields("id").Fields(gdb.Raw("1 AS `flag`")).All()
```

:::tip
Inside `Model.Fields(...)`, the `Raw` / `*Raw` bypass applies when a single argument of type `gdb.Raw` or `*gdb.Raw` is passed. If you need to select both regular table columns and raw `SQL` expressions, split them across chained calls such as `.Fields("id", "nickname").Fields(gdb.Raw(...))`.
:::

## Using `RawSQL` in `Order`

`Model.Order(orderBy ...any)` natively handles `gdb.Raw` / `*gdb.Raw`, appending the expression verbatim to the `ORDER BY` clause without quoting identifiers. This is especially handy for custom ordering functions such as `MySQL`'s `FIELD(...)` or explicit `ORDER BY NULL`:

```go
// SELECT * FROM `user` ORDER BY FIELD(id, 3, 1, 2)
g.Model("user").Order(gdb.Raw("FIELD(id, 3, 1, 2)")).All()

// SELECT * FROM `user` ORDER BY NULL
g.Model("user").Order(gdb.Raw("NULL")).All()
```

## Using `RawSQL` in `OnDuplicate`

When performing `Save()` (`Upsert` / `ON DUPLICATE KEY UPDATE`), `Model.OnDuplicate()` supports `gdb.Raw` in two ways:

1. **Using `gdb.Raw` as map values**: specify custom update expressions for individual columns (by default, plain string map values are formatted as `col=VALUES(val)`):

```go
// INSERT INTO `user`(`id`,`passport`,`password`,`nickname`) VALUES(1,'john','123456','John')
// ON DUPLICATE KEY UPDATE `nickname`=CONCAT('name_', VALUES(`nickname`))
g.Model("user").Data(g.Map{
    "id":       1,
    "passport": "john",
    "password": "123456",
    "nickname": "John",
}).OnDuplicate(g.Map{
    "nickname": gdb.Raw("CONCAT('name_', VALUES(`nickname`))"),
}).Save()
```

2. **Passing a single `gdb.Raw` fragment**: define the entire update clause after `ON DUPLICATE KEY UPDATE`:

```go
// INSERT INTO `user`(`id`,`nickname`) VALUES(1,'John')
// ON DUPLICATE KEY UPDATE `login_count`=`login_count`+1,`nickname`=VALUES(`nickname`)
g.Model("user").Data(g.Map{
    "id":       1,
    "nickname": "John",
}).OnDuplicate(
    gdb.Raw("`login_count`=`login_count`+1,`nickname`=VALUES(`nickname`)"),
).Save()
```

:::note
Do not confuse the `gdb.Raw("...")` type with the `db.Raw(rawSql, args...)` method: `gdb.Raw` is a string type for embedding raw `SQL` fragments inside ORM clauses, whereas `db.Raw()` / `tx.Raw()` creates a `*gdb.Model` directly from a raw `SQL` query.
:::
