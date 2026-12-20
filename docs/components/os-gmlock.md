---
title: "内存锁-gmlock"
url: "https://goframe.org/docs/components/os-gmlock"
markdown_url: "https://goframe.org/docs/components/os-gmlock.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架系统相关模块中的内存锁（动态互斥锁）组件os/gmlock，解析其按字符串键名动态维护并发安全读写互斥锁的底层实现机制。文章全面涵盖包级默认锁快捷方法与独立锁管理器实例的全部读写锁、非阻塞尝试加锁、作用域闭包锁以及删除与清空接口，重点提示动态键无自动过期机制需手动释放的内存管理规范，并提供符合新版本规范的可编译示例。"
keywords: ["GoFrame", "GoFrame框架", "gmlock", "os/gmlock", "内存锁", "动态互斥锁", "并发安全", "TryLock", "TryRLock", "LockFunc", "RLockFunc", "Remove", "Locker", "sync.RWMutex", "锁管理"]
---

# 内存锁-gmlock

## 基本介绍

`gmlock` 内存锁模块（`github.com/gogf/gf/v2/os/gmlock`），也称之为**动态互斥锁**模块，支持按照**给定字符串键名动态生成并管理读写互斥锁**（底层通过并发安全的 `gmap` 维护键名到 `*sync.RWMutex` 的映射），同时支持写锁、读锁、非阻塞 `Try*` 以及作用域闭包 `*Func` 特性。

:::warning 内存管理提示
`gmlock` 中的动态锁对象**没有自动过期机制**。在需要维护大量动态键名（如按订单 ID、用户 ID 加锁）的场景下，当某个键不再使用时请及时手动调用 `Remove(key)`（或在独立 `Locker` 上调用 `Clear()`）释放锁对象，防止内存持续增长。
:::

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gmlock"
```

**使用场景**：需要按业务键名动态创建互斥锁、或需要按资源维度进行细粒度并发控制的进程内场景。

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gmlock](https://pkg.go.dev/github.com/gogf/gf/v2/os/gmlock)

## 接口列表

```go
// 包级默认 Locker 快捷方法
func Lock(key string)
func TryLock(key string) bool
func Unlock(key string)
func RLock(key string)
func TryRLock(key string) bool
func RUnlock(key string)
func LockFunc(key string, f func())
func RLockFunc(key string, f func())
func TryLockFunc(key string, f func()) bool
func TryRLockFunc(key string, f func()) bool
func Remove(key string)

// 独立 Locker 实例
type Locker struct { ... }
func New() *Locker
func (l *Locker) Lock(key string)
func (l *Locker) TryLock(key string) bool
func (l *Locker) Unlock(key string)
func (l *Locker) RLock(key string)
func (l *Locker) TryRLock(key string) bool
func (l *Locker) RUnlock(key string)
func (l *Locker) LockFunc(key string, f func())
func (l *Locker) RLockFunc(key string, f func())
func (l *Locker) TryLockFunc(key string, f func()) bool
func (l *Locker) TryRLockFunc(key string, f func()) bool
func (l *Locker) Remove(key string)
func (l *Locker) Clear()
```

## 使用示例

### 示例 1：基本使用

```go
package main

import (
	"sync"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gmlock"
)

func main() {
	var (
		ctx = gctx.New()
		key = "lock"
		wg  sync.WaitGroup
	)
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			gmlock.Lock(key)
			defer gmlock.Unlock(key)
			glog.Print(ctx, i)
			time.Sleep(time.Second)
		}(i)
	}
	wg.Wait()
}
```

该示例中模拟了同时开启 `10` 个 `goroutine` 竞争同一键名的写锁，同一时刻只有一个 `goroutine` 获得锁并在执行 `1` 秒后释放，其余 `goroutine` 依次获取锁执行。

执行后，输出类似如下：

```text
2026-12-18 15:35:28.295 9
2026-12-18 15:35:29.296 0
2026-12-18 15:35:30.296 1
2026-12-18 15:35:31.296 2
2026-12-18 15:35:32.296 3
2026-12-18 15:35:33.297 4
2026-12-18 15:35:34.297 5
2026-12-18 15:35:35.297 6
2026-12-18 15:35:36.298 7
2026-12-18 15:35:37.298 8
```

### 示例 2：`TryLock` 非阻塞锁

`TryLock` 方法用于非阻塞尝试获取指定键名的写锁：获取成功返回 `true`，若该键已被其他 `goroutine` 持有写锁或读锁则立即返回 `false`。

```go
package main

import (
	"sync"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gmlock"
)

func main() {
	var (
		ctx = gctx.New()
		key = "lock"
		wg  sync.WaitGroup
	)
	for i := 0; i < 10; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if gmlock.TryLock(key) {
				defer gmlock.Unlock(key)
				glog.Print(ctx, i)
				time.Sleep(time.Second)
			} else {
				glog.Print(ctx, false)
			}
		}(i)
	}
	wg.Wait()
}
```

同理，该示例中同一时刻只有 `1` 个 `goroutine` 能成功获得锁，其他 `goroutine` 在 `TryLock` 返回 `false` 后直接退出。

执行后，输出类似如下：

```text
2026-12-18 15:36:59.172 9
2026-12-18 15:36:59.172 false
2026-12-18 15:36:59.172 false
2026-12-18 15:36:59.172 false
2026-12-18 15:36:59.172 false
2026-12-18 15:36:59.172 false
2026-12-18 15:36:59.172 false
2026-12-18 15:36:59.172 false
2026-12-18 15:36:59.172 false
2026-12-18 15:36:59.176 false
```

### 示例 3：独立 `Locker`、闭包锁 `*Func` 与锁清理

对于独立业务模块，推荐使用 `gmlock.New()` 创建独立的 `Locker` 实例（避免与全局默认锁键名冲突），并配合 `LockFunc` / `TryLockFunc` 与 `Remove` / `Clear` 管理锁生命周期：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/os/gmlock"
)

func main() {
	locker := gmlock.New()
	orderKey := "order:10001"

	locker.LockFunc(orderKey, func() {
		fmt.Println("processing", orderKey)
	})

	// 业务完成后及时清理不再使用的动态锁
	locker.Remove(orderKey)

	// 或清空整个 Locker 实例中的全部动态锁
	locker.Clear()
}
```
