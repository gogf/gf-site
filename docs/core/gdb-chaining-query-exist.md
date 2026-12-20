---
title: "ORM查询-Exist"
url: "https://goframe.org/docs/core/gdb-chaining-query-exist"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-exist.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-13"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM组件中Model.Exist方法的作用、方法签名、底层SELECT 1与LIMIT 1查询优化原理以及MySQL示例表结构与使用方式，帮助开发者高效判断满足指定Where条件的数据记录是否存在，避免查询完整数据行带来的额外网络与内存开销。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "Exist", "Model.Exist", "存在性判断", "数据查询", "SELECT 1", "LIMIT 1", "MySQL表结构", "Where条件", "链式操作", "查询优化", "Go语言"]
---

# ORM查询-Exist

## 基本介绍

`Exist` 方法用于高效地判断满足指定 `Where` 条件的数据记录是否存在，而无需查询并返回完整的数据行。底层通过 `SELECT 1 ... LIMIT 1` 实现，命中首条记录即刻停止扫描，显著降低数据库 I/O 与网络传输开销。

### 方法定义

```go
// Exist does "SELECT 1 FROM ... LIMIT 1" statement for the model.
// The optional parameter `where` is the same as the parameter of Model.Where function,
// see Model.Where.
func (m *Model) Exist(where ...any) (bool, error)
```

`Exist` 支持先通过 `Where` 等方法构建查询条件，也支持将条件直接作为 `where` 参数传入。

## 示例表结构

以下示例代码使用如下 `MySQL` 表结构：

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## 使用示例

### 与完整查询对比

查询完整数据：

```go
// SELECT * FROM `user` WHERE (id > 1)
all, err := g.Model("user").Where("id > ?", 1).All()
```

使用 `Exist` 判断是否存在：

```go
// SELECT 1 FROM `user` WHERE (id > 1) LIMIT 1
exist, err := g.Model("user").Where("id > ?", 1).Exist()
```

### 直接传入条件参数

`Exist` 同样支持直接传入与 `Where` 相同格式的条件参数：

```go
// SELECT 1 FROM `user` WHERE (id > 1) LIMIT 1
exist, err := g.Model("user").Exist("id > ?", 1)

// SELECT 1 FROM `user` WHERE `name`='john' LIMIT 1
exist, err = g.Model("user").Exist("name", "john")
```

可以看到，底层使用 `SELECT 1 ... LIMIT 1` 执行查询：若满足条件的记录存在，数据库返回 `1`，`Exist` 返回 `true`；若无匹配记录，则返回 `false`。

:::tip
如果数据表定义了软删除字段（例如 `deleted_at`），且未调用 `Unscoped()`，ORM 会自动追加软删除过滤条件（例如 ``AND `deleted_at` IS NULL`` 或 ``AND `deleted_at`=0``），详见 [ORM链式操作-时间维护](https://goframe.org/docs/core/gdb-chaining-soft-time)。
:::

## 相关阅读

- [ORM查询-常用查询方法](https://goframe.org/docs/core/gdb-chaining-query-all-one-array-value-count)
- [ORM查询-Where条件](https://goframe.org/docs/core/gdb-chaining-query-where)
