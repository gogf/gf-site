---
title: "Queue"
url: "https://goframe.org/en/docs/components/container-gqueue"
markdown_url: "https://goframe.org/en/docs/components/container-gqueue.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 队列类型-gqueue"
published: "2024-11-24"
updated: "2024-11-27"
description: "The dynamic size concurrency-safe queue gqueue in the GoFrame framework supports both fixed and dynamic size queue features, achieving efficiency comparable to the standard library channel. gqueue is particularly suitable for data communication between multiple goroutines and provides developers with simple yet powerful concurrency handling capabilities."
keywords: ["GoFrame", "GoFrame framework", "gqueue", "queue", "concurrency safe", "dynamic queue", "fixed queue", "goroutine", "data communication", "Go language"]
---

# Queue

## Introduction

A dynamic size concurrency-safe queue. At the same time, `gqueue` also supports fixed queue size, achieving efficiency comparable to the standard library's `channel` when using a fixed queue size.

**Usage Scenarios**:

This queue is concurrency safe and is often used in scenarios where multiple `goroutine` data communication and dynamic queue size are supported.

**How to Use**:

```go
import "github.com/gogf/gf/v2/container/gqueue"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gqueue](https://pkg.go.dev/github.com/gogf/gf/v2/container/gqueue)

## Documentation

## Directory Index

- [Queue - Usage](https://goframe.org/en/docs/components/container-gqueue-example.md): Using the gqueue component in the GoFrame framework for basic queue operations, including enqueuing and dequeuing…
- [Queue - Performance](https://goframe.org/en/docs/components/container-gqueue-benchmark.md): Performance testing of gqueue and the standard library channel in the GoFrame framework. Benchmark tests demonstrate…
