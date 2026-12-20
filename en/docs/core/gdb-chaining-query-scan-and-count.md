---
title: "Model Query - ScanAndCount"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-scan-and-count"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-scan-and-count.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to Model.ScanAndCount in GoFrame ORM, covering its method signature, parameters, pagination and join examples, early short-circuit behavior skipping Scan when totalCount is 0, single-field useFieldForCount rules, and PageCache integration."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "ScanAndCount", "Model.ScanAndCount", "Pagination Query", "Struct Mapping", "Total Count", "useFieldForCount", "Short-Circuit", "PageCache", "Limit", "Page", "Chaining Query"]
---

# Model Query - ScanAndCount

## Introduction

In pagination queries, the traditional approach requires calling `Scan` with `Limit`/`Page` to fetch the current page into a struct slice, and then issuing a separate `Count` query without pagination clauses to get the total count. Available since `v2.5.0`, `ScanAndCount` combines both operations into a single chained call, reducing boilerplate and keeping query logic concise.

### Method Definition

```go
// ScanAndCount scans a single record or record array that matches the given conditions and counts the total number
// of records that match those conditions.
func (m *Model) ScanAndCount(pointer any, totalCount *int, useFieldForCount bool) (err error)
```

**Parameters:**

| Parameter | Type | Description |
| --- | --- | --- |
| `pointer` | `any` | Pointer to the target destination (`*struct`, `**struct`, `*[]struct`, or `*[]*struct`), following the same rules as `Scan`. |
| `totalCount` | `*int` | Non-nil pointer to an `int` receiving the total matching row count. |
| `useFieldForCount` | `bool` | Whether to use the model's specified field expression in `COUNT(...)`. Pass `false` for typical pagination queries. |

## Usage Examples

### Traditional Pagination vs. `ScanAndCount`

:::tip
The examples below illustrate a typical layered project structure (`dao`/`do`/`entity`/`model`) for reference.
:::

Traditional pagination query:

```go
// GetList retrieves the user list of the instance.
func (s sUserInfo) GetList(ctx context.Context, in model.UserInfoGetListInput) (items []entity.UserInfo, total int, err error) {
	items = make([]entity.UserInfo, 0)
	orm := dao.UserInfo.Ctx(ctx).Where(do.UserInfo{
		ResourceId: in.ResourceId,
		Status:     in.Statuses,
	})
	err = orm.Order(in.OrderBy, in.OrderDirection).Limit(in.Offset, in.Limit).Scan(&items)
	if err != nil {
		return
	}
	total, err = orm.Count()
	return
}
```

Simplified pagination query with `ScanAndCount`:

```go
// GetList retrieves the user list of the instance.
func (s sUserInfo) GetList(ctx context.Context, in model.UserInfoGetListInput) (items []entity.UserInfo, total int, err error) {
	items = make([]entity.UserInfo, 0)
	err = dao.UserInfo.Ctx(ctx).Where(do.UserInfo{
		ResourceId: in.ResourceId,
		Status:     in.Statuses,
	}).
		Order(in.OrderBy, in.OrderDirection).
		Limit(in.Offset, in.Limit).
		ScanAndCount(&items, &total, false)
	return
}
```

### Paginated `Join` Query with `ScanAndCount`

```go
type UserItem struct {
	Id       int
	Passport string
	Name     string
	Age      int
}

var (
	users []UserItem
	total int
)
// 1. SELECT COUNT(1) FROM `user` AS `u1` LEFT JOIN `user_detail` AS `u2` ON (u2.id=u1.id) WHERE u1.id < 100
// 2. SELECT u1.passport,u1.id,u2.name,u2.age FROM `user` AS `u1` LEFT JOIN `user_detail` AS `u2` ON (u2.id=u1.id) WHERE u1.id < 100 LIMIT 0,10
err := g.Model("user").As("u1").
	LeftJoin("user_detail", "u2", "u2.id=u1.id").
	Fields("u1.passport,u1.id,u2.name,u2.age").
	Where("u1.id < ?", 100).
	Page(1, 10).
	ScanAndCount(&users, &total, false)
```

## Execution Behavior and Notes

- **When to use**: Intended for scenarios that require both the paginated records and the total record count.
- **Count first with `0`-row short-circuit**: `ScanAndCount` clones the model and runs `Count()` first (automatically ignoring `Limit`/`Offset`/`Page` and `Order`). If `*totalCount == 0`, it **returns immediately without executing `Scan`**, avoiding an unnecessary data query.
- **`useFieldForCount` rules**:
  - The specified field expression is used inside `COUNT(...)` **only** when `useFieldForCount == true` **and** a single field expression is explicitly set (`len(m.fields) == 1`, such as `Fields("uid")`, `Fields("DISTINCT uid")`, or `Fields("uid").Distinct()`).
  - When `useFieldForCount == false`, when multiple fields are specified (e.g., `Fields("id, name")` or `Fields("u1.*, u2.name")`), or when `Fields` is not called (and `Scan` infers columns from the struct), `countModel.fields` is cleared and falls back to `SELECT COUNT(1)` — avoiding invalid `COUNT(col1, col2)` or incorrect `COUNT(DISTINCT 1)`.
- **Independent pagination caching**: Pair with `PageCache(countOption, dataOption)` to configure separate cache strategies for the count and list queries. See [Model Query - Paging/Chunk](https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk).

## Related Documentation

- [Model Query - AllAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-all-and-count)
- [Model Query - Scan](https://goframe.org/en/docs/core/gdb-chaining-query-scan)
- [Model Query - Paging/Chunk](https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk)
- [Model Query - Join](https://goframe.org/en/docs/core/gdb-chaining-query-join)
