---
title: "Model Query - Methods"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-all-one-array-value-count"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-all-one-array-value-count.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to the six most common terminal query methods in GoFrame ORM: All, One, Array, Value, Count, and CountColumn, covering exact v2.10.6 method signatures, gdb.Array (gvar.Vars) type conversions, shorthand arguments, runnable examples, and multi-column validation returning CodeInvalidParameter."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Data Query", "All", "One", "Array", "Value", "Count", "CountColumn", "gvar.Vars", "CodeInvalidParameter", "Multi-Column Check", "Chaining Operations", "Query Methods"]
---

# Model Query - Methods

## Introduction

The six most commonly used terminal query methods on `*gdb.Model` are:

```go
func (m *Model) All(where ...any) (Result, error)
func (m *Model) One(where ...any) (Record, error)
func (m *Model) Array(fieldsAndWhere ...any) (Array, error)
func (m *Model) Value(fieldsAndWhere ...any) (Value, error)
func (m *Model) Count(where ...any) (int, error)
func (m *Model) CountColumn(column string) (int, error)
```

Method and return type overview:

1. `All`: Queries and returns multiple records as `Result` (`type Result []Record`). Returns `nil, nil` if no records match.
2. `One`: Queries and returns a single record as `Record` (`type Record map[string]Value`), automatically appending `LIMIT 1`. Returns `nil, nil` if no record matches.
3. `Array`: Queries values of a single column and returns `Array` (`type Array = gvar.Vars`, i.e., `[]*gvar.Var`). Because it returns `gvar.Vars`, you can directly call convenience converters such as `.Strings()`, `.Ints()`, `.Int64s()`, `.Float64s()`, `.Interfaces()`, and `.Scan(...)`.
4. `Value`: Queries and returns a single column value from one record as `Value` (`type Value = *gvar.Var`), automatically appending `LIMIT 1`, typically paired with `Fields`.
5. `Count`: Counts and returns the total number of matching rows (defaults to `SELECT COUNT(1) FROM ...`).
6. `CountColumn`: Counts non-null values of a specific column, equivalent to `Fields(column).Count()`, generating `SELECT COUNT(column) FROM ...` (returns `0, nil` immediately if `column` is empty).

:::tip
- `All`, `One`, and `Count` accept optional `where` arguments in the same formats as `Where`.
- `Array` and `Value` accept optional `fieldsAndWhere` arguments where the first argument is the selected column name and the remaining arguments are treated as `Where` conditions. If `Fields` has already been chained earlier, you can call `Array()` / `Value()` with no arguments.
:::

## Usage Examples

```go
// Query multiple records
// SELECT * FROM `user` WHERE score>60
all, err := g.Model("user").Where("score>?", 60).All()

// Query a single record
// SELECT * FROM `user` WHERE score>60 LIMIT 1
one, err := g.Model("user").Where("score>?", 60).One()

// Query a single column and convert gdb.Array (gvar.Vars) to []string
// SELECT `name` FROM `user` WHERE score>60
arr, err := g.Model("user").Fields("name").Where("score>?", 60).Array()
names := arr.Strings()

// Array shorthand: pass column name and Where condition directly
// SELECT `id` FROM `user` WHERE `status`=1
ids, err := g.Model("user").Array("id", "status", 1)
idList := ids.Int64s()

// Query a single column value
// SELECT `name` FROM `user` WHERE `uid`=1 LIMIT 1
val, err := g.Model("user").Fields("name").Where("uid", 1).Value()
name := val.String()

// Value shorthand: pass column name and Where condition directly
// SELECT `name` FROM `user` WHERE `uid`=1 LIMIT 1
val, err = g.Model("user").Value("name", "uid", 1)

// Count matching records
// SELECT COUNT(1) FROM `user` WHERE `status` IN(1,2,3)
count, err := g.Model("user").Where("status", g.Slice{1, 2, 3}).Count()

// Count a specific column
// SELECT COUNT(`uid`) FROM `user` WHERE `status`=1
colCount, err := g.Model("user").Where("status", 1).CountColumn("uid")
```

## Note: Multi-Column Validation in `Array` / `Value` / `Count`

`Array()`, `Value()`, and `Count()` are semantically designed to extract values from a **single column**. Because Go map (`Record`) iteration order is randomized, `gdb` enforces the following column-resolution and safety checks:

1. When querying the database directly (or hitting a cache entry that includes first-column metadata), `gdb` tracks the first result column name (`FirstResultColumn`) via internal context and reads that column.
2. If `FirstResultColumn` cannot be determined (for example, hitting a legacy or external cache entry without column metadata, or any context where `FirstResultColumn` is empty) **and** the result row contains **multiple columns** (`len(recordFields) != 1`), `gdb` refuses to pick a random column and returns an error with code `gcode.CodeInvalidParameter`:
   - `invalid fields for "Array" operation, result fields number "...", but expect one`
   - `invalid fields for "Value" operation, result fields number "...", but expect one`
   - `invalid fields for "Count" operation, result fields number "...", but expect one`

:::warning
**Best Practice**: Always specify a **single column** explicitly via `Fields("col")` or `Array("col", ...)` / `Value("col", ...)` instead of relying on `SELECT *` or multi-column selects. This guarantees deterministic behavior across both direct database queries and cached queries.
:::

## Related Documentation

- [Model Query - Where](https://goframe.org/en/docs/core/gdb-chaining-query-where)
- [Model Query - AllAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-all-and-count)
- [Model Query - ScanAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-scan-and-count)
- [Model Query - Exist](https://goframe.org/en/docs/core/gdb-chaining-query-exist)
- [Model Query - Paging/Chunk](https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk)
- [Model Query - Partition](https://goframe.org/en/docs/core/gdb-chaining-query-partition)
