---
title: "ORM查询-分页与分块查询"
url: "https://goframe.org/docs/core/gdb-chaining-query-page-chunk"
markdown_url: "https://goframe.org/docs/core/gdb-chaining-query-page-chunk.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM链式操作 / ORM链式操作-数据查询"
published: "2026-12-18"
updated: "2026-12-18"
description: "全面讲解GoFrame框架ORM中的分页与分块查询能力，涵盖Limit、Offset、Page方法的参数规则与负数零值边界处理、大结果集流式迭代Model.Chunk与内存切分Result.Chunk的用法差异，以及结合AllAndCount、ScanAndCount与PageCache独立分页缓存的最佳实践。"
keywords: ["GoFrame", "GoFrame框架", "ORM", "gdb", "分页查询", "分块查询", "Limit", "Offset", "Page", "Chunk", "ChunkHandler", "Result.Chunk", "PageCache", "AllAndCount", "ScanAndCount", "流式处理"]
---

# ORM查询-分页与分块查询

## 基本介绍

在日常业务开发中，分页列表查询与大表批处理遍历是最常见的数据库操作场景。`GoFrame` 的 `gdb` 模块提供了完整的分页、偏移限制、流式分块以及分页缓存能力，兼顾易用性与多数据库方言兼容。

### 核心方法总览

| 方法签名 | 所属类型 | 作用说明 |
| --- | --- | --- |
| `Limit(limit ...int) *Model` | `*gdb.Model` | 设置查询条数限制，支持单参数 `LIMIT n` 与双参数 `LIMIT start, limit`（偏移从 `0` 开始）。 |
| `Offset(offset int) *Model` | `*gdb.Model` | 设置 `OFFSET` 偏移量，常与单参数 `Limit` 组合用于 `PostgreSQL`、`SQL Server` 等方言。 |
| `Page(page, limit int) *Model` | `*gdb.Model` | 按页码分页查询，`page` 从 `1` 开始计算，内部自动换算起始偏移 `(page - 1) * limit`。 |
| `Chunk(size int, handler ChunkHandler)` | `*gdb.Model` | 分批从数据库流式读取大结果集，逐批回调处理，控制内存峰值并支持提前中止。 |
| `Chunk(size int) []Result` | `gdb.Result` | 将已加载到内存中的 `Result` 结果集按指定批次大小切分为多个子结果集。 |
| `PageCache(countOption, dataOption CacheOption) *Model` | `*gdb.Model` | 为分页查询分别配置总数查询（`COUNT`）和数据查询的独立缓存策略，配合 `AllAndCount` / `ScanAndCount` 使用。 |

## `Limit` 与 `Offset` 限制查询

### 方法定义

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

### 使用示例

```go
// 1. 单参数 Limit：限制最多返回 10 条记录
// SELECT * FROM `user` ORDER BY `id` ASC LIMIT 10
res, err := g.Model("user").Ctx(ctx).OrderAsc("id").Limit(10).All()

// 2. 双参数 Limit(start, limit)：跳过前 20 条，取 10 条（起始偏移从 0 开始）
// SELECT * FROM `user` ORDER BY `id` ASC LIMIT 20,10
res, err = g.Model("user").Ctx(ctx).OrderAsc("id").Limit(20, 10).All()

// 3. 搭配 Offset：生成标准 LIMIT ... OFFSET ... 语法（适用于 PostgreSQL、SQL Server、SQLite 等）
// SELECT * FROM "user" ORDER BY "id" ASC LIMIT 10 OFFSET 20
res, err = g.Model("user").Ctx(ctx).OrderAsc("id").Limit(10).Offset(20).All()
```

:::tip 跨数据库分页方言自动改写
使用 `Limit(start, limit)` 或 `Page(page, limit)` 时，各官方驱动会在底层 `DoFilter` 中自动完成方言适配，业务代码无需按数据库手写差异化分页 SQL：
- `PostgreSQL` / `GaussDB`：自动将 `LIMIT start,count` 改写为 `LIMIT count OFFSET start`。
- `SQL Server`：自动将 `LIMIT` / `OFFSET` 改写为 `TOP` 或 `OFFSET ... ROWS FETCH NEXT ... ROWS ONLY`。
- `Oracle`：自动将 `LIMIT` / `OFFSET` 包装改写为 `ROWNUM` 子查询分页。
:::

