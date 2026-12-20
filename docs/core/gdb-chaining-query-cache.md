---
title: "ORM链式操作-查询缓存"
url: "https://goframe.org/docs/core/gdb-chaining-query-cache"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-cache.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架 ORM 链式操作中的查询缓存特性，涵盖 Cache 与分页独立缓存 PageCache 方法签名与 CacheOption 配置项、Force 强制缓存空结果防缓存穿透机制、显式事务与上下文传播事务自动禁用缓存行为、Redis 分布式缓存适配，以及 ClearCache 与 ClearCacheAll（含 innerMemCache 影响）缓存管理方法与完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "查询缓存", "链式操作", "Cache", "PageCache", "CacheOption", "Force", "缓存穿透", "分页缓存", "AllAndCount", "ScanAndCount", "ClearCache", "ClearCacheAll", "Redis缓存", "TXFromCtx"]
---

# ORM链式操作-查询缓存

## 查询缓存

`gdb` 支持对查询结果的缓存处理，常用于多读少写的查询缓存场景，并支持手动缓存清理与分页独立缓存。需要注意的是，查询缓存仅支持链式操作，且在事务操作下会自动禁用。

### 核心方法与配置定义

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

**`CacheOption` 字段说明：**

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `Duration` | `time.Duration` | 缓存过期时间：`Duration > 0` 表示在指定时长后过期；`Duration == 0` 表示永不过期；`Duration < 0` 表示在配合 `Name` 时清理对应名称的缓存（也可用于写操作链式清理指定缓存）。 |
| `Name` | `string` | 可选的自定义缓存名称。指定后便于后续在写操作或查询时按名称精准清理缓存；若留空则自动基于 SQL 语句与参数生成缓存键。 |
| `Force` | `bool` | 是否强制缓存空结果（默认 `false`）。设为 `true` 时，即使查询结果为空也会写入缓存，用于防止**缓存穿透**。 |

## 分页查询缓存 `PageCache`

在使用 `AllAndCount` 或 `ScanAndCount` 进行分页查询时，底层会先后执行 `COUNT` 总数查询与列表数据查询两条 SQL。如果直接通过 `Cache(gdb.CacheOption{Name: "fixed-name", ...})` 为链式对象设置固定名称的缓存，两条查询会共用同一个缓存键，导致结果相互覆盖。

为此，`gdb` 提供了专用于分页查询的 `PageCache(countOption, dataOption)` 方法，分别为 **总数查询（`countOption`）** 与 **列表数据查询（`dataOption`）** 配置独立的缓存策略：

- `AllAndCount` / `ScanAndCount` 会先使用 `countOption` 执行 `COUNT` 查询；若总数为 `0` 则直接返回，不再执行数据查询。
- 当总数大于 `0` 时，再使用 `dataOption` 执行当前页的数据查询。
- 建议为总数查询和各分页数据查询设置不同的缓存名称（例如 `"user-page-count"` 与 `fmt.Sprintf("user-page-data-%d-%d", page, size)`），并按业务特点设置差异化的 TTL。

