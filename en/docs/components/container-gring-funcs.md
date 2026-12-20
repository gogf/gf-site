---
title: "Concurrency-Safe Ring-Methods"
url: "https://goframe.org/en/docs/components/container-gring-funcs"
markdown_url: "https://goframe.org/en/docs/components/container-gring-funcs.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 并发安全环-gring"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete API reference for GoFrame's container/gring package covering TRing[T] and the deprecated Ring type. Clearly marks the Deprecated status of the gring package and Ring/New, clarifies that Move and Unlink operate modulo r.Cap(), and documents the early nil-slot termination behavior of iterator and slice methods."
keywords: ["Concurrency-Safe Ring", "GoFrame", "GoFrame Framework", "gring", "Methods", "API Documentation", "Generic", "TRing", "NewTRing", "Ring", "Deprecated", "Move", "Unlink", "SliceNext", "RLockIteratorNext"]
---

# Concurrency-Safe Ring-Methods

:::warning Deprecation Notice
In the `GoFrame` source code (`container/gring/gring.go`), **the entire `container/gring` package**, as well as the traditional `gring.Ring` struct and `gring.New` constructor, are explicitly marked as **Deprecated** and will no longer be maintained. Do not adopt `gring` in new projects—use Go's standard library `container/ring` (with explicit locking if needed) or another maintained container instead. This reference is kept for maintaining existing code.
:::

The method list below is verified against `GoFrame v2.10.6` source code. For more details, see the Go package documentation: [https://pkg.go.dev/github.com/gogf/gf/v2/container/gring](https://pkg.go.dev/github.com/gogf/gf/v2/container/gring).

## Constructor Methods

### `New` (`Deprecated`)

:::warning
Both `gring.New` and the returned `gring.Ring` struct are explicitly marked as **Deprecated** in `container/gring/gring.go` (in addition to the whole-package deprecation of `gring`). Existing code that needs to remove type assertions can temporarily transition to `NewTRing[T]`.
:::

- **Description**: `New` creates and returns a traditional ring structure `*Ring` of `cap` slots (internally delegating to `NewTRing[any]`). The optional parameter `safe` specifies whether to enable concurrency safety, defaulting to `false`.
- **Signature**:

```go
// Deprecated.
func New(cap int, safe ...bool) *Ring
```

- **Example**:

```go
func ExampleNew() {
    // Non-concurrent-safe (Deprecated)
    gring.New(10)

    // Concurrent-safe (Deprecated)
    gring.New(10, true)

    // Output:
}
```

### `NewTRing`

:::tip
Version requirement: `v2.10.0` (Note: the `container/gring` package as a whole is marked `Deprecated`.)
:::

- **Description**: `NewTRing` creates and returns a generic ring structure `*TRing[T]` of `cap` slots. The optional parameter `safe` specifies whether to enable concurrency safety, defaulting to `false`.
- **Signature**:

```go
func NewTRing[T any](cap int, safe ...bool) *TRing[T]
```

- **Example**:

```go
func ExampleNewTRing() {
    // Create a non-concurrent-safe ring of int
    r1 := gring.NewTRing[int](10)

    // Create a concurrent-safe ring of string
    r2 := gring.NewTRing[string](10, true)

    // Create a ring with a custom struct pointer type
    type User struct {
        ID   int
        Name string
    }
    r3 := gring.NewTRing[*User](10)

    fmt.Println(r1.Cap(), r2.Cap(), r3.Cap())

    // Output:
    // 10 10 10
}
```

## Basic Methods

### `Val`

- **Description**: `Val` returns the value of the slot at the current position. If the current slot is unassigned, traditional `Ring` (Deprecated) returns `nil` and generic `TRing[T]` returns the zero value of `T`.
- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) Val() any

// Generic (v2.10.0+)
func (r *TRing[T]) Val() T
```

- **Example**:

```go
func ExampleRing_Val() {
    r := gring.New(10)
    r.Set(1)
    fmt.Println("Val:", r.Val())

    r.Next().Set("GoFrame")
    fmt.Println("Val:", r.Val())

    // Output:
    // Val: 1
    // Val: GoFrame
}

