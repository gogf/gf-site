---
title: "队列类型-基本使用"
url: "https://goframe.org/docs/components/container-gqueue-example"
markdown_url: "https://goframe.org/docs/components/container-gqueue-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 队列类型-gqueue"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中gqueue队列组件的基本使用，包含v2.10新增泛型队列TQueue[T]的基本入队出队、生产者-消费者模式及关闭检测，以及传统Queue类型的Queue.Pop、Queue.C、队列长度获取与队列关闭示例，并说明废弃方法Size与底层glist链表的关系。"
keywords: ["GoFrame", "GoFrame框架", "队列", "gqueue", "gtimer", "Pop", "Push", "Len", "Size", "Close", "队列长度", "队列关闭", "glist", "泛型队列", "TQueue", "NewTQueue", "生产者消费者"]
---

# 队列类型-基本使用

## 泛型队列（推荐使用）

从 `v2.10` 版本开始，`gqueue` 提供了泛型队列 `TQueue[T]`，提供编译期类型安全的先进先出（`FIFO`）并发安全队列操作。

### 基本使用

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/container/gqueue"
)

func main() {
	// 创建一个 string 类型的动态无限容量泛型队列
	// 如需创建固定容量的静态队列，可传入正整数参数，例如 gqueue.NewTQueue[string](100)
	q := gqueue.NewTQueue[string]()

	// 入队
	q.Push("apple")
	q.Push("banana")
	q.Push("orange")

	// 出队（FIFO 先进先出）
	fmt.Println("Pop:", q.Pop()) // 输出: Pop: apple
	fmt.Println("Pop:", q.Pop()) // 输出: Pop: banana

	// 获取当前队列长度
	fmt.Println("Length:", q.Len()) // 可能输出: Length: 1

	// 出队最后一个元素并关闭队列
	fmt.Println("Pop:", q.Pop()) // 输出: Pop: orange
	q.Close()
}
```

### 生产者-消费者模式

泛型队列非常适合用于生产者-消费者模式的并发通信场景。

对于值类型的泛型队列（如 `TQueue[string]`、`TQueue[int]`），队列关闭后 `q.Pop()` 会立即返回类型 `T` 的零值（例如 `""` 或 `0`），无法与正常写入的零值区分，且值类型不可与 `nil` 比较。因此推荐通过导出通道 `q.C` 的逗号-ok 语法 `v, ok := <-q.C`（或 `for v := range q.C`）来准确判断队列是否已关闭。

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

	// 数据生产者，每隔 1 秒往队列写数据
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		v := gtime.Now().String()
		q.Push(v)
		fmt.Println("Push:", v)
	})

	// 2.5 秒后关闭队列（避开第 3 秒写入边界）
	gtimer.SetTimeout(ctx, 2500*time.Millisecond, func(ctx context.Context) {
		q.Close()
	})

	// 消费者，通过导出通道 q.C 持续读取数据并在队列关闭时安全退出
	for {
		if v, ok := <-q.C; ok {
			fmt.Println(" Pop:", v)
		} else {
			break
		}
	}
}
```

执行后，可能输出：

```text
Push: 2026-01-01 12:00:01
 Pop: 2026-01-01 12:00:01
Push: 2026-01-01 12:00:02
 Pop: 2026-01-01 12:00:02
```

:::note
- 如果队列元素是指针类型（如 `TQueue[*string]`、`TQueue[*MyStruct]`）或传统 `Queue`（内部为 `*TQueue[any]`），队列关闭后 `q.Pop()` 返回 `nil`，也可通过 `v != nil` 判断退出；但统一使用 `v, ok := <-q.C` 或 `for v := range q.C` 对所有类型均安全可靠。
- 队列关闭后不可再调用 `Push()`，否则会触发 `panic`；在真实生产代码中，应在关闭队列前先停止所有生产者。
:::

### 泛型队列特点

1. **类型安全**：在编译期即可发现类型错误，避免运行时类型断言失败。
2. **先进先出**：严格按照 `FIFO` 顺序处理数据。
3. **并发安全**：内置并发安全机制，适合多 `goroutine` 通信场景。
4. **双模式支持**：默认支持动态无限容量（基于 `glist.TList[T]` + 异步同步协程），也可通过 `NewTQueue[T](limit)` 设置固定容量以获得媲美标准库 `channel` 的性能。

:::tip
推荐在新项目中使用泛型队列 `TQueue[T]`，它提供了更好的类型安全性和开发体验。
:::

## 传统队列类型

下面介绍传统的 `Queue` 类型（底层封装 `*TQueue[any]`），它在旧版本中被广泛使用，目前仍完全兼容支持。

### 使用 `Queue.Pop`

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

	// 数据生产者，每隔 1 秒往队列写数据
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		v := gtime.Now().String()
		q.Push(v)
		fmt.Println("Push:", v)
	})

	// 2.5 秒后关闭队列
	gtimer.SetTimeout(ctx, 2500*time.Millisecond, func(ctx context.Context) {
		q.Close()
	})

	// 消费者，不停读取队列数据并输出到终端
	for {
		if v := q.Pop(); v != nil {
			fmt.Println(" Pop:", v)
		} else {
			break
		}
	}

	// 第 2.5 秒时关闭队列，程序立即退出，因此结果中会打印 2 秒的数据。执行后，可能输出：
	// Output:
	// Push: 2026-01-01 12:00:01
	//  Pop: 2026-01-01 12:00:01
	// Push: 2026-01-01 12:00:02
	//  Pop: 2026-01-01 12:00:02
}
```

### 使用 `Queue.C`

借助队列导出的 `C` 通道属性，可方便地与 Go 原生 `select` 语法结合实现超时控制或多路复用读取：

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

### 元素入队/出队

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

### 队列长度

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
- `Queue.Size()` 与 `TQueue.Size()` 仅为 `Len()` 的历史别名，在源码中已标记为 **已废弃（`Deprecated: use Len instead.`）**，请统一使用 `Len()` 获取队列长度。
- 在动态无限容量模式下，由于后台协程会持续将数据从内部链表异步同步至通道 `C`，`Len()` 的返回值在并发读写瞬间可能存在轻微偏差；在静态定长模式（`limit > 0`）下，`Len()` 返回值精确等于底层通道的当前缓冲长度 `int64(len(q.C))`。
:::

### 队列关闭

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
`Close()` 是幂等的，重复调用不会产生 `panic`，且会立即唤醒所有正在通过 `Pop()` 阻塞等待数据的协程。注意关闭队列后切勿继续调用 `Push()`，否则会触发 `panic`。
:::

## `gqueue` 与 `glist`

`gqueue` 在动态无限容量模式下底层基于 `glist` 链表实现，写入数据不会因容量受限而阻塞，而在队列为空时读取数据会产生阻塞（当使用固定容量 `limit > 0` 时，队列满写入数据同样会产生阻塞）。

`glist` 是一个并发安全的双向链表，允许通过参数关闭并发安全特性以获得更高的单协程读写性能，且在存储和读取数据时均不会发生阻塞。
