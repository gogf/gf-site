---
title: "Map - Performance"
url: "https://goframe.org/en/docs/components/container-gmap-benchmark"
markdown_url: "https://goframe.org/en/docs/components/container-gmap-benchmark.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 字典类型-gmap"
published: "2024-11-24"
updated: "2026-12-18"
description: "Performance benchmarks and analysis for GoFrame's gmap containers, including v2.10+ generic KVMap[K, V] refactoring benchmarks comparing KVMap, IntIntMap, AnyAnyMap, ListKVMap, TreeKVMap, and sync.Map in concurrent-safe and non-concurrent-safe modes, alongside historical built-in repository benchmark reference results."
keywords: ["GoFrame", "GoFrame Framework", "Map Type", "Performance Testing", "Concurrent Safe", "Non-Concurrent Safe", "map performance", "gmap", "KVMap", "ListKVMap", "TreeKVMap", "HashMap", "ListMap", "TreeMap", "sync.Map", "Benchmarking"]
---

# Map - Performance

## `v2.10+` Generic Refactoring & Performance

Starting from `v2.10`, `gmap` introduced native generic containers (`KVMap[K, V]`, `ListKVMap[K, V]`, and `TreeKVMap[K, V]`) and refactored all traditional hash map types (`IntIntMap`, `IntStrMap`, `IntAnyMap`, `StrIntMap`, `StrStrMap`, `StrAnyMap`, `AnyAnyMap`) as well as `ListMap` into thin wrappers over the generic implementations:

1. **Zero `any` boxing overhead**: Using strongly typed `KVMap[int, int]` directly eliminates interface boxing allocations compared to `AnyAnyMap` (`map[any]any`). In single-goroutine (non-concurrent-safe) writes, throughput roughly doubles with zero heap allocations.
2. **Parity between traditional wrappers and generic maps**: Because `IntIntMap` embeds `*KVMap[int, int]`, its runtime performance closely matches `KVMap[int, int]`, while using `KVMap[K, V]` directly avoids the outer `sync.Once` lazy-init wrapper and supports arbitrary comparable key types and arbitrary value types.
3. **Zero-reflection nil checking on hot paths**: When calling `GetOrSetFunc*` or `SetIfNotExistFunc*WithError` frequently, supplying a custom `NilChecker` eliminates the reflection cost of the default `empty.IsNil` fallback. See [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker) for details.

Below are reference measurements taken on `GoFrame v2.10.6` (`go1.26`, `darwin/arm64`, `Apple M4`; concurrent-safe cases use `b.RunParallel`, while unsafe cases run sequentially):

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
Comparison with standard library `sync.Map`: Starting from `Go 1.24`, `sync.Map` was rewritten using a concurrent hash-trie (`HashTrieMap`), significantly reducing multi-core contention latency at the cost of higher write allocations (e.g., `69 B/op`, `3 allocs/op`) and a minimal API (`Load`/`Store`/`Delete`). `gmap` uses `RWMutex` + native typed `map` for minimal write allocations, supports disabling locks in single-goroutine code, and provides rich capabilities including `GetOrSetFuncLockWithError`, insertion-ordered traversal (`ListKVMap`), key-sorted traversal (`TreeKVMap`), batch operations, empty filtering, and `JSON` serialization.
:::

## Built-in Repository Benchmarks (Historical Reference)

The results below are historical `linux/amd64` measurements from earlier `Go` releases, kept as a relative reference across container types. Run `go test -bench=".*" -benchmem` locally to measure performance in your own target environment.

### Concurrent Safety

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

### Non-Concurrent Safety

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

### Performance of Different Types of Maps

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

### Performance Comparison of `gmap` and `sync.Map`

Go introduced the concurrent-safe `sync.Map` in version `1.9`. In earlier Go releases, `gmap` significantly outperformed `sync.Map` on writes while offering a much richer feature set. Historical benchmark comparison ([gmap\_z\_bench\_syncmap\_test.go](https://github.com/gogf/gf/blob/master/container/gmap/gmap_z_bench_syncmap_test.go)):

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