// Generic approach
func ExampleTRing_Val() {
    r := gring.NewTRing[int](10)
    r.Set(100)
    fmt.Println("Val:", r.Val()) // No type assertion needed

    // Output:
    // Val: 100
}
```

### `Len`

- **Description**: `Len` returns the number of **used (non-nil) elements** in the ring (`<= r.Cap()`). Note that this differs from Go's standard library `container/ring.Ring.Len()`, which returns the total node count (corresponding to `gring`'s `Cap()`).
- **Signature**:

```go
func (r *Ring) Len() int
func (r *TRing[T]) Len() int
```

- **Example**:

```go
func ExampleRing_Len() {
    r1 := gring.New(10)
    for i := 0; i < 5; i++ {
        r1.Set(i).Next()
    }
    fmt.Println("Len:", r1.Len())

    r2 := gring.New(10, true)
    for i := 0; i < 10; i++ {
        r2.Set(i).Next()
    }
    fmt.Println("Len:", r2.Len())

    // Output:
    // Len: 5
    // Len: 10
}
```

### `Cap`

- **Description**: `Cap` returns the **total capacity** of the ring (the total number of underlying slots, including both assigned and unassigned slots).
- **Signature**:

```go
func (r *Ring) Cap() int
func (r *TRing[T]) Cap() int
```

- **Example**:

```go
func ExampleRing_Cap() {
    r1 := gring.New(10)
    for i := 0; i < 5; i++ {
        r1.Set(i).Next()
    }
    fmt.Println("Cap:", r1.Cap())

    r2 := gring.New(10, true)
    for i := 0; i < 10; i++ {
        r2.Set(i).Next()
    }
    fmt.Println("Cap:", r2.Cap())

    // Output:
    // Cap: 10
    // Cap: 10
}
```

## Setter Methods

### `Set`

- **Description**: `Set` writes `value` into the current slot without advancing the cursor and returns `r` for chaining. If the slot was previously unassigned, `Len()` increases by `1`.
- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) Set(value any) *Ring

// Generic (v2.10.0+)
func (r *TRing[T]) Set(value T) *TRing[T]
```

- **Example**:

```go
func ExampleRing_Set() {
    r := gring.New(10)
    r.Set(1)
    fmt.Println("Val:", r.Val())

    r.Next().Set("GoFrame")
    fmt.Println("Val:", r.Val())

    // Output:
    // Val: 1
    // Val: GoFrame
}

// Generic approach
func ExampleTRing_Set() {
    r := gring.NewTRing[string](10)
    r.Set("Hello")
    fmt.Println("Val:", r.Val())

    r.Next().Set("World")
    fmt.Println("Val:", r.Val())

    // Output:
    // Val: Hello
    // Val: World
}
```

### `Put`

- **Description**: `Put` writes `value` into the current slot and automatically advances the cursor to the next slot (equivalent to `Set(value)` followed by `Next()`), returning `r`.
- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) Put(value any) *Ring

// Generic (v2.10.0+)
func (r *TRing[T]) Put(value T) *TRing[T]
```

- **Example**:

```go
func ExampleRing_Put() {
    r := gring.New(10)
    r.Put(1)
    fmt.Println("Val:", r.Val())
    fmt.Println("Val:", r.Prev().Val())

    // Output:
    // Val: <nil>
    // Val: 1
}

// Generic approach
func ExampleTRing_Put() {
    r := gring.NewTRing[int](10)
    r.Put(100)
    fmt.Println("Val:", r.Val())
    fmt.Println("Val:", r.Prev().Val())

    // Output:
    // Val: 0
    // Val: 100
}
```

## Move Methods

### `Move`

- **Description**: `Move` moves backward (`n < 0`) or forward (`n >= 0`) by **`n % r.Cap()`** slots in the underlying ring and returns `r`. `r` must not be empty.

:::note Modulus Clarification
The GoDoc comment in `gring` copied the standard library `container/ring` phrasing `n % r.Len()`, where standard `ring.Ring.Len()` is the **total slot count**—which in `gring` corresponds to **`r.Cap()`**, NOT `gring`'s `r.Len()` (used non-nil element count). When the ring is not yet full (`r.Len() < r.Cap()`), `Move(n)` steps modulo `r.Cap()` and can land on unassigned empty slots.
:::

- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) Move(n int) *Ring

// Generic (v2.10.0+)
func (r *TRing[T]) Move(n int) *TRing[T]
```

- **Example**:

```go
func ExampleRing_Move() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }
    // ring at Pos 0
    fmt.Println("CurVal:", r.Val())

    r.Move(5)

    // ring at Pos 5
    fmt.Println("CurVal:", r.Val())

    // Output:
    // CurVal: 0
    // CurVal: 5
}
```

### `Prev`

- **Description**: `Prev` moves the cursor to the previous slot and returns `r`. `r` must not be empty.
- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) Prev() *Ring

// Generic (v2.10.0+)
func (r *TRing[T]) Prev() *TRing[T]
```

- **Example**:

```go
func ExampleRing_Prev() {
    r := gring.New(10)
    for i := 0; i < 5; i++ {
        r.Set(i).Next()
    }

    fmt.Println("Prev:", r.Prev().Val())
    fmt.Println("Prev:", r.Prev().Val())

    // Output:
    // Prev: 4
    // Prev: 3
}
```

### `Next`

- **Description**: `Next` moves the cursor to the next slot and returns `r`. `r` must not be empty.
- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) Next() *Ring

// Generic (v2.10.0+)
func (r *TRing[T]) Next() *TRing[T]
```

