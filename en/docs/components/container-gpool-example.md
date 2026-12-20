---
title: "Pool - Usage"
url: "https://goframe.org/en/docs/components/container-gpool-example"
markdown_url: "https://goframe.org/en/docs/components/container-gpool-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 对象复用-gpool"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete runnable examples for GoFrame's container/gpool object reuse pool, demonstrating both traditional Pool and v2.10+ generic TPool[T] for acquiring, returning, dynamically creating, and expiring pooled resources such as gtcp.Conn and custom structs."
keywords: ["object reuse", "GoFrame", "GoFrame framework", "gpool", "object pool", "TPool", "NewTPool", "TPoolNewFunc", "TPoolExpireFunc", "MustPut", "TTL", "Go language", "golang", "network connection", "resource management", "programming tutorial"]
---

# Pool - Usage

:::tip
For complete constructor signatures, callback types, the three `TTL` expiration semantics, and all exported methods, see [Pool - Methods](https://goframe.org/en/docs/components/container-gpool-funcs).
:::

## Basic Usage

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

func main() {
    // Create an object pool with an expiration time of 1 second
    p := gpool.New(time.Second, nil)

    // Get an object from the pool, returns nil and an error
    fmt.Println(p.Get())

    // Put an object into the pool
    p.Put(1)

    // Get an object from the pool again, returns 1
    fmt.Println(p.Get())

    // After waiting 2 seconds, the object has expired and Get returns nil and an error
    time.Sleep(2 * time.Second)
    fmt.Println(p.Get())
}
```

## Create and Destroy Methods

We can provide dynamic creation and destruction callbacks:

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
    "github.com/gogf/gf/v2/net/gtcp"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/glog"
)

func main() {
    // Create an object reuse pool with a 3-second TTL and creation/destruction callbacks
    p := gpool.New(3*time.Second, func() (any, error) {
        return gtcp.NewConn("www.baidu.com:80")
    }, func(i any) {
        glog.Print(gctx.New(), "expired")
        i.(*gtcp.Conn).Close()
    })
    conn, err := p.Get()
    if err != nil {
        panic(err)
    }
    result, err := conn.(*gtcp.Conn).SendRecv([]byte("HEAD / HTTP/1.1\n\n"), -1)
    if err != nil {
        panic(err)
    }
    fmt.Println(string(result))
    // Put back into the pool for reuse
    p.Put(conn)
    // Wait to observe the expiration callback invocation
    time.Sleep(4 * time.Second)
}
```

After execution, the terminal outputs something similar to:

```text
HTTP/1.1 302 Found
Connection: Keep-Alive
Content-Length: 17931
Content-Type: text/html
Date: Wed, 29 May 2019 11:23:20 GMT
Etag: "54d9749e-460b"
Server: bfe/1.0.8.18

2019-05-29 19:23:24.732 expired
```

## Generic Usage Examples

:::tip
Version requirement: `v2.10.0`
:::

Starting from `v2.10.0`, `gpool` provides the generic type `TPool[T]`, eliminating type assertions and offering compile-time type safety.

### Basic Generic Usage

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

func main() {
    // Create a generic object pool with a 1-second TTL
    p := gpool.NewTPool[int](
        time.Second,
        nil, // No creation callback specified
    )

    // Get an object from the empty pool, returns zero value and an error
    fmt.Println(p.Get())

    // Put an object into the pool
    p.Put(1)

    // Get an object from the pool again, returns 1
    fmt.Println(p.Get())

    // After waiting 2 seconds, the object has expired, returns zero value and an error
    time.Sleep(2 * time.Second)
    fmt.Println(p.Get())
}
```

### Generic Connection Pool Example

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
    "github.com/gogf/gf/v2/net/gtcp"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/glog"
)

func main() {
    // Create a generic object reuse pool with a 3-second TTL and creation/destruction callbacks
    p := gpool.NewTPool[*gtcp.Conn](
        3*time.Second,
        func() (*gtcp.Conn, error) {
            return gtcp.NewConn("www.baidu.com:80")
        },
        func(conn *gtcp.Conn) {
            glog.Print(gctx.New(), "expired")
            conn.Close()
        },
    )

    conn, err := p.Get()
    if err != nil {
        panic(err)
    }

    // No type assertion needed; conn is already *gtcp.Conn
    result, err := conn.SendRecv([]byte("HEAD / HTTP/1.1\n\n"), -1)
    if err != nil {
        panic(err)
    }
    fmt.Println(string(result))

    // Return to the pool for reuse
    p.Put(conn)

    // Wait to observe the expiration callback invocation
    time.Sleep(4 * time.Second)
}
```

### Custom Struct Example

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

type User struct {
    ID   int
    Name string
}

func main() {
    // Create a User object pool
    pool := gpool.NewTPool[*User](
        5*time.Second,
        func() (*User, error) {
            return &User{
                ID:   1,
                Name: "default",
            }, nil
        },
        func(user *User) {
            fmt.Printf("Destroying user object: %+v\n", user)
        },
    )
    defer pool.Close()

    // Acquire an object
    user, err := pool.Get()
    if err != nil {
        panic(err)
    }

    // Use directly without type assertions
    fmt.Printf("User ID: %d, Name: %s\n", user.ID, user.Name)

    // Modify the object
    user.ID = 100
    user.Name = "Alice"

    // Return to the pool for reuse
    pool.MustPut(user)

    // Acquire again and receive the reused object
    user2, _ := pool.Get()
    fmt.Printf("Reused object - ID: %d, Name: %s\n", user2.ID, user2.Name)
}
```

## Related Documentation

- [Pool](https://goframe.org/en/docs/components/container-gpool)
- [Pool - Methods](https://goframe.org/en/docs/components/container-gpool-funcs)
