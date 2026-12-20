---
title: "互斥锁-gmutex"
url: "https://goframe.org/docs/components/os-gmutex"
markdown_url: "https://goframe.org/docs/components/os-gmutex.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架系统相关模块中的互斥锁组件os/gmutex，重点说明自v2.5.2版本重构后分别直接内嵌标准库排他互斥锁与读写互斥锁的两种锁类型职责区分。文章全面涵盖排他锁与读写锁的继承能力、非阻塞尝试加锁方法与作用域闭包锁方法的异常安全特性、已废弃构造函数的迁移替代指引、标准库同等性能说明以及多个可直接编译运行的完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "gmutex", "os/gmutex", "互斥锁", "读写锁", "gmutex.Mutex", "gmutex.RWMutex", "sync.Mutex", "sync.RWMutex", "LockFunc", "RLockFunc", "TryLockFunc", "TryRLockFunc", "并发安全", "Deprecated"]
---

# 互斥锁-gmutex

## 基本介绍

`gmutex` 模块（`github.com/gogf/gf/v2/os/gmutex`）自 `GoFrame v2.5.2` 起已重构为直接内嵌 `Go` 标准库的 `sync.Mutex` 与 `sync.RWMutex`，在完全继承标准库锁能力与性能的基础上，扩展了便捷的作用域闭包锁方法（`*Func` 系列）：

- **`gmutex.Mutex`**：内嵌标准库 `sync.Mutex`，**排他互斥锁**（不支持读写分离，无 `RLock`/`RUnlock`），继承 `Lock`、`Unlock`、`TryLock`，扩展提供 `LockFunc`、`TryLockFunc`。
- **`gmutex.RWMutex`**：内嵌标准库 `sync.RWMutex`，**读写互斥锁**（支持并发读、排他写），继承 `Lock`、`Unlock`、`TryLock`、`RLock`、`RUnlock`、`TryRLock`、`RLocker`，扩展提供 `LockFunc`、`RLockFunc`、`TryLockFunc`、`TryRLockFunc`。

> 互斥锁实现非常轻量清晰，推荐直接阅读源码：[os/gmutex](https://github.com/gogf/gf/tree/master/os/gmutex)

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gmutex"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gmutex](https://pkg.go.dev/github.com/gogf/gf/v2/os/gmutex)

## 类型与方法列表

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

:::warning 废弃提示
`gmutex.New()`（返回 `*RWMutex`）已标注为 **`Deprecated`**。与标准库 `sync.Mutex` / `sync.RWMutex` 一致，`gmutex.Mutex` 与 `gmutex.RWMutex` 零值即可直接使用，推荐直接使用 `var mu gmutex.Mutex` / `gmutex.Mutex{}`（排他锁）或 `var mu gmutex.RWMutex` / `gmutex.RWMutex{}`（读写锁）。
:::

核心特性说明：

1. **非阻塞尝试加锁（`Try*` 系列）**：继承自标准库 `TryLock` / `TryRLock` 及扩展的 `TryLockFunc` / `TryRLockFunc`，尝试获取锁成功时立即返回 `true`（并执行回调），获取失败则不阻塞直接返回 `false`，适用于非阻塞并发控制场景。
2. **作用域闭包锁（`*Func` 系列）**：通过匿名函数将加锁与释放锁限定在特定代码块内，内部使用 `defer` 释放锁，即使回调函数内部发生 `panic` 也能确保锁被安全释放，避免死锁。

## 性能说明

由于 `gmutex.Mutex` 和 `gmutex.RWMutex` 自 `v2.5.2` 起直接内嵌了 Go 标准库的 `sync.Mutex` 和 `sync.RWMutex`（取代了早期基于 `channel` 的实现），其底层加锁/解锁性能与标准库基本一致，不会引入额外的并发调度开销。

基准测试源码参考：[gmutex_z_bench_test.go](https://github.com/gogf/gf/blob/master/os/gmutex/gmutex_z_bench_test.go)

```bash
go test -bench=. -run=^$ ./os/gmutex
```

## 使用示例

### 示例 1：`gmutex.RWMutex` 读写锁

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

执行后，终端输出类似如下：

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

使用 `glog` 打印可以清晰看到每条输出的时间戳：当读锁抢占到执行机会时，由于 `gmutex.RWMutex` 支持并发读而不支持并发写，多个读协程会在同一时刻并发执行；而写锁则严格互斥，每秒仅执行一个。

### 示例 2：`gmutex.Mutex` 与 `*Func` 作用域锁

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

执行后，终端输出类似如下：

```text
2026-12-18 15:31:10.381 lock func1
2026-12-18 15:31:11.383 lock func2
```

### 示例 3：`TryLockFunc` 非阻塞尝试加锁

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

执行后，终端输出：

```text
goroutine 1 acquired lock
goroutine 2 TryLockFunc: false
```
