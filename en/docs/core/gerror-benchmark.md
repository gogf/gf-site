---
title: "Error Handling - Performance"
url: "https://goframe.org/en/docs/core/gerror-benchmark"
markdown_url: "https://goframe.org/en/docs/core/gerror-benchmark.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling"
published: "2024-11-24"
updated: "2026-12-18"
description: "Provides benchmark performance test results for various error handling methods in the GoFrame framework's gerror component, including New, Newf, Wrap, Wrapf, NewSkip, and NewCode. Detailed benchmark data shows execution time, memory allocation, and iteration counts per operation to help developers understand performance overhead and guide optimization."
keywords: ["GoFrame", "GoFrame Framework", "Error Handling", "Performance Testing", "Benchmark", "Performance Optimization", "Go Language", "Programming Framework", "Code Efficiency", "Go Development"]
---

# Error Handling - Performance

Benchmark performance tests for commonly used methods: [https://github.com/gogf/gf/blob/master/errors/gerror/gerror_z_bench_test.go](https://github.com/gogf/gf/blob/master/errors/gerror/gerror_z_bench_test.go)

```bash
$ go test *.go -bench=".*" -benchmem
goos: linux
goarch: amd64
Benchmark_New-4                  1890454               589 ns/op             256 B/op          1 allocs/op
Benchmark_Newf-4                 1569258               762 ns/op             324 B/op          3 allocs/op
Benchmark_Wrap-4                 2012910               600 ns/op             256 B/op          1 allocs/op
Benchmark_Wrapf-4                1600197               749 ns/op             324 B/op          3 allocs/op
Benchmark_NewSkip-4              2009928               579 ns/op             256 B/op          1 allocs/op
Benchmark_NewSkipf-4             1578370               752 ns/op             324 B/op          3 allocs/op
Benchmark_NewCode-4              2060835               591 ns/op             256 B/op          1 allocs/op
Benchmark_NewCodef-4             1603306               752 ns/op             324 B/op          3 allocs/op
Benchmark_NewCodeSkip-4          2047794               584 ns/op             256 B/op          1 allocs/op
Benchmark_NewCodeSkipf-4         1524495               779 ns/op             324 B/op          3 allocs/op
Benchmark_WrapCode-4             1972147               603 ns/op             256 B/op          1 allocs/op
Benchmark_WrapCodef-4            1651316               735 ns/op             324 B/op          3 allocs/op
```
