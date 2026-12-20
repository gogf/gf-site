---
title: "Model Query - Operators"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-example"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "Common chaining query examples in GoFrame ORM covering IN, LIKE, BETWEEN, NULL, and DISTINCT filters, shortcut aggregate methods Min/Max/Avg/Sum/Count/CountColumn, and select-column aggregate builders FieldCount, FieldSum, FieldMin, FieldMax, and FieldAvg with optional aliases."
keywords: ["GoFrame", "GoFrame Framework", "ORM Query", "gdb", "Chaining Queries", "WhereIn", "WhereLike", "WhereBetween", "WhereNull", "Distinct", "CountColumn", "FieldCount", "FieldSum", "FieldMin", "FieldMax", "FieldAvg", "Aggregate Queries", "Database Operations"]
---

# Model Query - Operators

## `in` Query

Supports string or `slice` parameters. When passing a `slice`, only a single `?` placeholder is required:

```go
// SELECT * FROM `user` WHERE uid IN(100,10000,90000)
g.Model("user").Where("uid IN(?,?,?)", 100, 10000, 90000).All()
g.Model("user").Where("uid", g.Slice{100, 10000, 90000}).All()

// SELECT * FROM `user` WHERE gender=1 AND uid IN(100,10000,90000)
g.Model("user").Where("gender=? AND uid IN(?)", 1, g.Slice{100, 10000, 90000}).All()

// SELECT COUNT(1) FROM `user` WHERE age IN(18,50)
g.Model("user").Where("age IN(?,?)", 18, 50).Count()
g.Model("user").Where("age", g.Slice{18, 50}).Count()
```

Using any `map` parameter type:

```go
// SELECT * FROM `user` WHERE `gender`=1 AND `uid` IN(100,10000,90000)
g.Model("user").Where(g.Map{
    "gender": 1,
    "uid":    g.Slice{100, 10000, 90000},
}).All()
```

Using a `struct` parameter type; note that condition order follows the struct field declaration order:

```go
type User struct {
    Id     []int `orm:"uid"`
    Gender int   `orm:"gender"`
}
// SELECT * FROM `user` WHERE `uid` IN(100,10000,90000) AND `gender`=1
g.Model("user").Where(User{
    Gender: 1,
    Id:     []int{100, 10000, 90000},
}).All()
```

For safety and usability, passing an empty `slice` does not raise an error; it emits a false condition `0=1`. Passing `nil` emits `IS NULL`:

```go
// SELECT * FROM `user` WHERE 0=1
g.Model("user").Where("uid", g.Slice{}).All()
// SELECT * FROM `user` WHERE `uid` IS NULL
g.Model("user").Where("uid", nil).All()
```

The `ORM` also provides `WhereIn`, `WhereNotIn`, `WhereOrIn`, and `WhereOrNotIn` for convenient `IN` filtering:

```go
func (m *Model) WhereIn(column string, in any) *Model
func (m *Model) WhereNotIn(column string, in any) *Model
func (m *Model) WhereOrIn(column string, in any) *Model
func (m *Model) WhereOrNotIn(column string, in any) *Model
```

Examples:

```go
// SELECT * FROM `user` WHERE (`gender`=1) AND (`type` IN(1,2,3))
g.Model("user").Where("gender", 1).WhereIn("type", g.Slice{1, 2, 3}).All()

// SELECT * FROM `user` WHERE (`gender`=1) AND (`type` NOT IN(1,2,3))
g.Model("user").Where("gender", 1).WhereNotIn("type", g.Slice{1, 2, 3}).All()

// SELECT * FROM `user` WHERE (`gender`=1) OR (`type` IN(1,2,3))
g.Model("user").Where("gender", 1).WhereOrIn("type", g.Slice{1, 2, 3}).All()

// SELECT * FROM `user` WHERE (`gender`=1) OR (`type` NOT IN(1,2,3))
g.Model("user").Where("gender", 1).WhereOrNotIn("type", g.Slice{1, 2, 3}).All()
```

## `like` Query

```go
// SELECT * FROM `user` WHERE name like '%john%'
g.Model("user").Where("name like ?", "%john%").All()
// SELECT * FROM `user` WHERE birthday like '1990-%'
g.Model("user").Where("birthday like ?", "1990-%").All()
```

The `ORM` provides `WhereLike`, `WhereNotLike`, `WhereOrLike`, and `WhereOrNotLike` for convenient `LIKE` filtering:

