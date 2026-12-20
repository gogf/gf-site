---
title: "Concurrency-Safe Ring-gring"
url: "https://goframe.org/en/docs/components/container-gring"
markdown_url: "https://goframe.org/en/docs/components/container-gring.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 并发安全环-gring"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of GoFrame's container/gring concurrency-safe ring package, covering its circular buffer behavior and the v2.10+ generic TRing[T] type. Note that the entire gring package, Ring struct, and New constructor are marked Deprecated in source code and will no longer be maintained; this page also documents cursor and nil-slot behavior as well as recommended alternatives."
keywords: ["Concurrency-Safe Ring", "GoFrame", "GoFrame Framework", "gring", "TRing", "NewTRing", "Ring", "Deprecated", "Ring Buffer", "Circular Linked List", "Circular Buffer", "Sliding Window", "Concurrency Safety", "Data Structure", "container/ring"]
---

# Concurrency-Safe Ring-gring

:::warning Deprecation Notice
In the `GoFrame` source code (`container/gring/gring.go`), **the entire `container/gring` package**, as well as the traditional `gring.Ring` struct and `gring.New` constructor, are explicitly marked as **Deprecated** and will no longer be maintained in the future.

- **New projects**: Do **not** adopt `container/gring`. Instead, use Go's standard library `container/ring` (paired with `sync.RWMutex` if concurrency safety is needed), a fixed-size slice ring buffer, or actively maintained `GoFrame` containers such as `container/glist` or `container/gqueue`.
- **Existing projects**: If legacy code already depends on `gring`, you can use the `v2.10.0+` generic `TRing[T]` to eliminate type assertions while planning migration away from `gring`.
:::

## Basic Introduction

A ring structure with an optional concurrency-safety switch, implemented as a circular doubly linked list on top of Go's standard library `container/ring`.

**Use Cases**:

The `ring` data structure is commonly used in low-level development scenarios such as concurrency lock control, buffer control, circular buffers, and sliding windows. Its defining characteristic is a fixed capacity: when continuously appending data to the `ring`, once data exceeds its capacity, new values overwrite the oldest values.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/gring"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gring](https://pkg.go.dev/github.com/gogf/gf/v2/container/gring)

