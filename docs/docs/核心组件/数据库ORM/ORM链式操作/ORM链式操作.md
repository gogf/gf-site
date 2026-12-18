---
slug: '/docs/core/gdb-chaining'
title: 'ORM链式操作(🔥重点🔥)'
sidebar_position: 1
hide_title: true
keywords: [GoFrame, GoFrame框架, ORM链式操作, gdb, Model, Replace, Save, InsertIgnore, InsertAndGetId, LastInsertId, Transaction, RowsAffected, gaussdb, oceanbase, 分区查询, 分页查询, 查询缓存]
description: '全面介绍 GoFrame 框架 gdb 的 ORM 链式操作方式与官方推荐用法，涵盖 db.Model 与 tx.Model 创建链式对象及全部 12 个官方数据库驱动（MySQL、MariaDB、TiDB、OceanBase、PostgreSQL、GaussDB、SQL Server、SQLite/SQLiteCGO、Oracle、达梦 DM、ClickHouse）对 Replace、Save、InsertIgnore、InsertAndGetId、LastInsertId、Transaction 与 RowsAffected 的最新支持情况。'
---

## 基本介绍

`gdb` 链式操作使用方式简单灵活，是 `GoFrame` 框架官方推荐的数据库操作方式。链式操作可以通过数据库对象的 `db.Model` 方法或者事务对象的 `tx.Model` 方法，基于指定的数据表返回一个链式操作对象 `*Model`，支持数据查询、写入保存、更新删除、[分页与分块查询](./ORM链式操作-数据查询/ORM查询-分页与分块查询.md)、[分区查询](./ORM链式操作-数据查询/ORM查询-分区查询.md)、[查询缓存](./ORM链式操作-查询缓存.md)与[事务处理](./ORM链式操作-事务处理.md)等丰富能力。

完整的方法签名列表请参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model)

## 数据库操作支持情况

以下是 `GoFrame v2.10` 官方数据库驱动对常用写入与事务能力的支持情况：

| 数据库驱动 | `Replace` | `Save` | `InsertIgnore` | `InsertAndGetId` | `LastInsertId` | `Transaction` | `RowsAffected` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mysql` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `mariadb` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `tidb` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `oceanbase` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `pgsql` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `gaussdb` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `mssql` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `sqlite` / `sqlitecgo` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `oracle` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `dm` | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 | 支持 |
| `clickhouse` | 不支持 | 不支持 | 不支持 | 不支持 | 不支持 | 不支持 | 仅 `Insert` 支持 |

:::note 各驱动实现细节说明
- **`oceanbase` / `mariadb` / `tidb`**：均基于 `mysql` 协议驱动扩展实现，写入与事务操作支持情况与 `mysql` 一致。
- **`pgsql`**：`InsertIgnore` 内部改写为 `INSERT ... ON CONFLICT DO NOTHING`；`Replace` 与 `Save` 内部通过 `ON CONFLICT ... DO UPDATE` 实现（需要表包含主键或显式指定 `OnConflict` 冲突列）；`LastInsertId` / `InsertAndGetId` 适用于整型主键（非整型主键返回 `gcode.CodeNotSupported`）。
- **`gaussdb`**：`Save`、`Replace` 与 `InsertIgnore` 内部通过 `MERGE` 语句实现；`LastInsertId` / `InsertAndGetId` 适用于整型主键（非整型主键返回 `gcode.CodeNotSupported`）。
- **`mssql`**：`Save`、`Replace` 与 `InsertIgnore` 内部通过 `MERGE` 语句实现；`LastInsertId` / `InsertAndGetId` 依赖表的 `IDENTITY` 自增列并通过 `OUTPUT` 子句返回生成的主键值。
- **`sqlite` / `sqlitecgo`**：`Replace` 内部改写为 `INSERT OR REPLACE`，`InsertIgnore` 内部改写为 `INSERT OR IGNORE`，`Save` 内部通过 `ON CONFLICT ... DO UPDATE` 实现（自动推断主键或使用 `OnConflict` 指定冲突列）。
- **`oracle`**：`Save`、`Replace` 与 `InsertIgnore` 内部通过 `MERGE` 语句实现；`LastInsertId` / `InsertAndGetId` 在写入数据未显式传入主键时通过 `RETURNING` 子句返回主键值。
- **`dm`（达梦）**：`Save`、`Replace` 与 `InsertIgnore` 内部通过 `MERGE` 语句实现；`LastInsertId` / `InsertAndGetId` 支持自增列或整型单主键（非整型主键返回 `gcode.CodeNotSupported`）。
- **`clickhouse`**：作为列式分析型数据库，不支持事务（`Begin` / `Transaction` 返回不支持错误），不支持 `InsertIgnore`、`InsertAndGetId` 与 `LastInsertId`（`LastInsertId` 固定返回 `gcode.CodeNotSupported`）；`DB.Replace` 返回不支持错误，链式 `Model.Save` / `Model.Replace` 仅按普通 `INSERT` 写入（依赖 `ReplacingMergeTree` 引擎异步合并去重，并非标准行级 Upsert/Replace）；`RowsAffected` 仅在 `Insert` 操作时返回写入行数，其余变更语句返回 `gcode.CodeNotSupported`。
:::

## 相关文档
import DocCardList from '@theme/DocCardList';

<DocCardList />