```go
func (m *Model) WhereLike(column string, like string) *Model
func (m *Model) WhereNotLike(column string, like any) *Model
func (m *Model) WhereOrLike(column string, like any) *Model
func (m *Model) WhereOrNotLike(column string, like any) *Model
```

Examples:

```go
// SELECT * FROM `user` WHERE (`gender`=1) AND (`name` LIKE 'john%')
g.Model("user").Where("gender", 1).WhereLike("name", "john%").All()

// SELECT * FROM `user` WHERE (`gender`=1) AND (`name` NOT LIKE 'john%')
g.Model("user").Where("gender", 1).WhereNotLike("name", "john%").All()

// SELECT * FROM `user` WHERE (`gender`=1) OR (`name` LIKE 'john%')
g.Model("user").Where("gender", 1).WhereOrLike("name", "john%").All()

// SELECT * FROM `user` WHERE (`gender`=1) OR (`name` NOT LIKE 'john%')
g.Model("user").Where("gender", 1).WhereOrNotLike("name", "john%").All()
```

## `min/max/avg/sum` Aggregate Queries

### 1. Using Aggregate Expressions in `Fields`

```go
// SELECT MIN(score) FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Fields("MIN(score)").Where("uid", 1).Value()

// SELECT MAX(score) FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Fields("MAX(score)").Where("uid", 1).Value()

// SELECT AVG(score) FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Fields("AVG(score)").Where("uid", 1).Value()

// SELECT SUM(score) FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Fields("SUM(score)").Where("uid", 1).Value()
```

### 2. Shortcut Aggregate Methods `Min` / `Max` / `Avg` / `Sum`

The `ORM` provides shortcut aggregate methods that execute immediately and return a `float64` result:

```go
func (m *Model) Min(column string) (float64, error)
func (m *Model) Max(column string) (float64, error)
func (m *Model) Avg(column string) (float64, error)
func (m *Model) Sum(column string) (float64, error)
```

Examples:

```go
// SELECT MIN(`score`) FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Where("uid", 1).Min("score")

// SELECT MAX(`score`) FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Where("uid", 1).Max("score")

// SELECT AVG(`score`) FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Where("uid", 1).Avg("score")

// SELECT SUM(`score`) FROM `user` WHERE `uid`=1 LIMIT 1
g.Model("user").Where("uid", 1).Sum("score")
```

### 3. Aggregate Field Builders `FieldSum` / `FieldMin` / `FieldMax` / `FieldAvg`

When you need to combine regular columns with multiple aggregate columns in a single query (for example with `Group` and `All` / `Scan`), use the `Field*` chaining helpers. Each appends the formatted aggregate expression to the `SELECT` list and accepts an optional column alias `as`:

```go
func (m *Model) FieldSum(column string, as ...string) *Model
func (m *Model) FieldMin(column string, as ...string) *Model
func (m *Model) FieldMax(column string, as ...string) *Model
func (m *Model) FieldAvg(column string, as ...string) *Model
```

Example:

```go
// SELECT `class`,SUM(`score`) AS `total_score`,MIN(`score`) AS `min_score`,MAX(`score`) AS `max_score`,AVG(`score`) AS `avg_score`
// FROM `student` GROUP BY `class`
g.Model("student").
    Fields("class").
    FieldSum("score", "total_score").
    FieldMin("score", "min_score").
    FieldMax("score", "max_score").
    FieldAvg("score", "avg_score").
    Group("class").
    All()
```

## `count` Query

```go
// SELECT COUNT(1) FROM `user` WHERE `birthday`='1990-10-01'
g.Model("user").Where("birthday", "1990-10-01").Count()
// SELECT COUNT(uid) FROM `user` WHERE `birthday`='1990-10-01'
g.Model("user").Fields("uid").Where("birthday", "1990-10-01").Count()
```

The `ORM` also provides `CountColumn` to count a specific column directly, and `FieldCount` to append a `COUNT(column)` expression (with optional alias) to the `SELECT` fields:

```go
func (m *Model) CountColumn(column string) (int, error)
func (m *Model) FieldCount(column string, as ...string) *Model
```

Examples:

```go
// Execute count immediately: SELECT COUNT(`uid`) FROM `user` WHERE `birthday`='1990-10-01'
g.Model("user").Where("birthday", "1990-10-01").CountColumn("uid")

// Append an aliased COUNT column in a grouped query: SELECT `status`,COUNT(`id`) AS `total` FROM `order` GROUP BY `status`
g.Model("order").Fields("status").FieldCount("id", "total").Group("status").All()
```

## `distinct` Query

```go
// SELECT DISTINCT uid,name FROM `user`
g.Model("user").Fields("DISTINCT uid,name").All()
// SELECT COUNT(DISTINCT uid,name) FROM `user`
g.Model("user").Fields("DISTINCT uid,name").Count()
```

The `ORM` also provides `Distinct` to add `DISTINCT` filtering:

```go
func (m *Model) Distinct() *Model
```

Examples:

```go
// SELECT COUNT(DISTINCT `name`) FROM `user`
g.Model("user").Distinct().CountColumn("name")

// SELECT COUNT(DISTINCT uid,name) FROM `user`
g.Model("user").Distinct().CountColumn("uid,name")

// SELECT DISTINCT group,age FROM `user`
g.Model("user").Fields("group, age").Distinct().All()
```

## `between` Query

```go
// SELECT * FROM `user` WHERE age between 18 and 20
g.Model("user").Where("age between ? and ?", 18, 20).All()
```

The `ORM` provides `WhereBetween`, `WhereNotBetween`, `WhereOrBetween`, and `WhereOrNotBetween` for convenient `BETWEEN` filtering:

```go
func (m *Model) WhereBetween(column string, min, max any) *Model
func (m *Model) WhereNotBetween(column string, min, max any) *Model
func (m *Model) WhereOrBetween(column string, min, max any) *Model
func (m *Model) WhereOrNotBetween(column string, min, max any) *Model
```

Examples:

```go
// SELECT * FROM `user` WHERE (`gender`=0) AND (`age` BETWEEN 16 AND 20)
g.Model("user").Where("gender", 0).WhereBetween("age", 16, 20).All()

// SELECT * FROM `user` WHERE (`gender`=0) AND (`age` NOT BETWEEN 16 AND 20)
g.Model("user").Where("gender", 0).WhereNotBetween("age", 16, 20).All()

// SELECT * FROM `user` WHERE (`gender`=0) OR (`age` BETWEEN 16 AND 20)
g.Model("user").Where("gender", 0).WhereOrBetween("age", 16, 20).All()

// SELECT * FROM `user` WHERE (`gender`=0) OR (`age` NOT BETWEEN 16 AND 20)
g.Model("user").Where("gender", 0).WhereOrNotBetween("age", 16, 20).All()
```

## `null` Query

The `ORM` provides `WhereNull`, `WhereNotNull`, `WhereOrNull`, and `WhereOrNotNull` for convenient `NULL` filtering:

```go
func (m *Model) WhereNull(columns ...string) *Model
func (m *Model) WhereNotNull(columns ...string) *Model
func (m *Model) WhereOrNull(columns ...string) *Model
func (m *Model) WhereOrNotNull(columns ...string) *Model
```

Examples:

```go
// SELECT * FROM `user` WHERE (`created_at`>'2021-05-01 00:00:00') AND (`inviter` IS NULL)
g.Model("user").Where("created_at>?", gtime.New("2021-05-01")).WhereNull("inviter").All()

// SELECT * FROM `user` WHERE (`created_at`>'2021-05-01 00:00:00') AND (`inviter` IS NOT NULL)
g.Model("user").Where("created_at>?", gtime.New("2021-05-01")).WhereNotNull("inviter").All()

// SELECT * FROM `user` WHERE (`created_at`>'2021-05-01 00:00:00') OR (`inviter` IS NULL)
g.Model("user").Where("created_at>?", gtime.New("2021-05-01")).WhereOrNull("inviter").All()

// SELECT * FROM `user` WHERE (`created_at`>'2021-05-01 00:00:00') OR (`inviter` IS NOT NULL)
g.Model("user").Where("created_at>?", gtime.New("2021-05-01")).WhereOrNotNull("inviter").All()
```

Additionally, these methods accept multiple column names:

```go
// SELECT * FROM `user` WHERE (`created_at`>'2021-05-01 00:00:00') AND (`inviter` IS NULL) AND (`creator` IS NULL)
g.Model("user").Where("created_at>?", gtime.New("2021-05-01")).WhereNull("inviter", "creator").All()
```
