---
title: "时间维护-布尔字段"
url: "https://goframe.org/docs/core/gdb-chaining-soft-time-bool-fields"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-soft-time-bool-fields.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-时间维护"
published: "2024-11-13"
updated: "2026-12-18"
description: "详细介绍GoFrame框架ORM链式操作中布尔类型时间字段（特别是deleted_at软删除字段）的支持机制，包括写入与软删除绑定Go bool参数、不同数据库方言通过GetBoolLiteral生成WHERE条件字面量（MySQL为0，PostgreSQL/GaussDB/ClickHouse为false）以及字段类型选型建议。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "时间维护", "时间字段", "布尔字段", "bit(1)", "bool", "GetBoolLiteral", "软删除", "deleted_at", "MySQL", "PostgreSQL", "GaussDB", "ClickHouse"]
---

# 时间维护-布尔字段

从 `v2.8` 版本开始，如果时间字段 `created_at`、`updated_at`、`deleted_at` 为布尔字段，ORM 组件会自动识别支持。实际业务中布尔字段通常用于 `deleted_at` 软删除标记，本文以 `deleted_at` 为布尔类型为例进行说明。

## 写入与过滤机制

对于被识别为布尔类型（`gdb.LocalTypeBool`）的 `deleted_at` 字段，ORM 在不同操作中的处理规则如下：

- **写入与软删除（参数绑定）**：执行 `Insert` 写入新记录时绑定 Go 布尔值 `false`（未删除），执行 `Delete` 软删除更新时绑定 Go 布尔值 `true`（已删除），由各数据库驱动原生绑定参数。
- **查询与更新过滤（方言字面量）**：在拼接 `WHERE` 软删除过滤条件时，ORM 通过数据库驱动的 `DB.GetBoolLiteral(false)` 方法动态生成对应方言的布尔字面量：

| 数据库驱动 | 推荐字段类型 | `Insert` 绑定值 | `Delete` 更新绑定值 | `WHERE` 自动过滤条件 |
| --- | --- | --- | --- | --- |
| `MySQL` / `MariaDB` / `TiDB` / `SQLite` / `MSSQL` / `Oracle` / `DM` 等 | `bit(1)`（或各库支持的布尔/位类型） | `false` | `true` | `` `deleted_at`=0 ``（由默认 `Core.GetBoolLiteral(false)` 生成） |
| `PostgreSQL` / `GaussDB` / `ClickHouse` 等严格布尔方言 | `bool` / `boolean` | `false` | `true` | `"deleted_at"=false` / `` `deleted_at`=false ``（驱动重写 `GetBoolLiteral(false)`） |

## 示例 SQL

这是后续示例代码中用到的 `MySQL` 表结构。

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
- 在 `MySQL` 中，需要使用 `bit(1)` 来表示 `bool` 类型字段，而不要使用 `tinyint(1)` 或 `int(1)`。在 `gdb` 中，`tinyint(1)`/`int(1)` 会被识别为整型（`LocalTypeInt`/`LocalTypeUint`，因为 `tinyint` 取值范围为 `-128~127`，常被用作状态字段；且 MySQL 中的 `BOOL` 在表结构元数据中也表现为 `tinyint(1)`），而 `bit(1)` 取值仅为 `0/1`，会被准确识别为 `LocalTypeBool`。
- 在 `PostgreSQL`、`GaussDB`、`ClickHouse` 等拥有原生严格布尔类型的数据库中，直接将 `deleted_at` 定义为 `bool`（或 `boolean`）即可。
- 如果您尝试测试查看 `ORM` 操作执行的 `SQL` 语句，建议打开 `debug` 模式（相关文档：[调试模式](https://goframe.org/docs/core/gdb-senior-debugging)），`SQL` 语句将会自动打印到日志输出。
:::

## `created_at` 写入时间

执行写入时，ORM 会自动填充 `created_at`、`updated_at`，并将布尔类型的 `deleted_at` 初始化为 `false`：

```go
// MySQL:
// INSERT INTO `user`(`name`,`created_at`,`updated_at`,`deleted_at`) VALUES('john',1731481488,1731481488,false)
g.Model("user").Data(g.Map{"name": "john"}).Insert()
```

## `deleted_at` 数据软删除

执行软删除时，ORM 将 `deleted_at` 更新为 `true`，并在 `WHERE` 条件中追加对应方言的未删除过滤条件：

```go
// MySQL:
// UPDATE `user` SET `deleted_at`=true WHERE (`id`=10) AND `deleted_at`=0
// PostgreSQL / GaussDB:
// UPDATE "user" SET "deleted_at"=true WHERE ("id"=10) AND "deleted_at"=false
g.Model("user").Where("id", 10).Delete()
```

查询记录时同样会自动附加对应方言的软删除过滤条件，例如：

```go
// MySQL:
// SELECT * FROM `user` WHERE (id>1) AND `deleted_at`=0
// PostgreSQL / GaussDB:
// SELECT * FROM "user" WHERE (id>1) AND "deleted_at"=false
g.Model("user").Where("id>?", 1).All()
```
