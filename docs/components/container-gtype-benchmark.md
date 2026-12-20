---
title: "安全类型-性能测试"
url: "https://goframe.org/docs/components/container-gtype-benchmark"
markdown_url: "https://goframe.org/docs/components/container-gtype-benchmark.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 安全类型-gtype"
published: "2024-10-21"
updated: "2026-12-18"
description: "展示GoFrame框架中container/gtype并发安全类型的性能基准测试源码链接与测试结果，涵盖Int、Int32、Int64、Uint、Bool、String、Bytes、Interface与标准库atomic.Value的Set/Val/Add耗时及内存分配对比，帮助开发者在并发场景中合理选型。"
keywords: ["GoFrame", "GoFrame框架", "gtype", "基准测试", "性能测试", "benchmark", "安全类型", "并发编程", "原子操作", "atomic", "数据类型", "Go语言", "代码优化", "测试结果", "性能对比"]
---

# 安全类型-性能测试

## 基准测试源码

- 基础读写与原子操作基准测试：[https://github.com/gogf/gf/blob/master/container/gtype/gtype_z_bench_basic_test.go](https://github.com/gogf/gf/blob/master/container/gtype/gtype_z_bench_basic_test.go)
- `JSON` 序列化基准测试：[https://github.com/gogf/gf/blob/master/container/gtype/gtype_z_bench_json_test.go](https://github.com/gogf/gf/blob/master/container/gtype/gtype_z_bench_json_test.go)

## 基准测试结果

在 `container/gtype` 目录下执行 `go test -bench=".*" -benchmem`，基准测试结果如下：

```text
goos: linux
goarch: amd64
pkg: github.com/gogf/gf/v2/container/gtype
BenchmarkInt_Set-4            300000000           5.87 ns/op        0 B/op        0 allocs/op
BenchmarkInt_Val-4            2000000000          0.46 ns/op        0 B/op        0 allocs/op
BenchmarkInt_Add-4            300000000           5.86 ns/op        0 B/op        0 allocs/op
BenchmarkInt32_Set-4          300000000           5.87 ns/op        0 B/op        0 allocs/op
BenchmarkInt32_Val-4          2000000000          0.47 ns/op        0 B/op        0 allocs/op
BenchmarkInt32_Add-4          300000000           5.85 ns/op        0 B/op        0 allocs/op
BenchmarkInt64_Set-4          300000000           5.88 ns/op        0 B/op        0 allocs/op
BenchmarkInt64_Val-4          2000000000          0.46 ns/op        0 B/op        0 allocs/op
BenchmarkInt64_Add-4          300000000           5.88 ns/op        0 B/op        0 allocs/op
BenchmarkUint_Set-4           300000000           5.88 ns/op        0 B/op        0 allocs/op
BenchmarkUint_Val-4           2000000000          0.46 ns/op        0 B/op        0 allocs/op
BenchmarkUint_Add-4           300000000           5.87 ns/op        0 B/op        0 allocs/op
BenchmarkUint32_Set-4         300000000           5.86 ns/op        0 B/op        0 allocs/op
BenchmarkUint32_Val-4         2000000000          0.50 ns/op        0 B/op        0 allocs/op
BenchmarkUint32_Add-4         300000000           5.86 ns/op        0 B/op        0 allocs/op
BenchmarkUint64_Set-4         300000000           5.86 ns/op        0 B/op        0 allocs/op
BenchmarkUint64_Val-4         2000000000          0.47 ns/op        0 B/op        0 allocs/op
BenchmarkUint64_Add-4         300000000           5.85 ns/op        0 B/op        0 allocs/op
BenchmarkBool_Set-4           300000000           5.85 ns/op        0 B/op        0 allocs/op
BenchmarkBool_Val-4           2000000000          0.46 ns/op        0 B/op        0 allocs/op
BenchmarkString_Set-4         20000000            90.1 ns/op       23 B/op        1 allocs/op
BenchmarkString_Val-4         2000000000          1.58 ns/op        0 B/op        0 allocs/op
BenchmarkBytes_Set-4          20000000            76.2 ns/op       35 B/op        2 allocs/op
BenchmarkBytes_Val-4          2000000000          1.58 ns/op        0 B/op        0 allocs/op
BenchmarkInterface_Set-4      50000000            30.7 ns/op        8 B/op        0 allocs/op
BenchmarkInterface_Val-4      2000000000          0.74 ns/op        0 B/op        0 allocs/op
BenchmarkAtomicValue_Store-4  50000000            27.3 ns/op        8 B/op        0 allocs/op
BenchmarkAtomicValue_Load-4   2000000000          0.73 ns/op        0 B/op        0 allocs/op
PASS
ok   github.com/gogf/gf/v2/container/gtype 49.454s
```

:::tip
- 数值型与 `Bool` 底层直接调用 `sync/atomic` 整型原子指令，读写与递增均为 **0 内存分配**；`String`、`Bytes`、`Interface`（`Any`）基于 `atomic.Value` 实现，读取开销接近标准库 `atomic.Value.Load`。
- 更多各类型的底层存储与完整方法说明，请参阅 [安全类型-方法介绍](https://goframe.org/docs/components/container-gtype-funcs)。
:::
