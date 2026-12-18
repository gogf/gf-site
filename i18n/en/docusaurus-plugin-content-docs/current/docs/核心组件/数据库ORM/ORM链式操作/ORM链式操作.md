---
slug: '/docs/core/gdb-chaining'
title: 'ORM - Model 🔥'
sidebar_position: 1
hide_title: true
keywords: [GoFrame, GoFrame Framework, ORM Chaining Operation, gdb, Model, Replace, Save, InsertIgnore, InsertAndGetId, LastInsertId, Transaction, RowsAffected, gaussdb, oceanbase, Partition Query, Pagination, Query Cache]
description: 'Overview of gdb ORM chaining operations in GoFrame, explaining how db.Model and tx.Model create *Model instances and detailing the latest operation support matrix across all 12 official drivers (MySQL, MariaDB, TiDB, OceanBase, PostgreSQL, GaussDB, SQL Server, SQLite/SQLiteCGO, Oracle, DM, and ClickHouse) for Replace, Save, InsertIgnore, InsertAndGetId, LastInsertId, Transaction, and RowsAffected.'
---

## Introduction

`gdb` chaining operations are concise, flexible, and the officially recommended way to interact with databases in `GoFrame`. Calling `db.Model` on a database instance or `tx.Model` on a transaction instance returns a `*Model` chaining object for the target table, supporting queries, inserts/upserts, updates/deletes, [pagination and chunking](./ORM链式操作-数据查询/ORM查询-分页与分块查询.md), [partitioned queries](./ORM链式操作-数据查询/ORM查询-分区查询.md), [query caching](./ORM链式操作-查询缓存.md), and [transactions](./ORM链式操作-事务处理.md).

For the complete list of methods, refer to the GoDoc API reference: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model)

## Database Operation Support

The table below reflects support for common write and transaction operations across official database drivers in `GoFrame v2.10`:

| Driver | `Replace` | `Save` | `InsertIgnore` | `InsertAndGetId` | `LastInsertId` | `Transaction` | `RowsAffected` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mysql` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `mariadb` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `tidb` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `oceanbase` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `pgsql` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `gaussdb` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `mssql` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `sqlite` / `sqlitecgo` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `oracle` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `dm` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `clickhouse` | Unsupported | Unsupported | Unsupported | Unsupported | Unsupported | Unsupported | `Insert` only |

:::note Driver Implementation Details
- **`oceanbase` / `mariadb` / `tidb`**: built on the `mysql` protocol driver, with the same operation support as `mysql`.
- **`pgsql`**: `InsertIgnore` rewrites to `INSERT ... ON CONFLICT DO NOTHING`; `Replace` and `Save` use `ON CONFLICT ... DO UPDATE` (requiring a primary key in the data or explicit `OnConflict` columns); `LastInsertId` / `InsertAndGetId` apply to integer primary keys (non-integer primary keys return `gcode.CodeNotSupported`).
- **`gaussdb`**: `Save`, `Replace`, and `InsertIgnore` are implemented with `MERGE` statements; `LastInsertId` / `InsertAndGetId` apply to integer primary keys (non-integer primary keys return `gcode.CodeNotSupported`).
- **`mssql`**: `Save`, `Replace`, and `InsertIgnore` are implemented with `MERGE` statements; `LastInsertId` / `InsertAndGetId` use the table's `IDENTITY` column via an `OUTPUT` clause.
- **`sqlite` / `sqlitecgo`**: `Replace` rewrites to `INSERT OR REPLACE`, `InsertIgnore` rewrites to `INSERT OR IGNORE`, and `Save` uses `ON CONFLICT ... DO UPDATE` (auto-inferring primary keys or using `OnConflict` columns).
- **`oracle`**: `Save`, `Replace`, and `InsertIgnore` are implemented with `MERGE` statements; `LastInsertId` / `InsertAndGetId` use a `RETURNING` clause when the primary key is not explicitly provided in the inserted data.
- **`dm`**: `Save`, `Replace`, and `InsertIgnore` are implemented with `MERGE` statements; `LastInsertId` / `InsertAndGetId` support identity or integer primary key columns (non-integer primary keys return `gcode.CodeNotSupported`).
- **`clickhouse`**: as a columnar OLAP database, it does not support transactions (`Begin` / `Transaction` return an unsupported error) or `InsertIgnore`, `InsertAndGetId`, and `LastInsertId` (`LastInsertId` always returns `gcode.CodeNotSupported`). `DB.Replace` returns an unsupported error, and chained `Model.Save` / `Model.Replace` simply execute standard `INSERT` statements (relying on `ReplacingMergeTree` background deduplication rather than row-level upsert/replace). `RowsAffected` returns the inserted row count for `Insert` operations and `gcode.CodeNotSupported` for all other statements.
:::

## Documentation
import DocCardList from '@theme/DocCardList';

<DocCardList />
