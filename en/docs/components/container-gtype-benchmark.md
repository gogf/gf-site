---
title: "Safe Type - Performance"
url: "https://goframe.org/en/docs/components/container-gtype-benchmark"
markdown_url: "https://goframe.org/en/docs/components/container-gtype-benchmark.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 安全类型-gtype"
published: "2024-11-24"
updated: "2026-12-18"
description: "Performance benchmark source links and results for GoFrame's container/gtype concurrency-safe types, comparing Set/Val/Add latency and memory allocations across Int, Int32, Int64, Uint, Bool, String, Bytes, Interface, and the standard library atomic.Value."
keywords: ["GoFrame", "GoFrame framework", "gtype", "benchmark", "performance testing", "safe types", "concurrent programming", "atomic operations", "sync/atomic", "atomic.Value", "zero allocation", "data types", "Go language", "code optimization", "test results", "performance comparison"]
---

# Safe Type - Performance

## Benchmark Source

- Basic read/write and atomic operations benchmark: [https://github.com/gogf/gf/blob/master/container/gtype/gtype_z_bench_basic_test.go](https://github.com/gogf/gf/blob/master/container/gtype/gtype_z_bench_basic_test.go)
- `JSON` serialization benchmark: [https://github.com/gogf/gf/blob/master/container/gtype/gtype_z_bench_json_test.go](https://github.com/gogf/gf/blob/master/container/gtype/gtype_z_bench_json_test.go)

## Benchmark Results

Running `go test -bench=".*" -benchmem` under `container/gtype` produces the following benchmark results:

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
- Numeric types and `Bool` invoke `sync/atomic` integer primitives directly with **zero heap allocations** for reads, writes, and additions; `String`, `Bytes`, and `Interface` (`Any`) are backed by `atomic.Value`, achieving read latency on par with `atomic.Value.Load`.
- For full details on underlying storage and supported methods for each type, see [Safe Type - Methods](https://goframe.org/en/docs/components/container-gtype-funcs).
:::
