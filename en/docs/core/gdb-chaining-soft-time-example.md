---
title: "Time Fields - Intro"
url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time-example"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to basic usage of datetime time fields in GoFrame ORM chaining operations, covering automatic created_at and updated_at population, deleted_at soft deletion, multi-table join soft-delete filtering, and disabling soft time or performing physical hard deletion with Unscoped."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Time Maintenance", "Soft Delete", "Hard Delete", "created_at", "updated_at", "deleted_at", "Insert", "InsertIgnore", "Save", "Update", "Delete", "Join Query", "Unscoped", "datetime"]
---

# Time Fields - Intro

In the following examples, we assume the sample data tables all contain the three fields `created_at`, `updated_at`, and `deleted_at` with field type `datetime`.

## Example SQL

Here is the `MySQL` table schema used in the subsequent examples.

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
- If you use a time column type (such as `datetime`, `timestamp`, `date`, or `time`), the `deleted_at` column must allow `NULL` so that soft-delete filtering (`IS NULL`) works properly.
- To inspect the actual `SQL` statements executed by `ORM` operations, enable `debug` mode (see [ORM Senior - Debug Mode](https://goframe.org/en/docs/core/gdb-senior-debugging)), and the executed `SQL` statements will be printed to the log automatically.
:::

## `created_at` Creation Time

The `created_at` field is automatically populated when executing `Insert`/`InsertAndGetId`/`InsertIgnore`/`Save` (including batch inserts using a slice in `Data` with optional `Batch`). Subsequent `Update`/`Delete` operations do not modify `created_at`.

:::warning
Note that the `Replace` method also updates `created_at`, because `REPLACE INTO` deletes any existing conflicting row and inserts a new record.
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

## `deleted_at` Soft Delete

When a soft-delete column (`deleted_at`) exists in the table, calling `Delete` automatically updates `deleted_at` instead of physically deleting rows, and all query and update statements automatically include the `deleted_at` filter condition.

```go
// UPDATE `user` SET `deleted_at`='2020-06-06 21:00:00' WHERE (`id`=10) AND `deleted_at` IS NULL
g.Model("user").Where("id", 10).Delete()
```

Queries automatically include the soft-delete filter condition, for example:

```go
// SELECT * FROM `user` WHERE (id>1) AND `deleted_at` IS NULL
g.Model("user").Where("id>?", 1).All()
```

As shown above, when `deleted_at` exists in the table, all query operations involving that table automatically append `` `deleted_at` IS NULL ``.

## `updated_at` Update Time

The `updated_at` field is automatically populated or updated when executing `Update`/`UpdateAndGetAffected`/`Save`.

:::warning
Note that `Replace` also updates this field because it deletes any existing conflicting row and writes a new record. In addition, if `deleted_at` is also present in the table, `Update` statements automatically include the `deleted_at` condition as well.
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
When executing `Save`, the `INSERT INTO` clause populates both `created_at` and `updated_at`; however, in the `ON DUPLICATE KEY UPDATE` clause, ORM automatically skips `created_at` and only updates `updated_at` and the other columns, ensuring the original creation timestamp of an existing record is preserved.
:::

## Scenarios of Join Query

When multiple tables involved in a join query all have soft delete enabled (for instance, both `user` and `user_detail` have a `deleted_at` column in this example), the `WHERE` clause automatically includes soft-delete conditions for all related tables:

```go
// SELECT * FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE (`u`.`id`=10) AND `u`.`deleted_at` IS NULL AND `ud`.`deleted_at` IS NULL LIMIT 1
g.Model("user", "u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 10).One()
```

If only some of the joined tables contain a `deleted_at` column, ORM appends the soft-delete condition only for those tables.

## `Unscoped` Ignoring Time Features

`Unscoped` disables automatic time maintenance and soft-delete behavior for the current chained operation (applying to select, insert, update, and delete). For example, you can query soft-deleted records or perform a **physical hard delete**:

```go
// Ignore soft-delete filtering and query all records
// SELECT * FROM `user` WHERE (id>1)
g.Model("user").Unscoped().Where("id>?", 1).All()

// Ignore soft-delete filtering for all tables in a join query
// SELECT * FROM `user` AS `u` LEFT JOIN `user_detail` AS `ud` ON (ud.id=u.id) WHERE (`u`.`id`=10) LIMIT 1
g.Model("user", "u").LeftJoin("user_detail", "ud", "ud.id=u.id").Where("u.id", 10).Unscoped().One()

// Disable soft delete and execute a physical hard delete
// DELETE FROM `user` WHERE (`id`=10)
g.Model("user").Unscoped().Where("id", 10).Delete()
```
