---
title: "Pool"
url: "https://goframe.org/en/docs/components/container-gpool"
markdown_url: "https://goframe.org/en/docs/components/container-gpool.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 对象复用-gpool"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of GoFrame's concurrency-safe object reuse pool container/gpool, covering its core features, v2.10+ generic TPool[T], exported callback types and common methods, the three TTL expiration semantics (ttl == 0, ttl < 0, ttl > 0), and design differences from Go's standard sync.Pool."
keywords: ["object reuse", "GoFrame", "GoFrame framework", "gpool", "object pool", "TPool", "NewTPool", "TPoolNewFunc", "TPoolExpireFunc", "TTL", "Put", "Clear", "Size", "concurrency safety", "sync.Pool", "GC pressure", "cache reuse"]
---

# Pool

## Introduction

Object reuse pool (concurrency-safe). Caches and reuses objects with configurable `expiration time (TTL)`, `creation callback`, and `destruction callback`.

**Use Cases**:

Any object reuse scenario that requires timed expiration and lifecycle hooks.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/gpool"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool](https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool)

Key points to note:

1. The `ttl` expiration parameter of `New` / `NewTPool` has type `time.Duration` (for execution efficiency, do not modify `TTL` after initialization) and supports three explicit expiration semantics:
   - `ttl == 0`: **Never expires** — items remain cached in the pool until popped by `Get`, cleared via `Clear`, or destroyed on `Close`.
   - `ttl < 0`: **Expires immediately after use** — items returned via `Put` are not reused on the next `Get` and will be destroyed by `ExpireFunc` during the next `Get` scan or the 1-second background sweeper.
   - `ttl > 0`: **Expires after timeout** — items can be reused until `ttl` elapses; expired items are purged lazily on `Get` and periodically every second by a background `gtimer` task, invoking `ExpireFunc`.
2. The object `creation callback` (traditional `newFunc NewFunc` / generic `newFunc TPoolNewFunc[T]`) returns an `error` so creation failures can be propagated to callers. If `nil`, calling `Get()` on an empty pool returns an error.
3. The object `destruction callback` (traditional `expireFunc ...ExpireFunc` / generic `expireFunc ...TPoolExpireFunc[T]`) is optional and automatically releases external resources (such as closing `net.Conn` or `os.File`) when items expire, when `Clear()` is called, or when the pool is closed via `Close()`.

:::tip
For runnable examples see [Pool - Usage](https://goframe.org/en/docs/components/container-gpool-example); for complete API signatures and internal behavior see [Pool - Methods](https://goframe.org/en/docs/components/container-gpool-funcs).
:::

## Generic Support

:::tip
Version requirement: `v2.10.0`
:::

Starting from `v2.10.0`, `gpool` provides the generic object pool `TPool[T]` for compile-time type-safe pooling. Traditional `Pool` directly embeds `*TPool[any]`, so both share identical concurrency safety and expiration behavior.

### Exported Types and Common Methods

The generic callback types, constructor, and core methods exported by `gpool` are listed below (see [Pool - Methods](https://goframe.org/en/docs/components/container-gpool-funcs) for full details):

```go
// Generic creation callback type
type TPoolNewFunc[T any] func() (T, error)

// Generic destruction callback type
type TPoolExpireFunc[T any] func(T)

// Generic pool constructor
func NewTPool[T any](ttl time.Duration, newFunc TPoolNewFunc[T], expireFunc ...TPoolExpireFunc[T]) *TPool[T]
```

| Method Signature (`TPool[T]`) | Description |
| :--- | :--- |
| `Get() (value T, err error)` | Retrieves an unexpired item from the pool; invokes `NewFunc` if the pool is empty, or returns an error when `NewFunc` is `nil` |
| `Put(value T) error` | Returns an item to the back of the pool with an expiration timestamp derived from `TTL`; returns an error if the pool is closed |
| `MustPut(value T)` | Same as `Put`, panicking if an error occurs |
| `Size() int` | Returns the current number of cached items in the pool |
| `Clear()` | Removes all cached items (invoking `ExpireFunc` on each if set) without closing the pool |
| `Close()` | Marks the pool as closed; the background timer destroys remaining items via `ExpireFunc` and exits |

### Basic Usage

Create a generic object pool with `NewTPool[T]`:

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

type MyObject struct {
    ID   int
    Name string
}

func main() {
    // Create an object pool with a 3-second TTL
    pool := gpool.NewTPool[*MyObject](
        3*time.Second,
        func() (*MyObject, error) {
            // Object creation callback
            return &MyObject{ID: 1, Name: "example"}, nil
        },
        func(obj *MyObject) {
            // Object destruction callback (optional)
            fmt.Printf("Destroying object: %+v\n", obj)
        },
    )
    defer pool.Close()

    // Get an object from the pool
    obj, err := pool.Get()
    if err != nil {
        panic(err)
    }
    fmt.Printf("Got object: %+v\n", obj)

    // Return the object to the pool after use
    if err = pool.Put(obj); err != nil {
        panic(err)
    }
    fmt.Println("Pool size:", pool.Size())

    // Clear all cached objects (invokes ExpireFunc without closing the pool)
    pool.Clear()
    fmt.Println("Pool size after clear:", pool.Size())
}
```

### Type Safety Advantages

The generic version provides compile-time type checking and eliminates runtime type assertions:

```go
// Traditional approach (requires type assertion)
p1 := gpool.New(3*time.Second, func() (any, error) {
    return &MyObject{}, nil
})
obj1, _ := p1.Get()
myObj1 := obj1.(*MyObject) // Type assertion required

// Generic approach (type-safe)
p2 := gpool.NewTPool[*MyObject](3*time.Second, func() (*MyObject, error) {
    return &MyObject{}, nil
})
myObj2, _ := p2.Get() // myObj2 is directly *MyObject, no assertion needed
```

## `gpool` vs `sync.Pool`

Both `gpool` and `sync.Pool` enable object reuse, but they serve different design goals and use cases.

`sync.Pool` does not support customizable object expiration times because `sync.Pool` is not a `Cache`; its purpose is to relieve `GC` pressure, and pooled objects may be cleared automatically before `GC` runs. Furthermore, `sync.Pool` does not support error-returning creation callbacks or custom destruction callbacks.

## Documentation

## Directory Index

- [Pool - Usage](https://goframe.org/en/docs/components/container-gpool-example.md): Complete runnable examples for GoFrame's container/gpool object reuse pool, demonstrating both traditional Pool and v2.…
- [Pool - Methods](https://goframe.org/en/docs/components/container-gpool-funcs.md): Complete API reference for Pool and the v2.10+ generic TPool[T] in GoFrame's container/gpool package, covering New and…