:::tip
`gring` supports chainable operations. For more examples and detailed API references, see [Concurrency-Safe Ring-Basic Usage](https://goframe.org/en/docs/components/container-gring-example) and [Concurrency-Safe Ring-Methods](https://goframe.org/en/docs/components/container-gring-funcs).
:::

## Generic Support

:::tip
Version requirement: `v2.10.0` (Note: the `container/gring` package as a whole is marked `Deprecated`; `TRing[T]` is primarily useful for smoothing legacy maintenance.)
:::

Starting from `v2.10.0`, `gring` provides the generic type `TRing[T]`, offering type-safe ring operations. The traditional `Ring` type (Deprecated) internally embeds `*TRing[any]`.

### Basic Usage

Use `NewTRing[T]` to create a generic ring:

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

func main() {
    // Create an integer ring with capacity 10
    r := gring.NewTRing[int](10)

    // Add elements to the ring
    for i := 0; i < 5; i++ {
        r.Put(i)
    }

    fmt.Println("Len:", r.Len()) // Output: Len: 5
    fmt.Println("Cap:", r.Cap()) // Output: Cap: 10

    // Move back to the starting position and get value
    r.Move(-5)
    fmt.Println("Val:", r.Val()) // Output: Val: 0
}
```

### Type Safety Advantages

The generic version provides compile-time type checking and avoids runtime type assertions:

```go
// Traditional approach (Deprecated; requires type assertion)
r1 := gring.New(10)
r1.Set(1)
val1 := r1.Val().(int) // Type assertion needed

// Generic approach (type-safe)
r2 := gring.NewTRing[int](10)
r2.Set(1)
val2 := r2.Val() // val2 is directly int, no assertion needed
```

:::note
Notice the difference between `Set` and `Put`: `Set` writes to the current position without moving the cursor, whereas `Put` writes to the current position and advances the cursor to the next slot. Calling `Val()` right after `Put` on an unfilled ring reads the next unassigned slot (`nil` for traditional `Ring`, zero value of `T` for `TRing[T]`).
:::

### Custom Type Example

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type Player struct {
    Position int    // Position
    Name     string // Name
    Alive    bool   // Is alive
}

func main() {
    // Create a player ring
    r := gring.NewTRing[*Player](10)

    // Add players
    for i := 1; i <= 10; i++ {
        r.Put(&Player{
            Position: i,
            Name:     fmt.Sprintf("Player%d", i),
            Alive:    true,
        })
    }

    // Traverse all players in the ring
    r.Move(-10) // Move to starting position
    r.RLockIteratorNext(func(player *Player) bool {
        fmt.Printf("Position: %d, Name: %s, Alive: %v\n",
            player.Position, player.Name, player.Alive)
        return true
    })
}
```

### Concurrency-Safe Generic Ring

```go
package main

import (
    "fmt"
    "sync"
    "github.com/gogf/gf/v2/container/gring"
)

func main() {
    // Create a concurrency-safe generic ring
    r := gring.NewTRing[int](10, true)

    var wg sync.WaitGroup

    // Concurrently write 5 elements
    for i := 0; i < 5; i++ {
        wg.Add(1)
        go func(n int) {
            defer wg.Done()
            r.Put(n * 10)
        }(i)
    }

    wg.Wait()

    // After 5 Put calls, the cursor sits on the 6th unassigned (nil) slot.
    // Because SliceNext() stops immediately upon hitting an unassigned nil slot,
    // move back to the first written element before reading.
    r.Move(-5)
    fmt.Println("Len:", r.Len())
    fmt.Println("Values:", r.SliceNext())
}
```

:::note
`SliceNext`, `SlicePrev`, `RLockIteratorNext`, and `RLockIteratorPrev` **stop immediately upon encountering an unassigned (`nil`) slot**. When a ring is not yet full (as above, capacity `10` with only `5` `Put` calls), the cursor sits at the 6th empty slot and the next slot is also empty—so calling `r.SliceNext()` directly returns an empty slice `[]`. You must move the cursor back to the first valid element (e.g., `r.Move(-5)` or `r.Move(-r.Len())`) before reading.
:::

### Common Methods for Generic Ring

Generic ring `TRing[T]` provides the following common methods (see [Concurrency-Safe Ring-Methods](https://goframe.org/en/docs/components/container-gring-funcs) for detailed behavior):

| Method | Description |
| --- | --- |
| `Val() T` | Get the element value at the current position (zero value of `T` if unassigned), no type assertion needed |
| `Set(value T) *TRing[T]` | Set the value at the current position without moving the cursor |
| `Put(value T) *TRing[T]` | Set the value at the current position and advance to the next position |
| `Len() int` | Get the number of used (non-nil) elements in the ring |
| `Cap() int` | Get the total capacity (total number of slots) of the ring |
| `Move(n int) *TRing[T]` | Move `n % r.Cap()` positions (modulo total capacity `r.Cap()`) |
| `Next() *TRing[T]` | Move to the next position |
| `Prev() *TRing[T]` | Move to the previous position |
| `Link(s *TRing[T]) *TRing[T]` | Link two rings and return `r` |
| `Unlink(n int) *TRing[T]` | Remove `n % r.Cap()` slots starting at `r.Next()` (modulo `r.Cap()`) and return the removed sub-ring |
| `SliceNext() []T` | Copy element values forward from the current position (stops immediately on an unassigned `nil` slot) |
| `SlicePrev() []T` | Copy element values backward from the current position (stops immediately on an unassigned `nil` slot) |
| `RLockIteratorNext(f func(value T) bool)` | Iterate forward under a read lock (stops immediately on an unassigned `nil` slot) |
| `RLockIteratorPrev(f func(value T) bool)` | Iterate backward under a read lock (stops immediately on an unassigned `nil` slot) |

### Type-Safe Iteration

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

func main() {
    r := gring.NewTRing[string](5)
    words := []string{"GoFrame", "is", "awesome", "and", "powerful"}

    for _, word := range words {
        r.Put(word)
    }

    // Iterate forward - type-safe, no assertion needed
    r.Move(-5)
    r.RLockIteratorNext(func(word string) bool {
        fmt.Printf("Word: %s\n", word)
        return true
    })
}
```

## Performance and Usage Notes

- `gring` is built on Go's standard library `container/ring`, adding an optional read-write lock for concurrency safety and convenience methods.
- Fixed-size ring structures reuse pre-allocated nodes and avoid repeated allocations; the generic `TRing[T]` preserves the same runtime performance while adding compile-time type checking.
- **Deprecation & Alternatives**: Because the `container/gring` package as a whole is marked **Deprecated** in source code and is no longer maintained, **do not use it in new projects**. Prefer Go's standard library `container/ring` (with explicit locking if needed), a slice-backed circular buffer, or maintained `GoFrame` containers such as `container/glist` or `container/gqueue`. Only when maintaining existing `gring` code should you consider transitioning from the deprecated `gring.Ring` to `TRing[T]`.
