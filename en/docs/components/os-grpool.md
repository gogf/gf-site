---
title: "Goroutine"
url: "https://goframe.org/en/docs/components/os-grpool"
markdown_url: "https://goframe.org/en/docs/components/os-grpool.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame's os/grpool lightweight goroutine pool package for reusing goroutines, reducing memory footprint under high concurrency, and protecting global scheduling. Covers Pool, Job, and Worker concepts, Add and AddWithRecover panic recovery, v2.10.3 dynamic capacity scaling (NewWithOption/PoolOption/LimitChangerFunc/SetCap), pool pause/resume and job queue clearing (Pause/IsPaused/Resume/ClearJobs), and compilable examples."
keywords: ["GoFrame", "GoFrame Framework", "grpool", "os/grpool", "goroutine", "goroutine pool", "high concurrency", "NewWithOption", "PoolOption", "SetCap", "LimitChanger", "ClearJobs", "Pause", "Resume", "IsPaused", "AddWithRecover", "RecoverFunc", "memory optimization"]
---

# Goroutine

## Basic Introduction

Compared to OS kernel threads, Go's `goroutine` is extremely lightweight (starting with a `2KB` stack that grows dynamically), whereas kernel threads in languages like `Java` or `C++` typically occupy several `MB` of memory each. On a `4GB` server, kernel thread concurrency is typically bounded to the thousands, whereas Go can theoretically sustain millions of goroutines—the foundation of Go's high-concurrency model.

## Pain Points

### High Overhead of Frequent Goroutine Creation & Destruction

Under heavy concurrency, repeatedly creating and destroying huge numbers of goroutines still imposes notable runtime and `GC` overhead. `grpool` pools and reuses goroutines to reduce allocation and teardown pressure. For example, executing `1 million` tasks with raw `go` spawns and destroys `1 million` goroutines, whereas `grpool` can reuse a much smaller worker pool to finish all tasks.

Benchmarks show that goroutine pooling rarely makes raw execution latency faster than native goroutines (since pool scheduling runs atop the Go runtime scheduler), but through worker reuse it **significantly reduces peak memory consumption** under massive task bursts.

### Goroutine Explosions Affecting Global Scheduling

Non-core asynchronous modules (such as periodic data collectors or metric calculators) often launch goroutines dynamically. If network latency slows down earlier jobs while new batches keep arriving, an unbounded flood of goroutines can degrade the Go runtime's global **goroutine scheduling** and delay core request latency.

For instance, an asynchronous collector running every `5` seconds and spawning `100` goroutines each cycle can quickly snowball when downstream endpoints stall. Using `grpool` with a bounded worker limit keeps concurrency controlled—excess tasks wait cleanly in the pool's queue rather than overwhelming global scheduling.

## Core Concepts

### `Pool`

A goroutine pool that manages reusable worker goroutines alongside a pending job queue.

### `Job`

A unit of work pushed to the pool's queue waiting for execution, represented as type `Func`. Each `Job` is picked up and executed by exactly one `Worker`:

```go
type Func func(ctx context.Context)
```

### `Worker`

A goroutine in the pool that pulls and executes `Job`s continuously until the queue is empty or the pool scales down, pauses, or closes.

## Usage Introduction

**Usage:**

```go
import "github.com/gogf/gf/v2/os/grpool"
```

