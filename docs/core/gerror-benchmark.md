---
title: "错误处理-性能测试"
url: "https://goframe.org/docs/core/gerror-benchmark"
markdown_url: "https://goframe.org/docs/core/gerror-benchmark.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2024-10-21"
updated: "2026-02-11"
description: "提供`GoFrame`框架`gerror`组件各种错误处理方法的基准性能测试结果，包括`New`、`Newf`、`Wrap`、`Wrapf`、`NewSkip`、`NewCode`等常用方法的性能数据。通过详细的`Benchmark`测试数据展示每个操作的执行时间、内存分配和调用次数，帮助开发者了解不同错误处理方法的性能开销，为性能优化提供参考依据。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "性能测试", "基准测试", "性能优化", "Go语言", "编程框架", "代码效率", "Go开发"]
---

# 错误处理-性能测试

常用方法的基准性能测试：[https://github.com/gogf/gf/blob/master/errors/gerror/gerror_z_bench_test.go](https://github.com/gogf/gf/blob/master/errors/gerror/gerror_z_bench_test.go)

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
