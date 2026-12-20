---
title: "字典类型-性能测试"
url: "https://goframe.org/docs/components/container-gmap-benchmark"
markdown_url: "https://goframe.org/docs/components/container-gmap-benchmark.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 字典类型-gmap"
published: "2024-10-21"
updated: "2026-12-18"
description: "展示GoFrame框架中gmap字典类型在不同场景下的性能基准测试与分析，包含v2.10+基于泛型KVMap[K, V]重构后的并发安全与非并发安全实测对比（KVMap、IntIntMap、AnyAnyMap、ListKVMap、TreeKVMap与sync.Map），以及仓库内置历史基准测试参考数据，助力开发者合理选型与优化性能。"
keywords: ["GoFrame", "GoFrame框架", "字典类型", "性能测试", "并发安全", "非并发安全", "map性能", "gmap", "KVMap", "ListKVMap", "TreeKVMap", "HashMap", "ListMap", "TreeMap", "sync.Map", "基准测试"]
---

# 字典类型-性能测试

## `v2.10+` 泛型重构与性能表现

从 `v2.10` 版本开始，`gmap` 引入了原生泛型容器 `KVMap[K, V]`、`ListKVMap[K, V]` 与 `TreeKVMap[K, V]`，并将所有传统哈希映射（`IntIntMap`、`IntStrMap`、`IntAnyMap`、`StrIntMap`、`StrStrMap`、`StrAnyMap`、`AnyAnyMap`）以及 `ListMap` 在底层统一重构为对泛型容器的封装：

