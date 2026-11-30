---
title: "ORM - Model 🔥"
url: "https://goframe.org/en/docs/core/gdb-chaining"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2024-11-27"
description: "The chaining operation of gdb in the GoFrame framework, a flexible and officially recommended way to operate the database. Through the db.Model or tx.Model methods, a chained operation object *Model can be returned based on the data table, supporting various database operations such as Replace, Save, InsertGetId, etc., with a detailed explanation of the support status for each database."
keywords: ["GoFrame Framework", "ORM Chaining Operation", "gdb", "Database Operation", "Model Method", "Transaction Processing", "API Documentation", "Database Object", "GoFrame", "Chaining Invocation"]
---

# ORM - Model 🔥

## Introduction

`gdb` chaining operation is simple and flexible, and is the officially recommended database operation method by the `GoFrame` framework. Chaining operation can be done by using the `db.Model` method of the database object or the `tx.Model` method of the transaction object, which returns a chaining operation object `*Model` based on the specified data table. This object can perform the following methods. The current method list may lag behind the source code; for a detailed method list, please refer to the API documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model](https://pkg.go.dev/github.com/gogf/gf/v2/database/gdb#Model)

## Partially Unsupported Operations

Below is the support status of the latest version

| Type | Replace | Save | InsertIgnore | InsertGetId | LastInsertId | Transaction | RowsAffected |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mysql` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `mariadb` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `tidb` | Supported | Supported | Supported | Supported | Supported | Supported | Supported |
| `pgsql` | Unsupported | Supported | Unsupported | Supported | Supported | Supported | Supported |
| `mssql` | Unsupported | Supported | Supported | Supported | Unsupported | Supported | Supported |
| `sqlite` | Unsupported | Supported | Supported | Supported | Supported | Supported | Supported |
| `oracle` | Unsupported | Supported | Supported | Supported | Unsupported | Supported | Supported |
| `dm` | Unsupported | Supported | Supported | Supported | Supported | Supported | Supported |
| `clickhouse` | Unsupported | Unsupported | Unsupported | Unsupported | Supported | Unsupported | Unsupported |

## Documentation

## Directory Index

- [ORM Model - Model](https://goframe.org/en/docs/core/gdb-chaining-model.md): Using the ORM tool in the GoFrame framework for chaining operations, focusing on model creation, the use of Model…
- [ORM Model - Insert/Save](https://goframe.org/en/docs/core/gdb-chaining-insert-save.md): Insert, Replace, Save methods usage in GoFrame's ORM chained operations, supporting automatic single or batch data…
- [ORM Model - Update/Delete](https://goframe.org/en/docs/core/gdb-chaining-update-delete.md): Performing ORM chaining operations for data update and delete in the GoFrame framework. Emphasizes the importance of…
- **[ORM Model - Query](https://goframe.org/en/docs/core/gdb-chaining-query.md)** (11 docs): The ORM chained data query method for database operations using the GoFrame framework. Through chained operations,…
- **[ORM Model - Association](https://goframe.org/en/docs/core/gdb-chaining-relation.md)** (2 docs): Use ORM chaining operations in the GoFrame framework to implement model associations. Through detailed examples and…
- [ORM Model - Object Input](https://goframe.org/en/docs/core/gdb-chaining-object-parameter.md): This document introduces how to use the object input feature of chaining operations in the GoFrame framework,…
- [ORM Model - Fields Filtering](https://goframe.org/en/docs/core/gdb-chaining-fields-filtering.md): How to perform field filtering when operating databases with the GoFrame framework. It describes in detail the purposes…
- [ORM Model - Fields Retrieval](https://goframe.org/en/docs/core/gdb-chaining-fields-retrieving.md): Techniques for retrieving database table fields using ORM chaining operations in the GoFrame framework, including using…
- [ORM Model - Transaction](https://goframe.org/en/docs/core/gdb-chaining-transaction.md): Using transaction handling in the GoFrame framework for ORM chaining methods. Through the Transaction and TX interfaces…
- [ORM Model - Master/Slave](https://goframe.org/en/docs/core/gdb-chaining-master-slave.md): Implement master-slave configuration and read-write separation at the application layer using gdb in the GoFrame…
- [ORM Model - Query Cache](https://goframe.org/en/docs/core/gdb-chaining-query-cache.md): Performing query cache operations using the ORM in the GoFrame framework. It supports caching to optimize query results…
- **[ORM Model - Time Fields](https://goframe.org/en/docs/core/gdb-chaining-soft-time.md)** (5 docs): The time maintenance feature when using ORM chaining operations in the gdb module of the GoFrame framework. By…
- [ORM Model - Schema](https://goframe.org/en/docs/core/gdb-chaining-schema.md): When using the GoFrame framework for ORM chaining operations, the database can be switched. We can achieve various…
- [ORM Model - Hook](https://goframe.org/en/docs/core/gdb-chaining-hook.md): Using the Hook feature in the GoFrame framework to bind CRUD hooks to Model objects, thereby enhancing and optimizing…
- [ORM Model - Handler](https://goframe.org/en/docs/core/gdb-chaining-handler.md): Using ORM chaining operations in the GoFrame framework to implement the Handler feature, examples demonstrate how to…
- [ORM Model - Lock](https://goframe.org/en/docs/core/gdb-chaining-locks.md): How to implement pessimistic and optimistic locks through chaining operations in the GoFrame framework. Pessimistic…
