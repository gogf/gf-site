---
title: "Redis - Examples"
url: "https://goframe.org/en/docs/components/contrib-nosql-redis-example"
markdown_url: "https://goframe.org/en/docs/components/contrib-nosql-redis-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / NoSQL Redis"
published: "2024-11-24"
updated: "2026-12-18"
description: "Practical examples of common Redis operations using GoFrame's gredis component, covering basic Set/Get, conditional Set with SetOption (NX/XX/TTLOption), SetEX expiration, HSet/HGetAll struct scanning, HMSet/HMGet, and ZAdd/ZRange sorted set queries including v2.10.5+ score-range and lexicographical-range bounds."
keywords: ["GoFrame", "GoFrame framework", "gredis", "Redis examples", "NoSQL Redis", "Set operation", "Get operation", "SetOption", "TTLOption", "SetEX operation", "HSet operation", "HGetAll operation", "HMSet operation", "HMGet operation", "ZAdd", "ZRange", "ZRangeOption", "ByScore", "ByLex"]
---

# Redis - Examples

This section provides runnable examples for common `gredis` commands. For the complete reference of all **8 operation groups (111 type-safe methods)** and their option structs, see [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group).

## `Set/Get` Operation

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var ctx = gctx.New()
    _, err := g.Redis().Set(ctx, "key", "value")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    value, err := g.Redis().Get(ctx, "key")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.String())
}
```

Terminal output after execution:

```text
value
```

## `Set` with Options (`SetOption`)

`Set` accepts `gredis.SetOption` to combine `NX` (set only if not exists), `XX` (set only if exists), `Get` (return previous value), and `TTLOption` (`EX`/`PX`/`EXAT`/`PXAT`/`KeepTTL`):

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/database/gredis"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/util/gconv"
)

func main() {
    var (
        ctx = gctx.New()
        key = "lock:order:1001"
    )
    _, _ = g.Redis().Del(ctx, key)

    // NX + EX: set only if key does not exist, with a 60-second TTL
    res1, err := g.Redis().Set(ctx, key, "holder-1", gredis.SetOption{
        NX: true,
        TTLOption: gredis.TTLOption{
            EX: gconv.PtrInt64(60),
        },
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("first NX set:", res1.String()) // OK

    // A second NX write on the existing key does not overwrite and returns nil
    res2, err := g.Redis().Set(ctx, key, "holder-2", gredis.SetOption{
        NX: true,
        TTLOption: gredis.TTLOption{
            EX: gconv.PtrInt64(60),
        },
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("second NX set isNil:", res2.IsNil()) // true

    // XX + EX: update only if key already exists, extending TTL to 120 seconds
    res3, err := g.Redis().Set(ctx, key, "holder-2", gredis.SetOption{
        XX: true,
        TTLOption: gredis.TTLOption{
            EX: gconv.PtrInt64(120),
        },
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    val, _ := g.Redis().Get(ctx, key)
    fmt.Println("XX set:", res3.String(), "value:", val.String())
}
```

Terminal output after execution:

```text
first NX set: OK
second NX set isNil: true
XX set: OK value: holder-2
```

## `SetEX` Operation

```go
package main

import (
    "fmt"
    "time"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var ctx = gctx.New()
    err := g.Redis().SetEX(ctx, "key", "value", 1)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    value, err := g.Redis().Get(ctx, "key")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.IsNil())
    fmt.Println(value.String())

    time.Sleep(time.Second)

    value, err = g.Redis().Get(ctx, "key")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.IsNil())
    fmt.Println(value.Val())
}
```

Terminal output after execution:

```text
false
value
true
<nil>
```

## `HSet/HGetAll` Operation

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx = gctx.New()
        key = "key"
    )
    _, err := g.Redis().HSet(ctx, key, g.Map{
        "id":    1,
        "name":  "john",
        "score": 100,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }

    // Retrieve all hash fields
    value, err := g.Redis().HGetAll(ctx, key)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.Map())

    // Scan hash fields into a struct
    type User struct {
        Id    uint64
        Name  string
        Score float64
    }
    var user *User
    if err = value.Scan(&user); err != nil {
        g.Log().Fatal(ctx, err)
    }
    g.Dump(user)
}
```

Terminal output after execution:

```text
map[id:1 name:john score:100]
{
    Id:    1,
    Name:  "john",
    Score: 100,
}
```

## `HMSet/HMGet` Operation

```go
package main

import (
    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx = gctx.New()
        key = "key"
    )
    err := g.Redis().HMSet(ctx, key, g.Map{
        "id":    1,
        "name":  "john",
        "score": 100,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }

    // Retrieve specific hash fields
    values, err := g.Redis().HMGet(ctx, key, "id", "name")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    g.Dump(values.Strings())
}
```

Terminal output after execution:

```text
[
    "1",
    "john",
]
```

:::note
As per Redis 4.0.0, `HMSET` is considered deprecated. Please use `HSet` in new code.
:::

## `ZAdd/ZRange` Sorted Set Operations

Starting from **`v2.10.5+`**, `ZRange(ctx, key, start, stop any, option ...gredis.ZRangeOption) (gvar.Vars, error)` widens `start` and `stop` to `any`. In addition to rank/index bounds (such as `0` and `-1`), you can now pass:

- Score bounds (such as `"(1"`, `"+inf"`, `"-inf"`) with `gredis.ZRangeOption{ByScore: true}`
- Lexicographical bounds (such as `"[a"`, `"(c"`) for equal-score members with `gredis.ZRangeOption{ByLex: true}`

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
    var (
        ctx      = gctx.New()
        scoreKey = "zset:scores"
        lexKey   = "zset:lex"
    )
    _, _ = g.Redis().Del(ctx, scoreKey, lexKey)

    // 1. Add members with scores
    _, err := g.Redis().ZAdd(ctx, scoreKey, nil,
        gredis.ZAddMember{Score: 1, Member: "one"},
        gredis.ZAddMember{Score: 2, Member: "two"},
        gredis.ZAddMember{Score: 3, Member: "three"},
    )
    if err != nil {
        g.Log().Fatal(ctx, err)
    }

    // Query all members by rank/index
    byRank, err := g.Redis().ZRange(ctx, scoreKey, 0, -1)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("by rank:", byRank.Strings())

    // Query by score range (v2.10.5+: supports exclusive "(1" and "+inf" bounds)
    byScore, err := g.Redis().ZRange(ctx, scoreKey, "(1", "+inf", gredis.ZRangeOption{
        ByScore: true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("by score (1, +inf]:", byScore.Strings())

    // Query by score range in reverse order
    byScoreRev, err := g.Redis().ZRange(ctx, scoreKey, "+inf", "-inf", gredis.ZRangeOption{
        ByScore: true,
        Rev:     true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("by score rev:", byScoreRev.Strings())

    // 2. Add equal-score members and query by lexicographical bounds (v2.10.5+)
    _, err = g.Redis().ZAdd(ctx, lexKey, nil,
        gredis.ZAddMember{Score: 0, Member: "a"},
        gredis.ZAddMember{Score: 0, Member: "b"},
        gredis.ZAddMember{Score: 0, Member: "c"},
        gredis.ZAddMember{Score: 0, Member: "d"},
    )
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    byLex, err := g.Redis().ZRange(ctx, lexKey, "[a", "(c", gredis.ZRangeOption{
        ByLex: true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("by lex [a, c):", byLex.Strings())
}
```

Terminal output after execution:

```text
by rank: [one two three]
by score (1, +inf]: [two three]
by score rev: [three two one]
by lex [a, c): [a b]
```
