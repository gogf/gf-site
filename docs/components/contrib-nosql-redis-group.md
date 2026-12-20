---
title: "Redis-分组操作"
url: "https://goframe.org/docs/components/contrib-nosql-redis-group"
markdown_url: "https://goframe.org/docs/components/contrib-nosql-redis-group.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / NoSQL Redis"
published: "2026-12-18"
updated: "2026-12-18"
description: "全面介绍GoFrame框架gredis组件的8大操作分组接口体系，涵盖IGroupGeneric、IGroupString、IGroupHash、IGroupList、IGroupSet、IGroupSortedSet、IGroupPubSub与IGroupScript共111个类型安全方法、全部选项结构体、ZRange分数与字典序边界增强特性，以及Stream/Bitmap/HyperLogLog/Geo等未封装命令的执行方案。"
keywords: ["GoFrame", "GoFrame框架", "gredis", "Redis分组操作", "AdapterGroup", "IGroupGeneric", "IGroupString", "IGroupHash", "IGroupList", "IGroupSet", "IGroupSortedSet", "IGroupPubSub", "IGroupScript", "ZRange", "Redis接口", "NoSQL Redis"]
---

# Redis-分组操作

## 基本介绍

`gredis` 组件通过 `AdapterGroup` 接口将最常用的 `Redis` 命令按数据类型与能力划分为 **8 个操作分组**，社区默认适配器 `github.com/gogf/gf/contrib/nosql/redis/v2` 为这 8 个分组提供了完整的 **111 个类型安全方法**实现，免去了手写原始命令名与手动转换常见返回值的繁琐工作。

:::tip
以下接口签名与行为基于 `GoFrame v2.10.6` 源码整理，完整接口定义请参考代码文档：[https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis](https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis)。使用前请确保已引入社区适配器 `_ "github.com/gogf/gf/contrib/nosql/redis/v2"`。
:::

## 分组全景与调用方式

### 8 大操作分组总览

| 分组接口 | 分组获取方法 | 方法数量 | 配套选项 / 数据结构 | 覆盖范围 |
| :--- | :--- | :---: | :--- | :--- |
| `IGroupGeneric` | `GroupGeneric()` | 23 | `CopyOption`、`FlushOp`、`ExpireOption`、`ScanOption` | Key 通用管理、TTL 过期控制、扫描与库级操作（`DBSize`/`FlushDB`/`FlushAll`） |
| `IGroupString` | `GroupString()` | 19 | `TTLOption`、`SetOption`、`GetEXOption` | 字符串读写、原子增减、范围读写与批量存取 |
| `IGroupHash` | `GroupHash()` | 14 | 无 | 哈希表字段增删改查、原子增减与全量读取 |
| `IGroupList` | `GroupList()` | 17 | `LInsertOp`（`LInsertBefore` / `LInsertAfter`） | 列表两端推入弹出、范围裁剪、阻塞弹出与列表转移 |
| `IGroupSet` | `GroupSet()` | 15 | 无 | 无序集合成员管理、随机采样及交/并/差集运算 |
| `IGroupSortedSet` | `GroupSortedSet()` | 14 | `ZAddOption`、`ZAddMember`、`ZRangeOption`、`ZRangeOptionLimit`、`ZRevRangeOption` | 有序集合分数管理、排名查询与按索引/分数/字典序范围查询 |
| `IGroupPubSub` | `GroupPubSub()` | 3 | `Message`、`Subscription` | 频道消息发布、精准订阅与模式订阅 |
| `IGroupScript` | `GroupScript()` | 6 | `ScriptFlushOption` | 服务端 `Lua` 脚本执行与脚本缓存管理 |

### 两种等价调用方式

`*gredis.Redis` 结构体在初始化时同时内嵌了 `Adapter`（包含 `AdapterGroup`）以及全部 8 个 `IGroup*` 分组接口，因此开发者有两种完全等价的调用方式：