## `Page` 分页查询

### 方法定义

```go
// Page sets the paging number for the model.
// The parameter `page` is started from 1 for paging.
// Note that, it differs that the Limit function starts from 0 for "LIMIT" statement.
// Note: Negative limit values are treated as zero.
func (m *Model) Page(page, limit int) *Model
```

### `Page` 与 `Limit` 的起始索引差异

`Page(page, limit)` 面向业务分页场景，**页码 `page` 从 `1` 开始**；而 `Limit(start, limit)` 面向 SQL 偏移语义，**起始位置 `start` 从 `0` 开始**。两者内部换算关系如下：

| 业务需求 | `Page` 写法 | 等价 `Limit` 写法 | 生成的 SQL 子句（MySQL） |
| --- | --- | --- | --- |
| 第 1 页，每页 10 条 | `Page(1, 10)` | `Limit(0, 10)` | `LIMIT 0,10` |
| 第 2 页，每页 10 条 | `Page(2, 10)` | `Limit(10, 10)` | `LIMIT 10,10` |
| 第 3 页，每页 20 条 | `Page(3, 20)` | `Limit(40, 20)` | `LIMIT 40,20` |

```go
// 查询第 2 页，每页 10 条
// SELECT * FROM `user` WHERE `status`=1 ORDER BY `id` DESC LIMIT 10,10
res, err := g.Model("user").Ctx(ctx).
    Where("status", 1).
    OrderDesc("id").
    Page(2, 10).
    All()
```

:::note
如果在同一链式调用中同时调用了 `Limit` 和 `Page`，后调用的方法会覆盖先前设置的起始偏移与条数限制（例如 `Limit(5).Page(1, 3)` 最终生效的是 `Page(1, 3)`）。
:::

## 负数与零值边界处理

从 `v2.10` 版本起，`gdb` 对 `Limit`、`Offset`、`Page` 传入的负数与非正页码进行了统一的安全归一化处理，避免拼出 `LIMIT -1` 或 `OFFSET -5` 等非法 SQL：

| 调用方式 | 归一化后内部值 | 实际执行行为 |
| --- | --- | --- |
| `Limit(-1)` / `Limit(0)` | `limit = 0` | **不拼接 `LIMIT` 子句**，查询全部匹配记录。 |
| `Limit(-10, -5)` | `start = 0, limit = 0` | **不拼接 `LIMIT` 子句**，查询全部匹配记录。 |
| `Limit(-10, 5)` | `start = 0, limit = 5` | 生成 `LIMIT 0,5`。 |
| `Offset(-5)` | `offset = 0` | 生成 `OFFSET 0`。 |
| `Page(0, 10)` / `Page(-1, 10)` | `page` 按 `1` 处理，`start = 0, limit = 10` | 等价于 `Page(1, 10)`，生成 `LIMIT 0,10`。 |
| `Page(2, 0)` / `Page(2, -10)` | `limit = 0, start = 0` | **不拼接 `LIMIT` 子句**，查询全部匹配记录。 |

:::warning 接口入参仍需校验 `pageSize`
需要注意：在 `gdb` 中当 `limit` 为 `0`（包括传入 `0` 或负数被归一化为 `0`）时，框架视为**不限制返回条数**，`All()` 会返回满足条件的全量数据。因此在对外 HTTP/RPC 分页接口中，务必对用户传入的 `pageSize` 进行默认值兜底与上限校验（例如 `1 <= pageSize <= 100`），防止恶意传入 `pageSize=0` 或负数导致全表拖库。
:::

## 大结果集分批流式处理（`Model.Chunk`）

当需要全表扫描、数据迁移、批量导出或离线统计数十万甚至上百万条记录时，直接调用 `All()` 会将全部结果一次性加载到内存，极易导致内存暴涨（OOM）。此时应使用 `Model.Chunk()` 分批查询并流式处理。