- **Example**:

```go
func ExampleRing_Next() {
    r := gring.New(10)
    for i := 5; i > 0; i-- {
        r.Set(i).Prev()
    }

    fmt.Println("Next:", r.Next().Val())
    fmt.Println("Next:", r.Next().Val())

    // Output:
    // Next: 1
    // Next: 2
}
```

## Link Methods

### `Link`

- **Description**: `Link` invokes the underlying standard library `r.ring.Link(s.ring)` to connect ring `r` with ring `s`, marks both rings dirty so `Len`/`Cap` are recalculated on next query, and returns **`r` itself** (for chaining). Neither `r` nor `s` may be empty.
  - If `r` and `s` point to different rings, all elements of `s` are inserted after `r` into a single combined ring (with total capacity equal to the sum of both).
  - If `r` and `s` point to different nodes of the same ring, the elements between `r` and `s` are removed from the ring (note that `gring.Link` discards the sub-ring returned by `r.ring.Link` and returns `r`).
- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) Link(s *Ring) *Ring

// Generic (v2.10.0+)
func (r *TRing[T]) Link(s *TRing[T]) *TRing[T]
```

- **Example**:

```go
func ExampleRing_Link() {
    r := gring.New(10)
    for i := 0; i < 5; i++ {
        r.Set(i).Next()
    }

    s := gring.New(10)
    for i := 0; i < 10; i++ {
        val := i + 5
        s.Set(val).Next()
    }

    r.Link(s) // Link Ring s to Ring r

    fmt.Println("Len:", r.Len())
    fmt.Println("Cap:", r.Cap())

    // Output:
    // Len: 15
    // Cap: 20
}
```

### `Unlink`

- **Description**: `Unlink` removes **`n % r.Cap()`** slots from ring `r` starting at `r.Next()` and returns the removed nodes wrapped as a new sub-ring. If `n % r.Cap() == 0`, `r` remains unchanged. `r` must not be empty and `n` should be greater than `0`.

:::note Modulus Clarification
Just like `Move`, `Unlink(n)` delegates to the standard library `r.ring.Unlink(n)`, so the number of removed slots is computed modulo **total capacity `r.Cap()`**, NOT the used element count `r.Len()`. When the ring is not full (`r.Len() < r.Cap()`), unlinked slots may include unassigned empty slots.
:::

- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) Unlink(n int) *Ring

// Generic (v2.10.0+)
func (r *TRing[T]) Unlink(n int) *TRing[T]
```

- **Example**:

```go
func ExampleRing_Unlink() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    fmt.Println("Before Unlink, Len:", r.Len())
    fmt.Println("Before Unlink, Cap:", r.Cap())

    r.Unlink(7)

    fmt.Println("After Unlink, Len:", r.Len())
    fmt.Println("After Unlink, Cap:", r.Cap())

    // Output:
    // Before Unlink, Len: 10
    // Before Unlink, Cap: 10
    // After Unlink, Len: 3
    // After Unlink, Cap: 3
}
```

## Iterator Methods

### `RLockIteratorNext`

- **Description**: `RLockIteratorNext` iterates forward (`Next` direction) from the current position under `RWMutex.RLock`, invoking callback `f` for each element. Iteration continues while `f` returns `true` and stops when `f` returns `false`.

:::warning Early Termination on Empty (`nil`) Slots
Per `container/gring/gring_t.go`, this method first checks the current slot (invoking `f` if assigned, or skipping if empty) and then walks via `Next()`: **as soon as an unassigned (`nil`) slot is encountered, the loop immediately `break`s and stops iteration**. When the ring is not yet full and the cursor sits on an empty slot (e.g., right after calling `Put`), calling `RLockIteratorNext` directly will invoke `f` zero times; move the cursor to a valid starting node first (such as `r.Move(-r.Len())`).
:::

- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) RLockIteratorNext(f func(value any) bool)

// Generic (v2.10.0+)
func (r *TRing[T]) RLockIteratorNext(f func(value T) bool)
```

- **Example**:

```go
func ExampleRing_RLockIteratorNext() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    r.RLockIteratorNext(func(value any) bool {
        if value.(int) < 5 {
            fmt.Println("IteratorNext Success, Value:", value)
            return true
        }
        return false
    })

    // Output:
    // IteratorNext Success, Value: 0
    // IteratorNext Success, Value: 1
    // IteratorNext Success, Value: 2
    // IteratorNext Success, Value: 3
    // IteratorNext Success, Value: 4
}

