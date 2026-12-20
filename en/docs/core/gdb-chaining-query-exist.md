---
title: "Model Query - Exist"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-exist"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-exist.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to Model.Exist in the GoFrame ORM component, covering its method signature, underlying SELECT 1 with LIMIT 1 query optimization, sample MySQL table schema, and usage examples for efficiently checking record existence without fetching full rows."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Exist", "Model.Exist", "Existence Check", "Data Query", "SELECT 1", "LIMIT 1", "MySQL Schema", "Where Condition", "Chaining Operations", "Query Optimization", "Go"]
---

# Model Query - Exist

## Introduction

The `Exist` method efficiently checks whether any record matching the given `Where` conditions exists, without fetching full row data. Under the hood, it executes `SELECT 1 ... LIMIT 1`, stopping as soon as the first matching row is found and minimizing database I/O and network overhead.

### Method Definition

```go
// Exist does "SELECT 1 FROM ... LIMIT 1" statement for the model.
// The optional parameter `where` is the same as the parameter of Model.Where function,
// see Model.Where.
func (m *Model) Exist(where ...any) (bool, error)
```

You can chain `Where` conditions before calling `Exist()`, or pass conditions directly as the optional `where` arguments.

## Example Table Schema

The following examples use this `MySQL` table structure:

```sql
CREATE TABLE `user` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## Usage Examples

### Comparing Against Full Data Retrieval

Fetching complete rows:

```go
// SELECT * FROM `user` WHERE (id > 1)
all, err := g.Model("user").Where("id > ?", 1).All()
```

Checking existence with `Exist`:

```go
// SELECT 1 FROM `user` WHERE (id > 1) LIMIT 1
exist, err := g.Model("user").Where("id > ?", 1).Exist()
```

### Passing Conditions Directly

`Exist` also accepts condition arguments in the same formats as `Where`:

```go
// SELECT 1 FROM `user` WHERE (id > 1) LIMIT 1
exist, err := g.Model("user").Exist("id > ?", 1)

// SELECT 1 FROM `user` WHERE `name`='john' LIMIT 1
exist, err = g.Model("user").Exist("name", "john")
```

As shown above, `Exist` executes `SELECT 1 ... LIMIT 1`: if a matching row exists, the database returns `1` and `Exist` returns `true`; otherwise it returns `false`.

:::tip
If the table defines a soft-delete column (such as `deleted_at`) and `Unscoped()` is not called, the ORM automatically appends the soft-delete filter condition (for example, ``AND `deleted_at` IS NULL`` or ``AND `deleted_at`=0``). See [Model Time Maintaining](https://goframe.org/en/docs/core/gdb-chaining-soft-time) for details.
:::

## Related Documentation

- [Model Query - Methods](https://goframe.org/en/docs/core/gdb-chaining-query-all-one-array-value-count)
- [Model Query - Where](https://goframe.org/en/docs/core/gdb-chaining-query-where)
