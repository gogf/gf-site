---
title: "Model Query - Paging/Chunk"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2026-12-18"
updated: "2026-12-18"
description: "A comprehensive guide to pagination and chunked querying in GoFrame ORM, covering Limit, Offset, and Page usage, negative and zero boundary handling, streaming large datasets with Model.Chunk vs in-memory splitting with Result.Chunk, and best practices combining AllAndCount, ScanAndCount, and PageCache."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Pagination", "Chunk Query", "Limit", "Offset", "Page", "Model.Chunk", "ChunkHandler", "Result.Chunk", "PageCache", "AllAndCount", "ScanAndCount", "Streaming Batch"]
---

# Model Query - Paging/Chunk

## Introduction

Paginated list queries and batch processing over large tables are among the most frequent database operations in backend applications. The `gdb` module in `GoFrame` provides a complete set of pagination, offset limiting, streaming chunk iteration, and dedicated pagination caching APIs with cross-database dialect compatibility.

### Core Methods Overview

| Method Signature | Receiver | Description |
| --- | --- | --- |
| `Limit(limit ...int) *Model` | `*gdb.Model` | Sets row limits: single-arg `LIMIT n` or two-arg `LIMIT start, limit` (0-based offset). |
| `Offset(offset int) *Model` | `*gdb.Model` | Sets an `OFFSET` clause, typically paired with single-arg `Limit` for `PostgreSQL`, `SQL Server`, etc. |
| `Page(page, limit int) *Model` | `*gdb.Model` | Sets page-based pagination with a 1-based `page` number, calculating offset `(page - 1) * limit` automatically. |
| `Chunk(size int, handler ChunkHandler)` | `*gdb.Model` | Streams large result sets from the database in fixed-size batches to bound memory usage, supporting early termination. |
| `Chunk(size int) []Result` | `gdb.Result` | Splits an in-memory `Result` slice into sub-slices of at most `size` records each. |
| `PageCache(countOption, dataOption CacheOption) *Model` | `*gdb.Model` | Configures separate cache options for the count query and data query in `AllAndCount` / `ScanAndCount`. |

## Limiting Queries with `Limit` and `Offset`

### Method Signatures

```go
// Limit sets the "LIMIT" statement for the model.
// The parameter `limit` can be either one or two number, if passed two number is passed,
// it then sets "LIMIT limit[0],limit[1]" statement for the model, or else it sets "LIMIT limit[0]"
// statement.
// Note: Negative values are treated as zero.
func (m *Model) Limit(limit ...int) *Model

// Offset sets the "OFFSET" statement for the model.
// It only makes sense for some databases like SQLServer, PostgreSQL, etc.
// Note: Negative values are treated as zero.
func (m *Model) Offset(offset int) *Model
```

### Usage Examples

```go
// 1. Single-argument Limit: return at most 10 records
// SELECT * FROM `user` ORDER BY `id` ASC LIMIT 10
res, err := g.Model("user").Ctx(ctx).OrderAsc("id").Limit(10).All()

// 2. Two-argument Limit(start, limit): skip 20 rows, return 10 rows (0-based offset)
// SELECT * FROM `user` ORDER BY `id` ASC LIMIT 20,10
res, err = g.Model("user").Ctx(ctx).OrderAsc("id").Limit(20, 10).All()

// 3. Combining Limit with Offset: emits standard LIMIT ... OFFSET ... syntax (for PostgreSQL, SQL Server, SQLite, etc.)
// SELECT * FROM "user" ORDER BY "id" ASC LIMIT 10 OFFSET 20
res, err = g.Model("user").Ctx(ctx).OrderAsc("id").Limit(10).Offset(20).All()
```

:::tip Automatic Cross-Dialect Pagination Rewriting
When you use `Limit(start, limit)` or `Page(page, limit)`, official drivers automatically adapt the pagination clause in `DoFilter` so your application code remains portable across databases:
- `PostgreSQL` / `GaussDB`: rewrites `LIMIT start,count` to `LIMIT count OFFSET start`.
- `SQL Server`: rewrites `LIMIT` / `OFFSET` to `TOP` or `OFFSET ... ROWS FETCH NEXT ... ROWS ONLY`.
- `Oracle`: wraps the query using `ROWNUM` subqueries.
:::

