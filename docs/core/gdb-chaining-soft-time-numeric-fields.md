---
title: "时间维护-整型字段"
url: "https://goframe.org/docs/core/gdb-chaining-soft-time-numeric-fields"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-soft-time-numeric-fields.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-13"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM链式操作中整型时间字段（created_at、updated_at、deleted_at）的自动维护机制，包括秒级时间戳自动填充、软删除条件deleted_at=0、多表联表查询软删除拼接、更新操作行为以及通过SoftTimeOption调整时间粒度的方法。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "时间维护", "整型字段", "时间戳", "created_at", "updated_at", "deleted_at", "软删除", "Insert", "InsertIgnore", "Save", "Update", "Delete", "联表查询", "SoftTimeOption"]
---

# 时间维护-整型字段

从 `v2.8` 版本开始，如果时间字段 `created_at`、`updated_at`、`deleted_at` 为整型字段，ORM 组件会自动识别支持，并默认写入**秒级的时间戳**数值。

## 示例 SQL

这是后续示例代码中用到的 `MySQL` 表结构。

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  `status` tinyint DEFAULT 0,
  `created_at` int(10) unsigned DEFAULT NULL,
  `updated_at` int(10) unsigned DEFAULT NULL,
  `deleted_at` int(10) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `user_detail` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `address` varchar(45) NOT NULL,
  `created_at` int(10) unsigned DEFAULT NULL,
  `updated_at` int(10) unsigned DEFAULT NULL,
  `deleted_at` int(10) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

:::tip
如果您尝试测试查看 `ORM` 操作执行的 `SQL` 语句，建议打开 `debug` 模式（相关文档：[调试模式](https://goframe.org/docs/core/gdb-senior-debugging)），`SQL` 语句将会自动打印到日志输出。
:::

## `created_at` 写入时间

在执行 `Insert`/`InsertAndGetId`/`InsertIgnore`/`Save` 方法（包括通过 `Data` 传入切片并结合 `Batch` 执行批量写入）时会自动写入该时间（同时整型 `deleted_at` 自动初始化为 `0`），随后的更新/删除操作不会引起 `created_at` 字段内容的改变。

:::warning
需要注意的是，`Replace` 方法也会更新 `created_at` 字段，因为该操作相当于删除已存在的旧数据并重新写入一条数据。
:::

```go
// INSERT INTO `user`(`name`,`created_at`,`updated_at`,`deleted_at`) VALUES('john',1731481488,1731481488,0)
g.Model("user").Data(g.Map{"name": "john"}).Insert()

// INSERT IGNORE INTO `user`(`id`,`name`,`created_at`,`updated_at`,`deleted_at`) VALUES(10000,'john',1731481518,1731481518,0)
g.Model("user").Data(g.Map{"id": 10000, "name": "john"}).InsertIgnore()

// REPLACE INTO `user`(`id`,`name`,`created_at`,`updated_at`,`deleted_at`) VALUES(10000,'john',1731481747,1731481747,0)
g.Model("user").Data(g.Map{"id": 10000, "name": "john"}).Replace()

// INSERT INTO `user`(`id`,`name`,`created_at`,`updated_at`,`deleted_at`) VALUES(10001,'john',1731481766,1731481766,0) ON DUPLICATE KEY UPDATE `id`=VALUES(`id`),`name`=VALUES(`name`),`updated_at`=VALUES(`updated_at`),`deleted_at`=VALUES(`deleted_at`)
g.Model("user").Data(g.Map{"id": 10001, "name": "john"}).Save()
```

## `deleted_at` 数据软删除

当软删除字段存在时（即 `deleted_at` 字段存在时），调用 `Delete` 会自动写入当前秒级时间戳，且所有的查询与更新语句都将会自动加上 `` `deleted_at`=0 `` 的条件。

```go
// UPDATE `user` SET `deleted_at`=1731481948 WHERE (`id`=10) AND `deleted_at`=0
g.Model("user").Where("id", 10).Delete()
```

查询的时候会自动附加软删除过滤条件，例如：

```go
// SELECT * FROM `user` WHERE (id>1) AND `deleted_at`=0
g.Model("user").Where("id>?", 1).All()
```

可以看到，当数据表中存在整型 `deleted_at` 字段时，所有涉及到该表的查询操作都将自动加上 `` `deleted_at`=0 `` 的条件。如果需要忽略软删除条件查询或执行物理硬删除，可以同样使用 `Unscoped()`（详见 [时间维护-基本使用](https://goframe.org/docs/core/gdb-chaining-soft-time-example)）。

## `updated_at` 更新时间

在执行 `Update`/`UpdateAndGetAffected`/`Save` 方法时会自动写入或更新该时间。需要注意的是，`Replace` 方法也会更新该字段，因为该操作相当于删除已存在的旧数据并重新写入一条数据。

:::info
如果同时存在 `deleted_at` 软删除字段，那么 `Update` 更新操作语句中同样会自动出现 `` `deleted_at`=0 `` 的条件。
:::

```go
// UPDATE `user` SET `name`='john guo',`updated_at`=1731481821 WHERE (`name`='john') AND `deleted_at`=0
g.Model("user").Data(g.Map{"name": "john guo"}).Where("name", "john").Update()

// UPDATE `user` SET `status`=1,`updated_at`=1731481895 WHERE `deleted_at`=0 ORDER BY `id` ASC LIMIT 10
g.Model("user").Data("status", 1).OrderAsc("id").Limit(10).Update()

// INSERT INTO `user`(`id`,`name`,`created_at`,`updated_at`,`deleted_at`) VALUES(1,'john guo',1731481915,1731481915,0) ON DUPLICATE KEY UPDATE `id`=VALUES(`id`),`name`=VALUES(`name`),`updated_at`=VALUES(`updated_at`),`deleted_at`=VALUES(`deleted_at`)
g.Model("user").Data(g.Map{"id": 1, "name": "john guo"}).Save()
```

## 联表查询的场景

如果关联查询的多张表都启用了整型软删除特性（例如本例中 `user` 表与 `user_detail` 表均包含整型 `deleted_at` 字段），条件语句中会自动追加所有相关表的软删除时间判断：

```go
// SELECT * FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE (`u`.`id`=10) AND `u`.`deleted_at`=0 AND `ud`.`deleted_at`=0 LIMIT 1
g.Model("user", "u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 10).One()
```

## 控制写入时间粒度

本章节的整型时间字段默认写入秒级时间戳。如果希望自定义写入的时间粒度（例如写入毫秒级、微秒级或纳秒级时间戳），可以使用 [SoftTimeOption](https://goframe.org/docs/core/gdb-chaining-soft-time-option)。
