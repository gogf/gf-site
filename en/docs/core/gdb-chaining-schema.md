---
title: "ORM Model - Schema"
url: "https://goframe.org/en/docs/core/gdb-chaining-schema"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-schema.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide on dynamically switching databases (schemas) during ORM chaining operations in the GoFrame framework. Covers configuration group switching, creating concurrency-safe Schema objects via DB.Schema, chaining Model.Schema and Model.DB, cross-database table names and joins, and why DB.SetSchema was removed in GoFrame v2."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "ORM Chaining Operations", "Database Switching", "Schema Switching", "DB Object", "Model Object", "Configuration Group", "DB.Schema", "Model.Schema", "Model.DB", "GetSchema", "Cross-Database Query", "Cross-Database Join", "Multi-Database Operations"]
---

# ORM Model - Schema

Database configuration in `GoFrame` supports specifying a default database (`Schema`), so both `DB` and `Model` objects are bound to a specific database upon initialization. You can retrieve the currently bound schema name via `g.DB().GetSchema()`.

When you need to switch databases at runtime (for example, between a `user-schema` database and an `order-schema` database), `GoFrame` provides the following concurrency-safe approaches:

## Switching Methods

### 1. Switching via Configuration Groups

Define separate database configuration groups in the configuration file, and then retrieve the singleton `DB` object for a specific group via `g.DB("group")`:

```go
// Use the default configuration group
g.DB().Model("user").All()
// Switch to the database configured under the "order" group
g.DB("order").Model("order").All()
```

If you already have a `Model` object, you can also switch its underlying `DB` instance via the `Model.DB` chaining method:

```go
g.Model("order").DB(g.DB("order")).All()
```

### 2. Creating a `Schema` Object via `DB.Schema`

Use `DB.Schema` to create a `*gdb.Schema` object bound to the specified database from the current configuration group, and then create `Model` objects from it for subsequent chaining operations. Internally, it creates a new `DB` instance for the same group (sharing the original `logger` and `cache`) without mutating the original singleton `DB`, making it concurrency-safe:

```go
g.DB().Schema("user-schema").Model("user").All()
g.DB().Schema("order-schema").Model("order").All()
```

### 3. Setting the Schema on a Model via `Model.Schema`

You can also use the chaining method `Model.Schema` to set the target database for the current `Model` operation. If not set, the default database of the associated `DB` or `TX` is used:

```go
g.Model("user").Schema("user-schema").All()
g.Model("order").Schema("order-schema").All()
```

:::tip
Note the difference between `DB.Schema` and `Model.Schema`:
- `g.DB().Schema("...").Model("...")` creates a `Schema` object bound to the target database first and derives `Model` objects from it, which is convenient when executing multiple operations against the same schema.
- `g.Model("...").Schema("...")` sets the target schema directly on the current `Model` chain, which is convenient for switching the database for a single model operation.
:::

:::note
`GoFrame v2` removed the `DB.SetSchema` method from `v1` because mutating a singleton `DB` globally is not concurrency-safe, retaining only the read-only `DB.GetSchema() string` method. To switch databases at runtime, use concurrency-safe `g.DB().Schema("...").Model("...")`, `Model.Schema("...")`, or separate configuration groups.
:::

### 4. Prefixing the Database Name in Table Names (Cross-Database Queries)

If the configured database user has cross-database privileges, you can specify the database name directly in the table name to execute cross-database queries or even cross-database joins:

```go
// SELECT * FROM `order`.`order` o LEFT JOIN `user`.`user` u ON (o.uid=u.id) WHERE u.id=1 LIMIT 1
g.Model("order.order o").LeftJoin("user.user u", "o.uid=u.id").Where("u.id", 1).One()
```

## Related Methods

| Method Signature | Description |
| --- | --- |
| `g.DB(name ...string) gdb.DB` | Returns the singleton `DB` object for the given configuration group (`default` if omitted) |
| `DB.GetSchema() string` | Returns the current database (`Schema`) name bound to the `DB` object |
| `DB.Schema(schema string) *gdb.Schema` | Creates and returns a new `*gdb.Schema` bound to the specified schema without affecting the original `DB` |
| `Model.Schema(schema string) *gdb.Model` | Sets the target `Schema` for the current `Model` chaining operation |
| `Model.DB(db gdb.DB) *gdb.Model` | Switches the underlying `DB` object for the current `Model` chaining operation |
