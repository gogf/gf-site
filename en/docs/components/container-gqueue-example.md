---
title: "Queue - Usage"
url: "https://goframe.org/en/docs/components/container-gqueue-example"
markdown_url: "https://goframe.org/en/docs/components/container-gqueue-example.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 队列类型-gqueue"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed basic usage guide for the gqueue component in GoFrame, covering the v2.10 generic queue TQueue[T] (enqueuing, dequeuing, producer-consumer pattern, and closure detection), legacy Queue examples (Queue.Pop, Queue.C, queue length, and queue closing), deprecation notice for Size, and comparison with glist."
keywords: ["GoFrame", "GoFrame framework", "queue", "gqueue", "gtimer", "Pop", "Push", "Len", "Size", "Close", "queue length", "queue close", "glist", "generic queue", "TQueue", "NewTQueue", "producer consumer"]
---

# Queue - Usage

## Generic Queue (Recommended)

Since `v2.10`, `gqueue` provides the generic queue `TQueue[T]`, delivering compile-time type-safe First-In-First-Out (`FIFO`) concurrent-safe queue operations.

### Basic Usage

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gqueue"
)

func main() {
	// Create a dynamic unlimited-size generic queue of type string.
	// To create a fixed-size static queue, pass a positive limit, e.g., gqueue.NewTQueue[string](100).
	q := gqueue.NewTQueue[string]()

	// Enqueue elements
	q.Push("apple")
	q.Push("banana")
	q.Push("orange")

	// Dequeue elements (FIFO)
	fmt.Println("Pop:", q.Pop()) // Output: Pop: apple
	fmt.Println("Pop:", q.Pop()) // Output: Pop: banana

	// Get current queue length
	fmt.Println("Length:", q.Len()) // May Output: Length: 1

	// Dequeue the last element and close the queue
	fmt.Println("Pop:", q.Pop()) // Output: Pop: orange
	q.Close()
}
```

### Producer-Consumer Pattern

Generic queues are well suited for concurrent producer-consumer communication workflows.

For value-type generic queues (such as `TQueue[string]` or `TQueue[int]`), calling `q.Pop()` after the queue is closed immediately returns the zero value of `T` (such as `""` or `0`), which cannot be distinguished from a legitimately pushed zero value and cannot be compared with `nil`. Therefore, you should read from the exported channel `q.C` using the comma-ok idiom `v, ok := <-q.C` (or `for v := range q.C`) to reliably detect queue closure.

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/gqueue"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	ctx := context.Background()
	q := gqueue.NewTQueue[string]()

	// Data producer: writes data to the queue every 1 second
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		v := gtime.Now().String()
		q.Push(v)
		fmt.Println("Push:", v)
	})

	// Close the queue after 2.5 seconds (avoiding the 3s write boundary)
	gtimer.SetTimeout(ctx, 2500*time.Millisecond, func(ctx context.Context) {
		q.Close()
	})

	// Consumer: reads continuously from q.C and exits cleanly when the queue closes
	for {
		if v, ok := <-q.C; ok {
			fmt.Println(" Pop:", v)
		} else {
			break
		}
	}
}
```

After execution, the output may look like:

```text
Push: 2026-01-01 12:00:01
 Pop: 2026-01-01 12:00:01
Push: 2026-01-01 12:00:02
 Pop: 2026-01-01 12:00:02
```

:::note
- If the queue holds pointer types (e.g., `TQueue[*string]`, `TQueue[*MyStruct]`) or uses the legacy `Queue` (which embeds `*TQueue[any]`), `q.Pop()` returns `nil` after closure, so checking `v != nil` also works. However, using `v, ok := <-q.C` or `for v := range q.C` is safe and consistent across all element types.
- Calling `Push()` after `Close()` will trigger a `panic`. In production code, always stop all producers before closing the queue.
:::

### Generic Queue Features

