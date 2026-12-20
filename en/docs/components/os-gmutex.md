---
title: "Mutex"
url: "https://goframe.org/en/docs/components/os-gmutex"
markdown_url: "https://goframe.org/en/docs/components/os-gmutex.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame's os/gmutex package refactored since v2.5.2 to embed standard library sync.Mutex (gmutex.Mutex for exclusive locking) and sync.RWMutex (gmutex.RWMutex for concurrent reads and exclusive writes). Covers *Func scoped closure lock methods, deprecation of gmutex.New(), standard-library parity performance notes, and compilable examples."
keywords: ["GoFrame", "GoFrame Framework", "gmutex", "os/gmutex", "mutex", "RWMutex", "gmutex.Mutex", "gmutex.RWMutex", "sync.Mutex", "sync.RWMutex", "LockFunc", "RLockFunc", "TryLockFunc", "TryRLockFunc", "concurrency safety", "Deprecated"]
---

# Mutex

## Basic Introduction

Since `GoFrame v2.5.2`, the `gmutex` package (`github.com/gogf/gf/v2/os/gmutex`) has been refactored to directly embed Go's standard library `sync.Mutex` and `sync.RWMutex`, inheriting their full semantics and performance while adding convenient scoped closure lock helpers (`*Func` methods):

- **`gmutex.Mutex`**: Embeds `sync.Mutex` for **exclusive locking** (no read/write separation; no `RLock`/`RUnlock`). Inherits `Lock`, `Unlock`, `TryLock`, and adds `LockFunc` and `TryLockFunc`.
- **`gmutex.RWMutex`**: Embeds `sync.RWMutex` for **read-write locking** (concurrent reads, exclusive writes). Inherits `Lock`, `Unlock`, `TryLock`, `RLock`, `RUnlock`, `TryRLock`, `RLocker`, and adds `LockFunc`, `RLockFunc`, `TryLockFunc`, and `TryRLockFunc`.

> The implementation is lightweight and straightforward—see the source code directly at [os/gmutex](https://github.com/gogf/gf/tree/master/os/gmutex).

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gmutex"
```

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gmutex](https://pkg.go.dev/github.com/gogf/gf/v2/os/gmutex)

## Types & Methods

```go
// Deprecated: use Mutex or RWMutex instead.
func New() *RWMutex

type Mutex struct {
	sync.Mutex
}
func (m *Mutex) LockFunc(f func())
func (m *Mutex) TryLockFunc(f func()) (result bool)

type RWMutex struct {
	sync.RWMutex
}
func (m *RWMutex) LockFunc(f func())
func (m *RWMutex) RLockFunc(f func())
func (m *RWMutex) TryLockFunc(f func()) (result bool)
func (m *RWMutex) TryRLockFunc(f func()) (result bool)
```

:::warning Deprecation Notice
`gmutex.New()` (which returns `*RWMutex`) is marked **`Deprecated`**. Just like `sync.Mutex` and `sync.RWMutex`, the zero values of `gmutex.Mutex` and `gmutex.RWMutex` are ready to use directly. Instantiate `var mu gmutex.Mutex` / `gmutex.Mutex{}` for exclusive locks or `var mu gmutex.RWMutex` / `gmutex.RWMutex{}` for read-write locks.
:::

Key features:

1. **Non-blocking Lock Attempts (`Try*`)**: Inherits standard `TryLock` / `TryRLock` and adds `TryLockFunc` / `TryRLockFunc`. If acquired, it executes the callback (for `*Func`) and returns `true`; otherwise it returns `false` immediately without blocking.
2. **Scoped Closure Locks (`*Func`)**: Confines locking and unlocking to a closure body using `defer` internally, ensuring locks are safely released even if a `panic` occurs inside the callback.

## Performance Notes

Because `gmutex.Mutex` and `gmutex.RWMutex` have directly embedded Go's standard library `sync.Mutex` and `sync.RWMutex` since `v2.5.2` (replacing the older channel-based implementation), their lock/unlock performance matches the Go standard library without extra scheduling overhead.

Benchmark source: [gmutex_z_bench_test.go](https://github.com/gogf/gf/blob/master/os/gmutex/gmutex_z_bench_test.go)

```bash
go test -bench=. -run=^$ ./os/gmutex
```

## Usage Examples

### Example 1: Read-Write Lock with `gmutex.RWMutex`

```go
package main

import (
	"sync"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gmutex"
)

func main() {
	var (
		ctx = gctx.New()
		mu  gmutex.RWMutex
		wg  sync.WaitGroup
	)
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func(n int) {
			defer wg.Done()
			mu.Lock()
			defer mu.Unlock()
			glog.Print(ctx, "Lock:", n)
			time.Sleep(time.Second)
		}(i)
	}
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func(n int) {
			defer wg.Done()
			mu.RLock()
			defer mu.RUnlock()
			glog.Print(ctx, "RLock:", n)
			time.Sleep(time.Second)
		}(i)
	}
	wg.Wait()
}
```

Sample output:

```text
2026-12-18 15:30:01.102 Lock: 0
2026-12-18 15:30:02.104 Lock: 1
2026-12-18 15:30:03.106 RLock: 0
2026-12-18 15:30:03.106 RLock: 2
2026-12-18 15:30:03.106 RLock: 4
2026-12-18 15:30:03.106 RLock: 1
2026-12-18 15:30:03.106 RLock: 3
2026-12-18 15:30:04.108 Lock: 2
2026-12-18 15:30:05.110 Lock: 3
2026-12-18 15:30:06.112 Lock: 4
```

Timestamps printed by `glog` clearly show that when read locks acquire access, multiple readers run concurrently because `gmutex.RWMutex` permits concurrent reads while serializing exclusive writes to one per second.

### Example 2: `gmutex.Mutex` with `*Func` Scoped Lock

```go
package main

import (
	"sync"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gmutex"
)

func main() {
	var (
		ctx = gctx.New()
		mu  gmutex.Mutex
		wg  sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		mu.LockFunc(func() {
			glog.Print(ctx, "lock func1")
			time.Sleep(time.Second)
		})
	}()
	time.Sleep(10 * time.Millisecond)
	go func() {
		defer wg.Done()
		mu.LockFunc(func() {
			glog.Print(ctx, "lock func2")
		})
	}()
	wg.Wait()
}
```

Sample output:

```text
2026-12-18 15:31:10.381 lock func1
2026-12-18 15:31:11.383 lock func2
```

### Example 3: Non-Blocking `TryLockFunc`

```go
package main

import (
	"fmt"
	"sync"
	"time"

	"github.com/gogf/gf/v2/os/gmutex"
)

func main() {
	var (
		mu gmutex.Mutex
		wg sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		mu.LockFunc(func() {
			fmt.Println("goroutine 1 acquired lock")
			time.Sleep(200 * time.Millisecond)
		})
	}()
	time.Sleep(20 * time.Millisecond)
	go func() {
		defer wg.Done()
		ok := mu.TryLockFunc(func() {
			fmt.Println("goroutine 2 acquired lock")
		})
		fmt.Println("goroutine 2 TryLockFunc:", ok)
	}()
	wg.Wait()
}
```

Output:

```text
goroutine 1 acquired lock
goroutine 2 TryLockFunc: false
```
