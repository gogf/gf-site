---
title: "时间维护-基本使用"
url: "https://goframe.org/docs/core/gdb-chaining-soft-time-example"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-soft-time-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM链式操作中datetime类型时间字段的基本使用方法，包括created_at写入时间、updated_at更新时间、deleted_at数据软删除、多表联表查询的软删除条件拼接，以及使用Unscoped忽略时间特性和执行物理硬删除的完整示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "时间维护", "软删除", "物理删除", "created_at", "updated_at", "deleted_at", "Insert", "InsertIgnore", "Save", "Update", "Delete", "联表查询", "Unscoped", "datetime"]
---

# 时间维护-基本使用

以下的示例中，我们默认示例中的数据表均包含了 `created_at`、`updated_at`、`deleted_at` 这 3 个字段，并且字段类型为 `datetime`。

## 示例 SQL

这是后续示例代码中用到的 `MySQL` 表结构。

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  `status` tinyint DEFAULT 0,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `user_detail` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `address` varchar(45) NOT NULL,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

:::tip
- 如果您选择使用时间字段类型（如 `datetime`、`timestamp`、`date`、`time`），需要将 `deleted_at` 字段设置为允许为 `NULL`，这样软删除过滤条件（`IS NULL`）才能正常起作用。
- 如果您尝试测试查看 `ORM` 操作执行的 `SQL` 语句，建议打开 `debug` 模式（相关文档：[调试模式](https://goframe.org/docs/core/gdb-senior-debugging)），`SQL` 语句将会自动打印到日志输出。
:::

## `created_at` 写入时间

在执行 `Insert`/`InsertAndGetId`/`InsertIgnore`/`Save` 方法（包括通过 `Data` 传入切片并结合 `Batch` 执行批量写入）时会自动写入 `created_at` 时间，随后的 `Update`/`Delete` 操作不会引起 `created_at` 字段内容的改变。

:::warning
需要注意的是，`Replace` 方法也会更新 `created_at` 字段，因为 `REPLACE INTO` 相当于删除已存在的旧数据并重新写入一条新数据。
:::

```go
// INSERT INTO `user`(`name`,`created_at`,`updated_at`) VALUES('john','2020-06-06 21:00:00','2020-06-06 21:00:00')
g.Model("user").Data(g.Map{"name": "john"}).Insert()

// INSERT IGNORE INTO `user`(`id`,`name`,`created_at`,`updated_at`) VALUES(10000,'john','2020-06-06 21:00:00','2020-06-06 21:00:00')
g.Model("user").Data(g.Map{"id": 10000, "name": "john"}).InsertIgnore()

// REPLACE INTO `user`(`id`,`name`,`created_at`,`updated_at`) VALUES(10000,'john','2020-06-06 21:00:00','2020-06-06 21:00:00')
g.Model("user").Data(g.Map{"id": 10000, "name": "john"}).Replace()

// INSERT INTO `user`(`id`,`name`,`created_at`,`updated_at`) VALUES(10001,'john','2020-06-06 21:00:00','2020-06-06 21:00:00') ON DUPLICATE KEY UPDATE `id`=VALUES(`id`),`name`=VALUES(`name`),`updated_at`=VALUES(`updated_at`)
g.Model("user").Data(g.Map{"id": 10001, "name": "john"}).Save()
```

## `deleted_at` 数据软删除

当软删除字段存在时（即 `deleted_at` 字段存在时），调用 `Delete` 会自动转换为更新 `deleted_at` 的软删除语句，并且所有的查询和更新语句都将会自动加上 `deleted_at` 的过滤条件。

```go
// UPDATE `user` SET `deleted_at`='2020-06-06 21:00:00' WHERE (`id`=10) AND `deleted_at` IS NULL
g.Model("user").Where("id", 10).Delete()
```

查询的时候会自动附加软删除过滤条件，例如：

```go
// SELECT * FROM `user` WHERE (id>1) AND `deleted_at` IS NULL
g.Model("user").Where("id>?", 1).All()
```

可以看到，当数据表中存在 `deleted_at` 字段时，所有涉及到该表的查询操作都将自动加上 `` `deleted_at` IS NULL `` 的条件。

## `updated_at` 更新时间

在执行 `Update`/`UpdateAndGetAffected`/`Save` 方法时会自动写入或更新 `updated_at` 时间。

:::warning
需要注意的是，`Replace` 方法也会更新该字段，因为该操作相当于删除已存在的旧数据并重新写入一条数据。另外，如果表中同时存在 `deleted_at` 软删除字段，`Update` 语句中同样会自动附加 `deleted_at` 条件。
:::

```go
// UPDATE `user` SET `name`='john guo',`updated_at`='2020-06-06 21:00:00' WHERE (`name`='john') AND `deleted_at` IS NULL
g.Model("user").Data(g.Map{"name": "john guo"}).Where("name", "john").Update()

// UPDATE `user` SET `status`=1,`updated_at`='2020-06-06 21:00:00' WHERE `deleted_at` IS NULL ORDER BY `id` ASC LIMIT 10
g.Model("user").Data("status", 1).OrderAsc("id").Limit(10).Update()

// INSERT INTO `user`(`id`,`name`,`created_at`,`updated_at`) VALUES(1,'john guo','2020-12-29 20:16:14','2020-12-29 20:16:14') ON DUPLICATE KEY UPDATE `id`=VALUES(`id`),`name`=VALUES(`name`),`updated_at`=VALUES(`updated_at`)
g.Model("user").Data(g.Map{"id": 1, "name": "john guo"}).Save()
```

:::info
执行 `Save` 时，`INSERT INTO` 子句会同时填充 `created_at` 和 `updated_at`；但在冲突更新子句 `ON DUPLICATE KEY UPDATE` 中，ORM 会自动跳过 `created_at`，仅更新 `updated_at` 等其他字段，从而保证已有记录的创建时间不被篡改。
:::

## 联表查询的场景

如果关联查询的多张表都启用了软删除特性（例如本例中 `user` 表与 `user_detail` 表均包含 `deleted_at` 字段），`WHERE` 条件语句中会自动附加所有启用软删除的相关表的软删除时间判断：

```go
// SELECT * FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE (`u`.`id`=10) AND `u`.`deleted_at` IS NULL AND `ud`.`deleted_at` IS NULL LIMIT 1
g.Model("user", "u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 10).One()
```

如果联表查询中仅部分表包含 `deleted_at` 字段，ORM 只会为包含软删除字段的表追加对应条件。

## `Unscoped` 忽略时间特性

`Unscoped` 用于在链式操作中忽略自动时间维护与软删除特性（对查询、写入、更新、删除操作均有效）。例如，使用 `Unscoped` 查询包含已软删除的记录，或执行**物理硬删除**：

```go
// 忽略软删除过滤条件，查询全部记录
// SELECT * FROM `user` WHERE (id>1)
g.Model("user").Unscoped().Where("id>?", 1).All()

// 联表查询中忽略所有表的软删除过滤条件
// SELECT * FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE (`u`.`id`=10) LIMIT 1
g.Model("user", "u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 10).Unscoped().One()

// 忽略软删除特性，执行物理硬删除
// DELETE FROM `user` WHERE (`id`=10)
g.Model("user").Unscoped().Where("id", 10).Delete()
```
