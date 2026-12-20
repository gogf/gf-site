---
title: "Pool - Methods"
url: "https://goframe.org/en/docs/components/container-gpool-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-gpool-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 对象复用-gpool"
published: "2026-12-18"
updated: "2026-12-18"
description: "Complete API reference for Pool and the v2.10+ generic TPool[T] in GoFrame's container/gpool package, covering New and NewTPool constructors, callback function types, exported fields (TTL, NewFunc, ExpireFunc), core methods (Get, Put, MustPut, Size, Clear, Close), and the three TTL expiration semantics (ttl == 0, ttl < 0, ttl > 0)."
keywords: ["GoFrame", "GoFrame Framework", "gpool", "Object Pool", "Object Reuse", "Method Reference", "TPool", "NewTPool", "TPoolNewFunc", "TPoolExpireFunc", "NewFunc", "ExpireFunc", "TTL Expiration Semantics", "Get", "Put", "MustPut", "Size", "Clear", "Close"]
---

# Pool - Methods

:::tip
The method list below is verified against `GoFrame v2.10.6` source code. For the complete and latest API reference, see [https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool](https://pkg.go.dev/github.com/gogf/gf/v2/container/gpool). For new projects, prefer the type-safe generic pool `TPool[T]` introduced in `v2.10.0`.
:::

## Type Definitions and Exported Fields

`gpool` provides both the generic object pool `TPool[T any]` and the traditional non-generic `Pool` (`Pool` directly embeds `*TPool[any]`, so both share identical concurrency safety and expiration behavior):

```go
// Generic object pool (v2.10.0+, recommended)
type TPool[T any] struct {
    TTL        time.Duration     // Time-to-live for pooled items (do not modify after creation)
    NewFunc    func() (T, error) // Callback to create a new item when the pool is empty
    ExpireFunc func(T)           // Optional destruction callback for expired/cleared/closed items (e.g., net.Conn, os.File)
    // unexported internal fields (concurrency-safe list and closed flag)
}

// Traditional object pool (embeds *TPool[any])
type Pool struct {
    *TPool[any]
}

// Generic creation and destruction callback types
type TPoolNewFunc[T any] func() (T, error)
type TPoolExpireFunc[T any] func(T)

// Traditional callback type aliases
type NewFunc = TPoolNewFunc[any]
type ExpireFunc = TPoolExpireFunc[any]
```

| Exported Field | Type | Description |
| :--- | :--- | :--- |
| `TTL` | `time.Duration` | Lifetime of pooled items. For execution efficiency, **do not modify `TTL` after initialization**. |
| `NewFunc` | `func() (T, error)` | Automatically invoked by `Get()` to create a new item when no idle item is available. If `nil`, `Get()` returns an error when the pool is empty. |
| `ExpireFunc` | `func(T)` | Optional cleanup callback invoked when an item expires, when `Clear()` is called, or when the pool is closed via `Close()`. |

---

## Three `TTL` Expiration Semantics

The `ttl` argument passed to `New` / `NewTPool` defines three distinct expiration modes (tracked with millisecond precision):

| `ttl` Value | Expiration Semantics | Internal Behavior |
| :--- | :--- | :--- |
| `ttl == 0` | **Never expires** | `Put` sets `expireAt = 0`. Items remain cached indefinitely until popped by `Get`, cleared via `Clear()`, or destroyed on `Close()`; the background timer skips expiration. |
| `ttl < 0` | **Expires immediately after use** | `Put` computes an `expireAt` earlier than the current timestamp. Returned items will not be reused on the next `Get()` and will be destroyed by `ExpireFunc` on the next `Get()` or the 1-second background timer tick (useful for disabling reuse while keeping unified creation/destruction hooks). |
| `ttl > 0` | **Expires after timeout** | `Put` sets `expireAt = nowMs + ttl`. Items can be reused until `expireAt` passes; expired items are purged lazily on `Get()` and periodically every `1` second by the background `gtimer` task `checkExpireItems`. |

:::note
`gpool` runs a singleton background sweeper every **1 second** via `gtimer.AddSingleton`. Automatic destruction of idle expired items therefore has up to ~1 second of latency (however, calling `Get()` checks expiration immediately, skips expired items, and invokes `ExpireFunc` on the spot).
:::

---

## Constructors

### `NewTPool` (Generic, Recommended)

- **Description**: Creates and returns a type-safe generic object pool `*TPool[T]` with expiration duration `ttl`, creation callback `newFunc`, and optional destruction callback `expireFunc`.
- **Signature**:

```go
func NewTPool[T any](ttl time.Duration, newFunc TPoolNewFunc[T], expireFunc ...TPoolExpireFunc[T]) *TPool[T]
```

### `New` (Traditional `any`)

- **Description**: Creates and returns a traditional object pool `*Pool` (delegates internally to `NewTPool[any]`).
- **Signature**:

```go
func New(ttl time.Duration, newFunc NewFunc, expireFunc ...ExpireFunc) *Pool
```

---

## Core Methods

All methods below are available on both `*TPool[T]` and `*Pool`:

### `Get`

- **Description**: Retrieves and returns an unexpired item from the front of the pool. If a popped item has expired, `ExpireFunc` (if configured) is called and the search continues. If the pool is empty and `NewFunc` is defined, it invokes `NewFunc()` to create a new item; otherwise it returns an error with code `gcode.CodeInvalidOperation` (`"pool is empty"`).
- **Signature**:

```go
func (p *TPool[T]) Get() (value T, err error)
func (p *Pool) Get() (any, error)
```

### `Put`

- **Description**: Returns `value` to the back of the pool with an expiration timestamp derived from `TTL`. If the pool has been closed via `Close()`, it returns an error with code `gcode.CodeInvalidOperation` (`"pool is closed"`).
- **Signature**:

```go
func (p *TPool[T]) Put(value T) error
func (p *Pool) Put(value any) error
```

### `MustPut`

- **Description**: Same as `Put`, except it panics if an error occurs (such as putting into a closed pool).
- **Signature**:

```go
func (p *TPool[T]) MustPut(value T)
func (p *Pool) MustPut(value any)
```

### `Size`

- **Description**: Returns the current number of cached items in the pool (including expired items that have not yet been swept).
- **Signature**:

```go
func (p *TPool[T]) Size() int
func (p *Pool) Size() int
```

### `Clear`

- **Description**: Immediately removes all cached items from the pool. If `ExpireFunc` is set, it synchronously invokes `ExpireFunc` on every removed item; otherwise it clears the internal list directly. `Clear()` does not close the pool—subsequent `Get` and `Put` calls continue to work.
- **Signature**:

```go
func (p *TPool[T]) Clear()
func (p *Pool) Clear()
```

### `Close`

- **Description**: Marks the pool as closed. Subsequent `Put` / `MustPut` calls fail with `"pool is closed"`. On the next background timer tick (within 1 second), `checkExpireItems` destroys all remaining items via `ExpireFunc` (if set) and stops the timer (`gtimer.Exit()`). Long-lived global pools typically do not need manual closing, whereas short-lived local pools should use `defer pool.Close()` to release the background timer and cached resources.
- **Signature**:

```go
func (p *TPool[T]) Close()
func (p *Pool) Close()
```

---

## Usage Examples

### Full Lifecycle with Generic `TPool[T]`

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

type WorkerConn struct {
    ID int
}

func main() {
    nextID := 0

    // Create a generic pool with a 2-second TTL
    pool := gpool.NewTPool[*WorkerConn](
        2*time.Second,
        func() (*WorkerConn, error) {
            nextID++
            fmt.Printf("create conn #%d\n", nextID)
            return &WorkerConn{ID: nextID}, nil
        },
        func(c *WorkerConn) {
            fmt.Printf("expire/destroy conn #%d\n", c.ID)
        },
    )
    defer pool.Close()

    // 1. Pool is empty: triggers NewFunc to create #1
    c1, err := pool.Get()
    if err != nil {
        panic(err)
    }
    fmt.Println("got:", c1.ID, "pool size:", pool.Size()) // got: 1 pool size: 0

    // 2. Return item to the pool
    if err = pool.Put(c1); err != nil {
        panic(err)
    }
    fmt.Println("after put, pool size:", pool.Size()) // 1

    // 3. Get again within TTL: reuses #1 with zero type assertions
    c2, err := pool.Get()
    if err != nil {
        panic(err)
    }
    fmt.Println("reused:", c2.ID) // 1

    // 4. Put back and Clear: triggers ExpireFunc immediately and empties the pool
    pool.MustPut(c2)
    pool.Clear()
    fmt.Println("after clear, pool size:", pool.Size()) // 0
}
```

### Immediate Expiration Semantics (`ttl < 0`)

```go
package main

import (
    "fmt"
    "time"

    "github.com/gogf/gf/v2/container/gpool"
)

func main() {
    seq := 0
    // ttl < 0: items expire immediately after Put; next Get creates a fresh one
    pool := gpool.NewTPool[int](
        -1*time.Second,
        func() (int, error) {
            seq++
            return seq, nil
        },
        func(v int) {
            fmt.Println("expired:", v)
        },
    )
    defer pool.Close()

    v1, _ := pool.Get() // 1
    pool.MustPut(v1)

    // Calling Get immediately discards expired v1 (calling ExpireFunc) and returns 2
    v2, _ := pool.Get() // 2
    fmt.Println("v1:", v1, "v2:", v2)
}
```