## Page-Based Pagination with `Page`

### Method Signature

```go
// Page sets the paging number for the model.
// The parameter `page` is started from 1 for paging.
// Note that, it differs that the Limit function starts from 0 for "LIMIT" statement.
// Note: Negative limit values are treated as zero.
func (m *Model) Page(page, limit int) *Model
```

### 1-Based `Page` vs 0-Based `Limit`

`Page(page, limit)` is designed for application pagination where **`page` starts from `1`**, whereas `Limit(start, limit)` follows SQL offset semantics where **`start` starts from `0`**. Comparison:

| Requirement | `Page` Call | Equivalent `Limit` Call | Generated SQL Clause (MySQL) |
| --- | --- | --- | --- |
| Page 1, 10 rows per page | `Page(1, 10)` | `Limit(0, 10)` | `LIMIT 0,10` |
| Page 2, 10 rows per page | `Page(2, 10)` | `Limit(10, 10)` | `LIMIT 10,10` |
| Page 3, 20 rows per page | `Page(3, 20)` | `Limit(40, 20)` | `LIMIT 40,20` |

```go
// Fetch page 2 with 10 rows per page
// SELECT * FROM `user` WHERE `status`=1 ORDER BY `id` DESC LIMIT 10,10
res, err := g.Model("user").Ctx(ctx).
    Where("status", 1).
    OrderDesc("id").
    Page(2, 10).
    All()
```

:::note
If both `Limit` and `Page` are chained on the same `Model`, the later call overrides the earlier offset and limit settings (for instance, `Limit(5).Page(1, 3)` takes effect as `Page(1, 3)`).
:::

## Negative and Zero Boundary Handling

Starting from `v2.10`, `gdb` normalizes negative values and non-positive page numbers passed to `Limit`, `Offset`, and `Page` so invalid SQL such as `LIMIT -1` or `OFFSET -5` is never generated:

| Call | Normalized Internal Values | Runtime Behavior |
| --- | --- | --- |
| `Limit(-1)` / `Limit(0)` | `limit = 0` | **No `LIMIT` clause is emitted**; returns all matching rows. |
| `Limit(-10, -5)` | `start = 0, limit = 0` | **No `LIMIT` clause is emitted**; returns all matching rows. |
| `Limit(-10, 5)` | `start = 0, limit = 5` | Emits `LIMIT 0,5`. |
| `Offset(-5)` | `offset = 0` | Emits `OFFSET 0`. |
| `Page(0, 10)` / `Page(-1, 10)` | `page` treated as `1`, `start = 0, limit = 10` | Equivalent to `Page(1, 10)`; emits `LIMIT 0,10`. |
| `Page(2, 0)` / `Page(2, -10)` | `limit = 0, start = 0` | **No `LIMIT` clause is emitted**; returns all matching rows. |

:::warning Always Validate `pageSize` on External APIs
In `gdb`, a `limit` of `0` (including negative values normalized to `0`) means **unbounded**—`All()` returns every matching row in the table. For public HTTP/RPC endpoints, always enforce safe bounds and defaults on client-supplied `pageSize` (such as `1 <= pageSize <= 100`) to prevent accidental full-table dumps.
:::

## Streaming Large Datasets with `Model.Chunk`

When scanning large tables for data migration, exports, or batch analytics across hundreds of thousands or millions of rows, calling `All()` loads the entire dataset into memory at once and risks out-of-memory (OOM) failures. Use `Model.Chunk()` to read and process data in bounded batches.

### Method and Callback Definitions

```go
// ChunkHandler is a function that is used in function Chunk, which handles given Result and error.
// It returns true if it wants to continue chunking, or else it returns false to stop chunking.
type ChunkHandler func(result Result, err error) bool

// Chunk iterates the query result with given `size` and `handler` function.
func (m *Model) Chunk(size int, handler ChunkHandler)
```

### Execution and Termination Behavior

`Model.Chunk(size, handler)` internally loops with increasing page numbers via `model.Page(page, size).All()`, following these exact rules:

1. **Error handling**: If a batch query returns an error, `handler(nil, err)` is invoked and iteration stops immediately.
2. **Empty result termination**: If a query returns zero rows (`len(data) == 0`), the loop exits immediately without calling `handler`.
3. **Early stop**: After each non-empty batch, `handler(data, nil)` is called. Returning `false` stops iteration immediately; returning `true` fetches the next chunk.
4. **Final-page optimization**: If the returned batch has fewer than `size` rows (meaning it is the final page), iteration stops right after `handler` returns, avoiding an unnecessary trailing empty query.

### Usage Example

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    var (
        processed int
        chunkErr  error
    )

    // Load only 500 rows at a time; always include a deterministic ORDER BY (e.g., primary key id)
    g.Model("user").Ctx(ctx).
        Where("status", 1).
        OrderAsc("id").
        Chunk(500, func(result gdb.Result, err error) bool {
            if err != nil {
                chunkErr = err
                return false
            }

            for _, record := range result {
                // Process each record...
                _ = record["id"].Int64()
                processed++

                // Stop early when a business condition is met
                if processed >= 5000 {
                    return false
                }
            }
            return true
        })

    if chunkErr != nil {
        panic(chunkErr)
    }
    fmt.Println("total processed:", processed)
}
```

:::tip Chunk Iteration Best Practices
1. **Always specify a deterministic `Order`** (such as `OrderAsc("id")`): Without stable ordering, rows may be skipped or duplicated across chunks.
2. **Avoid mutating filtered columns during iteration**: For example, querying `Where("status", 0)` while updating `status` to `1` inside the callback shifts row offsets and causes skipped records. In such cases, loop with a fixed `Limit(size)` (no offset) or use keyset/cursor pagination (`WhereGT("id", lastId).OrderAsc("id").Limit(size)`).
3. **Deep-pagination performance**: Because `Model.Chunk` uses offset pagination (`Page(page, size)`), very high offsets on huge tables slow down. For multi-million-row batch jobs, consider primary-key cursor pagination instead.
:::

## Splitting In-Memory Results with `Result.Chunk`

In addition to database-level streaming with `Model.Chunk`, `gdb.Result` provides an in-memory `Chunk` method that partitions an already-fetched `Result` into smaller slices (useful for batching downstream RPC requests or chunked bulk inserts).

### Method Signature

```go
// Chunk splits a Result into multiple Results,
// the size of each array is determined by `size`.
// The last chunk may contain less than size elements.
func (r Result) Chunk(size int) []Result
```

- Returns `nil` if `size < 1`.
- The final sub-slice may contain fewer than `size` records.

### Usage Example

```go
// Suppose r contains 10 records already fetched into memory
r, err := g.Model("user").Ctx(ctx).Where("status", 1).All()
if err != nil {
    panic(err)
}

// Split into batches of 3: yields 4 Result slices of lengths 3, 3, 3, and 1
chunks := r.Chunk(3)
for i, batch := range chunks {
    fmt.Printf("batch %d: %d rows\n", i+1, len(batch))
}
```

### `Model.Chunk` vs `Result.Chunk`

| Aspect | `Model.Chunk(size, handler)` | `Result.Chunk(size)` |
| --- | --- | --- |
| Where splitting occurs | At the database query layer (multiple `SELECT ... LIMIT` queries) | In application memory (slicing an existing `Result`) |
| Memory footprint | Bounded to `size` rows per batch | Holds the entire result set in memory first |
| Typical use cases | Full-table scans, exports, large-scale background jobs | Batching moderate query results for external API calls or bulk writes |

## Pagination Best Practices: `AllAndCount` / `ScanAndCount` + `PageCache`

Paginated APIs typically return both the current page of records and the total matching count. `gdb` provides `AllAndCount` and `ScanAndCount` to handle both in a single fluent chain, automatically ignoring `Limit`/`Page`/`Order` in the count statement and short-circuiting the data query when `totalCount == 0`.

See [Model Query - AllAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-all-and-count) and [Model Query - ScanAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-scan-and-count) for full details.

### Dedicated Pagination Caching: `PageCache`

Under high concurrency, the total count query (`SELECT COUNT(1) ...`) and per-page data queries (`SELECT ... LIMIT ...`) often benefit from distinct caching policies—for example, caching the expensive count longer under a named key for targeted invalidation while giving individual pages a shorter TTL.

`Model.PageCache()` lets you supply independent `CacheOption` configurations for the count query and the data query used by `AllAndCount` and `ScanAndCount`:

```go
// PageCache sets the cache feature for pagination queries. It allows to configure
// separate cache options for count query and data query in pagination.
//
// Note that, the cache feature is disabled if the model is performing select statement
// on a transaction.
func (m *Model) PageCache(countOption CacheOption, dataOption CacheOption) *Model
```

**Parameters:**

| Parameter | Type | Description |
| --- | --- | --- |
| `countOption` | `gdb.CacheOption` | Cache configuration (TTL, optional `Name`, cache-penetration protection `Force`) for the internal `Count()` query. |
| `dataOption` | `gdb.CacheOption` | Cache configuration for the internal page-data query. |

### Complete Example with `PageCache` and `ScanAndCount`

```go
package main

