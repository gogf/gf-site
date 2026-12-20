---
title: "ORM Model - Update/Delete"
url: "https://goframe.org/en/docs/core/gdb-chaining-update-delete"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-update-delete.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on performing ORM chaining update and delete operations in GoFrame. Covers Update, UpdateAndGetAffected, and Delete with mandatory WHERE safety checks, Counter atomic arithmetic updates, Increment and Decrement with any numeric amount, embedding SQL expressions via gdb.Raw, and soft delete support."
keywords: ["GoFrame", "GoFrame framework", "ORM", "ORM chaining operations", "data update", "data delete", "Update", "UpdateAndGetAffected", "Delete", "Where condition", "Counter feature", "Increment", "Decrement", "atomic increment", "RawSQL", "soft delete"]
---

# ORM Model - Update/Delete

:::warning
To ensure production data safety and prevent accidental full-table modifications, both `Update` and `Delete` require a `Where` condition before execution; otherwise, an error is returned, such as `there should be WHERE condition statement for UPDATE operation` or `there should be WHERE condition statement for DELETE operation`. `GoFrame` is an enterprise-grade framework with strict engineering safeguards across its modules.
:::

## `Update` Method

`Update` is used for updating records and is typically combined with `Data` and `Where`. The `Data` method specifies the fields and values to update, while `Where` specifies the condition range. `Update` also supports passing data and condition parameters directly.

Method signature:

```go
func (m *Model) Update(dataAndWhere ...any) (result sql.Result, err error)
```

Example usage:

```go
// UPDATE `user` SET `name`='john guo' WHERE `name`='john'
g.Model("user").Data(g.Map{"name": "john guo"}).Where("name", "john").Update()
g.Model("user").Data("name='john guo'").Where("name", "john").Update()

// UPDATE `user` SET `status`=1 WHERE `status`=0 ORDER BY `login_time` asc LIMIT 10
g.Model("user").Data("status", 1).Order("login_time asc").Where("status", 0).Limit(10).Update()

// UPDATE `user` SET `status`=1 WHERE 1
g.Model("user").Data("status=1").Where(1).Update()
g.Model("user").Data("status", 1).Where(1).Update()
g.Model("user").Data(g.Map{"status": 1}).Where(1).Update()
```

You can also pass `data` and `where` arguments directly to `Update`:

```go
// UPDATE `user` SET `name`='john guo' WHERE `name`='john'
g.Model("user").Update(g.Map{"name": "john guo"}, "name", "john")
g.Model("user").Update("name='john guo'", "name", "john")

// UPDATE `user` SET `status`=1 WHERE 1
g.Model("user").Update("status=1", 1)
g.Model("user").Update(g.Map{"status": 1}, 1)
```

### `UpdateAndGetAffected`

If you need the number of affected rows directly, use the `UpdateAndGetAffected` convenience method, which executes `Update` and returns `result.RowsAffected()`:

```go
// UpdateAndGetAffected performs update statement and returns the affected rows number.
func (m *Model) UpdateAndGetAffected(dataAndWhere ...any) (affected int64, err error)
```

Example usage:

```go
// UPDATE `user` SET `status`=1 WHERE `id`=10
affected, err := g.Model("user").Ctx(ctx).
    Data(g.Map{"status": 1}).
    Where("id", 10).
    UpdateAndGetAffected()

// You can also pass data and where arguments directly
affected, err = g.Model("user").Ctx(ctx).
    UpdateAndGetAffected(g.Map{"status": 1}, "id", 10)
```

## `Counter` Update Feature

You can use `gdb.Counter` to perform atomic arithmetic updates on specific columns (a positive `Value` increments; a negative `Value` decrements).

`Counter` struct definition:

```go
// Counter is the type for update count.
type Counter struct {
    // Field is the field name.
    Field string

    // Value is the value.
    Value float64
}
```

Example using `Counter` to increment a column by itself:

```go
updateData := g.Map{
    "views": &gdb.Counter{
        Field: "views",
        Value: 1,
    },
}
// UPDATE `article` SET `views`=`views`+1 WHERE `id`=1
result, err := g.DB().Update(ctx, "article", updateData, "id", 1)
// Or using Model chaining:
// result, err := g.Model("article").Ctx(ctx).Data(updateData).Where("id", 1).Update()
```

`Counter` can also compute the new value based on another column:

```go
updateData := g.Map{
    "views": &gdb.Counter{
        Field: "clicks",
        Value: 1,
    },
}
// UPDATE `article` SET `views`=`clicks`+1 WHERE `id`=1
result, err := g.DB().Update(ctx, "article", updateData, "id", 1)
```

## `Increment/Decrement`

Use `Increment` and `Decrement` for convenient column increment/decrement operations. The `amount` parameter accepts integer or floating-point values (`any`). Their signatures are:

```go
// Increment increments a column's value by a given amount.
// The parameter `amount` can be type of float or integer.
func (m *Model) Increment(column string, amount any) (sql.Result, error)

// Decrement decrements a column's value by a given amount.
// The parameter `amount` can be type of float or integer.
func (m *Model) Decrement(column string, amount any) (sql.Result, error)
```

Example usage:

```go
// UPDATE `article` SET `views`=`views`+10000 WHERE `id`=1
g.Model("article").Where("id", 1).Increment("views", 10000)
// UPDATE `article` SET `views`=`views`-10000 WHERE `id`=1
g.Model("article").Where("id", 1).Decrement("views", 10000)
```

## `RawSQL` Statement Embedding

`gdb.Raw` is a string type whose value is embedded directly as a raw `SQL` fragment into the generated statement, without being quoted as a string literal or bound as a prepared placeholder. For details, see [ORM Senior - RawSQL](https://goframe.org/en/docs/core/gdb-senior-raw-sql).

Without `gdb.Raw`, string values are bound as literal strings rather than evaluated as `SQL` expressions:

```go
// The generated SQL treats the expressions as literal strings:
// UPDATE `user` SET `login_count`='login_count+1',`update_time`='now()' WHERE `id`=1
// When login_count is numeric or update_time is a datetime column, execution fails with a type conversion error.
g.Model("user").Data(g.Map{
    "login_count": "login_count+1",
    "update_time": "now()",
}).Where("id", 1).Update()
```

Revised with `gdb.Raw`:

```go
// UPDATE `user` SET `login_count`=login_count+1,`update_time`=now() WHERE `id`=1
g.Model("user").Data(g.Map{
    "login_count": gdb.Raw("login_count+1"),
    "update_time": gdb.Raw("now()"),
}).Where("id", 1).Update()
```

## `Delete` Method

`Delete` removes matching records from the table. Like `Update`, it requires a `Where` condition; otherwise it returns `there should be WHERE condition statement for DELETE operation`.

Method signature:

```go
func (m *Model) Delete(where ...any) (result sql.Result, err error)
```

Example usage:

```go
// DELETE FROM `user` WHERE `uid`=10
g.Model("user").Where("uid", 10).Delete()

// DELETE FROM `user` WHERE `status`=0 ORDER BY `login_time` asc LIMIT 10
g.Model("user").Where("status", 0).Order("login_time asc").Limit(10).Delete()

// If you intentionally need to delete the first 10 ordered rows without filtering, pass Where(1) explicitly
// DELETE FROM `user` WHERE 1 ORDER BY `login_time` asc LIMIT 10
g.Model("user").Where(1).Order("login_time asc").Limit(10).Delete()
```

You can also pass `where` arguments directly to `Delete`:

```go
// DELETE FROM `user` WHERE `uid`=10
g.Model("user").Delete("uid", 10)
// DELETE FROM `user` WHERE `score` < 60
g.Model("user").Delete("score < ", 60)
```

## Soft Delete Feature

For details on soft deletes, see [ORM Model - Time Fields](https://goframe.org/en/docs/core/gdb-chaining-soft-time).