1. **直接调用（简洁）**：直接在 `*gredis.Redis` 实例上调用具体命令方法，例如 `g.Redis().ZRange(...)`。
2. **显式分组调用（便于检索）**：先通过 `Group*()` 获取对应分组接口再调用具体方法，例如 `g.Redis().GroupSortedSet().ZRange(...)`，在 IDE 中按数据类型自动补全时尤为方便。

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    // 方式一：直接在 *gredis.Redis 对象上调用
    _, err := g.Redis().ZAdd(ctx, "leaderboard", nil,
        gredis.ZAddMember{Score: 100, Member: "alice"},
        gredis.ZAddMember{Score: 200, Member: "bob"},
    )
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    members, err := g.Redis().ZRange(ctx, "leaderboard", 0, -1)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("direct:", members.Strings())

    // 方式二：显式通过 GroupSortedSet() 分组接口调用
    members2, err := g.Redis().GroupSortedSet().ZRange(ctx, "leaderboard", 0, -1)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("grouped:", members2.Strings())
}
```

---

## `IGroupGeneric`（通用与库级操作，23 个方法）

`IGroupGeneric` 汇总了 `Key` 通用管理、过期时间控制以及常用数据库级操作（如 `DBSize`、`FlushDB`、`FlushAll`）。

### 接口签名

```go
type IGroupGeneric interface {
    Copy(ctx context.Context, source, destination string, option ...CopyOption) (int64, error)
    Exists(ctx context.Context, keys ...string) (int64, error)
    Type(ctx context.Context, key string) (string, error)
    Unlink(ctx context.Context, keys ...string) (int64, error)
    Rename(ctx context.Context, key, newKey string) error
    RenameNX(ctx context.Context, key, newKey string) (int64, error)
    Move(ctx context.Context, key string, db int) (int64, error)
    Del(ctx context.Context, keys ...string) (int64, error)
    RandomKey(ctx context.Context) (string, error)
    DBSize(ctx context.Context) (int64, error)
    Keys(ctx context.Context, pattern string) ([]string, error)
    Scan(ctx context.Context, cursor uint64, option ...ScanOption) (uint64, []string, error)
    FlushDB(ctx context.Context, option ...FlushOp) error
    FlushAll(ctx context.Context, option ...FlushOp) error
    Expire(ctx context.Context, key string, seconds int64, option ...ExpireOption) (int64, error)
    ExpireAt(ctx context.Context, key string, time time.Time, option ...ExpireOption) (int64, error)
    ExpireTime(ctx context.Context, key string) (*gvar.Var, error)
    TTL(ctx context.Context, key string) (int64, error)
    Persist(ctx context.Context, key string) (int64, error)
    PExpire(ctx context.Context, key string, milliseconds int64, option ...ExpireOption) (int64, error)
    PExpireAt(ctx context.Context, key string, time time.Time, option ...ExpireOption) (int64, error)
    PExpireTime(ctx context.Context, key string) (*gvar.Var, error)
    PTTL(ctx context.Context, key string) (int64, error)
}
```

### 选项结构体与常量

```go
// CopyOption 为 Copy 提供可选参数。
type CopyOption struct {
    DB      int  // 指定目标 key 所在的逻辑数据库索引。
    REPLACE bool // 复制前先删除已存在的目标 key。
}

// FlushOp 指定 FlushDB / FlushAll 的刷新模式。
type FlushOp string

const (
    FlushAsync FlushOp = "ASYNC" // 异步清空数据库。
    FlushSync  FlushOp = "SYNC"  // 同步清空数据库。
)

// ExpireOption 为 Expire / ExpireAt / PExpire / PExpireAt 提供条件选项（Redis 7.0+）。
type ExpireOption struct {
    NX bool // 仅当 key 没有过期时间时设置。
    XX bool // 仅当 key 已有过期时间时设置。
    GT bool // 仅当新过期时间大于当前过期时间时设置。
    LT bool // 仅当新过期时间小于当前过期时间时设置。
}

