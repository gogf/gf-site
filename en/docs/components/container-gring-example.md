---
title: "Concurrency-Safe Ring-Basic Usage"
url: "https://goframe.org/en/docs/components/container-gring-example"
markdown_url: "https://goframe.org/en/docs/components/container-gring-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 并发安全环-gring"
published: "2024-11-24"
updated: "2026-12-18"
description: "Complete runnable examples for GoFrame's container/gring package covering the Josephus problem, circular buffers, sliding window statistics, and concurrent writes. Highlights the Deprecated status of the gring package and Ring/New, and demonstrates how to coordinate Move and SliceNext when a ring is not yet full."
keywords: ["Concurrency-Safe Ring", "GoFrame", "GoFrame Framework", "gring", "TRing", "NewTRing", "Ring", "Deprecated", "Josephus Problem", "Ring Buffer", "Circular List", "Circular Buffer", "Sliding Window", "Concurrency Safety", "Generic", "Example Code"]
---

# Concurrency-Safe Ring-Basic Usage

:::warning Deprecation Notice
In the `GoFrame` source code (`container/gring/gring.go`), **the entire `container/gring` package**, as well as the traditional `gring.Ring` struct and `gring.New` constructor, are explicitly marked as **Deprecated** and will no longer be maintained. Do not adopt `gring` in new projects—prefer Go's standard library `container/ring` (with explicit locking if needed), a slice-backed circular buffer, or maintained containers such as `container/glist` / `container/gqueue`. The examples below are provided for maintaining existing code.
:::

## Josephus Problem

