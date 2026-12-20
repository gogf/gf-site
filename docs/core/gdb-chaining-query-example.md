---
title: "ORM查询-常用操作示例"
url: "https://goframe.org/docs/core/gdb-chaining-query-example"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "汇总GoFrame框架ORM链式查询的常用操作示例，覆盖IN、LIKE、BETWEEN、NULL、DISTINCT条件过滤，Min/Max/Avg/Sum/Count/CountColumn快捷统计方法，以及FieldCount、FieldSum、FieldMin、FieldMax、FieldAvg聚合列拼接方法与详细示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM查询", "gdb", "链式查询", "WhereIn", "WhereLike", "WhereBetween", "WhereNull", "Distinct", "CountColumn", "FieldCount", "FieldSum", "FieldMin", "FieldMax", "FieldAvg", "聚合统计", "数据库操作"]
---

# ORM查询-常用操作示例

## `in` 查询

支持使用字符串或 `slice` 参数类型。当使用 `slice` 参数类型时，预处理占位符只需要一个 `?` 即可：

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

使用任意 `map` 参数类型：

```go
// SELECT * FROM `user` WHERE `gender`=1 AND `uid` IN(100,10000,90000)
g.Model("user").Where(g.Map{
    "gender": 1,
    "uid":    g.Slice{100, 10000, 90000},
}).All()
```

使用 `struct` 参数类型，注意查询条件的顺序与 `struct` 的属性定义顺序一致：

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

为保证安全性与易用性，当传递的 `slice` 参数为空切片时，查询不会报错，而是自动转换为恒假条件 `0=1`；当参数为 `nil` 时，转换为 `IS NULL`：

```go
// SELECT * FROM `user` WHERE 0=1
g.Model("user").Where("uid", g.Slice{}).All()
// SELECT * FROM `user` WHERE `uid` IS NULL
g.Model("user").Where("uid", nil).All()
```

`ORM` 同时提供了常用条件方法 `WhereIn` / `WhereNotIn` / `WhereOrIn` / `WhereOrNotIn`，用于便捷构建 `IN` 查询条件。方法定义如下：

```go
func (m *Model) WhereIn(column string, in any) *Model
func (m *Model) WhereNotIn(column string, in any) *Model
func (m *Model) WhereOrIn(column string, in any) *Model
func (m *Model) WhereOrNotIn(column string, in any) *Model
```

使用示例：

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

## `like` 查询

```go
// SELECT * FROM `user` WHERE name like '%john%'
g.Model("user").Where("name like ?", "%john%").All()
// SELECT * FROM `user` WHERE birthday like '1990-%'
g.Model("user").Where("birthday like ?", "1990-%").All()
```

`ORM` 提供了常用条件方法 `WhereLike` / `WhereNotLike` / `WhereOrLike` / `WhereOrNotLike`，用于便捷构建 `LIKE` 查询条件。方法定义如下：

```go
func (m *Model) WhereLike(column string, like string) *Model
func (m *Model) WhereNotLike(column string, like any) *Model
func (m *Model) WhereOrLike(column string, like any) *Model
func (m *Model) WhereOrNotLike(column string, like any) *Model
```

使用示例：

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

## `min/max/avg/sum` 统计查询

### 1. 直接在 `Fields` 中使用聚合表达式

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

### 2. 快捷统计执行方法 `Min` / `Max` / `Avg` / `Sum`

`ORM` 提供了快捷统计方法，直接执行查询并返回 `float64` 统计值：

```go
func (m *Model) Min(column string) (float64, error)
func (m *Model) Max(column string) (float64, error)
func (m *Model) Avg(column string) (float64, error)
func (m *Model) Sum(column string) (float64, error)
```

使用示例：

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

### 3. 聚合列拼接方法 `FieldSum` / `FieldMin` / `FieldMax` / `FieldAvg`

当需要在同一次查询中组合普通字段与多个聚合统计列（尤其是配合 `Group` 分组查询或 `Scan` 映射到结构体）时，可以使用 `Field*` 系列链式方法。它们会将格式化后的聚合列追加到查询字段列表中，并支持通过可选参数 `as` 指定列别名：

