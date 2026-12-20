---
title: "ORM Model - Query Cache"
url: "https://goframe.org/en/docs/core/gdb-chaining-query-cache"
markdown_url: "https://goframe.org/en/docs/core/gdb-chaining-query-cache.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Database ORM / ORM链式操作"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to ORM query caching in GoFrame, covering Cache and separate pagination caching via PageCache, CacheOption configuration, Force caching of empty results to prevent cache penetration, automatic cache disabling inside explicit and context-propagated transactions, Redis cache adaptation, and ClearCache/ClearCacheAll management with innerMemCache details."
keywords: ["GoFrame", "GoFrame Framework", "ORM", "gdb", "Query Cache", "Chaining Operations", "Cache", "PageCache", "CacheOption", "Force", "Cache Penetration", "Pagination Cache", "AllAndCount", "ScanAndCount", "ClearCache", "ClearCacheAll", "Redis Cache", "TXFromCtx"]
---

# ORM Model - Query Cache

## Query Cache

`gdb` supports caching query results for read-heavy workloads, along with manual cache eviction and dedicated pagination caching. Note that query caching applies only to chaining operations and is automatically disabled inside transactions.

### Core Methods & Options

```go
type CacheOption struct {
	// Duration is the TTL for the cache.
	// If the parameter `Duration` < 0, which means it clear the cache with given `Name`.
	// If the parameter `Duration` = 0, which means it never expires.
	// If the parameter `Duration` > 0, which means it expires after `Duration`.
	Duration time.Duration

	// Name is an optional unique name for the cache.
	// The Name is used to bind a name to the cache, which means you can later control the cache
	// like changing the `duration` or clearing the cache with specified Name.
	Name string

	// Force caches the query result whatever the result is nil or not.
	// It is used to avoid Cache Penetration.
	Force bool
}

// Cache sets the cache feature for the model. It caches the result of the sql, which means
// if there's another same sql request, it just reads and returns the result from cache, it
// but not committed and executed into the database.
//
// Note that, the cache feature is disabled if the model is performing select statement
// on a transaction.
func (m *Model) Cache(option CacheOption) *Model

// PageCache sets the cache feature for pagination queries. It allows to configure
// separate cache options for count query and data query in pagination.
//
// Note that, the cache feature is disabled if the model is performing select statement
// on a transaction.
func (m *Model) PageCache(countOption CacheOption, dataOption CacheOption) *Model
```

**`CacheOption` Fields:**

| Field | Type | Description |
| --- | --- | --- |
| `Duration` | `time.Duration` | Cache TTL: `Duration > 0` expires after the specified duration; `Duration == 0` never expires; `Duration < 0` (paired with `Name`) evicts the named cache entry (also supported on chained write operations). |
| `Name` | `string` | Optional custom cache key name. Binding a name lets you update or evict that specific cache entry later; if omitted, the cache key is derived from the SQL statement and arguments. |
| `Force` | `bool` | Whether to force-cache empty query results (defaults to `false`). Set to `true` to cache empty results and prevent **cache penetration**. |

## Pagination Query Cache (`PageCache`)

When executing paginated queries with `AllAndCount` or `ScanAndCount`, `gdb` runs two separate SQL statements: a `COUNT` query and a list data query. If you use `Cache(gdb.CacheOption{Name: "fixed-name", ...})` with a fixed cache name on the model, both queries share the same cache key and overwrite each other.

To solve this, `gdb` provides `PageCache(countOption, dataOption)` specifically for pagination queries, allowing independent cache configurations for the **count query (`countOption`)** and the **data query (`dataOption`)**:

- `AllAndCount` / `ScanAndCount` executes the `COUNT` query first using `countOption`; if `totalCount == 0`, it returns early without executing the data query.
- When `totalCount > 0`, it executes the page data query using `dataOption`.
- Assign distinct cache names for the total count and each page slice (for example, `"user-page-count"` and `fmt.Sprintf("user-page-data-%d-%d", page, size)`), with TTLs tailored to your workload.

