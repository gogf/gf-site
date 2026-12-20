---
title: "Redis - Group Operations"
url: "https://goframe.org/en/docs/components/contrib-nosql-redis-group"
markdown_url: "https://goframe.org/en/docs/components/contrib-nosql-redis-group.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / NoSQL Redis"
published: "2026-12-18"
updated: "2026-12-18"
description: "Comprehensive guide to the 8 operation group interfaces in GoFrame's gredis component, covering all 111 type-safe methods across IGroupGeneric, IGroupString, IGroupHash, IGroupList, IGroupSet, IGroupSortedSet, IGroupPubSub, and IGroupScript, their option structs, the ZRange score/lex bound enhancements, and execution paths for unwrapped commands like Stream, Bitmap, HyperLogLog, and Geo."
keywords: ["GoFrame", "GoFrame Framework", "gredis", "Redis Group Operations", "AdapterGroup", "IGroupGeneric", "IGroupString", "IGroupHash", "IGroupList", "IGroupSet", "IGroupSortedSet", "IGroupPubSub", "IGroupScript", "ZRange", "Redis Interface", "NoSQL Redis"]
---

# Redis - Group Operations

## Introduction

The `gredis` component organizes the most commonly used `Redis` commands into **8 operation groups** through the `AdapterGroup` interface. The default community adapter `github.com/gogf/gf/contrib/nosql/redis/v2` implements all **111 type-safe methods** across these 8 groups, eliminating boilerplate for hand-writing raw command names and converting common return values.

:::tip
The interface signatures and behaviors below are verified against `GoFrame v2.10.6` source code. For the complete API reference, see [https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis](https://pkg.go.dev/github.com/gogf/gf/v2/database/gredis). Make sure the community adapter `_ "github.com/gogf/gf/contrib/nosql/redis/v2"` is imported before use.
:::

## Group Overview and Invocation Styles

### Overview of the 8 Operation Groups

| Group Interface | Accessor Method | Method Count | Option / Data Structs | Scope |
| :--- | :--- | :---: | :--- | :--- |
| `IGroupGeneric` | `GroupGeneric()` | 23 | `CopyOption`, `FlushOp`, `ExpireOption`, `ScanOption` | Generic key management, TTL expiration, cursor scanning, and database-level ops (`DBSize`/`FlushDB`/`FlushAll`) |
| `IGroupString` | `GroupString()` | 19 | `TTLOption`, `SetOption`, `GetEXOption` | String read/write, atomic increment/decrement, range ops, and batch read/write |
| `IGroupHash` | `GroupHash()` | 14 | None | Hash field CRUD, atomic increment, and full hash retrieval |
| `IGroupList` | `GroupList()` | 17 | `LInsertOp` (`LInsertBefore` / `LInsertAfter`) | List head/tail push & pop, range slicing, blocking pop, and list transfer |
| `IGroupSet` | `GroupSet()` | 15 | None | Unordered set membership, random sampling, and intersection/union/difference |
| `IGroupSortedSet` | `GroupSortedSet()` | 14 | `ZAddOption`, `ZAddMember`, `ZRangeOption`, `ZRangeOptionLimit`, `ZRevRangeOption` | Sorted set score updates, rank lookup, and index/score/lex range queries |
| `IGroupPubSub` | `GroupPubSub()` | 3 | `Message`, `Subscription` | Channel publishing, exact subscription, and pattern subscription |
| `IGroupScript` | `GroupScript()` | 6 | `ScriptFlushOption` | Server-side `Lua` script execution and script cache management |

### Two Equivalent Invocation Styles

When initialized, `*gredis.Redis` embeds both `Adapter` (which includes `AdapterGroup`) and all 8 `IGroup*` interfaces directly. Developers can therefore invoke grouped methods in two completely equivalent ways:

1. **Direct invocation (concise)**: Call the command method directly on `*gredis.Redis`, e.g., `g.Redis().ZRange(...)`.
2. **Explicit grouped invocation (discoverable)**: Retrieve the group interface via `Group*()` first and call the method on it, e.g., `g.Redis().GroupSortedSet().ZRange(...)`. This is especially helpful for IDE auto-completion by data type.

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

    // Style 1: Call directly on *gredis.Redis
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

    // Style 2: Call explicitly through GroupSortedSet()
    members2, err := g.Redis().GroupSortedSet().ZRange(ctx, "leaderboard", 0, -1)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("grouped:", members2.Strings())
}
```

---

## `IGroupGeneric` (Generic & Database Operations, 23 Methods)

`IGroupGeneric` consolidates generic key operations, expiration management, and common database-level operations (`DBSize`, `FlushDB`, `FlushAll`).

### Interface Definition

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

### Option Structs and Constants

```go
// CopyOption provides optional parameters for Copy.
type CopyOption struct {
    DB      int  // Destination logical database index.
    REPLACE bool // Remove the destination key before copying.
}