```go
func (m *Model) FieldSum(column string, as ...string) *Model
func (m *Model) FieldMin(column string, as ...string) *Model
func (m *Model) FieldMax(column string, as ...string) *Model
func (m *Model) FieldAvg(column string, as ...string) *Model
```

使用示例：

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

## `count` 查询

```go
// SELECT COUNT(1) FROM `user` WHERE `birthday`='1990-10-01'
g.Model("user").Where("birthday", "1990-10-01").Count()
// SELECT COUNT(uid) FROM `user` WHERE `birthday`='1990-10-01'
g.Model("user").Fields("uid").Where("birthday", "1990-10-01").Count()
```

`ORM` 同时提供了按指定列统计的 `CountColumn` 方法，以及用于拼接 `COUNT(column)` 查询列的 `FieldCount` 方法：

```go
func (m *Model) CountColumn(column string) (int, error)
func (m *Model) FieldCount(column string, as ...string) *Model
```

使用示例：

```go
// 立即执行统计并返回条数：SELECT COUNT(`uid`) FROM `user` WHERE `birthday`='1990-10-01'
g.Model("user").Where("birthday", "1990-10-01").CountColumn("uid")

// 在分组查询中拼接带别名的 COUNT 列：SELECT `status`,COUNT(`id`) AS `total` FROM `order` GROUP BY `status`
g.Model("order").Fields("status").FieldCount("id", "total").Group("status").All()
```

## `distinct` 查询

```go
// SELECT DISTINCT uid,name FROM `user`
g.Model("user").Fields("DISTINCT uid,name").All()
// SELECT COUNT(DISTINCT uid,name) FROM `user`
g.Model("user").Fields("DISTINCT uid,name").Count()
```

`ORM` 同时提供了字段唯一性过滤标记方法 `Distinct`。方法定义如下：

```go
func (m *Model) Distinct() *Model
```

使用示例：

```go
// SELECT COUNT(DISTINCT `name`) FROM `user`
g.Model("user").Distinct().CountColumn("name")

// SELECT COUNT(DISTINCT uid,name) FROM `user`
g.Model("user").Distinct().CountColumn("uid,name")

// SELECT DISTINCT group,age FROM `user`
g.Model("user").Fields("group, age").Distinct().All()
```

## `between` 查询

```go
// SELECT * FROM `user` WHERE age between 18 and 20
g.Model("user").Where("age between ? and ?", 18, 20).All()
```

`ORM` 提供了常用条件方法 `WhereBetween` / `WhereNotBetween` / `WhereOrBetween` / `WhereOrNotBetween`，用于便捷构建 `BETWEEN` 查询条件。方法定义如下：

```go
func (m *Model) WhereBetween(column string, min, max any) *Model
func (m *Model) WhereNotBetween(column string, min, max any) *Model
func (m *Model) WhereOrBetween(column string, min, max any) *Model
func (m *Model) WhereOrNotBetween(column string, min, max any) *Model
```

使用示例：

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

## `null` 查询

`ORM` 提供了常用条件方法 `WhereNull` / `WhereNotNull` / `WhereOrNull` / `WhereOrNotNull`，用于便捷构建 `NULL` 查询条件。方法定义如下：

```go
func (m *Model) WhereNull(columns ...string) *Model
func (m *Model) WhereNotNull(columns ...string) *Model
func (m *Model) WhereOrNull(columns ...string) *Model
func (m *Model) WhereOrNotNull(columns ...string) *Model
```

使用示例：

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

同时，这几个方法的参数支持多个字段输入，例如：

```go
// SELECT * FROM `user` WHERE (`created_at`>'2021-05-01 00:00:00') AND (`inviter` IS NULL) AND (`creator` IS NULL)
g.Model("user").Where("created_at>?", gtime.New("2021-05-01")).WhereNull("inviter", "creator").All()
```