import (
    "context"
    "fmt"
    "time"

    _ "github.com/gogf/gf/contrib/drivers/mysql/v2"
    "github.com/gogf/gf/v2/database/gdb"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

type UserItem struct {
    Id       uint64 `json:"id"`
    Nickname string `json:"nickname"`
    Status   int    `json:"status"`
}

func ListUsers(ctx context.Context, status, page, pageSize int) (list []*UserItem, total int, err error) {
    // Validate pagination inputs to prevent <= 0 pageSize from triggering unbounded queries
    if page <= 0 {
        page = 1
    }
    if pageSize <= 0 || pageSize > 100 {
        pageSize = 20
    }

    err = g.Model("user").Ctx(ctx).
        Fields("id, nickname, status").
        Where("status", status).
        OrderDesc("id").
        Page(page, pageSize).
        PageCache(
            // Cache total count for 5 minutes with an explicit Name for targeted invalidation
            gdb.CacheOption{
                Duration: 5 * time.Minute,
                Name:     fmt.Sprintf("user:list:count:status:%d", status),
                Force:    true,
            },
            // Cache each page for 30 seconds; leaving Name empty keys automatically by SQL + args
            gdb.CacheOption{
                Duration: 30 * time.Second,
                Force:    true,
            },
        ).
        ScanAndCount(&list, &total, false)
    return
}

func main() {
    ctx := gctx.New()

    list, total, err := ListUsers(ctx, 1, 1, 20)
    if err != nil {
        panic(err)
    }
    fmt.Printf("total=%d, pageLen=%d\n", total, len(list))

    // Invalidate the count cache using Duration: -1 when inserting/deleting rows
    _, err = g.Model("user").Ctx(ctx).
        Cache(gdb.CacheOption{
            Duration: -1,
            Name:     "user:list:count:status:1",
        }).
        Data(g.Map{"nickname": "alice", "status": 1}).
        Insert()
    if err != nil {
        panic(err)
    }
}
```

:::note `PageCache` Usage Notes
1. **Automatically disabled in transactions**: Like `Cache()`, `PageCache()` is bypassed inside database transactions so queries always see uncommitted transactional writes.
2. **Avoid static `Name` collisions on `dataOption`**: When `CacheOption.Name` is set, it overrides the SQL-based cache key. Never reuse a single fixed `Name` across different page numbers for `dataOption`—either include `page`, `pageSize`, and filter parameters in `Name`, or leave `Name` empty so `gdb` generates unique keys from the SQL and arguments.
3. **Distributed caching**: By default, query caching uses an in-process memory cache. For multi-instance deployments, attach a `Redis` cache adapter as documented in [ORM Model - Query Cache](https://goframe.org/en/docs/core/gdb-chaining-query-cache).
:::

## Related Documentation

- [Model Query - AllAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-all-and-count)
- [Model Query - ScanAndCount](https://goframe.org/en/docs/core/gdb-chaining-query-scan-and-count)
- [Model Query - Group/Order](https://goframe.org/en/docs/core/gdb-chaining-query-group-order-having)
- [ORM Model - Query Cache](https://goframe.org/en/docs/core/gdb-chaining-query-cache)