**Scenarios:** Managing large volumes of asynchronous jobs, reusing goroutines to cut memory usage, bounding concurrent workers, and supporting runtime capacity scaling or pause/resume control.

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/grpool](https://pkg.go.dev/github.com/gogf/gf/v2/os/grpool)

```go
// Core callback types and option struct
type Func func(ctx context.Context)
type LimitChangerFunc func(ctx context.Context, value *atomic.Int64) (changed bool)
type RecoverFunc func(ctx context.Context, exception error)

type PoolOption struct {
	Limit        int              // Max worker goroutine limit (<= 0 means unlimited)
	LimitChanger LimitChangerFunc // Optional callback to dynamically adjust the limit; nil to disable
}

// Package-level shortcuts (operating on the default unlimited pool)
func Add(ctx context.Context, f Func) error
func AddWithRecover(ctx context.Context, userFunc Func, recoverFunc RecoverFunc) error
func Size() int
func Jobs() int
func Pause() bool
func IsPaused() bool
func Resume() bool

// Pool constructors & methods
func New(limit ...int) *Pool
func NewWithOption(option ...PoolOption) *Pool
func (p *Pool) Add(ctx context.Context, f Func) error
func (p *Pool) AddWithRecover(ctx context.Context, userFunc Func, recoverFunc RecoverFunc) error
func (p *Pool) Cap() int
func (p *Pool) SetCap(cap int) int
func (p *Pool) Size() int
func (p *Pool) Jobs() int
func (p *Pool) ClearJobs() (count int)
func (p *Pool) Pause() bool
func (p *Pool) IsPaused() bool
func (p *Pool) Resume() bool
func (p *Pool) IsClosed() bool
func (p *Pool) Close()
```

Create a custom goroutine pool using `grpool.New(limit ...int)` or `grpool.NewWithOption(option ...PoolOption)`. The optional `limit` bounds the maximum number of active worker goroutines (omitted or `<= 0` means unlimited, in which case `Cap()` returns `-1`). Jobs can be enqueued without limit while worker concurrency stays bounded. Call `Size()` for active workers, `Jobs()` for pending queued jobs, and `Cap()` for the current worker limit.

For convenience, `grpool` also provides a default unlimited pool accessible via package-level helpers (`grpool.Add`, `grpool.AddWithRecover`, `grpool.Pause`, `grpool.Resume`, etc.). Every task must be of type `grpool.Func` (i.e., `func(ctx context.Context)`).

## Dynamic Capacity & Pool State Control

Since `GoFrame v2.10.3`, `grpool` supports runtime capacity resizing, pool pause/resume, and clearing pending queued jobs. Internally, a lightweight supervisor timer (jittered between `500ms` and `1500ms`) coordinates worker scaling.

### Dynamic Capacity Adjustment: `SetCap` & `NewWithOption`

1. **`(*Pool).SetCap(cap int) int`**:
   - Changes the pool's maximum worker limit at runtime and returns the previous capacity (`-1` means unlimited; passing `<= 0` sets unlimited `-1`).
   - **Scaling up**: When capacity increases and jobs are waiting in the queue, the internal `supervisor` detects the change on its next tick and spawns additional workers up to the new limit.
   - **Scaling down**: When capacity decreases, running workers finish their current job and exit gracefully whenever `Size() > limit`—no running jobs are aborted or lost.
2. **`NewWithOption(option ...PoolOption)` & `LimitChangerFunc`**:
   - Creates a pool whose capacity can be adjusted automatically via `PoolOption{Limit, LimitChanger}`.
   - On each supervisor tick, `LimitChanger(ctx, &limit)` is invoked; update `*atomic.Int64` and return `true` whenever the limit changes (values `<= 0` other than `-1` are normalized to `-1`). Ideal for reacting dynamically to config updates, CPU/memory pressure, or downstream backpressure.

### Pause, Resume & Queue Clearing: `Pause`, `IsPaused`, `Resume`, `ClearJobs`

| Method | Description |
| --- | --- |
| `Pause() bool` / `(*Pool).Pause() bool` | Pauses job dispatching; returns `false` if the pool is closed, `true` otherwise. In-flight jobs finish normally while queued jobs wait until `Resume()` is called. New jobs may still be added via `Add` while paused |
| `IsPaused() bool` / `(*Pool).IsPaused() bool` | Reports whether the pool is currently paused |
| `Resume() bool` / `(*Pool).Resume() bool` | Resumes job dispatching and restarts the supervisor timer (queued jobs resume on the next `supervisor` tick or upon a new `Add` call); returns `false` if the pool is closed, `true` otherwise |
| `(*Pool).ClearJobs() int` | Clears all pending jobs waiting in the queue and returns how many were removed (does not interrupt jobs already executing) |

## Usage Examples

### Example 1: Limiting `100` Goroutines to Execute `1000` Tasks

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/grpool"
	"github.com/gogf/gf/v2/os/gtimer"
)

