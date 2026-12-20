---
title: "Model Query - Where"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-where"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-where.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to conditional query methods in GoFrame ORM, covering Where, WhereOr, Wheref, WhereOrf, WhereNot, WherePri, the complete WherePrefix and WhereOrPrefix method families, WhereBuilder and Build(), WhereExists/WhereNotExists subqueries, gdb.Raw raw SQL expressions, and empty slice handling with OmitEmpty."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Where", "WhereOr", "Wheref", "WhereOrf", "WherePri", "WhereNot", "WherePrefix", "WhereOrPrefix", "WhereBuilder", "WhereExists", "WhereNotExists", "gdb.Raw", "OmitEmpty", "Conditional Query", "Database Query"]
---

# Model Query - Where

## Method Overview

The `ORM` component provides a comprehensive set of conditional query methods supporting multiple input types such as `string`, `map`, `slice`, `struct`/`*struct`, and `*WhereBuilder`. For the complete API reference, see GoDoc: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model).

### `Where` Series Methods (`AND` Conditions)

```go
func (m *Model) Where(where any, args ...any) *Model
func (m *Model) Wheref(format string, args ...any) *Model
func (m *Model) WherePri(where any, args ...any) *Model
func (m *Model) WhereLT(column string, value any) *Model
func (m *Model) WhereLTE(column string, value any) *Model
func (m *Model) WhereGT(column string, value any) *Model
func (m *Model) WhereGTE(column string, value any) *Model
func (m *Model) WhereBetween(column string, min, max any) *Model
func (m *Model) WhereLike(column string, like string) *Model
func (m *Model) WhereIn(column string, in any) *Model
func (m *Model) WhereNull(columns ...string) *Model

func (m *Model) WhereNot(column string, value any) *Model
func (m *Model) WhereNotBetween(column string, min, max any) *Model
func (m *Model) WhereNotLike(column string, like any) *Model
func (m *Model) WhereNotIn(column string, in any) *Model
func (m *Model) WhereNotNull(columns ...string) *Model

func (m *Model) WhereExists(subQuery *Model) *Model
func (m *Model) WhereNotExists(subQuery *Model) *Model
```

### `WhereOr` Series Methods (`OR` Conditions)

```go
func (m *Model) WhereOr(where any, args ...any) *Model
func (m *Model) WhereOrf(format string, args ...any) *Model
func (m *Model) WhereOrLT(column string, value any) *Model
func (m *Model) WhereOrLTE(column string, value any) *Model
func (m *Model) WhereOrGT(column string, value any) *Model
func (m *Model) WhereOrGTE(column string, value any) *Model
func (m *Model) WhereOrBetween(column string, min, max any) *Model
func (m *Model) WhereOrLike(column string, like any) *Model
func (m *Model) WhereOrIn(column string, in any) *Model
func (m *Model) WhereOrNull(columns ...string) *Model

func (m *Model) WhereOrNot(column string, value any) *Model
func (m *Model) WhereOrNotBetween(column string, min, max any) *Model
func (m *Model) WhereOrNotLike(column string, like any) *Model
func (m *Model) WhereOrNotIn(column string, in any) *Model
func (m *Model) WhereOrNotNull(columns ...string) *Model
```

### `WherePrefix` and `WhereOrPrefix` Series Methods (Table/Alias Prefixed Conditions)

In multi-table `Join` queries, you can use `WherePrefix*` and `WhereOrPrefix*` to prepend a table name or alias prefix to every column in the condition:

```go
// AND prefixed conditions
func (m *Model) WherePrefix(prefix string, where any, args ...any) *Model
func (m *Model) WherePrefixLT(prefix string, column string, value any) *Model
func (m *Model) WherePrefixLTE(prefix string, column string, value any) *Model
func (m *Model) WherePrefixGT(prefix string, column string, value any) *Model
func (m *Model) WherePrefixGTE(prefix string, column string, value any) *Model
func (m *Model) WherePrefixBetween(prefix string, column string, min, max any) *Model
func (m *Model) WherePrefixLike(prefix string, column string, like any) *Model
func (m *Model) WherePrefixIn(prefix string, column string, in any) *Model
func (m *Model) WherePrefixNull(prefix string, columns ...string) *Model
func (m *Model) WherePrefixNot(prefix string, column string, value any) *Model
func (m *Model) WherePrefixNotBetween(prefix string, column string, min, max any) *Model
func (m *Model) WherePrefixNotLike(prefix string, column string, like any) *Model
func (m *Model) WherePrefixNotIn(prefix string, column string, in any) *Model
func (m *Model) WherePrefixNotNull(prefix string, columns ...string) *Model

// OR prefixed conditions
func (m *Model) WhereOrPrefix(prefix string, where any, args ...any) *Model
func (m *Model) WhereOrPrefixLT(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixLTE(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixGT(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixGTE(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixBetween(prefix string, column string, min, max any) *Model
func (m *Model) WhereOrPrefixLike(prefix string, column string, like any) *Model
func (m *Model) WhereOrPrefixIn(prefix string, column string, in any) *Model
func (m *Model) WhereOrPrefixNull(prefix string, columns ...string) *Model
func (m *Model) WhereOrPrefixNot(prefix string, column string, value any) *Model
func (m *Model) WhereOrPrefixNotBetween(prefix string, column string, min, max any) *Model
func (m *Model) WhereOrPrefixNotLike(prefix string, column string, like any) *Model
func (m *Model) WhereOrPrefixNotIn(prefix string, column string, in any) *Model
func (m *Model) WhereOrPrefixNotNull(prefix string, columns ...string) *Model
```

:::tip
`WhereBuilder` also provides all of the `Where*`, `WhereOr*`, `WherePrefix*`, `WhereOrPrefix*`, `WhereExists`, and `WhereNotExists` methods above (returning `*WhereBuilder`), making it easy to compose nested condition groups.
:::

Below is a detailed guide to the most commonly used methods; other variant methods follow the same pattern.

## `Where/WhereOr` Query Conditions

### Introduction

These two methods accept query condition parameters of type `string`, `map`, `slice`, `struct`/`*struct`, or `*WhereBuilder`.

Using string conditions with `?` prepared-statement placeholders is recommended, because Go `map` iteration order is non-deterministic, which can affect readability and composite index alignment in certain database queries.

When chaining multiple `Where` calls, conditions are joined with `AND`; `WhereOr` joins conditions with `OR`. In addition, when multiple conditions are combined, `gdb` automatically wraps each condition in `()` parentheses to safely preserve logical grouping.

Example usage:

```go
// WHERE `uid`=1
g.Model("user").Where("uid=1")
g.Model("user").Where("uid", 1)
g.Model("user").Where("uid=?", 1)
g.Model("user").Where(g.Map{"uid": 1})

// WHERE `uid` <= 1000 AND `age` >= 18
g.Model("user").Where(g.Map{
	"uid <=": 1000,
	"age >=": 18,
})

// WHERE (`uid` <= 1000) AND (`age` >= 18)
g.Model("user").Where("uid <=?", 1000).Where("age >=?", 18)

// WHERE `level`=1 OR `money`>=1000000
g.Model("user").Where("level=? OR money >=?", 1, 1000000)

// WHERE (`level`=1) OR (`money`>=1000000)
g.Model("user").Where("level", 1).WhereOr("money >=", 1000000)

// WHERE `uid` IN(1,2,3)
g.Model("user").Where("uid IN(?)", g.Slice{1, 2, 3})

// WHERE `status` != 'deleted'
g.Model("user").WhereNot("status", "deleted")
```

Example using a `struct` parameter, where the `orm` tag maps struct fields to table columns:

```go
type Condition struct {
	Sex int `orm:"sex"`
	Age int `orm:"age"`
}
// WHERE `sex`=1 AND `age`=18
g.Model("user").Where(Condition{Sex: 1, Age: 18}).All()
```

### Usage Examples

`Where + string`, using condition strings and prepared-statement placeholders:

```go
// Query multiple records with Limit pagination
// SELECT * FROM `user` WHERE uid > 1 LIMIT 0,10
g.Model("user").Where("uid > ?", 1).Limit(0, 10).All()

// Use Fields to select specific columns; defaults to * when omitted
// SELECT `uid`,`name` FROM `user` WHERE uid > 1 LIMIT 0,10
g.Model("user").Fields("uid,name").Where("uid > ?", 1).Limit(0, 10).All()

// Supports multiple Where parameter forms
// SELECT * FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Where("uid=1").One()
g.Model("user").Where("uid", 1).One()
g.Model("user").Where("uid=?", 1).One()

// SELECT * FROM `user` WHERE (`uid`=1) AND (`name`='john') LIMIT 1
g.Model("user").Where("uid", 1).Where("name", "john").One()
g.Model("user").Where("uid=?", 1).Where("name=?", "john").One()

// SELECT * FROM `user` WHERE (`uid`=1) OR (`name`='john') LIMIT 1
g.Model("user").Where("uid=?", 1).WhereOr("name=?", "john").One()
```

`Where + slice`, passing placeholder arguments directly in a slice:

```go
// SELECT * FROM `user` WHERE age>18 AND name like '%john%'
g.Model("user").Where("age>? AND name like ?", g.Slice{18, "%john%"}).All()

// SELECT * FROM `user` WHERE status=1
g.Model("user").Where("status=?", g.Slice{1}).All()
```

`Where + map`, passing condition parameters using any `map` type:

```go
// SELECT * FROM `user` WHERE `uid`=1 AND `name`='john' LIMIT 1
g.Model("user").Where(g.Map{"uid": 1, "name": "john"}).One()

// SELECT * FROM `user` WHERE `uid`=1 AND `age`>18 LIMIT 1
g.Model("user").Where(g.Map{"uid": 1, "age>": 18}).One()
```

`Where + struct/*struct`, supporting `orm`/`json` tags to map struct fields to column names:

```go
type User struct {
	Id       int    `json:"uid"`
	UserName string `orm:"name"`
}
// SELECT * FROM `user` WHERE `uid`=1 AND `name`='john' LIMIT 1
g.Model("user").Where(User{Id: 1, UserName: "john"}).One()

// SELECT * FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Where(&User{Id: 1}).One()
```

A more complex `map` query condition example:

```go
condition := g.Map{
	"title like ?":         "%Jiuzhai%",
	"online":               1,
	"hits between ? and ?": g.Slice{1, 10},
	"exp > 0":              nil,
	"category":             g.Slice{100, 200},
}
// SELECT * FROM `article` WHERE title like '%Jiuzhai%' AND `online`=1 AND hits between 1 and 10 AND exp > 0 AND `category` IN(100,200)
g.Model("article").Where(condition).All()
```

## `Wheref` and `WhereOrf` Formatted Condition Strings

In scenarios where you need `fmt.Sprintf` to format dynamic column names or SQL templates while still binding values via `?` placeholders (never interpolate untrusted user values directly with `%s` to prevent SQL injection), `Wheref` and `WhereOrf` combine `fmt.Sprintf` with prepared-statement parameter binding:

- The leading `len(args) - count("?")` arguments format the `format` template via `fmt.Sprintf`.
- The remaining trailing arguments bind to the `?` prepared-statement placeholders in order.

Example usage:

```go
// Only ? placeholders: WHERE score > 100 and status in('succeeded','completed')
g.Model("order").Wheref(`score > ? and status in (?)`, 100, g.Slice{"succeeded", "completed"}).All()

// Combining fmt verbs (for column names) and ? placeholders (for values):
// WHERE (`score` > 100) OR (`status` = 'vip')
g.Model("order").
	Wheref("`%s` > ?", "score", 100).
	WhereOrf("`%s` = ?", "status", "vip").
	All()
```

## `WherePri` Primary Key Query Conditions

`WherePri` works like `Where`, except it automatically recognizes the table's primary key for concise lookups. Assuming the primary key of the `user` table is `uid`, compare `Where` and `WherePri`:

```go
// WHERE `uid`=1
g.Model("user").Where("uid", 1).One()
g.Model("user").WherePri(1).One()

// WHERE `uid` IN(1,2,3)
g.Model("user").Where("uid", g.Slice{1, 2, 3}).All()
g.Model("user").WherePri(g.Slice{1, 2, 3}).All()
```

