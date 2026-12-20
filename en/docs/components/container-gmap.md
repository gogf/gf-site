---
title: "Map"
url: "https://goframe.org/en/docs/components/container-gmap"
markdown_url: "https://goframe.org/en/docs/components/container-gmap.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 字典类型-gmap"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview and selection guide for GoFrame's gmap dictionary containers, covering traditional HashMap (AnyAnyMap), ListMap, and TreeMap as well as v2.10+ generic maps KVMap[K comparable, V any], ListKVMap, and TreeKVMap, including concurrency-safety switches, time complexity, custom NilChecker support, and v2.10.3+ error-returning lazy-loading methods."
keywords: ["GoFrame", "GoFrame Framework", "gmap", "map container", "HashMap", "AnyAnyMap", "TreeMap", "ListMap", "KVMap", "ListKVMap", "TreeKVMap", "NilChecker", "SetNilChecker", "Generic Map", "concurrent safety", "data structure", "associative array"]
---

# Map

## Introduction

A `map` container with an optional concurrency-safety switch — one of the most commonly used data structures in `GoFrame`. The `gmap` module provides `map` containers backed by multiple data structures: `HashMap` (`KVMap`), `ListMap` (`ListKVMap`), and `TreeMap` (`TreeKVMap`).

| Type | Generic Counterpart (`v2.10+`) | Data Structure | Average Complexity | Supports Sorting | Ordered Traversal | Description |
| --- | --- | --- | --- | --- | --- | --- |
| `HashMap` / `AnyAnyMap` | `KVMap[K comparable, V any]` | Hash Table | `O(1)` | No | No | High-performance read/write operations, higher memory usage, randomized traversal |
| `ListMap` | `ListKVMap[K comparable, V any]` | Hash Table + Doubly Linked List | `O(1)` | No | Yes | Preserves insertion order for traversal, higher memory usage |
| `TreeMap` | `TreeKVMap[K comparable, V any]` | Red-Black Tree | `O(log N)` | Yes | Yes | Compact memory usage, supports key sorting and ordered traversal |

:::tip
1. **Traditional built-in hash `map` types**: `gmap` provides commonly used hash-table map types: `AnyAnyMap` (with type aliases `Map = AnyAnyMap` and `HashMap = AnyAnyMap`), `IntIntMap`, `IntStrMap`, `IntAnyMap`, `StrIntMap`, `StrStrMap`, and `StrAnyMap`. Starting from `v2.10`, these traditional hash maps and `ListMap` are implemented internally as wrappers over generic `KVMap[K, V]` / `ListKVMap[K, V]`.
2. **Generic map types (`v2.10+`, recommended)**: Recommended for new projects for compile-time type safety and reduced `any` boxing overhead:
   - `KVMap[K comparable, V any]`: Generic hash map corresponding to `HashMap` / `AnyAnyMap`.
   - `ListKVMap[K comparable, V any]`: Generic insertion-ordered map corresponding to `ListMap`.
   - `TreeKVMap[K comparable, V any]`: Generic tree map, a type alias for `gtree.RedBlackKVTree[K, V]`, corresponding to `TreeMap`.
3. **Custom `nil` value checker (`NilChecker`)**: The `gmap` package provides `NewKVMapWithChecker`, `NewKVMapWithCheckerFrom`, `NewListKVMapWithChecker`, and `NewListKVMapWithCheckerFrom`, as well as the instance method `SetNilChecker`. Note that `gmap` does **not** export `NewTreeKVMapWithChecker` or `NewTreeKVMapWithCheckerFrom`; because `TreeKVMap[K, V]` is a type alias of `gtree.RedBlackKVTree[K, V]`, configure a custom checker either by calling `SetNilChecker` on the instance or by constructing via `gtree.NewRedBlackKVTreeWithChecker` / `gtree.NewRedBlackKVTreeWithCheckerFrom`. For the exact method-level trigger matrix across containers, see [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker).
4. **Error-returning lazy-loading methods (`v2.10.3+`)**: `KVMap` and `ListKVMap` provide `GetOrSetFuncWithError`, `GetOrSetFuncLockWithError`, `SetIfNotExistFuncWithError`, and `SetIfNotExistFuncLockWithError`, ensuring failed callbacks do not pollute the map.
:::

**Usage Scenarios**:

Any `map` / hash table / associative array scenario, especially those requiring concurrency safety, insertion-order traversal, or key-sorted traversal.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/gmap"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap](https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap)

## Documentation

- [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker)

## Directory Index

- [Map - Usage](https://goframe.org/en/docs/components/container-gmap-example.md): Basic usage of GoFrame's gmap module, covering v2.10+ generic maps KVMap, ListKVMap, and TreeKVMap, custom NilChecker…
- [Map - Performance](https://goframe.org/en/docs/components/container-gmap-benchmark.md): Performance benchmarks and analysis for GoFrame's gmap containers, including v2.10+ generic KVMap[K, V] refactoring…
- [Map - Methods](https://goframe.org/en/docs/components/container-gmap-funcs.md): Comprehensive method reference for GoFrame's container/gmap module, covering v2.10+ generic map constructors (KVMap,…