// ScanOption 为 Scan 提供游标过滤参数。
type ScanOption struct {
    Match string // glob 风格匹配模式，例如 "user:*"。
    Count int    // 建议每次扫描返回的 key 数量。
    Type  string // 按数据类型过滤，可选 "string"、"list"、"set"、"zset"、"hash"、"stream"。
}
```

### 使用示例

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    generic := g.Redis().GroupGeneric()

    // 使用 Scan 增量遍历匹配指定前缀的 string 类型 key，避免在生产环境阻塞使用 Keys
    var (
        cursor uint64
        keys   []string
        err    error
    )
    for {
        cursor, keys, err = generic.Scan(ctx, cursor, gredis.ScanOption{
            Match: "user:*",
            Count: 100,
            Type:  "string",
        })
        if err != nil {
            g.Log().Fatal(ctx, err)
        }
        fmt.Println("scanned keys:", keys)
        if cursor == 0 {
            break
        }
    }

    // 仅当 key 尚未设置 TTL 时为其设置 60 秒过期时间
    _, _ = generic.Expire(ctx, "user:1001", 60, gredis.ExpireOption{NX: true})
    ttl, _ := generic.TTL(ctx, "user:1001")
    fmt.Println("ttl:", ttl)
}
```

---

## `IGroupString`（字符串操作，19 个方法）

### 接口签名

```go
type IGroupString interface {
    Set(ctx context.Context, key string, value any, option ...SetOption) (*gvar.Var, error)
    SetNX(ctx context.Context, key string, value any) (bool, error)
    SetEX(ctx context.Context, key string, value any, ttlInSeconds int64) error
    Get(ctx context.Context, key string) (*gvar.Var, error)
    GetDel(ctx context.Context, key string) (*gvar.Var, error)
    GetEX(ctx context.Context, key string, option ...GetEXOption) (*gvar.Var, error)
    GetSet(ctx context.Context, key string, value any) (*gvar.Var, error)
    StrLen(ctx context.Context, key string) (int64, error)
    Append(ctx context.Context, key string, value string) (int64, error)
    SetRange(ctx context.Context, key string, offset int64, value string) (int64, error)
    GetRange(ctx context.Context, key string, start, end int64) (string, error)
    Incr(ctx context.Context, key string) (int64, error)
    IncrBy(ctx context.Context, key string, increment int64) (int64, error)
    IncrByFloat(ctx context.Context, key string, increment float64) (float64, error)
    Decr(ctx context.Context, key string) (int64, error)
    DecrBy(ctx context.Context, key string, decrement int64) (int64, error)
    MSet(ctx context.Context, keyValueMap map[string]any) error
    MSetNX(ctx context.Context, keyValueMap map[string]any) (bool, error)
    MGet(ctx context.Context, keys ...string) (map[string]*gvar.Var, error)
}
```

### 选项结构体

```go
// TTLOption 提供通用的过期时间选项，嵌入于 SetOption 与 GetEXOption。
type TTLOption struct {
    EX      *int64 // 相对过期时间（秒）。
    PX      *int64 // 相对过期时间（毫秒）。
    EXAT    *int64 // 绝对过期 Unix 时间戳（秒）。
    PXAT    *int64 // 绝对过期 Unix 时间戳（毫秒）。
    KeepTTL bool   // 保留 key 原有的 TTL。
}

// SetOption 为 Set 提供原子条件与过期选项。
type SetOption struct {
    TTLOption
    NX  bool // 仅当 key 不存在时写入。
    XX  bool // 仅当 key 已存在时写入。
    Get bool // 返回写入前 key 对应的旧字符串值（若不存在则返回 nil）。
}

// GetEXOption 为 GetEX 提供读取并刷新/移除 TTL 的选项。
type GetEXOption struct {
    TTLOption
    Persist bool // 移除 key 的过期时间。
}
```

