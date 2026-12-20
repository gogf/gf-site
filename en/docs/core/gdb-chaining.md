---
title: "ORM - Model 🔥"
url: "https://goframe.org/en/docs/core/gdb-chaining"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of gdb ORM chaining operations in GoFrame, explaining how db.Model and tx.Model create *Model instances and detailing the latest operation support matrix across all 12 official drivers (MySQL, MariaDB, TiDB, OceanBase, PostgreSQL, GaussDB, SQL Server, SQLite/SQLiteCGO, Oracle, DM, and ClickHouse) for Replace, Save, InsertIgnore, InsertAndGetId, LastInsertId, Transaction, and RowsAffected."
keywords: ["GoFrame", "GoFrame Framework", "ORM Chaining Operation", "gdb", "Model", "Replace", "Save", "InsertIgnore", "InsertAndGetId", "LastInsertId", "Transaction", "RowsAffected", "gaussdb", "oceanbase", "Partition Query", "Pagination", "Query Cache"]
---

# ORM - Model 🔥

## Introduction

`gdb` chaining operations are concise, flexible, and the officially recommended way to interact with databases in `GoFrame`. Calling `db.Model` on a database instance or `tx.Model` on a transaction instance returns a `*Model` chaining object for the target table, supporting queries, inserts/upserts, updates/deletes, [pagination and chunking](https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk), [partitioned queries](https://goframe.org/en/docs/core/gdb-chaining-query-partition), [query caching](https://goframe.org/en/docs/core/gdb-chaining-query-cache), and [transactions](https://goframe.org/en/docs/core/gdb-chaining-transaction).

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

## Directory Index

- [ORM Model - Model](https://goframe.org/en/docs/core/gdb-chaining-model.md): Covers chaining operations with the GoFrame ORM tool, focusing on model creation, using Model objects, and approaches…
- [ORM Model - Insert/Save](https://goframe.org/en/docs/core/gdb-chaining-insert-save.md): Comprehensive guide to ORM chaining insert and save operations in GoFrame. Covers Insert, InsertIgnore, InsertAndGetId,…
- [ORM Model - Update/Delete](https://goframe.org/en/docs/core/gdb-chaining-update-delete.md): Detailed guide on performing ORM chaining update and delete operations in GoFrame. Covers Update, UpdateAndGetAffected,…
- **[ORM Model - Query](https://goframe.org/en/docs/core/gdb-chaining-query.md)** (13 docs): The ORM chained data query method for database operations using the GoFrame framework. Through chained operations,…
- **[ORM Model - Association](https://goframe.org/en/docs/core/gdb-chaining-relation.md)** (2 docs): Use ORM chaining operations in the GoFrame framework to implement model associations. Through detailed examples and…
- [ORM Model - Object Input](https://goframe.org/en/docs/core/gdb-chaining-object-parameter.md): Detailed guide on object input parameters for ORM chaining operations in GoFrame. Explains how Data, Where, WherePri,…
- [ORM Model - Fields Filtering](https://goframe.org/en/docs/core/gdb-chaining-fields-filtering.md): Detailed guide on field filtering in GoFrame ORM operations. Covers Fields, FieldsPrefix, FieldsEx, and FieldsExPrefix…
- [ORM Model - Fields Retrieval](https://goframe.org/en/docs/core/gdb-chaining-fields-retrieving.md): A detailed guide to retrieving table field lists and column metadata in GoFrame ORM, covering exact signatures and…
- [ORM Model - Transaction](https://goframe.org/en/docs/core/gdb-chaining-transaction.md): A comprehensive guide to transactional chaining operations in GoFrame ORM, covering Model.Transaction and…
- [ORM Model - Master/Slave](https://goframe.org/en/docs/core/gdb-chaining-master-slave.md): Implement application-layer master-slave routing, read-write separation, and explicit node switching with GoFrame gdb.…
- [ORM Model - Query Cache](https://goframe.org/en/docs/core/gdb-chaining-query-cache.md): A comprehensive guide to ORM query caching in GoFrame, covering Cache and separate pagination caching via PageCache,…
- **[ORM Model - Time Fields](https://goframe.org/en/docs/core/gdb-chaining-soft-time.md)** (5 docs): Overview of the automatic time maintenance feature for ORM chaining operations in GoFrame's gdb module, covering…
- [ORM Model - Schema](https://goframe.org/en/docs/core/gdb-chaining-schema.md): Detailed guide on dynamically switching databases (schemas) during ORM chaining operations in the GoFrame framework.…
- [ORM Model - Hook](https://goframe.org/en/docs/core/gdb-chaining-hook.md): Detailed guide on using the ORM Hook feature in GoFrame to attach Select, Insert, Update, and Delete hooks to a Model.…
- [ORM Model - Handler](https://goframe.org/en/docs/core/gdb-chaining-handler.md): Detailed guide on using the ORM Model Handler feature in GoFrame to reuse common query filters and pagination logic.…
- [ORM Model - Lock](https://goframe.org/en/docs/core/gdb-chaining-locks.md): Comprehensive guide to implementing pessimistic and optimistic locking with GoFrame ORM chaining operations. Covers…
