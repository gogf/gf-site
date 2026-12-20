---
title: "协程管理-grpool"
url: "https://goframe.org/docs/components/os-grpool"
markdown_url: "https://goframe.org/docs/components/os-grpool.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架系统相关模块中的轻量级协程池组件os/grpool，深入剖析池化复用协程在显著降低高并发内存占用与避免协程暴涨冲击全局调度方面的核心价值。文章全面涵盖协程池与工作协程及任务队列概念、异步任务提交与异常自动捕获恢复机制、新版本新增的运行时动态容量调整与定时扩缩容回调、池暂停与恢复及待执行任务队列清理等核心接口与完整可编译示例。"
keywords: ["GoFrame", "GoFrame框架", "grpool", "os/grpool", "goroutine", "协程池", "高并发", "NewWithOption", "PoolOption", "SetCap", "LimitChanger", "ClearJobs", "Pause", "Resume", "IsPaused", "AddWithRecover", "RecoverFunc", "内存优化"]
---

# 协程管理-grpool

## 基本介绍

`Go` 语言中的 `goroutine` 相对于系统线程来说非常轻量级（初始栈大小仅 `2KB`，并且支持动态扩容），而采用 `Java`、`C++` 等语言启用的内核态线程通常占用数 `MB` 内存。同样在 `4GB` 内存环境下，内核态线程的并发上限往往仅在千级，而 `Go` 协程理论上可达百万级，这也是 `Go` 天生擅长高并发的核心原因。

## 痛点描述

### 协程执行的资源消耗大

在高并发场景下，频繁创建和销毁大量 `goroutine` 仍会带来显著的性能损耗与 `GC` 压力。通过充分复用 `goroutine`、减少创建/销毁开销，正是 `grpool` 进行池化封装的核心目的。例如针对 `100W` 个执行任务，直接使用 `go` 关键字会创建并销毁 `100W` 个 `goroutine`，而使用 `grpool` 底层可能仅需较少的 `goroutine` 便可复用执行完所有任务。

经测试，`goroutine` 池对纯计算型业务逻辑的执行耗时/CPU 使用率提升并不明显（池化调度本身构建在 Go 运行时调度器之上），但得益于协程复用，**高并发下的内存占用可得到显著降低**。

### 大量协程影响全局协程调度

部分非核心异步模块（如异步采集、指标计算等）会动态创建协程执行任务。在极端网络延迟或任务堆积情况下，持续新建协程会导致协程数暴涨，影响底层 `Go` 运行时的全局**协程调度**，进而拖慢核心业务响应。

例如异步采集任务每 `5` 秒触发一次，每次创建 `100` 个协程采集不同目标；一旦上游延迟导致上一批任务尚未结束，下一批又继续创建新协程，协程数量会迅速膨胀。通过 `grpool` 限制池中最大工作 `goroutine` 数量，多余任务会在队列中平滑排队等待工作协程复用执行，避免失控的协程膨胀冲击全局调度。

## 概念介绍

### `Pool`

`goroutine` 池，用于管理若干可复用的 `goroutine` 工作协程与待执行任务队列。

### `Job`

添加到池对象任务队列中等待执行的任务，是一个 `Func` 类型的函数；每个 `Job` 只会被一个 `Worker` 获取并执行。`Func` 定义如下：

```go
type Func func(ctx context.Context)
```

### `Worker`

池对象中参与任务执行的 `goroutine`。一个 `Worker` 会持续从任务队列拉取并执行 `Job`，直到队列为空或池达到缩容/暂停/关闭条件后优雅退出。

## 使用介绍

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/grpool"
```

**使用场景**：管理大量异步任务、需要协程复用以降低内存占用、需要限制并发工作协程数量或支持运行时动态扩缩容与暂停/恢复的场景。

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/grpool](https://pkg.go.dev/github.com/gogf/gf/v2/os/grpool)

```go
// 核心回调类型与配置结构体
type Func func(ctx context.Context)
type LimitChangerFunc func(ctx context.Context, value *atomic.Int64) (changed bool)
type RecoverFunc func(ctx context.Context, exception error)

