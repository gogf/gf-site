---
title: "Time Fields - Boolean Fields"
url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time-bool-fields"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-soft-time-bool-fields.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on using boolean fields for soft deletion in GoFrame ORM chaining operations, explaining Go bool parameter binding on insert/update, dialect-aware WHERE literals via DB.GetBoolLiteral (0 for MySQL and false for PostgreSQL/GaussDB/ClickHouse), and column type recommendations."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Time Maintenance", "Time Fields", "Boolean Fields", "bit(1)", "bool", "GetBoolLiteral", "Soft Delete", "deleted_at", "MySQL", "PostgreSQL", "GaussDB", "ClickHouse"]
---

# Time Fields - Boolean Fields

Starting from `v2.8`, if the time fields `created_at`, `updated_at`, or `deleted_at` are boolean columns, the ORM component automatically recognizes and supports them. In practice, boolean columns are typically used for the `deleted_at` soft-delete flag, so this guide demonstrates the case where `deleted_at` is a boolean column.

## Write and Filter Mechanism

For a `deleted_at` column recognized as `gdb.LocalTypeBool`, ORM handles write and query operations as follows:

- **Insert and Soft Delete (Parameter Binding)**: On `Insert`, ORM binds Go `bool` `false` (not deleted); on `Delete` (soft delete `UPDATE`), ORM binds Go `bool` `true` (deleted), letting each database driver bind the boolean parameter natively.
- **Query and Update Filtering (Dialect Literal)**: When building `WHERE` soft-delete predicates, ORM calls `DB.GetBoolLiteral(false)` on the active driver to emit the proper SQL literal for that dialect:

| Database Driver | Recommended Column Type | `Insert` Bound Value | `Delete` Bound Value | Auto `WHERE` Condition |
| --- | --- | --- | --- | --- |
| `MySQL` / `MariaDB` / `TiDB` / `SQLite` / `MSSQL` / `Oracle` / `DM`, etc. | `bit(1)` (or driver-supported bit/bool type) | `false` | `true` | `` `deleted_at`=0 `` (default `Core.GetBoolLiteral(false)`) |
| Strict-boolean dialects (`PostgreSQL` / `GaussDB` / `ClickHouse`) | `bool` / `boolean` | `false` | `true` | `"deleted_at"=false` / `` `deleted_at`=false `` (driver overrides `GetBoolLiteral(false)`) |

## Example SQL

Here is the `MySQL` table schema used in the following examples.

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  `status` tinyint DEFAULT 0,
  `created_at` int(10) unsigned DEFAULT NULL,
  `updated_at` int(10) unsigned DEFAULT NULL,
  `deleted_at` bit(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
```

:::tip
- In `MySQL`, use `bit(1)` for boolean columns instead of `tinyint(1)` or `int(1)`. In `gdb`, `tinyint(1)` and `int(1)` are recognized as integer types (`LocalTypeInt`/`LocalTypeUint`, because `tinyint` holds `-128~127` and is commonly used for status codes, and MySQL's `BOOL` alias is also reported as `tinyint(1)` in table metadata), whereas `bit(1)` only holds `0`/`1` and is accurately recognized as `LocalTypeBool`.
- In databases with a native strict boolean type such as `PostgreSQL`, `GaussDB`, and `ClickHouse`, directly define `deleted_at` as `bool` (or `boolean`).
- To inspect the actual `SQL` statements executed by `ORM` operations, enable `debug` mode (see [ORM Senior - Debug Mode](https://goframe.org/en/docs/core/gdb-senior-debugging)), and the `SQL` statements will be printed to the log output automatically.
:::

## `created_at` Creation Time

On insert, ORM automatically fills `created_at` and `updated_at`, and initializes the boolean `deleted_at` column with `false`:

```go
// MySQL:
// INSERT INTO `user`(`name`,`created_at`,`updated_at`,`deleted_at`) VALUES('john',1731481488,1731481488,false)
g.Model("user").Data(g.Map{"name": "john"}).Insert()
```

## `deleted_at` Soft Delete

On soft delete, ORM updates `deleted_at` to `true` and appends the dialect-specific soft-delete filter condition in `WHERE`:

```go
// MySQL:
// UPDATE `user` SET `deleted_at`=true WHERE (`id`=10) AND `deleted_at`=0
// PostgreSQL / GaussDB:
// UPDATE "user" SET "deleted_at"=true WHERE ("id"=10) AND "deleted_at"=false
g.Model("user").Where("id", 10).Delete()
```

Queries automatically append the dialect-specific soft-delete filter condition as well:

```go
// MySQL:
// SELECT * FROM `user` WHERE (id>1) AND `deleted_at`=0
// PostgreSQL / GaussDB:
// SELECT * FROM "user" WHERE (id>1) AND "deleted_at"=false
g.Model("user").Where("id>?", 1).All()
```
