---
slug: '/docs/components/container-garray'
title: 'Array'
sidebar_position: 1
hide_title: true
keywords: [GoFrame, GoFrame Framework, garray, array container, concurrent safe, sorted array, interface documentation, data type, toolkit, data item uniqueness, generic array, TArray, SortedTArray, comparable, ComparatorT, ComparatorTStr]
description: "Comprehensive overview of the garray array container package in the GoFrame framework. garray provides normal arrays and sorted arrays with an optional concurrency-safety switch, uniqueness enforcement, and rich slice operations. Alongside traditional Array, IntArray, StrArray, and Sorted*Array types, v2.10+ introduces generic TArray[T comparable] and SortedTArray[T comparable] containers working with gutil.ComparatorT and gutil.ComparatorTStr for compile-time type safety."
---

## Introduction

Array container providing both normal arrays and sorted arrays, with support for element uniqueness enforcement and an optional concurrency-safety switch (`safe = false` by default; pass `true` to enable concurrency safety).

**Application Scenarios**:

General array, slice, and sorted list operations.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/garray"
```

**Interface Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/garray](https://pkg.go.dev/github.com/gogf/gf/v2/container/garray)

Brief Description:

1. The `garray` package provides a rich set of types and methods; consult both [Methods](./数组类型-方法介绍.md) and the official API documentation.
2. Traditional non-generic containers support three common data types: `int`, `string`, and `any` (`interface{}`).
3. `garray` supports both normal arrays and sorted arrays. Normal arrays follow the `*Array` naming pattern, while sorted arrays follow the `Sorted*Array` pattern:
   - Normal arrays: `Array`, `IntArray`, `StrArray`
   - Sorted arrays: `SortedArray`, `SortedIntArray`, `SortedStrArray`
   - Traditional `SortedArray` requires a comparator `func(a, b any) int`, for which the `gutil` package provides built-in `Comparator*` functions such as `ComparatorInt` and `ComparatorString`. `SortedIntArray` and `SortedStrArray` use ascending order by default and also support custom comparators via `NewSortedIntArrayComparator` / `NewSortedStrArrayComparator`.
4. Starting from `v2.10`, `garray` provides generic array types whose element type must satisfy the `comparable` constraint:
   - `TArray[T comparable]`: Generic normal array offering type-safe operations.
   - `SortedTArray[T comparable]`: Generic sorted array accepting a typed comparator `func(a, b T) int`. You can use `gutil.ComparatorT` (for `cmp.Ordered` types) or `gutil.ComparatorTStr` (lexicographical string comparison; also the fallback default if `nil` is passed).
   - Note: `T` must satisfy Go's `comparable` constraint (supporting `==` / `!=`). Non-comparable types such as slices (`[]E`), maps (`map[K]V`), and functions cannot be used directly as `T`; wrap them or use pointer types (e.g., `*MyStruct`) instead.
   - Generic arrays are recommended for new projects to gain compile-time type checking, avoid type assertions, and enjoy better IDE support.

## Documentation

import DocCardList from '@theme/DocCardList';

<DocCardList />
