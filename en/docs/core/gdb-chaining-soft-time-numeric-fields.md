---
title: "Time Fields - Integer Fields"
url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time-numeric-fields"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time-numeric-fields.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on using integer time fields (created_at, updated_at, deleted_at) in GoFrame ORM chaining operations, covering automatic Unix second timestamp population, deleted_at=0 soft-delete filtering, multi-table join soft-delete conditions, update behavior, and granularity control with SoftTimeOption."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Time Maintenance", "Integer Fields", "Unix Timestamp", "created_at", "updated_at", "deleted_at", "Soft Delete", "Insert", "InsertIgnore", "Save", "Update", "Delete", "Join Query", "SoftTimeOption"]
---

# Time Fields - Integer Fields

Starting from `v2.8`, if the time fields `created_at`, `updated_at`, and `deleted_at` are integer columns, the ORM component automatically recognizes and supports them, writing **second-level Unix timestamps** by default.

## Example SQL

Here is the `MySQL` table schema used in the subsequent examples.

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
To inspect the actual `SQL` statements executed by `ORM` operations, enable `debug` mode (see [ORM Senior - Debug Mode](https://goframe.org/en/docs/core/gdb-senior-debugging)), and the `SQL` statements will be printed to the log output automatically.
:::

## `created_at` Creation Time

The `created_at` field is automatically written when executing `Insert`/`InsertAndGetId`/`InsertIgnore`/`Save` (including batch inserts using a slice in `Data` with optional `Batch`), while an integer `deleted_at` field is automatically initialized to `0`. Subsequent update or delete operations do not modify `created_at`.

:::warning
Note that the `Replace` method also updates `created_at`, because this operation deletes any existing conflicting row and writes a new record.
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

## `deleted_at` Soft Delete

When a soft-delete column (`deleted_at`) exists, calling `Delete` writes the current Unix second timestamp, and all query and update statements automatically include `` `deleted_at`=0 ``.

```go
// UPDATE `user` SET `deleted_at`=1731481948 WHERE (`id`=10) AND `deleted_at`=0
g.Model("user").Where("id", 10).Delete()
```

Queries automatically include the soft-delete filter condition:

```go
// SELECT * FROM `user` WHERE (id>1) AND `deleted_at`=0
g.Model("user").Where("id>?", 1).All()
```

As shown above, when an integer `deleted_at` column exists in the table, all query operations involving that table automatically add `` `deleted_at`=0 ``. To ignore soft-delete filtering or perform a physical hard delete, use `Unscoped()` (see [Time Fields - Intro](https://goframe.org/en/docs/core/gdb-chaining-soft-time-example)).

## `updated_at` Update Time

The `updated_at` field is automatically populated or updated when executing `Update`/`UpdateAndGetAffected`/`Save`. Note that `Replace` also updates this field because it deletes any existing conflicting row and inserts a new record.

:::info
If the `deleted_at` soft-delete column also exists, `Update` statements automatically include `` `deleted_at`=0 `` as well.
:::

```go
// UPDATE `user` SET `name`='john guo',`updated_at`=1731481821 WHERE (`name`='john') AND `deleted_at`=0
g.Model("user").Data(g.Map{"name": "john guo"}).Where("name", "john").Update()

// UPDATE `user` SET `status`=1,`updated_at`=1731481895 WHERE `deleted_at`=0 ORDER BY `id` ASC LIMIT 10
g.Model("user").Data("status", 1).OrderAsc("id").Limit(10).Update()

// INSERT INTO `user`(`id`,`name`,`created_at`,`updated_at`,`deleted_at`) VALUES(1,'john guo',1731481915,1731481915,0) ON DUPLICATE KEY UPDATE `id`=VALUES(`id`),`name`=VALUES(`name`),`updated_at`=VALUES(`updated_at`),`deleted_at`=VALUES(`deleted_at`)
g.Model("user").Data(g.Map{"id": 1, "name": "john guo"}).Save()
```

## Scenarios of Join Query

When multiple tables involved in a join query all have integer soft-delete enabled (such as both `user` and `user_detail` having an integer `deleted_at` column in this example), the `WHERE` clause automatically appends the soft-delete check for all related tables:

```go
// SELECT * FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE (`u`.`id`=10) AND `u`.`deleted_at`=0 AND `ud`.`deleted_at`=0 LIMIT 1
g.Model("user", "u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 10).One()
```

## Controlling Time Writing Granularity

By default, integer time fields write second-level Unix timestamps. To customize the timestamp granularity (such as milliseconds, microseconds, or nanoseconds), use [Time Fields - SoftTimeOption](https://goframe.org/en/docs/core/gdb-chaining-soft-time-option).
