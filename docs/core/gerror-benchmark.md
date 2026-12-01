---
title: "错误处理-性能测试"
url: "https://goframe.org/docs/core/gerror-benchmark"
markdown_url: "https://goframe.org/docs/core/gerror-benchmark.md"
locale: "zh-Hans"
version: "2.9.x"
section: "文档"
category: "文档"
published: "2026-01-27"
updated: "2026-01-27"
description: "涵盖了使用GoFrame框架进行错误处理的基准性能测试，提供了常用方法的性能对比结果。通过这些性能测试，开发者可以更好地理解和优化Go语言编程中的错误处理效率，从而提升整个应用程序的性能表现。数据来源于GitHub上GoFrame的开源项目，详细列举了不同错误处理方法在不同配置下的性能表现，供开发者参考。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "性能测试", "基准测试", "性能优化", "Go语言", "编程框架", "代码效率", "Go开发"]
---

# 错误处理-性能测试

常用方法的基准性能测试： [https://github.com/gogf/gf/blob/master/errors/gerror/gerror\_z\_bench\_test.go](https://github.com/gogf/gf/blob/master/errors/gerror/gerror_z_bench_test.go)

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