var (
	ctx = gctx.New()
)

func job(ctx context.Context) {
	time.Sleep(time.Second)
}

func main() {
	pool := grpool.New(100)
	for i := 0; i < 1000; i++ {
		_ = pool.Add(ctx, job)
	}
	fmt.Println("worker:", pool.Size())
	fmt.Println(" jobs:", pool.Jobs())
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		fmt.Println("worker:", pool.Size())
		fmt.Println(" jobs:", pool.Jobs())
		fmt.Println()
	})

	select {}
}
```

Each task sleeps for `1` second to clearly illustrate worker concurrency limiting, while `gtimer.SetInterval` prints the active worker count and pending queued job count every second.

### Example 2: Passing Loop Parameters Asynchronously

:::note
Starting with `Go 1.22`, the classic `for`-loop variable capture trap was fixed at the language level (each iteration creates a fresh variable). The pattern below remains useful when targeting older Go versions or illustrating closure capture semantics.
:::

```go
package main

import (
	"context"
	"fmt"
	"sync"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/grpool"
)

var (
	ctx = gctx.New()
)

func main() {
	wg := sync.WaitGroup{}
	for i := 0; i < 10; i++ {
		wg.Add(1)
		v := i // Explicit per-iteration copy for compatibility across all Go versions
		_ = grpool.Add(ctx, func(ctx context.Context) {
			defer wg.Done()
			fmt.Println(v)
		})
	}
	wg.Wait()
}
```

Sample output (asynchronous execution order is non-deterministic):

```text
9
0
1
2
3
4
5
6
7
8
```

Because `grpool.Add` accepts `func(ctx context.Context)`, avoid stuffing ordinary business arguments into `ctx`; capture local variables cleanly in the closure instead.

### Example 3: Catching Goroutine Panics with `AddWithRecover`

`AddWithRecover` enqueues a job paired with a recovery callback `recoverFunc` (`func(ctx context.Context, exception error)`). If `userFunc` panics, a non-`nil` `recoverFunc` is invoked with the recovered error; passing `nil` explicitly suppresses the panic so the process stays alive.

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/garray"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/grpool"
)

func main() {
	var (
		ctx   = gctx.New()
		array = garray.NewArray(true) // Pass true for a concurrency-safe array
	)
	_ = grpool.AddWithRecover(ctx, func(ctx context.Context) {
		array.Append(1)
		array.Append(2)
		panic("task 1 panic")
	}, func(ctx context.Context, err error) {
		fmt.Println("recovered:", err)
		array.Append(3)
	})

	// recoverFunc is not variadic; pass nil explicitly to ignore panics
	_ = grpool.AddWithRecover(ctx, func(ctx context.Context) {
		panic("task 2 panic ignored")
	}, nil)

	time.Sleep(500 * time.Millisecond)
	fmt.Println("array len:", array.Len())
}
```

Sample output:

```text
recovered: task 1 panic
array len: 3
```

### Example 4: Dynamic Capacity Adjustment (`SetCap` & `NewWithOption`)

