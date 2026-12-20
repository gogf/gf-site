---
title: "ORM链式操作-更新删除"
url: "https://goframe.org/docs/core/gdb-chaining-update-delete"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-update-delete.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在 GoFrame 框架中进行 ORM 链式操作的数据更新与删除，涵盖 Update、UpdateAndGetAffected 与 Delete 方法的 Where 安全校验、Counter 字段数值更新、Increment 与 Decrement 自增自减方法、gdb.Raw 原生 SQL 表达式嵌入以及软删除特性说明，帮助开发者安全高效地操作数据库。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "ORM链式操作", "数据更新", "数据删除", "Update", "UpdateAndGetAffected", "Delete", "Where条件", "Counter特性", "Increment", "Decrement", "自增自减", "RawSQL", "软删除"]
---

# ORM链式操作-更新删除

:::warning
为保证生产环境数据安全、防止误操作， `Update` 及 `Delete` 方法必须带有 `Where` 条件才能提交执行，否则将会返回错误，错误信息如： `there should be WHERE condition statement for UPDATE operation` 或 `there should be WHERE condition statement for DELETE operation`。 `GoFrame` 是一款面向企业生产级别的框架，各个模块在工程安全细节上均有严格校验。
:::

## `Update` 更新方法

`Update` 用于数据的更新，通常结合 `Data` 及 `Where` 方法共同使用。 `Data` 方法用于指定需要更新的数据， `Where` 方法用于指定更新的条件范围。同时， `Update` 方法也支持直接传递数据和条件参数。

方法定义：

```go
func (m *Model) Update(dataAndWhere ...any) (result sql.Result, err error)
```

使用示例：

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

也可以直接给 `Update` 方法传递 `data` 及 `where` 参数：

```go
// UPDATE `user` SET `name`='john guo' WHERE `name`='john'
g.Model("user").Update(g.Map{"name": "john guo"}, "name", "john")
g.Model("user").Update("name='john guo'", "name", "john")

// UPDATE `user` SET `status`=1 WHERE 1
g.Model("user").Update("status=1", 1)
g.Model("user").Update(g.Map{"status": 1}, 1)
```

### `UpdateAndGetAffected` 获取受影响行数

如果需要直接获取更新操作所影响的行数，可以使用 `UpdateAndGetAffected` 便捷方法，它会在执行 `Update` 后自动调用 `result.RowsAffected()` 返回受影响的行数：

```go
// UpdateAndGetAffected performs update statement and returns the affected rows number.
func (m *Model) UpdateAndGetAffected(dataAndWhere ...any) (affected int64, err error)
```

使用示例：

```go
// UPDATE `user` SET `status`=1 WHERE `id`=10
affected, err := g.Model("user").Ctx(ctx).
    Data(g.Map{"status": 1}).
    Where("id", 10).
    UpdateAndGetAffected()

// 也可以直接传递 data 与 where 参数
affected, err = g.Model("user").Ctx(ctx).
    UpdateAndGetAffected(g.Map{"status": 1}, "id", 10)
```

## `Counter` 更新特性

可以使用 `gdb.Counter` 类型参数对特定字段进行原子数值增减操作（`Value` 为正数时增加，为负数时减少）。

`Counter` 数据结构定义：

```go
// Counter is the type for update count.
type Counter struct {
    // Field is the field name.
    Field string

    // Value is the value.
    Value float64
}
```

`Counter` 使用示例，字段自身自增：

```go
updateData := g.Map{
    "views": &gdb.Counter{
        Field: "views",
        Value: 1,
    },
}
// UPDATE `article` SET `views`=`views`+1 WHERE `id`=1
result, err := g.DB().Update(ctx, "article", updateData, "id", 1)
// 或者使用 Model 链式操作：
// result, err := g.Model("article").Ctx(ctx).Data(updateData).Where("id", 1).Update()
```

`Counter` 也可以基于其他字段的值进行更新，例如：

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

## `Increment/Decrement` 自增/减

我们可以通过 `Increment` 和 `Decrement` 方法便捷地对指定字段执行自增或自减操作，其中 `amount` 参数支持整数或浮点数类型（`any`）。两个方法的定义如下：

```go
// Increment increments a column's value by a given amount.
// The parameter `amount` can be type of float or integer.
func (m *Model) Increment(column string, amount any) (sql.Result, error)

// Decrement decrements a column's value by a given amount.
// The parameter `amount` can be type of float or integer.
func (m *Model) Decrement(column string, amount any) (sql.Result, error)
```

使用示例：

```go
// UPDATE `article` SET `views`=`views`+10000 WHERE `id`=1
g.Model("article").Where("id", 1).Increment("views", 10000)
// UPDATE `article` SET `views`=`views`-10000 WHERE `id`=1
g.Model("article").Where("id", 1).Decrement("views", 10000)
```

## `RawSQL` 语句嵌入

`gdb.Raw` 是字符串类型，该类型的参数将会直接作为 `SQL` 片段嵌入到提交到底层的 `SQL` 语句中，不会被自动转换为字符串参数类型，也不会被当作预处理占位参数。更详细的介绍请参考章节： [ORM高级特性-RawSQL](https://goframe.org/docs/core/gdb-senior-raw-sql)。

如果不使用 `gdb.Raw`，字符串值会被当作普通参数值绑定，无法作为 `SQL` 表达式执行：

```go
// 实际生成的 SQL 会将表达式当作普通字符串字面量处理：
// UPDATE `user` SET `login_count`='login_count+1',`update_time`='now()' WHERE `id`=1
// 当 login_count 为整型或 update_time 为日期时间类型时，执行会触发类型转换错误
g.Model("user").Data(g.Map{
    "login_count": "login_count+1",
    "update_time": "now()",
}).Where("id", 1).Update()
```

使用 `gdb.Raw` 改造后：

```go
// UPDATE `user` SET `login_count`=login_count+1,`update_time`=now() WHERE `id`=1
g.Model("user").Data(g.Map{
    "login_count": gdb.Raw("login_count+1"),
    "update_time": gdb.Raw("now()"),
}).Where("id", 1).Update()
```

## `Delete` 删除方法

`Delete` 方法用于数据的删除，同样必须包含 `Where` 条件，否则会返回 `there should be WHERE condition statement for DELETE operation` 错误。

方法定义：

```go
func (m *Model) Delete(where ...any) (result sql.Result, err error)
```

使用示例：

```go
// DELETE FROM `user` WHERE `uid`=10
g.Model("user").Where("uid", 10).Delete()

// DELETE FROM `user` WHERE `status`=0 ORDER BY `login_time` asc LIMIT 10
g.Model("user").Where("status", 0).Order("login_time asc").Limit(10).Delete()

// 如确需不限条件按排序删除前 10 条记录，应显式传入 Where(1)
// DELETE FROM `user` WHERE 1 ORDER BY `login_time` asc LIMIT 10
g.Model("user").Where(1).Order("login_time asc").Limit(10).Delete()
```

也可以直接给 `Delete` 方法传递 `where` 参数：

```go
// DELETE FROM `user` WHERE `uid`=10
g.Model("user").Delete("uid", 10)
// DELETE FROM `user` WHERE `score` < 60
g.Model("user").Delete("score < ", 60)
```

## 软删除特性

软删除特性请查看章节： [ORM链式操作-时间维护](https://goframe.org/docs/core/gdb-chaining-soft-time)。
