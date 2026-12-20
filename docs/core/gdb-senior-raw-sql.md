---
title: "ORM高级特性-RawSQL"
url: "https://goframe.org/docs/core/gdb-senior-raw-sql"
markdown_url: "https://goframe.org/docs/core/gdb-senior-raw-sql.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架ORM中使用gdb.Raw类型的RawSQL高级特性，说明如何将原始SQL片段或数据库函数直接嵌入到Insert、Update、Select/Where、Fields、Order以及OnDuplicate(Save)等链式操作中，同时纠正普通字符串传参导致的字段类型错误问题并提示SQL注入防范要点。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "RawSQL", "SQL注入", "gdb.Raw", "数据插入", "数据更新", "数据查询", "Fields", "Order", "OnDuplicate", "Save", "Upsert", "预处理模式", "SQL片段"]
---

# ORM高级特性-RawSQL

由于 `ORM` 的安全性保障，所有输入的参数在底层都将使用预处理模式执行，防止常见的 `SQL` 注入风险。但在部分场景中，我们期望在生成的 `SQL` 语句中直接嵌入原始 `SQL` 片段或数据库函数（如 `now()`、`FIELD(...)`、`CONCAT(...)`、表达式计算等），此时可以使用 `ORM` 提供的 `RawSQL` 特性，通过 `gdb.Raw` 类型（定义为 `type Raw string`）来实现。

`gdb.Raw` 类型的参数将会直接作为 `SQL` 片段嵌入到提交到底层的 `SQL` 语句中，不会被自动转换为字符串字面量，也不会被当作预处理占位符参数，在 `Fields`、`Order` 等子句中同样不会被自动添加标识符引号。

:::warning
`gdb.Raw` 会绕过参数预处理与自动转义机制。请**切勿将不可信的外部用户输入直接拼接后传入 `gdb.Raw`**，否则会引入 `SQL` 注入安全风险！
:::

## 在 `Insert` 中使用 `RawSQL`

如果不使用 `gdb.Raw`，字符串 `"id+2"` 和 `"now()"` 会被当作普通字符串参数提交给数据库：

```go
// INSERT INTO `user`(`id`,`passport`,`password`,`nickname`,`create_time`) VALUES('id+2','john','123456','JohnGuo','now()')
g.Model("user").Data(g.Map{
    "id":          "id+2",
    "passport":    "john",
    "password":    "123456",
    "nickname":    "JohnGuo",
    "create_time": "now()",
}).Insert()
// 执行报错（以 MySQL 严格模式为例）：字符串 'id+2' / 'now()' 无法写入整型或时间类型字段，
// 如 Error 1366 (HY000): Incorrect integer value: 'id+2' for column 'id'
// 或 Error 1292 (22000): Incorrect datetime value: 'now()' for column 'create_time'
```

使用 `gdb.Raw` 改造后，`id+2` 与 `now()` 会直接作为 `SQL` 表达式与函数嵌入：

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

## 在 `Update` 中使用 `RawSQL`

不使用 `gdb.Raw` 时，`"login_count+1"` 和 `"now()"` 会被作为字符串值赋给对应列：

```go
// UPDATE `user` SET `login_count`='login_count+1',`update_time`='now()' WHERE `id`=1
g.Model("user").Data(g.Map{
    "login_count": "login_count+1",
    "update_time": "now()",
}).Where("id", 1).Update()
// 执行报错（以 MySQL 严格模式为例）：字段类型不匹配，无法将字符串 'login_count+1' / 'now()' 写入整型或时间字段
```

使用 `gdb.Raw` 改造后：

```go
// UPDATE `user` SET `login_count`=login_count+1,`update_time`=now() WHERE `id`=1
g.Model("user").Data(g.Map{
    "login_count": gdb.Raw("login_count+1"),
    "update_time": gdb.Raw("now()"),
}).Where("id", 1).Update()
```

## 在 `Select` / `Where` 中使用 `RawSQL`

不使用 `gdb.Raw` 时，时间函数 `"now()"` 将会被转换为字符串作为预处理参数执行：

```go
// SELECT * FROM `user` WHERE `created_at`<'now()'
g.Model("user").WhereLT("created_at", "now()").All()
```

使用 `gdb.Raw` 改造后：

```go
// SELECT * FROM `user` WHERE `created_at`<now()
g.Model("user").WhereLT("created_at", gdb.Raw("now()")).All()
```

## 在 `Fields` 中使用 `RawSQL`

`Model.Fields()` 支持直接传入 `gdb.Raw`（或 `*gdb.Raw`）作为单参数，跳过表字段过滤与标识符引号包裹，适用于查询常量值（如存在性检测 `SELECT 1`）或自定义 `SQL` 列表达式：

```go
// SELECT 1 FROM `user` WHERE `id`=2 LIMIT 1
g.Model("user").Fields(gdb.Raw("1")).Where("id", 2).One()

// SELECT CONCAT(`passport`, '-', `nickname`) AS `display_name` FROM `user`
g.Model("user").Fields(gdb.Raw("CONCAT(`passport`, '-', `nickname`) AS `display_name`")).All()

// 与普通字段组合使用时，可通过链式多次调用 Fields 追加：
// SELECT `id`,1 AS `flag` FROM `user`
g.Model("user").Fields("id").Fields(gdb.Raw("1 AS `flag`")).All()
```

:::tip
在 `Model.Fields(...)` 内部实现中，仅当单次调用传入 **1 个参数** 且类型为 `gdb.Raw` / `*gdb.Raw` 时会跳过字段名映射与过滤逻辑。如需同时查询常规表字段和原始 `SQL` 表达式，建议拆分为多次链式调用 `.Fields("id", "nickname").Fields(gdb.Raw(...))`。
:::

## 在 `Order` 中使用 `RawSQL`

`Model.Order(orderBy ...any)` 原生支持 `gdb.Raw` / `*gdb.Raw`，会直接将原始表达式拼接到 `ORDER BY` 子句中而不做引号转义，非常适合 `MySQL` 自定义顺序排序（`FIELD(...)`）或显式指定 `ORDER BY NULL` 等场景：

```go
// SELECT * FROM `user` ORDER BY FIELD(id, 3, 1, 2)
g.Model("user").Order(gdb.Raw("FIELD(id, 3, 1, 2)")).All()

// SELECT * FROM `user` ORDER BY NULL
g.Model("user").Order(gdb.Raw("NULL")).All()
```

## 在 `OnDuplicate` 中使用 `RawSQL`

在执行 `Save()`（即 `Upsert` / `ON DUPLICATE KEY UPDATE`）时，`Model.OnDuplicate()` 支持以下两种方式结合 `gdb.Raw` 编写自定义冲突更新逻辑：

1. **在 `Map` 的值中使用 `gdb.Raw`**：针对指定列编写自定义更新表达式（默认非 `Raw` 的字符串值会被格式化为 `col=VALUES(val)`）：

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

2. **直接传入整个 `gdb.Raw` 片段**：完全自定义 `ON DUPLICATE KEY UPDATE` 后的更新子句：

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
请区分 `gdb.Raw("...")` 类型与 `db.Raw(rawSql, args...)` 方法：`gdb.Raw` 是用于嵌入原始 `SQL` 片段的字符串类型，而 `db.Raw()` / `tx.Raw()` 用于直接基于一条原生 `SQL` 语句创建 `*gdb.Model` 对象。
:::