// Generic approach
func ExampleTRing_RLockIteratorNext() {
    r := gring.NewTRing[int](10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    // No type assertion needed
    r.RLockIteratorNext(func(value int) bool {
        if value < 5 {
            fmt.Println("IteratorNext Success, Value:", value)
            return true
        }
        return false
    })

    // Output:
    // IteratorNext Success, Value: 0
    // IteratorNext Success, Value: 1
    // IteratorNext Success, Value: 2
    // IteratorNext Success, Value: 3
    // IteratorNext Success, Value: 4
}
```

### `RLockIteratorPrev`

- **Description**: `RLockIteratorPrev` iterates backward (`Prev` direction) from the current position under `RWMutex.RLock`, invoking callback `f` for each element. Iteration continues while `f` returns `true` and stops when `f` returns `false`.

:::warning Early Termination on Empty (`nil`) Slots
Like `RLockIteratorNext`, walking via `Prev()` **immediately `break`s and stops iteration as soon as an unassigned (`nil`) slot is encountered**. Make sure the cursor is positioned appropriately before iterating a partially filled ring (for example, calling `r.Prev()` after `Put` moves directly to the most recently written element).
:::

- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) RLockIteratorPrev(f func(value any) bool)

// Generic (v2.10.0+)
func (r *TRing[T]) RLockIteratorPrev(f func(value T) bool)
```

- **Example**:

```go
func ExampleRing_RLockIteratorPrev() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    // move r to pos 9
    r.Prev()

    r.RLockIteratorPrev(func(value any) bool {
        if value.(int) >= 5 {
            fmt.Println("IteratorPrev Success, Value:", value)
            return true
        }
        return false
    })

    // Output:
    // IteratorPrev Success, Value: 9
    // IteratorPrev Success, Value: 8
    // IteratorPrev Success, Value: 7
    // IteratorPrev Success, Value: 6
    // IteratorPrev Success, Value: 5
}
```

## Slice Methods

### `SliceNext`

- **Description**: `SliceNext` copies contiguous assigned element values forward (`Next` direction) starting from the current position and returns them as a slice.

:::warning Early Termination on Empty (`nil`) Slots
Like `RLockIteratorNext`, `SliceNext` skips the current slot if it is empty, and while walking forward via `Next()` **immediately `break`s and returns collected items as soon as an unassigned (`nil`) slot is encountered**. If the ring is not yet full (e.g., capacity `10` with `5` `Put` calls, leaving the cursor on the 6th empty slot with the 7th slot also empty), calling `r.SliceNext()` directly returns an empty slice `[]`. Call `r.Move(-r.Len())` to reposition to the first written element before slicing.
:::

- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) SliceNext() []any

// Generic (v2.10.0+)
func (r *TRing[T]) SliceNext() []T
```

- **Example**:

```go
func ExampleRing_SliceNext() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    fmt.Println(r.SliceNext())

    // Output:
    // [0 1 2 3 4 5 6 7 8 9]
}

// Generic approach (including partially filled ring)
func ExampleTRing_SliceNext() {
    r := gring.NewTRing[string](5)
    words := []string{"Go", "Frame", "is"}

    for _, word := range words {
        r.Put(word)
    }

    // Move back by r.Len() on a partially filled ring so SliceNext starts at the first element
    r.Move(-r.Len())
    fmt.Println(r.SliceNext())

    // Output:
    // [Go Frame is]
}
```

### `SlicePrev`

- **Description**: `SlicePrev` copies contiguous assigned element values backward (`Prev` direction) starting from the current position and returns them as a slice.

:::warning Early Termination on Empty (`nil`) Slots
Like `RLockIteratorPrev`, `SlicePrev` skips the current slot if it is empty, and while walking backward via `Prev()` **immediately `break`s and returns collected items as soon as an unassigned (`nil`) slot is encountered**.
:::

- **Signature**:

```go
// Traditional (Ring is Deprecated)
func (r *Ring) SlicePrev() []any

// Generic (v2.10.0+)
func (r *TRing[T]) SlicePrev() []T
```

- **Example**:

```go
func ExampleRing_SlicePrev() {
    r := gring.New(10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    fmt.Println(r.SlicePrev())

    // Output:
    // [0 9 8 7 6 5 4 3 2 1]
}

// Generic approach
func ExampleTRing_SlicePrev() {
    r := gring.NewTRing[int](10)
    for i := 0; i < 10; i++ {
        r.Set(i).Next()
    }

    fmt.Println(r.SlicePrev())

    // Output:
    // [0 9 8 7 6 5 4 3 2 1]
}
```
