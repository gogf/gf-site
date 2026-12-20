---
title: "Model Query - AllAndCount"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-all-and-count"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-all-and-count.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to Model.AllAndCount in GoFrame ORM, covering its method signature, execution flow, useFieldForCount rules for single-field, multi-field, and Distinct queries, early short-circuit return when totalCount is 0, automatic omission of Limit/Page/Order during counting, and PageCache integration."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "AllAndCount", "Model.AllAndCount", "Pagination Query", "Total Count", "useFieldForCount", "COUNT", "PageCache", "Short-Circuit", "Limit", "Page", "Data Query"]
---

# Model Query - AllAndCount

## Introduction

Available since `v2.5.0`, `AllAndCount` retrieves both the list of matching records (`Result`) and the total matching row count (`totalCount`) in a single chained call, simplifying pagination queries.

### Method Definition

```go
// AllAndCount retrieves all records and the total count of records from the model.
// If useFieldForCount is true, it will use the fields specified in the model for counting;
// otherwise, it will use a constant value of 1 for counting.
// It returns the result as a slice of records, the total count of records, and an error if any.
func (m *Model) AllAndCount(useFieldForCount bool) (result Result, totalCount int, err error)
```

### Execution Flow and `useFieldForCount` Rules

1. **`Count()` runs first with early short-circuit when `totalCount == 0`**:
   - Internally, `AllAndCount` clones the model and executes `Count()` first, automatically omitting `Limit`, `Offset`, `Page`, and `Order` clauses.
   - If `totalCount == 0`, it **short-circuits and returns immediately** (`nil, 0, nil`) without issuing the second data query, saving an unnecessary database round-trip.
2. **`useFieldForCount` counting rules**:
   - The specified field expression is passed into `COUNT(...)` **only** when `useFieldForCount == true` **and** exactly **one** field expression is set (`len(m.fields) == 1`, such as `Fields("uid")`, `Fields("DISTINCT uid")`, or `Fields("uid").Distinct()`).
   - In all other cases (`useFieldForCount == false`, no `Fields` specified, or multiple fields such as `Fields("uid", "name")` / `Fields("uid, name")`), `countModel.fields` is cleared so `Count()` falls back to `SELECT COUNT(1)` — preventing invalid SQL such as `COUNT(uid, name)` or incorrect `COUNT(DISTINCT 1)`.

| Query Setup | `useFieldForCount` | Generated Count SQL |
| --- | --- | --- |
| `Fields("uid", "name")` | `false` | `SELECT COUNT(1) FROM ...` |
| `Fields("uid", "name")` | `true` | `SELECT COUNT(1) FROM ...` (auto-fallback for multiple fields) |
| `Fields("uid")` | `true` | ``SELECT COUNT(`uid`) FROM ...`` |
| `Fields("DISTINCT uid")` | `true` | `SELECT COUNT(DISTINCT uid) FROM ...` |
| `Fields("uid").Distinct()` | `true` | ``SELECT COUNT(DISTINCT `uid`) FROM ...`` |
| `Fields("uid").Distinct()` | `false` | `SELECT COUNT(1) FROM ...` |
| No `Fields` specified | `true` / `false` | `SELECT COUNT(1) FROM ...` |

3. **Separate pagination caching via `PageCache`**:
   - When `PageCache(countOption, dataOption)` is configured on the model, `AllAndCount` applies `countOption` to the count query and `dataOption` to the data query. See [Model Query - Paging/Chunk](https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk) for details.

## Usage Examples

### Multi-Field Paginated Query

For multi-field queries, passing `false` is recommended; passing `true` with multiple fields also safely falls back to `COUNT(1)`:

```go
// 1. Count query first: SELECT COUNT(1) FROM `user` WHERE `status`='deleted'
// 2. Data query if count > 0: SELECT `uid`,`name` FROM `user` WHERE `status`='deleted' LIMIT 0,10
all, count, err := g.Model("user").
	Fields("uid", "name").
	Where("status", "deleted").
	Limit(0, 10).
	AllAndCount(false)

// Passing true with multiple fields automatically falls back to COUNT(1) instead of invalid COUNT(`uid`,`name`)
// 1. SELECT COUNT(1) FROM `user` WHERE `status`='deleted'
// 2. SELECT `uid`,`name` FROM `user` WHERE `status`='deleted' LIMIT 0,10
all, count, err = g.Model("user").
	Fields("uid", "name").
	Where("status", "deleted").
	Page(1, 10).
	AllAndCount(true)
```

### Single-Field Distinct Counting

When you need to count distinct values of a single column alongside retrieving the paginated list, combine a single field expression with `useFieldForCount = true`:

```go
// 1. SELECT COUNT(DISTINCT `uid`) FROM `user_order` WHERE `status`=1
// 2. SELECT DISTINCT `uid` FROM `user_order` WHERE `status`=1 LIMIT 0,10
all, count, err := g.Model("user_order").
	Fields("uid").
	Distinct().
	Where("status", 1).
	Page(1, 10).
	AllAndCount(true)

// Or pass a single DISTINCT expression directly to Fields:
// 1. SELECT COUNT(DISTINCT uid) FROM `user_order` WHERE `status`=1
// 2. SELECT DISTINCT uid FROM `user_order` WHERE `status`=1 LIMIT 0,10
all, count, err = g.Model("user_order").
	Fields("DISTINCT uid").
	Where("status", 1).
	Page(1, 10).
	AllAndCount(true)
```

## Related Documentation

- [Model Query - ScanAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-scan-and-count)
- [Model Query - Paging/Chunk](https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk)
- [Model Query - Methods](https://goframe.org/en/docs/core/gdb-chaining-query-all-one-array-value-count)