1. **消除 `any` 装箱开销**：直接使用 `KVMap[int, int]` 等强类型泛型映射，相较 `AnyAnyMap`（`map[any]any`）可彻底避免读写时的接口装箱内存分配，在单协程（非并发安全）写入场景下吞吐量提升约一倍、零堆分配。
2. **传统类型与泛型性能一致**：`IntIntMap` 底层内嵌 `*KVMap[int, int]`，实测性能与直接使用 `KVMap[int, int]` 基本持平；但直接使用 `KVMap[K, V]` 无需外层 `sync.Once` 延迟初始化封装，且支持任意可比较键类型和任意值类型。
3. **热路径零反射空值判定**：若高频使用 `GetOrSetFunc*` 或 `SetIfNotExistFunc*WithError`，为泛型容器提供自定义 `NilChecker` 可避免默认 `empty.IsNil` 带来的反射开销，详见 [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。

以下为基于 `GoFrame v2.10.6`（`go1.26`、`darwin/arm64`、`Apple M4`）的实测参考结果（并发安全用例采用 `b.RunParallel` 多核并发压测，非并发安全用例采用单协程顺序压测）：

```
goos: darwin
goarch: arm64
cpu: Apple M4
BenchmarkV210_Safe_KVMap_IntInt_Set-10       2700806    133.1 ns/op     5 B/op    0 allocs/op
BenchmarkV210_Safe_IntIntMap_Set-10          2644959    125.7 ns/op     5 B/op    0 allocs/op
BenchmarkV210_Safe_AnyAnyMap_Set-10          2403207    165.5 ns/op    28 B/op    1 allocs/op
BenchmarkV210_Safe_ListKVMap_Set-10          2861511    133.1 ns/op    23 B/op    1 allocs/op
BenchmarkV210_Safe_TreeKVMap_Set-10          2299869    172.6 ns/op     3 B/op    0 allocs/op
BenchmarkV210_Safe_SyncMap_Set-10           18097120     33.79 ns/op   69 B/op    3 allocs/op
BenchmarkV210_Safe_KVMap_IntInt_Get-10       4219221     79.82 ns/op    0 B/op    0 allocs/op
BenchmarkV210_Safe_IntIntMap_Get-10          4186681     81.17 ns/op    0 B/op    0 allocs/op
BenchmarkV210_Safe_AnyAnyMap_Get-10          4080878     86.94 ns/op    0 B/op    0 allocs/op
BenchmarkV210_Safe_ListKVMap_Get-10          4462171     82.38 ns/op    0 B/op    0 allocs/op
BenchmarkV210_Safe_TreeKVMap_Get-10          4082311     89.79 ns/op    0 B/op    0 allocs/op
BenchmarkV210_Safe_SyncMap_Get-10           28251912     11.70 ns/op    0 B/op    0 allocs/op
BenchmarkV210_Unsafe_KVMap_IntInt_Set-10     6827988     93.40 ns/op   33 B/op    0 allocs/op
BenchmarkV210_Unsafe_AnyAnyMap_Set-10        2170239    172.7 ns/op    93 B/op    2 allocs/op
BenchmarkV210_Unsafe_KVMap_IntInt_Get-10    11687488     47.47 ns/op    0 B/op    0 allocs/op
BenchmarkV210_Unsafe_AnyAnyMap_Get-10        6455329     53.03 ns/op    0 B/op    0 allocs/op
```

:::note
关于与标准库 `sync.Map` 的对比说明：从 `Go 1.24` 开始，标准库 `sync.Map` 底层改写为并发哈希前缀树（`HashTrieMap`），在高核数高竞争场景下的并发读写延迟明显降低，但每次写入仍伴随较高的内存分配（如 `69 B/op`、`3 allocs/op`），且仅提供基础的 `Load`/`Store`/`Delete` 等接口；而 `gmap` 基于 `RWMutex` + 原生类型化 `map`，写入分配极低，并提供 `GetOrSetFuncLockWithError`、有序遍历（`ListKVMap`）、键排序（`TreeKVMap`）、批量操作、空值过滤及 `JSON` 序列化等丰富能力，且可按需关闭并发锁用于单协程场景。
:::

## 仓库内置基准测试（历史参考数据）

以下数据来自早期 `Go` 版本下 `linux/amd64` 环境的仓库内置基准测试结果，仅供参考不同类型间的相对开销；开发者可在本地执行 `go test -bench=".*" -benchmem` 获取当前环境下的最新实测数据。

### 并发安全

[https://github.com/gogf/gf/blob/master/container/gmap/gmap\_z\_bench\_safe\_test.go](https://github.com/gogf/gf/blob/master/container/gmap/gmap_z_bench_safe_test.go)

```
goos: linux
goarch: amd64
Benchmark_IntIntMap_Set-4               10000000               202 ns/op              15 B/op          0 allocs/op
Benchmark_IntAnyMap_Set-4               10000000               262 ns/op              29 B/op          1 allocs/op
Benchmark_IntStrMap_Set-4               10000000               241 ns/op              22 B/op          0 allocs/op
Benchmark_AnyAnyMap_Set-4                5000000               359 ns/op              40 B/op          2 allocs/op
Benchmark_StrIntMap_Set-4                5000000               305 ns/op              26 B/op          1 allocs/op
Benchmark_StrAnyMap_Set-4                5000000               354 ns/op              40 B/op          2 allocs/op
Benchmark_StrStrMap_Set-4                5000000               338 ns/op              32 B/op          1 allocs/op
Benchmark_IntIntMap_Get-4               20000000              86.6 ns/op               0 B/op          0 allocs/op
Benchmark_IntAnyMap_Get-4               30000000              69.7 ns/op               0 B/op          0 allocs/op
Benchmark_IntStrMap_Get-4               30000000              69.6 ns/op               0 B/op          0 allocs/op
Benchmark_AnyAnyMap_Get-4               20000000              74.4 ns/op               0 B/op          0 allocs/op
Benchmark_StrIntMap_Get-4               20000000               116 ns/op               7 B/op          0 allocs/op
Benchmark_StrAnyMap_Get-4               20000000              92.3 ns/op               7 B/op          0 allocs/op
Benchmark_StrStrMap_Get-4               20000000              91.9 ns/op               7 B/op          0 allocs/op
```

### 非并发安全

[https://github.com/gogf/gf/blob/master/container/gmap/gmap\_z\_bench\_unsafe\_test.go](https://github.com/gogf/gf/blob/master/container/gmap/gmap_z_bench_unsafe_test.go)

```
goos: linux
goarch: amd64
Benchmark_Unsafe_IntIntMap_Set-4        10000000               318 ns/op              62 B/op          0 allocs/op
Benchmark_Unsafe_IntAnyMap_Set-4         5000000               282 ns/op              57 B/op          1 allocs/op
Benchmark_Unsafe_IntStrMap_Set-4         5000000               332 ns/op              82 B/op          1 allocs/op
Benchmark_Unsafe_AnyAnyMap_Set-4         3000000               471 ns/op              73 B/op          2 allocs/op
Benchmark_Unsafe_StrIntMap_Set-4         5000000               429 ns/op              82 B/op          1 allocs/op
Benchmark_Unsafe_StrAnyMap_Set-4         3000000               424 ns/op              73 B/op          2 allocs/op
Benchmark_Unsafe_StrStrMap_Set-4         2000000               515 ns/op              96 B/op          2 allocs/op
Benchmark_Unsafe_IntIntMap_Get-4        10000000               133 ns/op               0 B/op          0 allocs/op
Benchmark_Unsafe_IntAnyMap_Get-4        20000000               134 ns/op               0 B/op          0 allocs/op
Benchmark_Unsafe_IntStrMap_Get-4        10000000               126 ns/op               0 B/op          0 allocs/op
Benchmark_Unsafe_AnyAnyMap_Get-4        10000000               166 ns/op               0 B/op          0 allocs/op
Benchmark_Unsafe_StrIntMap_Get-4         5000000               246 ns/op               7 B/op          0 allocs/op
Benchmark_Unsafe_StrAnyMap_Get-4        10000000               238 ns/op               7 B/op          0 allocs/op
Benchmark_Unsafe_StrStrMap_Get-4         5000000               229 ns/op               7 B/op          0 allocs/op
```

### 不同类型 `map` 性能

[https://github.com/gogf/gf/blob/master/container/gmap/gmap\_z\_bench\_maps\_test.go](https://github.com/gogf/gf/blob/master/container/gmap/gmap_z_bench_maps_test.go)

```
goos: linux
goarch: amd64
Benchmark_HashMap_Set-4                  5000000               349 ns/op              40 B/op          2 allocs/op
Benchmark_ListMap_Set-4                  3000000               455 ns/op              87 B/op          3 allocs/op
Benchmark_TreeMap_Set-4                  3000000               481 ns/op              28 B/op          2 allocs/op
Benchmark_HashMap_Get-4                 30000000              67.8 ns/op               0 B/op          0 allocs/op
Benchmark_ListMap_Get-4                 20000000              74.5 ns/op               0 B/op          0 allocs/op
Benchmark_TreeMap_Get-4                 20000000               189 ns/op               8 B/op          1 allocs/op
```

### `gmap` 与 `sync.Map` 性能比较

`Go` 语言从 `1.9` 版本开始引入了并发安全的 `sync.Map`，而 `gmap` 在早期 `Go` 版本中写入性能明显优于 `sync.Map`，并提供了更加丰富的容器功能。以下为早期基准测试对比结果（测试源码：[gmap\_z\_bench\_syncmap\_test.go](https://github.com/gogf/gf/blob/master/container/gmap/gmap_z_bench_syncmap_test.go)）：

```
goos: linux
goarch: amd64
Benchmark_GMapSet-4                     10000000               209 ns/op              15 B/op          0 allocs/op
Benchmark_SyncMapSet-4                   3000000               451 ns/op              67 B/op          3 allocs/op
Benchmark_GMapGet-4                     30000000              66.4 ns/op               0 B/op          0 allocs/op
Benchmark_SyncMapGet-4                  30000000              36.0 ns/op               0 B/op          0 allocs/op
Benchmark_GMapRemove-4                  10000000               207 ns/op               0 B/op          0 allocs/op
Benchmark_SyncMapRemove-4               30000000              42.4 ns/op               0 B/op          0 allocs/op
```