type PoolOption struct {
	Limit        int              // 最大工作 goroutine 数量限制（<= 0 表示不限制）
	LimitChanger LimitChangerFunc // 可选：定时动态调整最大协程上限的回调函数，nil 表示禁用
}

// 包级快捷方法（操作默认无上限协程池）
func Add(ctx context.Context, f Func) error
func AddWithRecover(ctx context.Context, userFunc Func, recoverFunc RecoverFunc) error
func Size() int
func Jobs() int
func Pause() bool
func IsPaused() bool
func Resume() bool

// Pool 构造与实例方法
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

通过 `grpool.New(limit ...int)` 或 `grpool.NewWithOption(option ...PoolOption)` 创建自定义 `goroutine` 池对象，其中 `limit` 用于限定池中最大工作 `goroutine` 数量，默认（或不大于 `0`）为不限制（`Cap()` 返回 `-1`）。任务可以持续添加到任务队列中，工作 `goroutine` 数量受容量限制；可通过 `Size()` 查询当前活跃工作协程数，`Jobs()` 查询当前队列中待处理任务数，`Cap()` 查询当前容量上限。

为便于使用，`grpool` 包内置了默认 `goroutine` 池（不限制协程数量），可直接通过 `grpool.Add`、`grpool.AddWithRecover`、`grpool.Pause`、`grpool.Resume` 等包级方法操作。任务函数必须为 `grpool.Func`（即 `func(ctx context.Context)`）类型。

## 动态容量调整与池状态控制

自 `GoFrame v2.10.3` 起，`grpool` 新增了运行时动态容量调整、池暂停/恢复及待执行任务队列清理能力，内部通过一个轻量级监管定时器（`supervisor`，周期在 `500ms ~ 1500ms` 之间随机抖动）协同管理工作协程伸缩。

### 动态调整容量：`SetCap` 与 `NewWithOption`

1. **`(*Pool).SetCap(cap int) int`**：
   - 运行时动态修改池的最大工作协程数，并返回修改前的容量值（`-1` 表示无限制；传入 `<= 0` 等价于设置为 `-1` 无限制）。
   - **扩容**：当调大上限且队列中存在积压任务时，内部 `supervisor` 会在下一个周期检测到变更并按需补充新的 `Worker`。
   - **缩容**：当调小上限时，正在执行中的 `Worker` 会先安全完成当前任务，随后在检查到 `Size() > limit` 时自然退出，不会强杀正在执行的任务或丢失任务。
2. **`NewWithOption(option ...PoolOption)` 与 `LimitChangerFunc`**：
   - 通过 `PoolOption{Limit, LimitChanger}` 创建支持周期性自动调容的协程池。
   - 监管定时器每次触发时会调用 `LimitChanger(ctx, &limit)`；若需要调整上限，在回调中更新 `*atomic.Int64` 并返回 `true` 即可（若更新后的值 `<= 0` 且不等于 `-1`，会被自动规范化为 `-1` 无限制）。适用于根据配置中心、系统负载或下游限流信号动态调节并发度的场景。

### 池暂停/恢复与清空队列：`Pause`、`IsPaused`、`Resume`、`ClearJobs`

| 方法 | 说明 |
| --- | --- |
| `Pause() bool` / `(*Pool).Pause() bool` | 暂停池的任务调度；若池已关闭返回 `false`，否则返回 `true`。已在执行中的任务会继续完成，但 `Worker` 不会再从队列拉取新任务；暂停期间仍可调用 `Add` 追加任务（将暂存于队列中等待恢复） |
| `IsPaused() bool` / `(*Pool).IsPaused() bool` | 返回池当前是否处于暂停状态 |
| `Resume() bool` / `(*Pool).Resume() bool` | 恢复池的任务调度并重启内部监管定时器（队列中暂存的任务会在下一次 `supervisor` 周期或新任务 `Add` 时恢复拉起执行）；若池已关闭返回 `false`，否则返回 `true` |
| `(*Pool).ClearJobs() int` | 清空队列中所有尚未开始执行的待处理任务，并返回被清理的任务数量（不会中断已启动执行中的任务） |

## 使用示例

### 示例 1：限制 `100` 个 `goroutine` 执行 `1000` 个任务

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

