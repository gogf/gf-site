---
title: "Memory Lock"
url: "https://goframe.org/en/docs/components/os-gmlock"
markdown_url: "https://goframe.org/en/docs/components/os-gmlock.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to GoFrame's os/gmlock dynamic memory lock package, which manages per-key concurrent-safe read-write mutexes backed by a concurrent-safe gmap of *sync.RWMutex. Covers package-level shortcuts and isolated Locker instances (Lock/Unlock/RLock/RUnlock/TryLock/LockFunc/Remove/Clear), manual memory cleanup precautions, and GoFrame v2 compilable examples."
keywords: ["GoFrame", "GoFrame Framework", "gmlock", "os/gmlock", "memory lock", "dynamic mutex lock", "concurrency safety", "TryLock", "TryRLock", "LockFunc", "RLockFunc", "Remove", "Locker", "sync.RWMutex", "lock management"]
---

# Memory Lock

## Basic Introduction

The `gmlock` memory lock module (`github.com/gogf/gf/v2/os/gmlock`), also known as the **dynamic mutex lock** module, dynamically creates and manages read-write mutexes keyed by string names (backed internally by a concurrency-safe `gmap` storing `*sync.RWMutex` entries). It supports exclusive write locks, shared read locks, non-blocking `Try*` operations, and scoped `*Func` closures.

:::warning Memory Management Notice
Dynamic mutexes in `gmlock` have **no automatic expiration mechanism**. In scenarios that create a large number of dynamic keys (such as locking per order ID or user ID), manually call `Remove(key)` (or `Clear()` on an isolated `Locker`) once a key is no longer needed to prevent unbounded memory growth.
:::

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gmlock"
```

**Usage Scenarios:** In-process fine-grained locking where mutexes must be created dynamically by resource key or business identifier.

**API Documentation:**

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gmlock](https://pkg.go.dev/github.com/gogf/gf/v2/os/gmlock)

## API Reference

```go
// Package-level shortcuts operating on the default Locker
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

// Isolated Locker instance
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

## Usage Examples

### Example 1: Basic Usage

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

This example launches `10` goroutines competing for the write lock on the same key. Only one goroutine can hold the lock at a time, executing for `1` second before releasing it for the next waiter.

Sample output:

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

### Example 2: Non-Blocking `TryLock`

`TryLock` attempts to acquire the write lock for `key` without blocking: it returns `true` on success, or immediately returns `false` if another goroutine holds a write or read lock on that key.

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

Similarly, only `1` goroutine acquires the lock while all other goroutines immediately receive `false` and exit.

Sample output:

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

### Example 3: Isolated `Locker`, `*Func` Closures & Lock Cleanup

For isolated business modules, create a dedicated `Locker` instance via `gmlock.New()` to avoid key collisions with the global default locker, and pair `*Func` closures with `Remove` / `Clear`:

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

	// Clean up unused dynamic locks after business processing completes
	locker.Remove(orderKey)

	// Or clear all dynamic locks managed by this Locker instance
	locker.Clear()
}
```
