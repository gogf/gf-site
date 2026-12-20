---
title: "ORM查询-Union/UnionAll"
url: "https://goframe.org/docs/core/gdb-chaining-query-union"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-union.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM组件中Union和UnionAll组合查询的用法，涵盖Core.Union/UnionAll与Model.Union/UnionAll的方法签名、去重与不去重行为差异、结合dao的v2标准链式写法、子查询与外层排序分页示例以及使用注意事项。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "Union", "UnionAll", "Core.Union", "Core.UnionAll", "Model.Union", "Model.UnionAll", "组合查询", "链式操作", "DAO查询", "去重查询", "MySQL", "SQL"]
---

# ORM查询-Union/UnionAll

## 基本介绍

`GoFrame ORM` 组件支持 `Union` 与 `UnionAll` 组合查询操作，用于将两个及以上 `SELECT` 语句的结果集合并为一个结果集。关于 `UNION` / `UNION ALL` 的 SQL 规范，可参考 MySQL 官方文档：[https://dev.mysql.com/doc/refman/8.0/en/union.html](https://dev.mysql.com/doc/refman/8.0/en/union.html)。

在 `gdb` 中，既可以通过数据库对象（`DB`/`*Core`）直接调用 `Union`/`UnionAll`，也可以在链式模型对象（`*Model`）上调用同名的 `Union`/`UnionAll` 方法，返回的新 `*Model` 可继续链式拼接 `OrderDesc`、`Limit`、`Page`、`Count`、`All`、`Scan` 等查询操作。

## 方法定义

### `DB` / `Core` 方法

```go
// Union does "(SELECT xxx FROM xxx) UNION (SELECT xxx FROM xxx) ..." statement.
func (c *Core) Union(unions ...*Model) *Model

// UnionAll does "(SELECT xxx FROM xxx) UNION ALL (SELECT xxx FROM xxx) ..." statement.
func (c *Core) UnionAll(unions ...*Model) *Model
```

### `Model` 链式方法

```go
// Union does "(SELECT xxx FROM xxx) UNION (SELECT xxx FROM xxx) ..." statement for the model.
func (m *Model) Union(unions ...*Model) *Model

// UnionAll does "(SELECT xxx FROM xxx) UNION ALL (SELECT xxx FROM xxx) ..." statement for the model.
func (m *Model) UnionAll(unions ...*Model) *Model
```

:::note
`Model.Union` 与 `Model.UnionAll` 内部直接委托给 `m.db.Union(unions...)` / `m.db.UnionAll(unions...)`，**仅合并参数 `unions` 中传入的 `*Model` 子查询**，不会将调用者 `m` 自身作为查询分支加入结果中。同时，返回的 `*Model` 基于组合后的原始 SQL 构建，外层可继续调用 `Order`、`Limit`、`Page`、`Count`、`All`、`Scan` 等方法。
:::

## `Union`

使用 `Union` 操作符，多个 `SELECT` 语句的合并结果会自动去除重复行。

### 使用 `DB` 对象

```go
// 获取默认配置的数据库对象（配置名称为 "default"）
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

### 结合 `dao` 链式操作

在 `GoFrame v2` 中，使用 `dao` 时需先调用 `Ctx(ctx)` 获取 `*gdb.Model`，并通过方法 `Columns()` 获取列名常量：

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

使用 `UnionAll` 操作符，多个 `SELECT` 语句的合并结果会保留全部数据，不进行去重，查询性能通常优于 `Union`。

### 使用 `DB` 对象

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

### 结合 `dao` 链式操作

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

## 子查询分支排序与分页

如果需要在单个 `UNION` 分支内排序或限制条数，可直接在对应的子 `*Model` 上调用 `OrderDesc`、`Limit` 等方法；外层返回的 `*Model` 也支持继续分页或统计总数：

```go
db := g.DB()

all, count, err := db.UnionAll(
	db.Model("user").Where("status", 1).OrderDesc("id").Limit(10),
	db.Model("user").Where("status", 2).OrderDesc("id").Limit(10),
).OrderDesc("id").Page(1, 5).AllAndCount(false)
// 统计总数：
// SELECT COUNT(1) FROM ((SELECT * FROM `user` WHERE `status`=1 ORDER BY `id` DESC LIMIT 10) UNION ALL (SELECT * FROM `user` WHERE `status`=2 ORDER BY `id` DESC LIMIT 10)) AS T
// 分页查询：
// (SELECT * FROM `user` WHERE `status`=1 ORDER BY `id` DESC LIMIT 10) UNION ALL (SELECT * FROM `user` WHERE `status`=2 ORDER BY `id` DESC LIMIT 10) ORDER BY `id` DESC LIMIT 0,5
```

## 相关阅读

- [ORM查询-子查询特性](https://goframe.org/docs/core/gdb-chaining-query-sub-query)
- [ORM查询-分页与分块查询](https://goframe.org/docs/core/gdb-chaining-query-page-chunk)
- [ORM查询-AllAndCount](https://goframe.org/docs/core/gdb-chaining-query-all-and-count)
