---
title: "Caching"
url: "https://goframe.org/en/docs/core/gcache"
markdown_url: "https://goframe.org/en/docs/core/gcache.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Caching"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of the gcache module in GoFrame, providing unified cache management with a lazily initialized high-speed in-memory adapter via sync.OnceValue and extensible adapters such as Redis. Explains *gvar.Var generic return values for safe type conversion, DurationNoExpire constant, and key type matching rules."
keywords: ["GoFrame", "GoFrame Framework", "gcache", "cache management", "in-memory cache", "Redis cache", "cache adapter", "key-value pair", "interface design", "data type conversion", "adapter interface", "gvar", "DurationNoExpire", "lazy initialization", "sync.OnceValue", "cache expiration"]
---

# Caching

## Introduction

`gcache` provides unified cache management capabilities, defining an extensible `Adapter` interface for custom cache backends while offering a high-speed in-memory cache implementation (`AdapterMemory`) by default.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gcache"
```

**Interface Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache)

**Brief Introduction:**

1. `gcache` provides a high-speed in-memory cache by default. You can operate on the global default cache instance directly via package-level functions, create standalone in-memory cache instances via `gcache.New(lruCap ...int)`, or create cache instances backed by a custom adapter (such as `Redis`) via `gcache.NewWithAdapter(adapter)`. The global default cache instance is lazily initialized with `sync.OnceValue` on the first package-level call, avoiding unnecessary memory and background timer initialization overhead when your application only uses custom or `Redis` adapters. Because the global default instance is shared across the process, take care to avoid key collisions when using package-level functions.

2. The key type in `gcache` is `any` (i.e., `interface{}`), rather than strictly `string`, so any comparable type can be used as a key. In practice, using `string` or `[]byte` with a consistent key type across the codebase is recommended for maintainability (external adapters such as `Redis` also convert keys to strings).

3. The stored value type in `gcache` is also `any`, allowing arbitrary values to be cached. In `GoFrame v2`, retrieval and mutation methods such as `Get`, `GetOrSet`, `GetOrSetFunc`, `GetOrSetFuncLock`, `Remove`, and `Update` uniformly return a `*gvar.Var` generic object (`gcache` does not provide `GetInt`, `GetString`, or other `Get*` typed shortcuts). You can call `*gvar.Var` conversion methods (such as `Int()`, `String()`, `Struct()`, and `Scan()`) to convert values safely without relying on direct type assertions that may break when switching to non-memory adapters.

4. The cache expiration parameter `duration` has type `time.Duration`: `duration == 0` (represented by the constant `gcache.DurationNoExpire`) means no expiration, `duration < 0` means immediate expiration, and `duration > 0` means the entry expires after the given duration.

## Notes

### About Key Data Types

Key names in the cache component have type `any` for generality and ease of use. When using the in-memory cache, keep in mind how Go compares interface values (`any`): two keys match only if both their **value** and **dynamic type** are equal. For example:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx           = gctx.New()
        key1  int32   = 1
        key2  float64 = 1
        value         = `value`
    )
    _ = gcache.Set(ctx, key1, value, gcache.DurationNoExpire)
    fmt.Println(gcache.MustGet(ctx, key1).Val())
    fmt.Println(gcache.MustGet(ctx, key2).Val())
}
```

After execution, the console outputs:

```text
value
<nil>
```

Although `key1` and `key2` hold the same numeric value, their types differ, so looking up `key2` does not match the entry stored under `key1`.

### About Retrieving Object Values

Because cached values have type `any`, they are usually converted to a concrete type after retrieval. Using direct Go type assertions is risky because `gcache` follows the **adapter interface design pattern**: non-memory adapters (such as `Redis`) typically serialize and deserialize stored values, which alters the original Go runtime type.

Therefore, `gcache` returns a framework generic `*gvar.Var` object rather than raw `any`, enabling safe conversion into the target type for any business scenario. This is especially convenient when caching and reading structs:

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/os/gcache"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type User struct {
        Id   int
        Name string
        Site string
    }
    var (
        ctx   = gctx.New()
        user  *User
        key   = `UserKey`
        value = &User{
            Id:   1,
            Name: "GoFrame",
            Site: "https://goframe.org",
        }
    )
    err := gcache.Set(ctx, key, value, gcache.DurationNoExpire)
    if err != nil {
        panic(err)
    }
    v, err := gcache.Get(ctx, key)
    if err != nil {
        panic(err)
    }
    if err = v.Scan(&user); err != nil {
        panic(err)
    }
    fmt.Printf(`%#v`, user)
}
```

After execution, the console outputs:

```text
&main.User{Id:1, Name:"GoFrame", Site:"https://goframe.org"}
```

## Documentation

## Directory Index

- [Caching - Interface](https://goframe.org/en/docs/core/gcache-interface.md): Detailed guide to the interface-oriented design of GoFrame gcache component, listing the complete Adapter interface…
- [Caching - In-Memory](https://goframe.org/en/docs/core/gcache-memory.md): Comprehensive guide to GoFrame gcache default high-speed in-memory adapter AdapterMemory, covering basic read/write…
- [Caching - Redis](https://goframe.org/en/docs/core/gcache-redis.md): Detailed guide to GoFrame gcache Redis adapter AdapterRedis, showing how to initialize Redis caches cleanly with gcache…
- [Caching - Methods](https://goframe.org/en/docs/core/gcache-funcs.md): Complete reference of exported types, constants, constructors, adapters, and methods in GoFrame v2.10.6 gcache package,…