1. **Type Safety**: Catches type mismatches at compile time, avoiding runtime type assertion failures.
2. **FIFO Ordering**: Strictly processes items in First-In-First-Out order.
3. **Concurrency Safety**: Built-in concurrency protection suitable for multi-goroutine communication.
4. **Dual Modes**: Supports dynamic unlimited size by default (backed by `glist.TList[T]` and an async sync goroutine), as well as fixed capacity via `NewTQueue[T](limit)` for channel-level performance.

:::tip
It is recommended to use the generic queue `TQueue[T]` in new projects for better compile-time type safety and developer experience.
:::

## Legacy Queue Type

Below are usage examples for the legacy `Queue` type (which wraps `*TQueue[any]` under the hood). It remains fully supported for backward compatibility.

### Using `Queue.Pop`

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/gqueue"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	ctx := context.Background()
	q := gqueue.New()

	// Data producer: writes data to the queue every 1 second
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		v := gtime.Now().String()
		q.Push(v)
		fmt.Println("Push:", v)
	})

	// Close the queue after 2.5 seconds
	gtimer.SetTimeout(ctx, 2500*time.Millisecond, func(ctx context.Context) {
		q.Close()
	})

	// Consumer: continuously reads queue data and prints it to stdout
	for {
		if v := q.Pop(); v != nil {
			fmt.Println(" Pop:", v)
		} else {
			break
		}
	}

	// The queue closes at 2.5 seconds and the program exits immediately, printing 2 items.
	// May Output:
	// Push: 2026-01-01 12:00:01
	//  Pop: 2026-01-01 12:00:01
	// Push: 2026-01-01 12:00:02
	//  Pop: 2026-01-01 12:00:02
}
```

### Using `Queue.C`

With the exported `C` channel field, you can easily combine `gqueue` with Go's `select` statement for timeout handling or multiplexed reading:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/gqueue"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	queue := gqueue.New()
	gtimer.AddTimes(gctx.GetInitCtx(), time.Second, 3, func(ctx context.Context) {
		queue.Push(gtime.Now().String())
	})
	for {
		select {
		case queueItem := <-queue.C:
			fmt.Println(queueItem)

		case <-time.After(3 * time.Second):
			fmt.Println("timeout, exit loop")
			return
		}
	}
}
```

### Enqueue/Dequeue Elements

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gqueue"
)

func main() {
	q := gqueue.New()

	for i := 0; i < 10; i++ {
		q.Push(i)
	}

	fmt.Println(q.Pop())
	fmt.Println(q.Pop())
	fmt.Println(q.Pop())

	// Output:
	// 0
	// 1
	// 2
}
```

### Queue Length

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gqueue"
)

func main() {
	q := gqueue.New()

	q.Push(1)
	q.Push(2)

	fmt.Println(q.Len())

	// May Output:
	// 2
}
```

:::warning
- `Queue.Size()` and `TQueue.Size()` are legacy aliases for `Len()` and are marked **`Deprecated: use Len instead.`** in the source code. Always use `Len()` instead.
- In dynamic unlimited mode, `Len()` may be slightly inaccurate during concurrent operations because a background goroutine continuously synchronizes items from the internal list to channel `C`. In static fixed-size mode (`limit > 0`), `Len()` returns the exact buffered length `int64(len(q.C))`.
:::

### Queue Close

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gqueue"
)

func main() {
	q := gqueue.New()

	for i := 0; i < 10; i++ {
		q.Push(i)
	}

	fmt.Println(q.Pop())
	q.Close()
	fmt.Println(q.Pop())
	fmt.Println(q.Len())

	// May Output:
	// 0
	// <nil>
	// 0
}
```

:::note
`Close()` is idempotent — calling it multiple times will not panic, and it immediately unblocks all goroutines waiting in `Pop()`. Do not call `Push()` after closing the queue, as that will panic.
:::

## `gqueue` and `glist`

In dynamic unlimited mode, `gqueue` is backed by a `glist` doubly linked list so writes do not block on capacity, while reading from an empty queue blocks (when using a fixed limit `limit > 0`, writing to a full queue also blocks).

`glist` is a concurrent-safe doubly linked list that optionally lets you disable concurrency protection for higher single-goroutine performance, and neither storing nor reading data blocks.