```go
package main

import (
	"context"
	"fmt"
	"sync/atomic"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/grpool"
)

func main() {
	var (
		ctx         = gctx.New()
		targetLimit atomic.Int64
	)
	targetLimit.Store(5)

	// 1. Dynamically adjust pool capacity via NewWithOption + LimitChanger
	pool := grpool.NewWithOption(grpool.PoolOption{
		Limit: 5,
		LimitChanger: func(ctx context.Context, value *atomic.Int64) (changed bool) {
			v := targetLimit.Load()
			return value.Swap(v) != v
		},
	})
	defer pool.Close()

	for i := 0; i < 30; i++ {
		_ = pool.Add(ctx, func(ctx context.Context) {
			time.Sleep(time.Second)
		})
	}
	fmt.Println("initial cap:", pool.Cap(), "size:", pool.Size(), "jobs:", pool.Jobs())

	// 2. Scale up to 10 workers via LimitChanger
	targetLimit.Store(10)
	time.Sleep(1600 * time.Millisecond)
	fmt.Println("after LimitChanger cap:", pool.Cap(), "size:", pool.Size(), "jobs:", pool.Jobs())

	// 3. Or update capacity directly with SetCap and inspect the previous cap
	oldCap := pool.SetCap(2)
	fmt.Println("SetCap old:", oldCap, "new:", pool.Cap())
}
```

### Example 5: Pause, Resume & Clearing Queued Jobs (`Pause` / `Resume` / `ClearJobs`)

```go
package main

import (
	"context"
	"fmt"
	"sync"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/grpool"
)

func main() {
	var (
		ctx  = gctx.New()
		pool = grpool.New(2)
		wg   sync.WaitGroup
	)
	defer pool.Close()

	// Pause first: newly added jobs stay queued until Resume() is called
	pool.Pause()
	fmt.Println("paused:", pool.IsPaused())

	for i := 0; i < 5; i++ {
		n := i
		wg.Add(1)
		_ = pool.Add(ctx, func(ctx context.Context) {
			defer wg.Done()
			fmt.Println("running job:", n)
		})
	}
	fmt.Println("queued jobs while paused:", pool.Jobs())

	// Resume processing and wait for all 5 queued jobs to complete
	pool.Resume()
	fmt.Println("paused after resume:", pool.IsPaused())
	wg.Wait()

	// Demonstrate ClearJobs to drain waiting tasks from the queue
	pool.Pause()
	for i := 0; i < 10; i++ {
		_ = pool.Add(ctx, func(ctx context.Context) {})
	}
	cleared := pool.ClearJobs()
	fmt.Println("cleared jobs:", cleared, "remaining jobs:", pool.Jobs())
}
```

### Example 6: Performance Comparison (`grpool` vs Native `goroutine`)

**1) `grpool`**

```go
package main

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/grpool"
	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	var (
		ctx   = gctx.New()
		start = gtime.TimestampMilli()
		wg    sync.WaitGroup
	)
	for i := 0; i < 10000000; i++ {
		wg.Add(1)
		_ = grpool.Add(ctx, func(ctx context.Context) {
			defer wg.Done()
			time.Sleep(time.Millisecond)
		})
	}
	wg.Wait()
	fmt.Println("pool size:", grpool.Size())
	fmt.Println("time spent:", gtime.TimestampMilli()-start)
}
```

**2) Native `goroutine`**

```go
package main

import (
	"fmt"
	"sync"
	"time"

	"github.com/gogf/gf/v2/os/gtime"
)

func main() {
	var (
		start = gtime.TimestampMilli()
		wg    sync.WaitGroup
	)
	for i := 0; i < 10000000; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			time.Sleep(time.Millisecond)
		}()
	}
	wg.Wait()
	fmt.Println("time spent:", gtime.TimestampMilli()-start)
}
```

**3) Reference Results**

Averages across `3` runs for each program:

```text
grpool:
    goroutine count: 847313
    memory   spent:  ~2.1 GB
    time     spent:  37792 ms

goroutine:
    goroutine count: 1000W
    memory   spent:  ~4.8 GB
    time     spent:  27085 ms
```

Pooling dramatically reduces the total number of created goroutines and cuts memory usage by more than half for the same workload, with modest execution time overhead.