更多分页查询用法请参考 [ORM查询-分页与分块查询](https://goframe.org/docs/core/gdb-chaining-query-page-chunk)。

### `PageCache` 使用示例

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

	// 1. 使用 PageCache 分别为 COUNT 查询和列表数据查询配置独立缓存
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

	// 2. 新增记录时通过 Duration: -1 清理总数缓存（亦可同样清理对应页的数据缓存）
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

## 重要行为说明

### 事务中自动禁用查询缓存

在事务中执行查询时，`gdb` 会自动跳过模型查询缓存的读取与写入，避免以下风险：
- 事务内部读到事务开始前的旧缓存快照，看不到当前事务内已修改的数据；
- 事务内部读取的未提交数据被写入共享缓存，事务回滚后造成脏缓存污染。

该机制同时覆盖两种事务调用方式（源码位于 `database/gdb/gdb_model_cache.go`）：
1. **显式绑定事务对象**：通过 `tx.Model(...)` 或 `m.TX(tx)` 执行的查询（`m.tx != nil`）。
2. **上下文传播事务**：在 `db.Transaction(ctx, ...)` 闭包内使用携带事务上下文的 `db.Model(...).Ctx(ctx)` 或 `dao.User.Ctx(ctx)` 执行的查询（`gdb.TXFromCtx(ctx, group) != nil`）。

详见 [ORM链式操作-事务处理](https://goframe.org/docs/core/gdb-chaining-transaction)。

### `Force: true` 强制缓存空结果防穿透

在高频查询不存在主键或空字段值的场景下，若不缓存空结果，每次请求都会直接打到数据库造成缓存穿透：

- **`Force: false`（默认）**：查询无结果（空 `Record`/`Result`）或 `Value`/`Array`/`Count` 查到的首列值为空（如空字符串 `""` 或 `0`）时，不会将空结果写入缓存。
- **`Force: true`**：无论查询结果为空集（`nil` / 空 `Result`）还是 `Value`/`Array`/`Count` 返回空值，都会强制写入缓存；后续命中相同缓存键的查询会直接返回缓存的空结果，不再访问数据库。

:::tip
对于带有自定义 `Name` 的缓存项，普通的 `Insert`/`Update`/`Delete` 写操作**不会**自动驱逐该缓存；只有在写操作上显式链式调用 `.Cache(gdb.CacheOption{Duration: -1, Name: "缓存名"})`，或主动调用 `Core.ClearCache` / `Core.ClearCacheAll` 时，对应缓存才会被清理。
:::

## 缓存管理

### 缓存对象

`ORM` 对象默认情况下提供了缓存管理对象，该缓存对象类型为 `*gcache.Cache`，也就是说同时也支持 `*gcache.Cache` 的所有特性。可以通过 `GetCache() *gcache.Cache` 接口方法获得该缓存对象，并通过返回的对象实现自定义的各种缓存操作，例如：

```go
keys, err := g.DB().GetCache().Keys(ctx)
```

### 缓存适配（`Redis` 缓存）

默认情况下 `ORM` 的 `*gcache.Cache` 缓存对象提供的是单进程内存缓存，虽然性能非常高效，但是只能在单进程内使用。如果服务采用多节点部署，多节点之间的缓存可能会产生数据不一致的情况，因此大多数场景下我们都是通过 `Redis` 服务器来实现对数据库查询数据的缓存。`*gcache.Cache` 对象采用了适配器设计模式，可以轻松实现从单进程内存缓存切换为分布式的 `Redis` 缓存。使用示例：

```go
redisCache := gcache.NewAdapterRedis(g.Redis())
g.DB().GetCache().SetAdapter(redisCache)
```

更多介绍请参考：[缓存管理-Redis缓存](https://goframe.org/docs/core/gcache-redis)

### 管理方法

为简化数据库的查询缓存管理，`Core` 提供了按表清理与全局清理两个缓存管理方法：

```go
// ClearCache removes cached sql result of certain table.
func (c *Core) ClearCache(ctx context.Context, table string) (err error)

// ClearCacheAll removes all cached sql result from cache
func (c *Core) ClearCacheAll(ctx context.Context) (err error)
```

可以看到这两个方法是挂载在 `Core` 对象上的，底层的 `Core` 对象已通过 `DB` 接口暴露，可通过以下方式获取并调用：

```go
// 清空指定表（如 user）的 SQL 查询缓存
err := g.DB().GetCore().ClearCache(ctx, "user")

// 清空全部 SQL 查询缓存及内部元数据内存缓存
err = g.DB().GetCore().ClearCacheAll(ctx)
```

:::warning 注意 `ClearCacheAll` 对内部元数据缓存的影响
`Core.ClearCacheAll(ctx)` 不仅会清空 SQL 查询结果缓存（`c.db.GetCache().Clear(ctx)`），还会**同时清空 `gdb` 内部内存缓存 `innerMemCache`**（`c.GetInnerMemCache().Clear(ctx)`），其中包含已缓存的数据库表名列表与表字段元数据（含通过 `Core.SetTableFields` 手动注册的表字段元数据）。

如果仅需清理业务查询缓存而保留表字段元数据（尤其是离线/自定义注册元数据的场景），建议优先使用按表清理的 `ClearCache(ctx, table)`，或在 `ClearCacheAll(ctx)` 后重新注册必要的表字段元数据。详见 [ORM高级特性-表字段元数据注册](https://goframe.org/docs/core/gdb-senior-table-fields)。
:::

## 使用示例

### 数据表结构

```sql
CREATE TABLE `user` (
  `uid` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(30) NOT NULL DEFAULT '' COMMENT '昵称',
  `site` varchar(255) NOT NULL DEFAULT '' COMMENT '主页',
  PRIMARY KEY (`uid`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4;
```

### 示例代码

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

	// 开启调试模式，以便于记录所有执行的 SQL
	db.SetDebug(true)

	// 写入测试数据
	_, err := g.Model("user").Ctx(ctx).Data(g.Map{
		"name": "john",
		"site": "https://goframe.org",
	}).Insert()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 执行 2 次查询并将查询结果缓存 1 小时，并可指定缓存名称（可选）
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

	// 执行更新操作，并清理指定名称的查询缓存
	_, err = g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: -1,
		Name:     "vip-user",
		Force:    false,
	}).Data(gdb.Map{"name": "smith"}).Where("uid", 1).Update()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}

	// 再次执行查询，重新启用查询缓存特性
	r, err := g.Model("user").Ctx(ctx).Cache(gdb.CacheOption{
		Duration: time.Hour,
		Name:     "vip-user",
		Force:    false,
	}).Where("uid", 1).One()
	if err != nil {
		g.Log().Fatal(ctx, err)
	}
	g.Log().Debug(ctx, r.Map())

	// 强制缓存空结果（防缓存穿透）：查询不存在的记录并设置 Force: true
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

执行后输出结果为（测试表数据结构仅供示例参考）：

```text
2022-02-08 17:36:19.817 [DEBU] {c0424c75f1c5d116d0df0f7197379412} [  1 ms] [default] [rows:1  ] SELECT * FROM `user` WHERE `uid`=1 LIMIT 1
2022-02-08 17:36:19.817 [DEBU] {c0424c75f1c5d116d0df0f7197379412} {"name":"john","site":"https://goframe.org","uid":1}
2022-02-08 17:36:19.817 [DEBU] {c0424c75f1c5d116d0df0f7197379412} {"name":"john","site":"https://goframe.org","uid":1}
2022-02-08 17:36:19.817 [DEBU] {c0424c75f1c5d116d0df0f7197379412} [  0 ms] [default] [rows:1  ] UPDATE `user` SET `name`='smith' WHERE `uid`=1
2022-02-08 17:36:19.818 [DEBU] {c0424c75f1c5d116d0df0f7197379412} [  1 ms] [default] [rows:1  ] SELECT * FROM `user` WHERE `uid`=1 LIMIT 1
2022-02-08 17:36:19.818 [DEBU] {c0424c75f1c5d116d0df0f7197379412} {"name":"smith","site":"https://goframe.org","uid":1}
```

可以看到：

1. 为了方便展示缓存效果，这里开启了数据库 `debug` 特性，所有实际提交到数据库的 SQL 操作都会输出到终端。
2. 连续执行两次 `One` 查询：第一次走了数据库 SQL 查询，第二次直接命中缓存，SQL 没有提交到数据库执行，因此只打印了一条查询 SQL，且两次结果一致。
3. 为该查询缓存设置了自定义名称 `vip-user`，便于后续在写操作时按名称清空缓存；如果无需按名清理，可以留空不设 `Name`。
4. 当执行 `Update` 更新操作时，配合 `Duration: -1` 与同名 `Name` 清空指定缓存。
5. 随后再次执行 `One` 查询时重新查库并缓存最新数据；而设置 `Force: true` 的空结果查询同样会被写入缓存，防止重复查库穿透。