该示例中的任务函数每次休眠 `1` 秒，从而清晰展示 `grpool` 对工作协程数量的限制效果；同时使用 `gtimer.SetInterval` 定时器每秒打印当前池中的工作 `goroutine` 数量与待处理任务数量。

### 示例 2：异步传参（旧版本 Go 循环变量注意事项）

:::note
在 `Go >= 1.22` 版本中，语言层面已修复 `for` 循环变量复用陷阱（每次迭代都会创建独立变量实例）。以下说明针对维护旧版本 Go 代码或理解闭包变量捕获原理。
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
		v := i // 显式拷贝到局部临时变量，确保在所有 Go 版本下闭包捕获值一致
		_ = grpool.Add(ctx, func(ctx context.Context) {
			defer wg.Done()
			fmt.Println(v)
		})
	}
	wg.Wait()
}
```

执行后，输出类似如下（异步并发执行不保证顺序）：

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

由于 `grpool.Add` 的任务签名为 `func(ctx context.Context)`，不建议通过 `ctx` 传递普通业务参数，直接通过局部临时变量捕获即可清晰安全地向异步任务传参。

### 示例 3：自动捕获 `goroutine` 异常：`AddWithRecover`

`AddWithRecover` 将任务推入协程池并绑定异常恢复回调函数 `recoverFunc`（类型为 `func(ctx context.Context, exception error)`）。当 `userFunc` 执行期间发生 `panic` 时，若传入了非空 `recoverFunc` 则会回调处理；若显式传入 `nil`，则静默忽略该 `panic`，不会导致整个进程崩溃。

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
		array = garray.NewArray(true) // 传入 true 创建并发安全数组
	)
	_ = grpool.AddWithRecover(ctx, func(ctx context.Context) {
		array.Append(1)
		array.Append(2)
		panic("task 1 panic")
	}, func(ctx context.Context, err error) {
		fmt.Println("recovered:", err)
		array.Append(3)
	})

	// recoverFunc 非可变参数，忽略异常时需显式传入 nil
	_ = grpool.AddWithRecover(ctx, func(ctx context.Context) {
		panic("task 2 panic ignored")
	}, nil)

	time.Sleep(500 * time.Millisecond)
	fmt.Println("array len:", array.Len())
}
```

执行后，输出类似如下：

```text
recovered: task 1 panic
array len: 3
```

### 示例 4：动态调整容量（`SetCap` 与 `NewWithOption`）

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

	// 1. 通过 NewWithOption + LimitChanger 动态响应容量变更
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

	// 2. 运行时通过 LimitChanger 扩容至 10
	targetLimit.Store(10)
	time.Sleep(1600 * time.Millisecond)
	fmt.Println("after LimitChanger cap:", pool.Cap(), "size:", pool.Size(), "jobs:", pool.Jobs())

	// 3. 也可直接调用 SetCap 手动调整上限并获取旧上限值
	oldCap := pool.SetCap(2)
	fmt.Println("SetCap old:", oldCap, "new:", pool.Cap())
}
```

### 示例 5：暂停、恢复与清空待执行队列（`Pause` / `Resume` / `ClearJobs`）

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

	// 先暂停协程池，此时提交的任务只会进入队列而不会启动执行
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

	// 调用 Resume() 恢复处理并等待队列中 5 个任务全部执行完成
	pool.Resume()
	fmt.Println("paused after resume:", pool.IsPaused())
	wg.Wait()

	// 演示 ClearJobs 清空队列中积压的任务
	pool.Pause()
	for i := 0; i < 10; i++ {
		_ = pool.Add(ctx, func(ctx context.Context) {})
	}
	cleared := pool.ClearJobs()
	fmt.Println("cleared jobs:", cleared, "remaining jobs:", pool.Jobs())
}
```

### 示例 6：`grpool` 与原生 `goroutine` 性能对比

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

**2) 原生 `goroutine`**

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

**3) 运行结果参考**

测试结果为两个程序各运行 `3` 次取平均值：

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

可以看到池化之后，执行相同数量的任务时创建的 `goroutine` 数量显著减少，内存占用降低超过一半，同时耗时维持在可接受范围内。
