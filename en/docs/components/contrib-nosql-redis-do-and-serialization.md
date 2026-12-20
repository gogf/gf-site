---
title: "Redis - Do"
url: "https://goframe.org/en/docs/components/contrib-nosql-redis-do-and-serialization"
markdown_url: "https://goframe.org/en/docs/components/contrib-nosql-redis-do-and-serialization.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / NoSQL Redis"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to executing arbitrary Redis commands via GoFrame gredis Do and MustDo methods, including the mandatory community adapter blank import, automatic JSON serialization for struct, map, slice, and array arguments, the raw []byte pass-through exception, and type-safe deserialization with gvar.Var."
keywords: ["GoFrame", "GoFrame framework", "gredis", "Redis command interaction", "Do method", "MustDo", "automatic serialization", "automatic deserialization", "JSON serialization", "gvar.Var", "struct access", "map access", "slice access", "byte slice", "Redis API", "community driver"]
---

# Redis - Do

## `Do` Method

`Do` is the universal command interaction method for sending synchronous commands to `Redis Server` and receiving replies as `*gvar.Var`. Because `Do` speaks raw `Redis` command names and arguments directly, it offers complete extensibility: any command not wrapped by the 8 strongly typed group interfaces (see [Redis - Group Operations](https://goframe.org/en/docs/components/contrib-nosql-redis-group)) can be executed through `Do`.

In addition to `Do(ctx, command, args...) (*gvar.Var, error)`, `gredis.Redis` also provides `MustDo(ctx, command, args...) *gvar.Var`, which panics if an error occurs.

:::note
Before running any example, make sure you blank-import the community `Redis` driver adapter:

```go
import _ "github.com/gogf/gf/contrib/nosql/redis/v2"
```

Otherwise, calling `g.Redis()` will fail or panic because no default `Adapter` is registered (`redis adapter is not set, missing configuration or adapter register?`).
:::

Usage example:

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
    )
    v, err := g.Redis().Do(ctx, "SET", "k", "v")
    if err != nil {
        g.Log().Fatal(ctx, err)
    }
    fmt.Println(v.String())
}
```

## Automatic Serialization/Deserialization

When arguments passed to `Do` (or to grouped command methods) have an underlying kind of `struct`, `map`, `slice`, or `array`, the community adapter `contrib/nosql/redis` automatically serializes them into `JSON` using `gjson.Marshal` before sending them to `Redis`. When reading data back, use `*gvar.Var` conversion methods such as `.Map()`, `.Struct(&dst)`, or `.Structs(&dst)` to deserialize cleanly.

:::tip
**`[]byte` exception**: Arguments of type `[]byte` bypass `JSON` marshaling and are written to `Redis` as raw bytes directly (useful for binary payloads or pre-encoded data).
:::

### `map` Access

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/container/gvar"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    var (
        ctx    = gctx.New()
        err    error
        result *gvar.Var
        key    = "user"
        data   = g.Map{
            "id":   10000,
            "name": "john",
        }
    )
    _, err = g.Redis().Do(ctx, "SET", key, data)
    if err != nil {
        panic(err)
    }
    result, err = g.Redis().Do(ctx, "GET", key)
    if err != nil {
        panic(err)
    }
    fmt.Println(result.Map())
}
```

### `struct` Access

```go
package main

import (
    "fmt"

    _ "github.com/gogf/gf/contrib/nosql/redis/v2"

    "github.com/gogf/gf/v2/container/gvar"
    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gctx"
)

func main() {
    type User struct {
        Id   int
        Name string
    }

    var (
        ctx    = gctx.New()
        err    error
        result *gvar.Var
        key    = "user"
        user   = User{
            Id:   10000,
            Name: "john",
        }
    )

    _, err = g.Redis().Do(ctx, "SET", key, user)
    if err != nil {
        panic(err)
    }
    result, err = g.Redis().Do(ctx, "GET", key)
    if err != nil {
        panic(err)
    }

    var user2 *User
    if err = result.Struct(&user2); err != nil {
        panic(err)
    }
    fmt.Println(user2.Id, user2.Name)
}
```