### 方法与回调定义

```go
// ChunkHandler is a function that is used in function Chunk, which handles given Result and error.
// It returns true if it wants to continue chunking, or else it returns false to stop chunking.
type ChunkHandler func(result Result, err error) bool

// Chunk iterates the query result with given `size` and `handler` function.
func (m *Model) Chunk(size int, handler ChunkHandler)
```

### 内部执行与终止机制

`Model.Chunk(size, handler)` 内部按页码递增循环执行 `model.Page(page, size).All()`，具有以下明确行为：

1. **错误处理**：若某批次数据库查询出错，会调用 `handler(nil, err)` 通知调用方，并立即停止后续迭代。
2. **空结果终止**：若某批次查询结果为空（`len(data) == 0`），直接结束循环（不会调用 `handler`）。
3. **提前中止**：每次拿到非空批次后调用 `handler(data, nil)`；若 `handler` 返回 `false`，立即停止后续查询；返回 `true` 则继续读取下一批。
4. **尾页优化**：当某批次返回的记录数小于 `size`（说明已是最后一页）时，在本次 `handler` 执行完毕后直接退出循环，省去一次多余的空查询。

### 使用示例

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

    // 每次仅从数据库读取 500 条记录到内存，务必配合确定排序字段（如主键 id）
    g.Model("user").Ctx(ctx).
        Where("status", 1).
        OrderAsc("id").
        Chunk(500, func(result gdb.Result, err error) bool {
            if err != nil {
                chunkErr = err
                return false
            }

            for _, record := range result {
                // 处理单条记录...
                _ = record["id"].Int64()
                processed++

                // 满足特定业务条件时可随时提前中止迭代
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

:::tip 分块遍历最佳实践
1. **务必指定稳定的 `Order` 排序**（如 `OrderAsc("id")`）：未指定排序时，不同批次可能出现数据重复或漏读。
2. **避免在遍历过程中修改过滤条件字段**：例如按 `Where("status", 0)` 分块遍历并在回调里将 `status` 更新为 `1` 时，后续页码偏移会跳过未处理记录；此类场景应循环使用固定 `Limit(size)`（不偏移）或采用主键游标方式（`WhereGT("id", lastId).OrderAsc("id").Limit(size)`）。
3. **深分页性能优化**：`Model.Chunk` 底层基于 `Page(page, size)` 偏移分页，在超大表深偏移（如百万级偏移）时查询会变慢；对于超大规模数据批处理，推荐改为基于自增主键的游标分页（Keyset Pagination）。
:::

## 内存结果集切分（`Result.Chunk`）

除数据库级流式分块 `Model.Chunk` 外，`gdb.Result` 也提供了内存级的切片分组方法 `Result.Chunk`，用于将已经查出的结果集按固定大小拆分（例如分批调用外部批量 RPC 接口或分批写入下游系统）。

### 方法定义

```go
// Chunk splits a Result into multiple Results,
// the size of each array is determined by `size`.
// The last chunk may contain less than size elements.
func (r Result) Chunk(size int) []Result
```

- 当 `size < 1` 时返回 `nil`。
- 最后一个子切片的元素数量可能小于 `size`。

### 使用示例

```go
// 假设已查询出结果集 r（例如共 10 条记录）
r, err := g.Model("user").Ctx(ctx).Where("status", 1).All()
if err != nil {
    panic(err)
}

// 按每批 3 条切分：得到 4 个子 Result，长度分别为 3、3、3、1
chunks := r.Chunk(3)
for i, batch := range chunks {
    fmt.Printf("batch %d: %d rows\n", i+1, len(batch))
}
```

### `Model.Chunk` 与 `Result.Chunk` 对比

| 对比维度 | `Model.Chunk(size, handler)` | `Result.Chunk(size)` |
| --- | --- | --- |
| 切分阶段 | 数据库查询阶段（分批发起 `SELECT ... LIMIT`） | 内存后处理阶段（对已有 `Result` 切片切分） |
| 内存占用 | 仅保留当前批次 `size` 条记录，内存峰值可控 | 需先将全部结果读入内存 |
| 典型场景 | 大表全量扫描、数据导出、离线任务批处理 | 小中等结果集分批推送第三方接口、分批批量写入 |

## 分页查询与独立缓存最佳实践（`AllAndCount` / `ScanAndCount` + `PageCache`）

业务中的分页列表接口通常需要同时返回「当前页数据列表」和「符合条件的总记录数」。`gdb` 提供了 `AllAndCount` 和 `ScanAndCount` 两个便捷方法，能够自动忽略计数 SQL 中的 `Limit`/`Page` 和 `Order`，并在 `totalCount == 0` 时直接短路跳过数据查询。

详细用法请参考：[ORM查询-AllAndCount](https://goframe.org/docs/core/gdb-chaining-query-all-and-count) 与 [ORM查询-ScanAndCount](https://goframe.org/docs/core/gdb-chaining-query-scan-and-count)。

### 分页独立缓存：`PageCache`

在高并发分页场景中，总数统计（`SELECT COUNT(1) ...`）与各页数据查询（`SELECT ... LIMIT ...`）往往适合不同的缓存 TTL 与清理策略——例如总数统计开销大、可缓存较长时间并按统一名称主动失效，而单页数据缓存时间可以更短。

为此，`gdb` 提供了 `Model.PageCache()` 方法，用于为 `AllAndCount` 和 `ScanAndCount` 分别指定总数缓存与数据缓存选项：

```go
// PageCache sets the cache feature for pagination queries. It allows to configure
// separate cache options for count query and data query in pagination.
//
// Note that, the cache feature is disabled if the model is performing select statement
// on a transaction.
func (m *Model) PageCache(countOption CacheOption, dataOption CacheOption) *Model
```

**参数说明：**

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `countOption` | `gdb.CacheOption` | 应用于内部 `Count()` 总数查询的缓存配置（TTL、缓存名称、防穿透 `Force`）。 |
| `dataOption` | `gdb.CacheOption` | 应用于内部当前页数据列表查询的缓存配置。 |

### 完整分页 + `PageCache` + `ScanAndCount` 示例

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
    // 校验并兜底分页参数，防止传入 <= 0 的 pageSize 触发无限制全表查询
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
            // 总数查询缓存 5 分钟，并指定名称以便写入时按名称清理
            gdb.CacheOption{
                Duration: 5 * time.Minute,
                Name:     fmt.Sprintf("user:list:count:status:%d", status),
                Force:    true,
            },
            // 单页数据缓存 30 秒，不指定固定 Name 时自动按完整 SQL+参数区分每一页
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

    // 当发生新增/删除导致总数变化时，可通过 Duration: -1 精确清理总数缓存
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

:::note `PageCache` 使用注意事项
1. **事务内自动禁用**：与 `Cache()` 一致，在数据库事务中执行查询时 `PageCache()` 自动失效，保证事务内读到最新数据。
2. **自定义 `Name` 键冲突注意**：设置 `CacheOption.Name` 后，缓存键将使用该自定义名称替代 SQL 哈希，因此**切勿**为不同页码的数据查询（`dataOption`）使用同一个固定 `Name`，否则不同页会命中同一份缓存；如需指定名称，请将 `page`、`pageSize` 及查询条件拼接到 `Name` 中，或留空交由框架按 SQL 与参数自动生成键。
3. **分布式缓存**：默认查询缓存为进程内内存缓存，多实例部署请结合 `Redis` 适配器使用，详见 [ORM链式操作-查询缓存](https://goframe.org/docs/core/gdb-chaining-query-cache)。
:::

## 相关文档

- [ORM查询-AllAndCount](https://goframe.org/docs/core/gdb-chaining-query-all-and-count)
- [ORM查询-ScanAndCount](https://goframe.org/docs/core/gdb-chaining-query-scan-and-count)
- [ORM查询-分组排序过滤](https://goframe.org/docs/core/gdb-chaining-query-group-order-having)
- [ORM链式操作-查询缓存](https://goframe.org/docs/core/gdb-chaining-query-cache)
