---
title: "链表类型-性能测试"
url: "https://goframe.org/docs/components/container-glist-benchmark"
markdown_url: "https://goframe.org/docs/components/container-glist-benchmark.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 链表类型-glist"
published: "2024-10-21"
updated: "2025-02-27"
description: "在GoFrame框架下，链表(container/glist)的性能测试结果。通过一系列基准测试，包括PushBack、PushFront、Len、PopFront和PopBack，评估了链表操作的效率和性能，以帮助开发者优化代码性能。"
keywords: ["GoFrame", "GoFrame框架", "链表性能测试", "Go语言", "性能基准", "PushBack", "PushFront", "Len", "PopFront", "PopBack"]
---

# 链表类型-性能测试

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
