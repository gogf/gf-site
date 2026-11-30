---
title: "Caching"
url: "https://goframe.org/en/docs/core/gcache"
markdown_url: "https://goframe.org/en/docs/core/gcache.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Caching"
published: "2024-11-24"
updated: "2024-11-27"
description: "The gcache module in the GoFrame framework provides unified cache management functions, including in-memory cache adapter implementation. gcache supports custom key data types and stores any data type, using generic objects for type conversion to avoid risks from direct type assertions. Additionally, gcache offers cache expiration settings, making it flexibly suitable for various caching scenarios."
keywords: ["GoFrame", "GoFrame Framework", "gcache", "cache management", "in-memory cache", "cache adapter", "key-value pair", "interface design", "data type conversion", "adapter interface"]
---

# Caching

## Introduction

`gcache` is a module providing unified cache management, offering developers a customizable and flexible cache adapter interface, with a default high-speed in-memory cache adapter implementation.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gcache"
```

**Interface Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcache)

**Brief Introduction:**

1. `gcache` provides a default high-speed in-memory cache object, which can be operated by package methods or created using the `New` method. When using cache functions via package methods, operations are on a globally provided `gcache.Cache` object, hence be cautious of global key name collisions in use.

2. The key type used in `gcache` is `interface{}`, not `string`, meaning any variable type can be used as a key name. However, it is generally recommended to use `string` or `[]byte` as key names and to unify the key name data type for maintenance purposes.

3. The key-value type stored by `gcache` is `interface{}`, meaning any data type can be stored. When data is retrieved, it is returned as `interface{}`. If conversion to other types is needed, `gcache`'s `Get*` methods can conveniently obtain common types. Note, if you are sure that in-memory cache is being used, you can directly use assertions for type conversion; otherwise, it is recommended to use the returned generic object's corresponding method for type conversion.

4. Additionally, note that the cache expiration time parameter `duration` in `gcache` is of type `time.Duration`. When setting a cache variable, `duration = 0` means no expiration, `duration < 0` means immediate expiration, and `duration > 0` means timeout expiration.

## Notes

### About Key Name Data Types

You may notice that the data types of key-value pairs in the cache component are `interface{}`. This design aims for generality and ease of use, but requires attention to `interface{}` comparison: true matching requires both **data** and **type** to be equal. Here's an example.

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
    _ = gcache.Set(ctx, key1, value, 0)
    fmt.Println(gcache.MustGet(ctx, key1).Val())
    fmt.Println(gcache.MustGet(ctx, key2).Val())
}
```

After execution, the console outputs:

```value
<nil>
```

As you can see, although `key1` and `key2` have the same value, their types are different, so `key2` cannot be used to obtain the key-value pair.

### About Retrieving Object Key-Values

Since the key-value type is also `interface{}`, it is often converted to the desired data type after retrieval. A common conversion method is direct type assertion, but this carries a risk. The `gcache` component uses an **adapter interface design pattern**, meaning the implementation (besides the default in-memory adapter) often changes the original data type (non-memory implementations often involve serialization/deserialization storage). Thus, direct type assertion for data type conversion is not recommended.

To improve key-value retrieval, the cache component does not directly return `interface{}` but a framework generic `*gvar.Var` object, allowing developers to convert to the needed data type based on business scenarios. This is particularly useful for object cache storage and reading scenarios. Here's an example:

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
    err := gcache.Set(ctx, key, value, 0)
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

```bash
&main.User{Id:1, Name:"GoFrame", Site:"https://goframe.org"}
```

## Documentation

## Directory Index

- [Caching - Interface](https://goframe.org/en/docs/core/gcache-interface.md): The interface design and implementation of the cache management component in the GoFrame framework provide the Adapter…
- [Caching - In-Memory](https://goframe.org/en/docs/core/gcache-memory.md): Using in-memory caching with the GoFrame framework for efficient cache management, including basic usage, expiration…
- [Caching - Redis](https://goframe.org/en/docs/core/gcache-redis.md): The cache management module in the GoFrame framework focuses on the implementation and usage of the Redis cache adapter…
- [Caching - Methods](https://goframe.org/en/docs/core/gcache-funcs.md): Methods for using cache management in the GoFrame framework, including basic set and get operations, adapter setup…