When a single primitive value or slice is passed to `WherePri`, it is automatically treated as the condition value for the primary key column.

## `WherePrefix/WhereOrPrefix` Prefixed Query Conditions

In multi-table `Join` queries, tables frequently share column names such as `id`, `status`, or `created_at`. The `WherePrefix*` and `WhereOrPrefix*` methods automatically prepend the specified table name or alias to each column, supporting both shorthand comparison methods (such as `WherePrefixLTE`, `WherePrefixIn`) and `map`/`struct`/`do` inputs:

```go
// SELECT `u`.*,`ud`.`site` FROM `user` AS `u`
// LEFT JOIN `user_detail` AS `ud` ON (ud.uid=u.id)
// WHERE (`u`.`status`=1) AND (`ud`.`city`='Beijing') OR (`ud`.`level` >= 3)
all, err := g.Model("user", "u").
	LeftJoin("user_detail", "ud", "ud.uid=u.id").
	Fields("u.*,ud.site").
	WherePrefix("u", "status", 1).
	WherePrefix("ud", g.Map{"city": "Beijing"}).
	WhereOrPrefixGTE("ud", "level", 3).
	All()
```

For more examples combining `dao` and `Join` with prefixed conditions, see [Model Query - Join](https://goframe.org/en/docs/core/gdb-chaining-query-join).

## `WhereBuilder` Complex Condition Grouping

`WhereBuilder` constructs complex parenthesized `WHERE` condition groups and is chain-safe (each chained call clones the builder internally without mutating earlier instances).

### Method Definitions

```go
// Builder creates and returns a WhereBuilder. Please note that the builder is chain-safe.
func (m *Model) Builder() *WhereBuilder

// Clone clones and returns a WhereBuilder that is a copy of current one.
func (b *WhereBuilder) Clone() *WhereBuilder

// Build builds current WhereBuilder and returns the condition string and parameters.
func (b *WhereBuilder) Build() (conditionWhere string, conditionArgs []any)
```

### Usage Examples

Pass a `WhereBuilder` directly to `Model.Where` / `Model.WhereOr` to create grouped conditions:

```go
// SELECT * FROM `user` WHERE (`id`=1) AND (`address`='USA') AND (`status`='active' OR `status`='pending')
m := g.Model("user")
all, err := m.Where("id", 1).Where("address", "USA").Where(
	m.Builder().Where("status", "active").WhereOr("status", "pending"),
).All()
```

You can also call `Build()` directly to inspect or reuse the generated condition SQL string and argument slice:

```go
m := g.Model("user")
builder := m.Builder().
	Where("status", "active").
	WhereOr("status", "pending")

conditionWhere, conditionArgs := builder.Build()
// conditionWhere: (`status`=?) OR (`status`=?)
// conditionArgs:  []any{"active", "pending"}
```

## `WhereExists/WhereNotExists` Subquery Conditions

### Introduction

`WhereExists` and `WhereNotExists` build `EXISTS` and `NOT EXISTS` subquery predicates using a `*Model` as the subquery. Both `Model` and `WhereBuilder` provide these methods:

```go
func (m *Model) WhereExists(subQuery *Model) *Model
func (m *Model) WhereNotExists(subQuery *Model) *Model

func (b *WhereBuilder) WhereExists(subQuery *Model) *WhereBuilder
func (b *WhereBuilder) WhereNotExists(subQuery *Model) *WhereBuilder
```

An `EXISTS` subquery evaluates to true if the subquery returns at least one row, and false otherwise. `NOT EXISTS` evaluates to true when the subquery returns no rows.

These methods are particularly useful for:

1. Checking whether records in one table have matching rows in another table.
2. Filtering rows that satisfy or do not satisfy complex correlated criteria.
3. Replacing heavy `JOIN` queries when only existence matters, avoiding duplicate rows and improving query performance.

### Usage Examples

#### Basic Usage

```go
// Query users who have at least one order
// SELECT * FROM `user` WHERE EXISTS (SELECT 1 FROM `order` WHERE order.user_id = user.id)
subQuery := g.Model("order").Fields("1").Where("order.user_id = user.id")
users, err := g.Model("user").WhereExists(subQuery).All()
```

#### Using Table Aliases

```go
// Query users who have no orders
// SELECT * FROM `user` u WHERE NOT EXISTS (SELECT `id` FROM `order` WHERE user_id = u.id)
subQuery := g.Model("order").Fields("id").Where("user_id = u.id")
users, err := g.Model("user u").WhereNotExists(subQuery).All()
```

#### Combining with Other Conditions

```go
// Query active users who have orders
// SELECT * FROM `user` WHERE (`status`='active') AND (EXISTS (SELECT `id` FROM `order` WHERE user_id = user.id))
subQuery := g.Model("order").Fields("id").Where("user_id = user.id")
users, err := g.Model("user").Where("status", "active").WhereExists(subQuery).All()
```

#### Complex Correlated Subquery

```go
// Query VIP users who have pending orders
// SELECT * FROM `user` u WHERE (`vip`=1) AND (EXISTS (SELECT `id` FROM `order` WHERE (user_id = u.id) AND (`status`='pending')))
subQuery := g.Model("order").Fields("id").Where("user_id = u.id").Where("status", "pending")
users, err := g.Model("user u").Where("vip", 1).WhereExists(subQuery).All()
```

#### Referencing Outer Columns with `gdb.Raw`

When referencing an outer query column or raw SQL expression through a `?` placeholder in a subquery, use the `gdb.Raw(...)` type conversion (`type Raw string`). `gdb` embeds `gdb.Raw` directly into the SQL without parameter binding or extra parentheses:

```go
import (
	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
)

// Query categories that have a product with the same name
// SELECT * FROM `category` WHERE EXISTS (SELECT `id` FROM `product` WHERE name = category.name)
subQuery := g.Model("product").Fields("id").Where("name = ?", gdb.Raw("category.name"))
categories, err := g.Model("category").WhereExists(subQuery).All()
```

:::warning
Do not confuse `gdb.Raw(...)` with `db.Raw(...)`:
- `gdb.Raw("category.name")` is a raw SQL string type conversion (`gdb.Raw`) that injects the expression directly into SQL (producing `WHERE name = category.name`).
- `db.Raw(rawSql, args...)` returns a raw-SQL `*gdb.Model`. Passing a `*gdb.Model` to a `?` placeholder in `Where` treats it as a subquery and automatically wraps it in parentheses (producing `WHERE name = (category.name)`), so always use `gdb.Raw(...)` when referencing outer columns.
:::

## Note: `0=1` Condition Triggered by Empty Slice Conditions

Consider the following two queries:

`SQL1`:

```go
m := g.Model("auth")
m.Where("status", g.Slice{"permitted", "inherited"}).Where("uid", 1).All()
// SELECT * FROM `auth` WHERE (`status` IN('permitted','inherited')) AND (`uid`=1)
```

`SQL2`:

```go
m := g.Model("auth")
m.Where("status", g.Slice{}).Where("uid", 1).All()
// SELECT * FROM `auth` WHERE (0=1) AND (`uid`=1)
```

When an empty slice is passed as a condition value, `gdb` generates a falsy `0=1` condition by design.

Unless explicitly instructed otherwise, `ORM` does not silently drop empty slice conditions so that application logic cannot accidentally bypass `WHERE` constraints and expose, modify, or delete unintended rows. If you intentionally want empty conditions to be omitted, explicitly chain `OmitEmpty()` or `OmitEmptyWhere()`:

```go
m := g.Model("auth")
m.Where("status", g.Slice{}).Where("uid", 1).OmitEmpty().All()
// SELECT * FROM `auth` WHERE `uid`=1
```

## Related Documentation

- [Model Query - SubQuery](https://goframe.org/en/docs/core/gdb-chaining-query-sub-query)
- [Model Query - Join](https://goframe.org/en/docs/core/gdb-chaining-query-join)
- [Model Query - Methods](https://goframe.org/en/docs/core/gdb-chaining-query-all-one-array-value-count)
