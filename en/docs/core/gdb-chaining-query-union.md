---
title: "Model Query - Union/UnionAll"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-union"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-union.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A complete guide to Union and UnionAll composite queries in the GoFrame ORM component, covering both Core.Union/UnionAll and Model.Union/UnionAll signatures, deduplication differences, standard GoFrame v2 DAO chaining examples, branch-level sorting, outer pagination, and key caveats."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Union", "UnionAll", "Core.Union", "Core.UnionAll", "Model.Union", "Model.UnionAll", "Composite Query", "Chaining Operations", "DAO Query", "Deduplication", "MySQL", "SQL"]
---

# Model Query - Union/UnionAll

## Introduction

The `GoFrame ORM` component supports `Union` and `UnionAll` operations to combine the result sets of two or more `SELECT` statements into a single result set. For SQL details on `UNION` / `UNION ALL`, see the MySQL official documentation: [https://dev.mysql.com/doc/refman/8.0/en/union.html](https://dev.mysql.com/doc/refman/8.0/en/union.html).

In `gdb`, you can call `Union` / `UnionAll` directly on a database object (`DB` / `*Core`) or through chaining methods on a `*Model`. The returned `*Model` supports further chaining with `OrderDesc`, `Limit`, `Page`, `Count`, `All`, `Scan`, and more.

## Method Definitions

### `DB` / `Core` Methods

```go
// Union does "(SELECT xxx FROM xxx) UNION (SELECT xxx FROM xxx) ..." statement.
func (c *Core) Union(unions ...*Model) *Model

// UnionAll does "(SELECT xxx FROM xxx) UNION ALL (SELECT xxx FROM xxx) ..." statement.
func (c *Core) UnionAll(unions ...*Model) *Model
```

### `Model` Chaining Methods

```go
// Union does "(SELECT xxx FROM xxx) UNION (SELECT xxx FROM xxx) ..." statement for the model.
func (m *Model) Union(unions ...*Model) *Model

// UnionAll does "(SELECT xxx FROM xxx) UNION ALL (SELECT xxx FROM xxx) ..." statement for the model.
func (m *Model) UnionAll(unions ...*Model) *Model
```

:::note
`Model.Union` and `Model.UnionAll` delegate directly to `m.db.Union(unions...)` / `m.db.UnionAll(unions...)`. They **only combine the `*Model` queries passed in `unions`** and do not include the receiver `m` itself as one of the branches. The returned `*Model` wraps the combined raw SQL, so you can continue chaining `Order`, `Limit`, `Page`, `Count`, `All`, `Scan`, and other query methods on the outer result.
:::

## `Union`

With the `Union` operator, duplicate rows across the combined `SELECT` statements are automatically removed.

### Using a `DB` Object

```go
// Get the default configured database object (configuration name is "default")
db := g.DB()

all, err := db.Union(
	db.Model("user").Where("id", 1),
	db.Model("user").Where("id", 2),
	db.Model("user").WhereIn("id", g.Slice{1, 2, 3}),
).OrderDesc("id").All()
// (SELECT * FROM `user` WHERE `id`=1)
// UNION
// (SELECT * FROM `user` WHERE `id`=2)
// UNION
// (SELECT * FROM `user` WHERE `id` IN(1,2,3))
// ORDER BY `id` DESC
```

### Chaining with `dao`

In `GoFrame v2`, call `Ctx(ctx)` on the DAO to obtain a `*gdb.Model`, and call the `Columns()` method to access column name constants:

```go
cols := dao.User.Columns()
all, err := dao.User.Ctx(ctx).Union(
	dao.User.Ctx(ctx).Where(cols.Id, 1),
	dao.User.Ctx(ctx).Where(cols.Id, 2),
	dao.User.Ctx(ctx).WhereIn(cols.Id, g.Slice{1, 2, 3}),
).OrderDesc(cols.Id).All()
// (SELECT * FROM `user` WHERE `id`=1)
// UNION
// (SELECT * FROM `user` WHERE `id`=2)
// UNION
// (SELECT * FROM `user` WHERE `id` IN(1,2,3))
// ORDER BY `id` DESC
```

## `UnionAll`

With the `UnionAll` operator, all rows from all `SELECT` statements are preserved without deduplication, which generally offers better query performance than `Union`.

### Using a `DB` Object

```go
db := g.DB()

all, err := db.UnionAll(
	db.Model("user").Where("id", 1),
	db.Model("user").Where("id", 2),
	db.Model("user").WhereIn("id", g.Slice{1, 2, 3}),
).OrderDesc("id").All()
// (SELECT * FROM `user` WHERE `id`=1)
// UNION ALL
// (SELECT * FROM `user` WHERE `id`=2)
// UNION ALL
// (SELECT * FROM `user` WHERE `id` IN(1,2,3))
// ORDER BY `id` DESC
```

### Chaining with `dao`

```go
cols := dao.User.Columns()
all, err := dao.User.Ctx(ctx).UnionAll(
	dao.User.Ctx(ctx).Where(cols.Id, 1),
	dao.User.Ctx(ctx).Where(cols.Id, 2),
	dao.User.Ctx(ctx).WhereIn(cols.Id, g.Slice{1, 2, 3}),
).OrderDesc(cols.Id).All()
// (SELECT * FROM `user` WHERE `id`=1)
// UNION ALL
// (SELECT * FROM `user` WHERE `id`=2)
// UNION ALL
// (SELECT * FROM `user` WHERE `id` IN(1,2,3))
// ORDER BY `id` DESC
```

## Branch Sorting and Outer Pagination

If you need to sort or limit an individual `UNION` branch, chain `OrderDesc` or `Limit` directly on that branch's `*Model`. You can also apply outer sorting, pagination, or counting on the combined `*Model`:

```go
db := g.DB()

all, count, err := db.UnionAll(
	db.Model("user").Where("status", 1).OrderDesc("id").Limit(10),
	db.Model("user").Where("status", 2).OrderDesc("id").Limit(10),
).OrderDesc("id").Page(1, 5).AllAndCount(false)
// Total count query:
// SELECT COUNT(1) FROM ((SELECT * FROM `user` WHERE `status`=1 ORDER BY `id` DESC LIMIT 10) UNION ALL (SELECT * FROM `user` WHERE `status`=2 ORDER BY `id` DESC LIMIT 10)) AS T
// Paginated data query:
// (SELECT * FROM `user` WHERE `status`=1 ORDER BY `id` DESC LIMIT 10) UNION ALL (SELECT * FROM `user` WHERE `status`=2 ORDER BY `id` DESC LIMIT 10) ORDER BY `id` DESC LIMIT 0,5
```

## Related Documentation

- [Model Query - SubQuery](https://goframe.org/en/docs/core/gdb-chaining-query-sub-query)
- [Model Query - Paging/Chunk](https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk)
- [Model Query - AllAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-all-and-count)