// FlushOp specifies the flush mode for FlushDB / FlushAll.
type FlushOp string

const (
    FlushAsync FlushOp = "ASYNC" // Flush databases asynchronously.
    FlushSync  FlushOp = "SYNC"  // Flush databases synchronously.
)

// ExpireOption provides conditional flags for Expire / ExpireAt / PExpire / PExpireAt (Redis 7.0+).
type ExpireOption struct {
    NX bool // Set expiry only when the key has no expiry.
    XX bool // Set expiry only when the key has an existing expiry.
    GT bool // Set expiry only when the new expiry is greater than the current one.
    LT bool // Set expiry only when the new expiry is less than the current one.
}

// ScanOption provides cursor filtering options for Scan.
type ScanOption struct {
    Match string // Glob-style match pattern, e.g., "user:*".
    Count int    // Suggested number of keys to return per scan iteration.
    Type  string // Filter by data type: "string", "list", "set", "zset", "hash", or "stream".
}
```

### Usage Example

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

    // Incrementally iterate string keys matching a prefix with Scan instead of blocking Keys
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

    // Set a 60-second TTL only when the key has no existing expiry
    _, _ = generic.Expire(ctx, "user:1001", 60, gredis.ExpireOption{NX: true})
    ttl, _ := generic.TTL(ctx, "user:1001")
    fmt.Println("ttl:", ttl)
}
```

---

## `IGroupString` (String Operations, 19 Methods)

### Interface Definition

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

### Option Structs

```go
// TTLOption provides expiration options embedded in SetOption and GetEXOption.
type TTLOption struct {
    EX      *int64 // Relative expiration time in seconds.
    PX      *int64 // Relative expiration time in milliseconds.
    EXAT    *int64 // Absolute Unix expiration timestamp in seconds.
    PXAT    *int64 // Absolute Unix expiration timestamp in milliseconds.
    KeepTTL bool   // Retain the existing TTL associated with the key.
}

// SetOption provides conditional and expiration options for Set.
type SetOption struct {
    TTLOption
    NX  bool // Only set the key if it does not already exist.
    XX  bool // Only set the key if it already exists.
    Get bool // Return the previous string stored at key, or nil if it did not exist.
}

// GetEXOption provides TTL update/removal options for GetEX.
type GetEXOption struct {
    TTLOption
    Persist bool // Remove the time to live associated with the key.
}
```

