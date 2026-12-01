---
title: "List - Performance"
url: "https://goframe.org/en/docs/components/container-glist-benchmark"
markdown_url: "https://goframe.org/en/docs/components/container-glist-benchmark.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 链表类型-glist"
published: "2024-11-24"
updated: "2025-02-27"
description: "Under the GoFrame framework, the performance test results of the linked list (container/glist). A series of benchmark tests, including PushBack, PushFront, Len, PopFront, and PopBack, were conducted to evaluate the efficiency and performance of linked list operations to help developers optimize code performance."
keywords: ["GoFrame", "GoFrame Framework", "Linked List Performance Test", "Go Language", "Performance Benchmark", "PushBack", "PushFront", "Len", "PopFront", "PopBack"]
---

# List - Performance

[https://github.com/gogf/gf/blob/master/container/glist/glist\_z\_bench\_test.go](https://github.com/gogf/gf/blob/master/container/glist/glist_z_bench_test.go)

```
goos: linux
goarch: amd64
pkg: github.com/gogf/gf/v2/container/glist
Benchmark_PushBack-4             5000000               268 ns/op              56 B/op          2 allocs/op
Benchmark_PushFront-4           10000000               435 ns/op              56 B/op          2 allocs/op
Benchmark_Len-4                 30000000              44.5 ns/op               0 B/op          0 allocs/op
Benchmark_PopFront-4            20000000              71.1 ns/op               0 B/op          0 allocs/op
Benchmark_PopBack-4             30000000              70.1 ns/op               0 B/op          0 allocs/op
PASS
```
