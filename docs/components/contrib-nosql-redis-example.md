---
title: "Redis-使用示例"
url: "https://goframe.org/docs/components/contrib-nosql-redis-example"
markdown_url: "https://goframe.org/docs/components/contrib-nosql-redis-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / NoSQL Redis"
published: "2024-10-21"
updated: "2026-12-18"
description: "提供GoFrame框架gredis组件的常用操作示例，涵盖基础Set/Get、带SetOption（NX/XX/TTLOption）的条件写入、SetEX过期设置、HSet/HGetAll结构体扫描、HMSet/HMGet，以及ZAdd与ZRange有序集合查询（包含v2.10.5+支持的分数区间与字典序区间边界查询），帮助开发者快速掌握Redis高频用法。"
keywords: ["GoFrame", "GoFrame框架", "gredis", "Redis示例", "NoSQL Redis", "Set操作", "Get操作", "SetOption", "TTLOption", "SetEX操作", "HSet操作", "HGetAll操作", "HMSet操作", "HMGet操作", "ZAdd", "ZRange", "ZRangeOption", "ByScore", "ByLex"]
---

# Redis-使用示例

本章节展示 `gredis` 常用高频命令的完整可运行示例。如需查阅全部 **8 大操作分组（111 个类型安全方法）** 及选项结构体定义，请参阅 [Redis-分组操作](https://goframe.org/docs/components/contrib-nosql-redis-group)。

## `Set/Get` 操作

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

执行后，终端输出：

```text
value
```

## 带选项的 `Set` 操作（`SetOption`）

`Set` 方法支持通过 `gredis.SetOption` 组合 `NX`（仅键不存在时写入）、`XX`（仅键已存在时更新）、`Get`（返回旧值）以及 `TTLOption`（`EX`/`PX`/`EXAT`/`PXAT`/`KeepTTL`）：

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

    // NX + EX：仅当 key 不存在时写入并设置 60 秒过期（常用于轻量级防重入/分布式锁）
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

    // 再次使用 NX 写入已存在的 key，将不会覆盖，返回 nil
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

    // XX + EX：仅当 key 已存在时更新值并续期 120 秒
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

执行后，终端输出：

```text
first NX set: OK
second NX set isNil: true
XX set: OK value: holder-2
```

## `SetEX` 操作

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

执行后，终端输出：

```text
false
value
true
<nil>
```

## `HSet/HGetAll` 操作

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

    // 获取全部哈希字段
    value, err := g.Redis().HGetAll(ctx, key)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(value.Map())

    // 扫描映射到结构体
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

执行后，终端输出：

```text
map[id:1 name:john score:100]
{
    Id:    1,
    Name:  "john",
    Score: 100,
}
```

## `HMSet/HMGet` 操作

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

    // 读取指定哈希字段
    values, err := g.Redis().HMGet(ctx, key, "id", "name")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    g.Dump(values.Strings())
}
```

执行后，终端输出：

```text
[
    "1",
    "john",
]
```

:::note
根据 `Redis 4.0.0` 官方规范，`HMSET` 已被标记为弃用（`As per Redis 4.0.0, HMSET is considered deprecated. Please use HSET in new code.`），新代码建议直接使用 `HSet`。
:::

## `ZAdd/ZRange` 有序集合操作

从 **`v2.10.5+`** 开始，`ZRange(ctx, key, start, stop any, option ...gredis.ZRangeOption) (gvar.Vars, error)` 将 `start` 与 `stop` 参数类型扩展为 `any`，除了支持按索引（排名）区间查询（如 `0`, `-1`），还支持：

- 配合 `gredis.ZRangeOption{ByScore: true}` 传入分数区间字符串（如 `"(1"`, `"+inf"`, `"-inf"`）
- 配合 `gredis.ZRangeOption{ByLex: true}` 对同分成员传入字典序区间字符串（如 `"[a"`, `"(c"`）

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

    // 1. 写入带分数的有序集合成员
    _, err := g.Redis().ZAdd(ctx, scoreKey, nil,
        gredis.ZAddMember{Score: 1, Member: "one"},
        gredis.ZAddMember{Score: 2, Member: "two"},
        gredis.ZAddMember{Score: 3, Member: "three"},
    )
    if err != nil {
        g.Log().Fatal(ctx, err)
    }

    // 按索引范围查询全部成员
    byRank, err := g.Redis().ZRange(ctx, scoreKey, 0, -1)
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("by rank:", byRank.Strings())

    // 按分数区间查询（v2.10.5+ 支持 "(1" 开区间与 "+inf" 无穷边界）
    byScore, err := g.Redis().ZRange(ctx, scoreKey, "(1", "+inf", gredis.ZRangeOption{
        ByScore: true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("by score (1, +inf]:", byScore.Strings())

    // 按分数倒序查询
    byScoreRev, err := g.Redis().ZRange(ctx, scoreKey, "+inf", "-inf", gredis.ZRangeOption{
        ByScore: true,
        Rev:     true,
    })
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println("by score rev:", byScoreRev.Strings())

    // 2. 写入同分成员并按字典序区间查询（v2.10.5+）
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

执行后，终端输出：

```text
by rank: [one two three]
by score (1, +inf]: [two three]
by score rev: [three two one]
by lex [a, c): [a b]
```