### Usage Example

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

    // Atomic lock style: set only when the key does not exist with a 30-second TTL
    ttl := int64(30)
    res, err := strGroup.Set(ctx, "lock:order:1001", "owner-1", gredis.SetOption{
        TTLOption: gredis.TTLOption{EX: &ttl},
        NX:        true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("set result:", res.String())

    // Batch write and read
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

## `IGroupHash` (Hash Operations, 14 Methods)

### Interface Definition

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
`HMSET` is deprecated in `Redis 4.0.0+`; prefer `HSet`, which natively supports writing multiple fields. `HGetAll` returns `*gvar.Var`, which can be converted directly using `.Map()`, `.MapStrStr()`, or `.Struct(&target)`.
:::

---

## `IGroupList` (List Operations, 17 Methods)

### Interface Definition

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

### Option Constants

```go
// LInsertOp defines the insertion direction for LInsert.
type LInsertOp string

const (
    LInsertBefore LInsertOp = "BEFORE"
    LInsertAfter  LInsertOp = "AFTER"
)
```

---

## `IGroupSet` (Set Operations, 15 Methods)

### Interface Definition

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

## `IGroupSortedSet` (Sorted Set Operations, 14 Methods)

### Interface Definition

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

### Option and Member Structs

```go
// ZAddOption provides conditional update and return mode flags for ZAdd.
type ZAddOption struct {
    XX   bool // Only update existing elements; do not add new elements.
    NX   bool // Only add new elements; do not update existing elements.
    LT   bool // Only update existing elements if the new score is less than the current score (still allows adding new elements).
    GT   bool // Only update existing elements if the new score is greater than the current score (still allows adding new elements).
    CH   bool // Return the total number of changed elements (added + updated) instead of only newly added elements.
    INCR bool // Act like ZIncrBy; only a single score-member pair may be specified in this mode.
}

// ZAddMember represents a single score-member pair in a sorted set.
type ZAddMember struct {
    Score  float64
    Member any
}

// ZRangeOption provides range mode, ordering, pagination, and score flags for ZRange.
type ZRangeOption struct {
    ByScore    bool               // Query by score range (Redis 6.2+ ZRANGE ... BYSCORE).
    ByLex      bool               // Query by lexicographical range (Redis 6.2+ ZRANGE ... BYLEX).
    Rev        bool               // Reverse ordering (highest to lowest score, reverse lex for ties).
    Limit      *ZRangeOptionLimit // Sub-range pagination when combined with ByScore or ByLex.
    WithScores bool               // Supplement the reply with member scores.
}

// ZRangeOptionLimit provides LIMIT offset count for ZRange.
type ZRangeOptionLimit struct {
    Offset *int
    Count  *int // A negative Count returns all remaining elements from Offset.
}

// ZRevRangeOption provides options for ZRevRange.
type ZRevRangeOption struct {
    WithScores bool
}
```

### `ZRange` Enhancement (`v2.10.5+`)

:::tip
Starting from `GoFrame v2.10.5`, the `start` and `stop` parameters of `ZRange` were upgraded from `int64` to `any`, enabling full support for the unified `Redis 6.2+` `ZRANGE` syntax:
- **By rank index (default)**: Pass integer indices such as `0`, `10`, `-1`.
- **By score range (`ByScore: true`)**: Pass numeric values or string bounds with exclusive/infinite markers such as `"(1"`, `"+inf"`, `"-inf"`.
- **By lexicographical range (`ByLex: true`)**: Pass string bounds prefixed with `[` (inclusive), `(` (exclusive), or `-`/`+`, such as `"[a"`, `"(c"`.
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

    // 1. Score range query with exclusive lower bound "(1" to "+inf"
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

    // Reverse score range query ("+inf" to "-inf") with Limit pagination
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

    // 2. Lexicographical range query ("[a" to "(c") for equal-score members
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

## `IGroupPubSub` (Publish / Subscribe Operations, 3 Methods)

### Interface Definition

```go
type IGroupPubSub interface {
    Publish(ctx context.Context, channel string, message any) (int64, error)
    Subscribe(ctx context.Context, channel string, channels ...string) (Conn, []*Subscription, error)
    PSubscribe(ctx context.Context, pattern string, patterns ...string) (Conn, []*Subscription, error)
}
```

### Data Structs

```go
// Message represents a published message received by a subscriber.
type Message struct {
    Channel      string
    Pattern      string
    Payload      string
    PayloadSlice []string
}

// Subscription represents a channel subscription/unsubscription confirmation.
type Subscription struct {
    Kind    string // "subscribe", "unsubscribe", "psubscribe", or "punsubscribe".
    Channel string // Channel name being operated on.
    Count   int    // Total number of channels currently subscribed on this connection.
}

// String converts the Subscription into a readable "<Kind>: <Channel>" string.
func (m *Subscription) String() string
```

:::warning
`Subscribe` and `PSubscribe` acquire a dedicated `gredis.Conn` from the pool and return it to the caller. Always call `defer conn.Close(ctx)` when `conn != nil` to release the connection cleanly and prevent connection leaks. See [Redis - Conn](https://goframe.org/en/docs/components/contrib-nosql-redis-conn) for long-lived connection details.
:::

---

## `IGroupScript` (Lua Script Operations, 6 Methods)

### Interface Definition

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

### Option Struct

```go
// ScriptFlushOption provides synchronous/asynchronous flush options for ScriptFlush.
type ScriptFlushOption struct {
    SYNC  bool // Flush the script cache synchronously.
    ASYNC bool // Flush the script cache asynchronously.
}
```

### Usage Example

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

    // Preload a Lua script and invoke it repeatedly via SHA1 to save bandwidth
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

## Boundaries and Unwrapped Commands

`gredis` provides strongly typed group interfaces only for the 8 high-frequency groups listed above. It does **not** define separate group interfaces for:

- `IGroupStream` (Streams such as `XADD`, `XREAD`, `XREADGROUP`)
- `IGroupBitmap` (Bitmaps such as `SETBIT`, `GETBIT`, `BITCOUNT`, `BITOP`)
- `IGroupHyperLogLog` (HyperLogLog such as `PFADD`, `PFCOUNT`, `PFMERGE`)
- `IGroupGeo` (Geospatial such as `GEOADD`, `GEODIST`, `GEOSEARCH`)

(In addition, common key and database management commands are merged into `IGroupGeneric` rather than separated into `IGroupKey` or `IGroupServer`.)

When you need to execute commands outside these 8 groups, or use advanced features like `Pipeline` or `TxPipeline`, use either of the two official channels below:

### Option 1: Generic Command Channel via `Do`

`Do` can send any `Redis` command with arguments matching `redis-cli` conventions. See [Redis - Do](https://goframe.org/en/docs/components/contrib-nosql-redis-do-and-serialization) for details:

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

    // Stream: append an entry
    streamID, err := r.Do(ctx, "XADD", "events:order", "*", "orderId", "10001", "status", "paid")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("stream id:", streamID.String())

    // Bitmap: mark check-in bits and count them
    _, _ = r.Do(ctx, "SETBIT", "signin:202601:u1", 0, 1)
    _, _ = r.Do(ctx, "SETBIT", "signin:202601:u1", 2, 1)
    days, _ := r.Do(ctx, "BITCOUNT", "signin:202601:u1")
    fmt.Println("signin days:", days.Int64())

    // HyperLogLog: count unique visitors
    _, _ = r.Do(ctx, "PFADD", "uv:home:20260101", "u1", "u2", "u1")
    uv, _ := r.Do(ctx, "PFCOUNT", "uv:home:20260101")
    fmt.Println("uv:", uv.Int64())

    // Geo: add coordinates and compute distance
    _, _ = r.Do(ctx, "GEOADD", "cities", 116.405285, 39.904989, "Beijing", 121.472644, 31.231706, "Shanghai")
    dist, _ := r.Do(ctx, "GEODIST", "cities", "Beijing", "Shanghai", "km")
    fmt.Println("distance(km):", dist.Float64())
}
```

### Option 2: Underlying Raw Client via `Client()`

Starting from `v2.9.4+`, you can call `g.Redis().Client()` to obtain the raw underlying client and type-assert it to `goredis.UniversalClient` (from `github.com/redis/go-redis/v9`) for full strongly typed access to `Stream`, `Geo`, `Pipeline`, transactions, and more. See [Redis - Conn](https://goframe.org/en/docs/components/contrib-nosql-redis-conn):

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

    // Use go-redis strongly typed Stream API directly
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