For more pagination patterns, see [Model Query - Paging/Chunk](https://goframe.org/en/docs/core/gdb-chaining-query-page-chunk).

### `PageCache` Example

```go
package main

import (
	"fmt"
	"time"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		ctx  = gctx.New()
		page = 1
		size = 10
	)

	// 1. Configure separate cache options for the COUNT query and page data query
	list, total, err := g.Model("user").Ctx(ctx).PageCache(
		gdb.CacheOption{
			Duration: time.Minute * 5,
			Name:     "user-page-count",
			Force:    true,
		},
		gdb.CacheOption{
			Duration: time.Minute * 2,
			Name:     fmt.Sprintf("user-page-data-%d-%d", page, size),
			Force:    true,
		},
	).Page(page, size).AllAndCount(false)
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	g.Log().Debugf(ctx, "total: %d, list len: %d", total, len(list))

	// 2. Evict the count cache upon insert using Duration: -1 (page data caches can be cleared the same way)
	_, err = g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: -1,
		Name:     "user-page-count",
	}).Data(g.Map{
		"name": "alice",
		"site": "https://goframe.org",
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
}
```

## Important Behavior Notes

### Automatic Cache Disabling in Transactions

When a `SELECT` runs inside a transaction, `gdb` automatically skips both reading from and writing to the model query cache to prevent:
- reading stale cached snapshots instead of uncommitted changes made within the current transaction;
- polluting the shared cache with uncommitted rows if the transaction later rolls back.

This safeguard covers **both** transaction patterns (implemented in `database/gdb/gdb_model_cache.go`):
1. **Explicitly bound transactions**: queries created via `tx.Model(...)` or `m.TX(tx)` (`m.tx != nil`).
2. **Context-propagated transactions**: queries invoked inside `db.Transaction(ctx, ...)` via `db.Model(...).Ctx(ctx)` or `dao.User.Ctx(ctx)` where `gdb.TXFromCtx(ctx, group) != nil`.

See [ORM Model - Transaction](https://goframe.org/en/docs/core/gdb-chaining-transaction) for details.

### Preventing Cache Penetration with `Force: true`

When frequently querying non-existent primary keys or columns holding empty values, leaving empty results uncached lets every request hit the database:

- **`Force: false` (default)**: empty result sets (`nil` / empty `Record`/`Result`) as well as empty first-column values returned by `Value`, `Array`, or `Count` (such as `""` or `0`) are not stored in the cache.
- **`Force: true`**: forces empty results (including empty `Value`/`Array`/`Count` results) to be stored in the cache; subsequent queries with the same cache key return the cached empty result without hitting the database.

:::tip
A named cache entry is **not** automatically evicted by regular `Insert`/`Update`/`Delete` statements. Evict it explicitly by chaining `.Cache(gdb.CacheOption{Duration: -1, Name: "cache-name"})` on a write operation, or by calling `Core.ClearCache` / `Core.ClearCacheAll`.
:::

## Cache Management

### Cache Object

By default, the `ORM` instance provides a cache manager of type `*gcache.Cache`, supporting all `*gcache.Cache` features. Retrieve it via `GetCache() *gcache.Cache` to perform custom cache operations, such as:

```go
keys, err := g.DB().GetCache().Keys(ctx)
```

### Cache Adaptation (`Redis` Cache)

By default, the `ORM`'s `*gcache.Cache` uses single-process in-memory caching, which is fast but local to one process. In multi-node deployments, local caches across nodes can become inconsistent, so distributed `Redis` caching is typically preferred. Because `*gcache.Cache` uses the adapter pattern, switching to `Redis` takes only two lines:

```go
redisCache := gcache.NewAdapterRedis(g.Redis())
g.DB().GetCache().SetAdapter(redisCache)
```

For more details, see [Caching - Redis](https://goframe.org/en/docs/core/gcache-redis).

### Management Methods

To simplify query cache invalidation, `Core` provides per-table and global clearing methods:

```go
// ClearCache removes cached sql result of certain table.
func (c *Core) ClearCache(ctx context.Context, table string) (err error)

// ClearCacheAll removes all cached sql result from cache
func (c *Core) ClearCacheAll(ctx context.Context) (err error)
```

Both methods live on `*gdb.Core`, which is accessible from the `DB` interface via `GetCore()`:

```go
// Clear cached SQL query results for a specific table (e.g. user)
err := g.DB().GetCore().ClearCache(ctx, "user")

// Clear all SQL query caches as well as internal metadata memory cache
err = g.DB().GetCore().ClearCacheAll(ctx)
```

:::warning Effect of `ClearCacheAll` on Internal Metadata Cache
`Core.ClearCacheAll(ctx)` clears **both** the SQL query result cache (`c.db.GetCache().Clear(ctx)`) **and** `gdb`'s internal memory cache `innerMemCache` (`c.GetInnerMemCache().Clear(ctx)`), which stores cached table lists and table field metadata (including metadata manually registered via `Core.SetTableFields`).

If you only need to evict query results without wiping table field metadata (especially in offline or pre-registered metadata setups), prefer `ClearCache(ctx, table)` or re-register required table fields after calling `ClearCacheAll(ctx)`. See [ORM Senior - Table Fields Registration](https://goframe.org/en/docs/core/gdb-senior-table-fields).
:::

## Usage Example

### Table Structure

```sql
CREATE TABLE `user` (
  `uid` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(30) NOT NULL DEFAULT '' COMMENT 'Nickname',
  `site` varchar(255) NOT NULL DEFAULT '' COMMENT 'Homepage',
  PRIMARY KEY (`uid`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4;
```

### Sample Code

```go
package main

import (
	"time"

	"github.com/gogf/gf/v2/database/gdb"
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	var (
		db  = g.DB()
		ctx = gctx.New()
	)

	// Enable debug mode to log all executed SQL statements
	db.SetDebug(true)

	// Insert test data
	_, err := g.Model("user").Ctx(ctx).Data(g.Map{
		"name": "john",
		"site": "https://goframe.org",
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// Execute the query twice and cache the result for 1 hour with an optional cache name
	for i := 0; i < 2; i++ {
		r, err := g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
			Duration: time.Hour,
			Name:     "vip-user",
			Force:    false,
		}).Where("uid", 1).One()
		if err != nil {
			g.Log().Fatal(ctx, err)
		}
		g.Log().Debug(ctx, r.Map())
	}

	// Perform an update and clear the named query cache
	_, err = g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: -1,
		Name:     "vip-user",
		Force:    false,
	}).Data(gdb.Map{"name": "smith"}).Where("uid", 1).Update()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// Query again to populate the cache with the updated record
	r, err := g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: time.Hour,
		Name:     "vip-user",
		Force:    false,
	}).Where("uid", 1).One()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	g.Log().Debug(ctx, r.Map())

	// Force-cache an empty result (anti-cache-penetration) with Force: true
	emptyRecord, err := g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: time.Minute,
		Name:     "missing-user-99999",
		Force:    true,
	}).Where("uid", 99999).One()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	g.Log().Debug(ctx, "isEmpty:", emptyRecord.IsEmpty())
}
```

Output after execution (table structure is for illustration):

```text
2022-02-08 17:36:19.817 [DEBU] {c0424c75f1c5d116d0df0f7197379412} [  1 ms] [default] [rows:1  ] SELECT * FROM `user` WHERE `uid`=1 LIMIT 1
2022-02-08 17:36:19.817 [DEBU] {c0424c75f1c5d116d0df0f7197379412} {"name":"john","site":"https://goframe.org","uid":1}
2022-02-08 17:36:19.817 [DEBU] {c0424c75f1c5d116d0df0f7197379412} {"name":"john","site":"https://goframe.org","uid":1}
2022-02-08 17:36:19.817 [DEBU] {c0424c75f1c5d116d0df0f7197379412} [  0 ms] [default] [rows:1  ] UPDATE `user` SET `name`='smith' WHERE `uid`=1
2022-02-08 17:36:19.818 [DEBU] {c0424c75f1c5d116d0df0f7197379412} [  1 ms] [default] [rows:1  ] SELECT * FROM `user` WHERE `uid`=1 LIMIT 1
2022-02-08 17:36:19.818 [DEBU] {c0424c75f1c5d116d0df0f7197379412} {"name":"smith","site":"https://goframe.org","uid":1}
```

Key observations:

1. Database `debug` mode is enabled so every SQL statement actually executed against the database is logged to the console.
2. In the two consecutive `One` calls, the first hits the database and the second is served directly from cache, so only one `SELECT` statement is printed and both calls return identical data.
3. Setting a custom cache name (`vip-user`) makes targeted invalidation straightforward; if you do not need name-based invalidation, `Name` can be left empty.
4. Executing `Update` with `Duration: -1` and the same `Name` evicts that cache entry.
5. The subsequent `One` query re-fetches and caches the updated row, while the `Force: true` query caches the empty result to guard against cache penetration.