### 使用示例

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    strGroup := g.Redis().GroupString()

    // 原子加锁风格：仅当 key 不存在时写入，并设置 30 秒过期时间
    ttl := int64(30)
    res, err := strGroup.Set(ctx, "lock:order:1001", "owner-1", gredis.SetOption{
        TTLOption: gredis.TTLOption{EX: &ttl},
        NX:        true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("set result:", res.String())

    // 批量写入与读取
    _ = strGroup.MSet(ctx, map[string]any{
        "cfg:timeout": 5,
        "cfg:retries": 3,
    })
    values, err := strGroup.MGet(ctx, "cfg:timeout", "cfg:retries")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("timeout:", values["cfg:timeout"].Int(), "retries:", values["cfg:retries"].Int())
}
```

---

## `IGroupHash`（哈希表操作，14 个方法）

### 接口签名

```go
type IGroupHash interface {
    HSet(ctx context.Context, key string, fields map[string]any) (int64, error)
    HSetNX(ctx context.Context, key, field string, value any) (int64, error)
    HGet(ctx context.Context, key, field string) (*gvar.Var, error)
    HStrLen(ctx context.Context, key, field string) (int64, error)
    HExists(ctx context.Context, key, field string) (int64, error)
    HDel(ctx context.Context, key string, fields ...string) (int64, error)
    HLen(ctx context.Context, key string) (int64, error)
    HIncrBy(ctx context.Context, key, field string, increment int64) (int64, error)
    HIncrByFloat(ctx context.Context, key, field string, increment float64) (float64, error)
    HMSet(ctx context.Context, key string, fields map[string]any) error
    HMGet(ctx context.Context, key string, fields ...string) (gvar.Vars, error)
    HKeys(ctx context.Context, key string) ([]string, error)
    HVals(ctx context.Context, key string) (gvar.Vars, error)
    HGetAll(ctx context.Context, key string) (*gvar.Var, error)
}
```

:::tip
在 `Redis 4.0.0+` 中 `HMSET` 已被官方标记为废弃，推荐优先使用支持多字段写入的 `HSet`。`HGetAll` 返回 `*gvar.Var`，可直接调用 `.Map()`、`.MapStrStr()` 或 `.Struct(&target)` 进行转换。
:::

---

## `IGroupList`（列表操作，17 个方法）

### 接口签名

```go
type IGroupList interface {
    LPush(ctx context.Context, key string, values ...any) (int64, error)
    LPushX(ctx context.Context, key string, element any, elements ...any) (int64, error)
    RPush(ctx context.Context, key string, values ...any) (int64, error)
    RPushX(ctx context.Context, key string, value any) (int64, error)
    LPop(ctx context.Context, key string, count ...int) (*gvar.Var, error)
    RPop(ctx context.Context, key string, count ...int) (*gvar.Var, error)
    LRem(ctx context.Context, key string, count int64, value any) (int64, error)
    LLen(ctx context.Context, key string) (int64, error)
    LIndex(ctx context.Context, key string, index int64) (*gvar.Var, error)
    LInsert(ctx context.Context, key string, op LInsertOp, pivot, value any) (int64, error)
    LSet(ctx context.Context, key string, index int64, value any) (*gvar.Var, error)
    LRange(ctx context.Context, key string, start, stop int64) (gvar.Vars, error)
    LTrim(ctx context.Context, key string, start, stop int64) error
    BLPop(ctx context.Context, timeout int64, keys ...string) (gvar.Vars, error)
    BRPop(ctx context.Context, timeout int64, keys ...string) (gvar.Vars, error)
    RPopLPush(ctx context.Context, source, destination string) (*gvar.Var, error)
    BRPopLPush(ctx context.Context, source, destination string, timeout int64) (*gvar.Var, error)
}
```

### 选项常量

```go
// LInsertOp 定义 LInsert 的插入方向。
type LInsertOp string

const (
    LInsertBefore LInsertOp = "BEFORE"
    LInsertAfter  LInsertOp = "AFTER"
)
```

---

## `IGroupSet`（集合操作，15 个方法）

### 接口签名

```go
type IGroupSet interface {
    SAdd(ctx context.Context, key string, member any, members ...any) (int64, error)
    SIsMember(ctx context.Context, key string, member any) (int64, error)
    SPop(ctx context.Context, key string, count ...int) (*gvar.Var, error)
    SRandMember(ctx context.Context, key string, count ...int) (*gvar.Var, error)
    SRem(ctx context.Context, key string, member any, members ...any) (int64, error)
    SMove(ctx context.Context, source, destination string, member any) (int64, error)
    SCard(ctx context.Context, key string) (int64, error)
    SMembers(ctx context.Context, key string) (gvar.Vars, error)
    SMIsMember(ctx context.Context, key, member any, members ...any) ([]int, error)
    SInter(ctx context.Context, key string, keys ...string) (gvar.Vars, error)
    SInterStore(ctx context.Context, destination string, key string, keys ...string) (int64, error)
    SUnion(ctx context.Context, key string, keys ...string) (gvar.Vars, error)
    SUnionStore(ctx context.Context, destination, key string, keys ...string) (int64, error)
    SDiff(ctx context.Context, key string, keys ...string) (gvar.Vars, error)
    SDiffStore(ctx context.Context, destination string, key string, keys ...string) (int64, error)
}
```

---

## `IGroupSortedSet`（有序集合操作，14 个方法）

### 接口签名

```go
type IGroupSortedSet interface {
    ZAdd(ctx context.Context, key string, option *ZAddOption, member ZAddMember, members ...ZAddMember) (*gvar.Var, error)
    ZScore(ctx context.Context, key string, member any) (float64, error)
    ZIncrBy(ctx context.Context, key string, increment float64, member any) (float64, error)
    ZCard(ctx context.Context, key string) (int64, error)
    ZCount(ctx context.Context, key string, min, max string) (int64, error)
    ZRange(ctx context.Context, key string, start, stop any, option ...ZRangeOption) (gvar.Vars, error)
    ZRevRange(ctx context.Context, key string, start, stop int64, option ...ZRevRangeOption) (*gvar.Var, error)
    ZRank(ctx context.Context, key string, member any) (int64, error)
    ZRevRank(ctx context.Context, key string, member any) (int64, error)
    ZRem(ctx context.Context, key string, member any, members ...any) (int64, error)
    ZRemRangeByRank(ctx context.Context, key string, start, stop int64) (int64, error)
    ZRemRangeByScore(ctx context.Context, key string, min, max string) (int64, error)
    ZRemRangeByLex(ctx context.Context, key string, min, max string) (int64, error)
    ZLexCount(ctx context.Context, key, min, max string) (int64, error)
}
```

### 选项与成员结构体

```go
// ZAddOption 为 ZAdd 提供条件更新与返回模式选项。
type ZAddOption struct {
    XX   bool // 仅更新已存在的成员，不新增成员。
    NX   bool // 仅新增不存在的成员，不更新已存在成员。
    LT   bool // 仅当新分数小于当前分数时更新已存在成员（不影响新增）。
    GT   bool // 仅当新分数大于当前分数时更新已存在成员（不影响新增）。
    CH   bool // 返回值改为发生变更（新增 + 分数更新）的成员总数，默认仅统计新增数。
    INCR bool // 按 ZIncrBy 语义递增分数；启用时仅允许传入一个成员。
}

// ZAddMember 表示有序集合中的单个分数-成员对。
type ZAddMember struct {
    Score  float64
    Member any
}

// ZRangeOption 为 ZRange 提供范围模式、逆序、分页与附带分数选项。
type ZRangeOption struct {
    ByScore    bool               // 按分数区间查询（Redis 6.2+ ZRANGE ... BYSCORE）。
    ByLex      bool               // 按字典序区间查询（Redis 6.2+ ZRANGE ... BYLEX）。
    Rev        bool               // 逆序返回（从高分到低分，同分按逆字典序）。
    Limit      *ZRangeOptionLimit // 与 ByScore / ByLex 配合实现分页截取。
    WithScores bool               // 返回结果中交替附带成员分数。
}

// ZRangeOptionLimit 为 ZRange 提供 LIMIT offset count 参数。
type ZRangeOptionLimit struct {
    Offset *int
    Count  *int // 负数表示从 Offset 起返回剩余全部元素。
}

// ZRevRangeOption 为 ZRevRange 提供可选参数。
type ZRevRangeOption struct {
    WithScores bool
}
```

### `ZRange` 增强说明（`v2.10.5+`）

:::tip
自 `GoFrame v2.10.5` 起，`ZRange` 的 `start` 与 `stop` 参数类型从 `int64` 升级为 `any`，从而完整兼容 `Redis 6.2+` 的 `ZRANGE` 统一范围语法：
- **按排名索引查询（默认）**：传入整数索引，如 `0`、`10`、`-1`。
- **按分数区间查询（`ByScore: true`）**：传入数值或带开闭区间/无穷符号的字符串边界，如 `"(1"`、`"+inf"`、`"-inf"`。
- **按字典序区间查询（`ByLex: true`）**：传入带 `[`（闭区间）、`(`（开区间）或 `-`/`+` 前缀的字符串边界，如 `"[a"`、`"(c"`。
:::

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    zset := g.Redis().GroupSortedSet()

    // 1. 按分数区间查询（开区间 (1 到 +inf）
    _, _ = zset.ZAdd(ctx, "scores", nil,
        gredis.ZAddMember{Score: 1, Member: "one"},
        gredis.ZAddMember{Score: 2, Member: "two"},
        gredis.ZAddMember{Score: 3, Member: "three"},
    )
    byScore, err := zset.ZRange(ctx, "scores", "(1", "+inf", gredis.ZRangeOption{
        ByScore: true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("byScore:", byScore.Strings()) // [two three]

    // 逆序按分数区间查询（+inf 到 -inf），并配合 Limit 分页
    offset, count := 0, 2
    byScoreRev, err := zset.ZRange(ctx, "scores", "+inf", "-inf", gredis.ZRangeOption{
        ByScore: true,
        Rev:     true,
        Limit:   &gredis.ZRangeOptionLimit{Offset: &offset, Count: &count},
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("byScoreRev:", byScoreRev.Strings()) // [three two]

    // 2. 同分成员按字典序区间查询（[a 到 (c）
    _, _ = zset.ZAdd(ctx, "words", nil,
        gredis.ZAddMember{Score: 0, Member: "alpha"},
        gredis.ZAddMember{Score: 0, Member: "beta"},
        gredis.ZAddMember{Score: 0, Member: "charlie"},
    )
    byLex, err := zset.ZRange(ctx, "words", "[a", "(c", gredis.ZRangeOption{
        ByLex: true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("byLex:", byLex.Strings()) // [alpha beta]
}
```

---

## `IGroupPubSub`（发布与订阅，3 个方法）

### 接口签名

```go
type IGroupPubSub interface {
    Publish(ctx context.Context, channel string, message any) (int64, error)
    Subscribe(ctx context.Context, channel string, channels ...string) (Conn, []*Subscription, error)
    PSubscribe(ctx context.Context, pattern string, patterns ...string) (Conn, []*Subscription, error)
}
```

### 数据结构

```go
// Message 表示订阅端收到的一条发布消息。
type Message struct {
    Channel      string
    Pattern      string
    Payload      string
    PayloadSlice []string
}

// Subscription 表示订阅或取消订阅的确认信息。
type Subscription struct {
    Kind    string // "subscribe"、"unsubscribe"、"psubscribe" 或 "punsubscribe"。
    Channel string // 当前操作的频道名。
    Count   int    // 当前连接已订阅的频道总数。
}

// String 返回形如 "<Kind>: <Channel>" 的可读字符串。
func (m *Subscription) String() string
```

:::warning
`Subscribe` 与 `PSubscribe` 会在内部从连接池获取一条独占的 `gredis.Conn` 并返回给调用方。业务结束或发生错误后，务必在 `conn != nil` 时显式调用 `defer conn.Close(ctx)` 释放连接，避免连接泄漏。更多长连接用法请参考 [Redis-高级特性](https://goframe.org/docs/components/contrib-nosql-redis-conn)。
:::

---

## `IGroupScript`（Lua 脚本操作，6 个方法）

### 接口签名

```go
type IGroupScript interface {
    Eval(ctx context.Context, script string, numKeys int64, keys []string, args []any) (*gvar.Var, error)
    EvalSha(ctx context.Context, sha1 string, numKeys int64, keys []string, args []any) (*gvar.Var, error)
    ScriptLoad(ctx context.Context, script string) (string, error)
    ScriptExists(ctx context.Context, sha1 string, sha1s ...string) (map[string]bool, error)
    ScriptFlush(ctx context.Context, option ...ScriptFlushOption) error
    ScriptKill(ctx context.Context) error
}
```

### 选项结构体

```go
// ScriptFlushOption 为 ScriptFlush 提供同步/异步清空选项。
type ScriptFlushOption struct {
    SYNC  bool // 同步清空脚本缓存。
    ASYNC bool // 异步清空脚本缓存。
}
```

### 使用示例

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    scriptGroup := g.Redis().GroupScript()

    // 预加载 Lua 脚本并通过 SHA1 重复执行（减少网络传输开销）
    lua := `return redis.call("INCRBY", KEYS[1], ARGV[1])`
    sha1, err := scriptGroup.ScriptLoad(ctx, lua)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }

    existsMap, err := scriptGroup.ScriptExists(ctx, sha1)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("script cached:", existsMap[sha1])

    res, err := scriptGroup.EvalSha(ctx, sha1, 1, []string{"counter:uv"}, []any{10})
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("counter value:", res.Int64())
}
```

---

## 未封装命令边界说明

`gredis` 仅对上述 8 个高频分组提供了强类型接口，**并未单独定义**以下分组接口：

- `IGroupStream`（流操作，如 `XADD`、`XREAD`、`XREADGROUP`）
- `IGroupBitmap`（位图操作，如 `SETBIT`、`GETBIT`、`BITCOUNT`、`BITOP`）
- `IGroupHyperLogLog`（基数统计，如 `PFADD`、`PFCOUNT`、`PFMERGE`）
- `IGroupGeo`（地理位置，如 `GEOADD`、`GEODIST`、`GEOSEARCH`）

（此外，常规的 `Key` 与库级管理命令已合并至 `IGroupGeneric` 中，未拆分为独立的 `IGroupKey` 或 `IGroupServer`。）

当业务需要执行未封装的 `Redis` 命令，或需要使用 `Pipeline`、事务（`TxPipeline`）等高级特性时，可以通过以下两种官方支持的通道完成：

### 方式一：通过 `Do` 命令通道执行

`Do` 方法支持发送任意 `Redis` 命令，参数传递方式与 `redis-cli` 完全一致，详见 [Redis-命令交互](https://goframe.org/docs/components/contrib-nosql-redis-do-and-serialization)：

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()
    r := g.Redis()

    // Stream：写入消息流
    streamID, err := r.Do(ctx, "XADD", "events:order", "*", "orderId", "10001", "status", "paid")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("stream id:", streamID.String())

    // Bitmap：记录用户签到并统计签到天数
    _, _ = r.Do(ctx, "SETBIT", "signin:202601:u1", 0, 1)
    _, _ = r.Do(ctx, "SETBIT", "signin:202601:u1", 2, 1)
    days, _ := r.Do(ctx, "BITCOUNT", "signin:202601:u1")
    fmt.Println("signin days:", days.Int64())

    // HyperLogLog：统计独立访客 UV
    _, _ = r.Do(ctx, "PFADD", "uv:home:20260101", "u1", "u2", "u1")
    uv, _ := r.Do(ctx, "PFCOUNT", "uv:home:20260101")
    fmt.Println("uv:", uv.Int64())

    // Geo：添加坐标点并计算距离
    _, _ = r.Do(ctx, "GEOADD", "cities", 116.405285, 39.904989, "Beijing", 121.472644, 31.231706, "Shanghai")
    dist, _ := r.Do(ctx, "GEODIST", "cities", "Beijing", "Shanghai", "km")
    fmt.Println("distance(km):", dist.Float64())
}
```

### 方式二：通过 `Client()` 获取底层原生客户端

从 `v2.9.4+` 起，可调用 `g.Redis().Client()` 获取底层原始客户端实例，将其类型断言为 `goredis.UniversalClient`（来自 `github.com/redis/go-redis/v9`）后直接调用 `go-redis` 的强类型 `Stream`、`Geo`、`Pipeline`、事务等完整 API，详见 [Redis-高级特性](https://goframe.org/docs/components/contrib-nosql-redis-conn)：

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"
    goredis "github.com/redis/go-redis/v9"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    ctx := gctx.New()

    client, ok := g.Redis().Client().(goredis.UniversalClient)
    if !ok {
        g.Log().Fatal(ctx, "underlying redis client is not goredis.UniversalClient")
    }

    // 使用 go-redis 原生强类型 API 写入 Stream
    id, err := client.XAdd(ctx, &goredis.XAddArgs{
        Stream: "events:order",
        Values: map[string]any{"orderId": "10002", "status": "shipped"},
    }).Result()
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("stream id:", id)
}
```