We use `gring` to simulate the [Josephus Problem](https://en.wikipedia.org/wiki/Josephus_problem):

:::info
The famous Jewish historian `Josephus` recounted the following story: After the Romans conquered Jotapata, `39` Jews along with `Josephus` and his friend hid in a cave. The `39` Jews decided they would rather die than be captured, so they agreed on a circle of `41` people counting from the `1`st person: every `3`rd person had to die, and counting resumed from the next person until everyone was dead.

However, `Josephus` and his friend did not want to die. Starting from one person, skip `k-2` people (since the first person is already counted) and eliminate the `k`th person, then repeatedly skip `k-1` living people and eliminate the `k`th until only one remains. Given the group size and step count, where should you stand initially to survive?
:::

### Traditional Implementation (`Ring` / `New` Deprecated)

The following example demonstrates a non-concurrency-safe scenario (note that `gring.New` and `gring.Ring` are marked `Deprecated`).

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type Player struct {
    position int  // position
    alive    bool // is alive
}

const (
    playerCount = 41 // number of players
    startPos    = 1  // starting position for counting
)

var (
    deadline = 3
)

func main() {
    // Note: gring.New and gring.Ring are marked Deprecated in source code
    r := gring.New(playerCount)

    // Set initial values for all players
    for i := 1; i <= playerCount; i++ {
        r.Put(&Player{i, true})
    }

    // If the starting position is not 1, move to the starting position
    if startPos > 1 {
        r.Move(startPos - 1)
    }

    counter := 1   // counting starts from 1 because the loop below advances to the second person first
    deadCount := 0 // number of deaths, initial value is 0

    // Loop until all players are eliminated
    for deadCount < playerCount {
        // Move to the next player
        r.Next()

        // If the player is alive, increment count
        if r.Val().(*Player).alive {
            counter++
        }

        // If count reaches deadline, eliminate this player
        if counter == deadline {
            r.Val().(*Player).alive = false
            fmt.Printf("Player %d died!\n", r.Val().(*Player).position)
            deadCount++
            counter = 0
        }
    }
}
```

After execution, the output is (the last two positions are the classic Josephus solutions `16` and `31`):

```text
Player 3 died!
Player 6 died!
Player 9 died!
Player 12 died!
Player 15 died!
Player 18 died!
Player 21 died!
Player 24 died!
Player 27 died!
Player 30 died!
Player 33 died!
Player 36 died!
Player 39 died!
Player 1 died!
Player 5 died!
Player 10 died!
Player 14 died!
Player 19 died!
Player 23 died!
Player 28 died!
Player 32 died!
Player 37 died!
Player 41 died!
Player 7 died!
Player 13 died!
Player 20 died!
Player 26 died!
Player 34 died!
Player 40 died!
Player 8 died!
Player 17 died!
Player 29 died!
Player 38 died!
Player 11 died!
Player 25 died!
Player 2 died!
Player 22 died!
Player 4 died!
Player 35 died!
Player 16 died!
Player 31 died!
```

## Generic Version Implementation

:::tip
Version requirement: `v2.10.0` (Note: the `container/gring` package as a whole is marked `Deprecated`.)
:::

Starting from `v2.10.0`, you can use the generic version `TRing[T]` to implement the same logic with cleaner code and compile-time type safety.

### Josephus Problem Generic Implementation

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type Player struct {
    Position int  // Position
    Alive    bool // Is alive
}

const (
    playerCount = 41 // number of players
    startPos    = 1  // starting position for counting
    deadline    = 3  // counting threshold
)

func main() {
    // Create generic ring, type-safe
    r := gring.NewTRing[*Player](playerCount)

    // Set initial values for all players
    for i := 1; i <= playerCount; i++ {
        r.Put(&Player{
            Position: i,
            Alive:    true,
        })
    }

    // If the starting position is not 1, move to the starting position
    if startPos > 1 {
        r.Move(startPos - 1)
    }

    counter := 1   // counting starts from 1
    deadCount := 0 // number of deaths

    // Loop until all players are eliminated
    for deadCount < playerCount {
        // Move to the next player
        r.Next()

        // No type assertion needed, use directly
        player := r.Val()

        // If the player is alive, increment count
        if player.Alive {
            counter++
        }

        // If count reaches deadline, eliminate this player
        if counter == deadline {
            player.Alive = false
            fmt.Printf("Player %d died!\n", player.Position)
            deadCount++
            counter = 0
        }
    }
}
```

### Circular Buffer Example

Use the generic ring to implement a fixed-size circular buffer:

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type LogEntry struct {
    Timestamp int64
    Message   string
    Level     string
}

func main() {
    // Create a log buffer ring with capacity 5
    logBuffer := gring.NewTRing[*LogEntry](5)

    // Add 10 log entries (exceeds capacity, oldest entries are overwritten)
    for i := 1; i <= 10; i++ {
        logBuffer.Put(&LogEntry{
            Timestamp: int64(i),
            Message:   fmt.Sprintf("Log message %d", i),
            Level:     "INFO",
        })
    }

    fmt.Printf("Buffer capacity: %d\n", logBuffer.Cap())
    fmt.Printf("Buffer length: %d\n", logBuffer.Len())

    // Read all retained logs (only the latest 5)
    logBuffer.Move(-5)
    logBuffer.RLockIteratorNext(func(entry *LogEntry) bool {
        fmt.Printf("Timestamp: %d, Level: %s, Message: %s\n",
            entry.Timestamp, entry.Level, entry.Message)
        return true
    })
}
```

After execution, the output is:

```text
Buffer capacity: 5
Buffer length: 5
Timestamp: 6, Level: INFO, Message: Log message 6
Timestamp: 7, Level: INFO, Message: Log message 7
Timestamp: 8, Level: INFO, Message: Log message 8
Timestamp: 9, Level: INFO, Message: Log message 9
Timestamp: 10, Level: INFO, Message: Log message 10
```

### Sliding Window Statistics Example

Use the generic ring to implement sliding window statistics. Note an important detail: `Put` advances the cursor to the next slot after writing, and `SliceNext()` **stops immediately upon hitting an unassigned (`nil`) slot**. Therefore, while the ring is still filling up, you must move the cursor backward by `window.Len()` to the earliest written slot, read the slice, and then restore the write cursor:

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

func main() {
    // Create a statistics ring with window size 5
    window := gring.NewTRing[int](5)

    // Simulate data stream
    dataStream := []int{10, 20, 30, 40, 50, 60, 70, 80, 90, 100}

    for _, value := range dataStream {
        // Add new data (Put advances the cursor to the next slot)
        window.Put(value)

        // Move back to the first valid element in the window, read slice, then restore cursor
        n := window.Len()
        window.Move(-n)
        values := window.SliceNext()
        window.Move(n)

        // Calculate current window sum
        sum := 0
        for _, v := range values {
            sum += v
        }

        // Calculate average
        count := len(values)
        if count > 0 {
            avg := float64(sum) / float64(count)
            fmt.Printf("Value: %d, Window: %v, Sum: %d, Avg: %.2f\n",
                value, values, sum, avg)
        }
    }
}
```

After execution, the output is:

```text
Value: 10, Window: [10], Sum: 10, Avg: 10.00
Value: 20, Window: [10 20], Sum: 30, Avg: 15.00
Value: 30, Window: [10 20 30], Sum: 60, Avg: 20.00
Value: 40, Window: [10 20 30 40], Sum: 100, Avg: 25.00
Value: 50, Window: [10 20 30 40 50], Sum: 150, Avg: 30.00
Value: 60, Window: [20 30 40 50 60], Sum: 200, Avg: 40.00
Value: 70, Window: [30 40 50 60 70], Sum: 250, Avg: 50.00
Value: 80, Window: [40 50 60 70 80], Sum: 300, Avg: 60.00
Value: 90, Window: [50 60 70 80 90], Sum: 350, Avg: 70.00
Value: 100, Window: [60 70 80 90 100], Sum: 400, Avg: 80.00
```

## Concurrency-Safe Usage

### Concurrent Write Example

```go
package main

import (
    "fmt"
    "sync"
    "time"
    "github.com/gogf/gf/v2/container/gring"
)

type Task struct {
    ID        int
    Name      string
    CreatedAt time.Time
}

func main() {
    // Create a concurrency-safe task ring (capacity 10)
    taskRing := gring.NewTRing[*Task](10, true)

    var wg sync.WaitGroup

    // Concurrently add 20 tasks (fills all 10 slots, leaving no nil slots)
    for i := 0; i < 20; i++ {
        wg.Add(1)
        go func(id int) {
            defer wg.Done()
            taskRing.Put(&Task{
                ID:        id,
                Name:      fmt.Sprintf("Task-%d", id),
                CreatedAt: time.Now(),
            })
        }(i)
    }

    wg.Wait()

    // Read the 10 retained tasks (if fewer than capacity were written, call Move(-taskRing.Len()) first)
    fmt.Printf("Total tasks in ring: %d\n", taskRing.Len())
    taskRing.RLockIteratorNext(func(task *Task) bool {
        fmt.Printf("Task ID: %d, Name: %s\n", task.ID, task.Name)
        return true
    })
}
```

## Type Safety Comparison

### Traditional (Deprecated) vs Generic Approach

```go
package main

import (
    "fmt"
    "github.com/gogf/gf/v2/container/gring"
)

type User struct {
    ID   int
    Name string
}

func main() {
    // Traditional approach (Deprecated) - requires type assertion
    r1 := gring.New(5)
    r1.Set(&User{ID: 1, Name: "Alice"})

    // Requires type assertion, may panic at runtime
    user1 := r1.Val().(*User)
    fmt.Printf("User1: %+v\n", user1)

    // Generic approach - type-safe
    r2 := gring.NewTRing[*User](5)
    r2.Set(&User{ID: 2, Name: "Bob"})

    // No type assertion needed, checked at compile time
    user2 := r2.Val()
    fmt.Printf("User2: %+v\n", user2)
}
```

## Performance and Usage Notes

- Generic `TRing[T]` delivers essentially the same runtime performance as traditional `Ring` while shifting type checks to compile time and eliminating type-assertion overhead.
- Ring structures reuse fixed-size pre-allocated nodes without extra per-write node allocations.
- **Deprecation Notice**: Because the `container/gring` package as a whole is marked **Deprecated** and no longer maintained, new projects should prefer Go's standard library `container/ring` (with explicit locking if needed) or another maintained container. Use `TRing[T]` only to improve type safety while maintaining legacy `gring` code. For complete API details, see [Concurrency-Safe Ring-Methods](https://goframe.org/en/docs/components/container-gring-funcs).
