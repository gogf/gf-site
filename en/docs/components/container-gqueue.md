---
title: "Queue"
url: "https://goframe.org/en/docs/components/container-gqueue"
markdown_url: "https://goframe.org/en/docs/components/container-gqueue.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 队列类型-gqueue"
published: "2024-11-24"
updated: "2026-12-18"
description: "The concurrent-safe FIFO queue component gqueue in the GoFrame framework supports both unlimited dynamic queues and high-performance fixed-size static queues comparable to Go's standard library channel. Since v2.10, gqueue provides the compile-time type-safe generic queue TQueue[T] with an exported reading channel C for reliable multi-goroutine communication."
keywords: ["GoFrame", "GoFrame framework", "gqueue", "queue", "concurrent safe", "dynamic queue", "fixed queue", "static queue", "goroutine", "data communication", "Go language", "generic queue", "TQueue", "NewTQueue", "FIFO", "channel"]
---

# Queue

## Introduction

`gqueue` provides a concurrent-safe First-In-First-Out (`FIFO`) queue supporting both **dynamic unlimited capacity** and **static fixed capacity** modes. When configured with a fixed capacity, its underlying implementation uses a buffered `channel` directly, delivering performance comparable to Go's standard library `channel`.

**Usage Scenarios**:

This queue is concurrent-safe and is commonly used for data communication across multiple `goroutine`s, especially when dynamic queue sizing or `select`-based multiplexed reading is needed.

**How to Use**:

```go
import "github.com/gogf/gf/v2/container/gqueue"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gqueue](https://pkg.go.dev/github.com/gogf/gf/v2/container/gqueue)

## Generic Queue and Operating Modes

Since `v2.10`, `gqueue` provides the compile-time type-safe generic queue `TQueue[T]`, while the legacy `Queue` type embeds `*TQueue[any]` under the hood for full backward compatibility.

- **Constructors**: `NewTQueue[T any](limit ...int) *TQueue[T]` (and `New(limit ...int) *Queue` for the legacy type), using the optional `limit` parameter to select between two operating modes:
  - **Dynamic Unlimited Mode** (default when `limit` is omitted or `limit <= 0`): Backed by a concurrent-safe doubly linked list (`glist.TList[T]`), a buffered channel `C` (default buffer size `10000`), and an asynchronous synchronization goroutine. Creation is lightweight and writes grow dynamically without blocking on capacity.
  - **Static Fixed-Size Mode** (when `limit > 0`): Directly backed by a standard buffered channel `make(chan T, limit)` with no extra synchronization goroutine, achieving performance comparable to the standard library `channel`. Calling `Push` when full blocks until a consumer reads an item.
- **Exported Channel Field `C chan T`**: `TQueue[T]` (and `Queue`) exposes its underlying reading channel `C`. In addition to calling `Pop()`, consumers can read directly via `<-q.C`, `for v := range q.C`, or `select` statements for timeout control, multiplexing, and reliable queue-closure detection.
- **Recommendation**: Prefer the generic queue `TQueue[T]` in new projects to gain compile-time type safety and eliminate runtime type assertions.

## Documentation

## Directory Index

- [Queue - Usage](https://goframe.org/en/docs/components/container-gqueue-example.md): Detailed basic usage guide for the gqueue component in GoFrame, covering the v2.10 generic queue TQueue[T] (enqueuing,…
- [Queue - Performance](https://goframe.org/en/docs/components/container-gqueue-benchmark.md): Performance testing of gqueue and the standard library channel in the GoFrame framework. Benchmark tests demonstrate…
