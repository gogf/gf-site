---
title: "Set"
url: "https://goframe.org/en/docs/components/container-gset"
markdown_url: "https://goframe.org/en/docs/components/container-gset.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 集合类型-gset"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of GoFrame's gset container for deduplicated collections with optional concurrency safety. Covers built-in non-generic sets (Set, IntSet, StrSet) as well as v2.10+ generic TSet[T comparable], including NewTSetFrom, NewTSetWithChecker, NewTSetWithCheckerFrom, and runtime SetNilChecker configuration."
keywords: ["GoFrame", "GoFrame Framework", "gset", "Set Type", "Concurrent Safety", "Element Set", "Go Language", "Set Operations", "Set Interface", "Generic Set", "TSet", "Set", "IntSet", "StrSet", "NilChecker", "SetNilChecker"]
---

# Set

## Introduction

A set is a collection of unique (non-repeating) elements backed by a hash table (`map[T]struct{}`). `gset` provides an optional concurrency-safety switch, making it suitable for deduplication and set algebra in both concurrent and single-goroutine scenarios.

`gset` provides both a generic set (`v2.10+`, recommended) and built-in non-generic set types:

| Type | Element Type | Constructors | Description |
| --- | --- | --- | --- |
| `TSet[T comparable]` | Any `comparable` type `T` (`v2.10+`, recommended) | `NewTSet`, `NewTSetFrom`, `NewTSetWithChecker`, `NewTSetWithCheckerFrom` | Generic set with compile-time type safety and custom `NilChecker` support via `SetNilChecker` |
| `Set` | `any` | `New`, `NewSet`, `NewFrom` | General-purpose set for any comparable value (`v2.10+` wraps `*TSet[any]`) |
| `IntSet` | `int` | `NewIntSet`, `NewIntSetFrom` | Integer set (`v2.10+` wraps `*TSet[int]`) |
| `StrSet` | `string` | `NewStrSet`, `NewStrSetFrom` | String set (`v2.10+` wraps `*TSet[string]`), additionally providing case-insensitive `ContainsI` |

:::tip
Starting from `v2.10`, `gset` provides the generic set `TSet[T comparable]`, recommended for new projects:
- Construct generic sets with `NewTSet` or `NewTSetFrom`, or attach a custom `NilChecker[T]` via `NewTSetWithChecker` or `NewTSetWithCheckerFrom`.
- Configure or clear a custom checker at runtime using `SetNilChecker(nilChecker NilChecker[T])` (passing `nil` restores the default `empty.IsNil` reflection check).
- Note that in `TSet`, only `AddIfNotExist`, `AddIfNotExistFunc`, and `AddIfNotExistFuncLock` invoke `NilChecker` to reject nil items (returning `false`); `Add` does not invoke the checker. See [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker) for full details.
:::

**Use Cases**:

Deduplication, membership testing, and set operations (intersection, union, difference, complement).

**Usage**:

```go
import "github.com/gogf/gf/v2/container/gset"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gset](https://pkg.go.dev/github.com/gogf/gf/v2/container/gset)

## Documentation

- [Generic Containers - NilChecker & typed nil](https://goframe.org/en/docs/components/container-generic-nil-checker)

## Directory Index

- [Set - Usage](https://goframe.org/en/docs/components/container-gset-example.md): Usage guide for GoFrame's gset package, covering v2.10+ generic TSet[T comparable] creation, set operations, custom…
- [Set - Performance](https://goframe.org/en/docs/components/container-gset-benchmark.md): Performance test results of collection types in the GoFrame framework, including benchmark tests for set operations…
- [Set - Methods](https://goframe.org/en/docs/components/container-gset-funcs.md): Comprehensive method reference for GoFrame's container/gset module, covering v2.10+ generic TSet[T comparable]…
