---
title: "Map"
url: "https://goframe.org/en/docs/components/container-gmap"
markdown_url: "https://goframe.org/en/docs/components/container-gmap.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 字典类型-gmap"
published: "2024-11-24"
updated: "2026-01-26"
description: "Basic methods and considerations for using the gmap dictionary type in the GoFrame framework. The gmap module provides various concurrent-safe map data structure options, including HashMap, TreeMap, and ListMap. Suitable for any scenario involving concurrent access and hash table operations in Go applications, and details the performance and characteristics of each type."
keywords: ["GoFrame", "GoFrame Framework", "gmap", "map container", "HashMap", "TreeMap", "ListMap", "concurrent safety", "data structure", "associative array"]
---

# Map

## Introduction

A `map` container with a concurrent safety switch option, the most commonly used data structure. This module includes `map` containers with multiple data structures: `HashMap`, `TreeMap`, and `ListMap`.

| Type | Data Structure | Average Complexity | Supports Sorting | Ordered Traversal | Description |
| --- | --- | --- | --- | --- | --- |
| `HashMap` | Hash Table | `O(1)` | No | No | High performance read/write operation, high memory usage, random traversal |
| `ListMap` | Hash Table + Doubly Linked List | `O(2)` | No | Yes | Supports traversal in the order of insertion, high memory usage |
| `TreeMap` | Red Black Tree | `O(log N)` | Yes | Yes | Compact memory usage, supports key name sorting and ordered traversal |
:::tip
Additionally, the `gmap` module supports defining common types of `map` with hash table as the underlying data structure: `IntIntMap`, `IntStrMap`, `IntAnyMap`, `StrIntMap`, `StrStrMap`, `StrAnyMap`.
:::
**Usage Scenarios**:

Any `map`/hash table/associative array usage scenario, particularly in concurrent safety scenarios.

**Usage Method**:

```go
import "github.com/gogf/gf/v2/container/gmap"
```

**Interface Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap](https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap)

## Documentation

## Directory Index

- [Map - Usage](https://goframe.org/en/docs/components/container-gmap-example.md): Basic usage of the gmap module under the GoFrame framework, including switching operations of concurrent security…
- [Map - Performance](https://goframe.org/en/docs/components/container-gmap-benchmark.md): Detailed testing and analysis of the performance of dictionary types. By comparing the performance of gmap in the…
- [Map - Methods](https://goframe.org/en/docs/components/container-gmap-funcs.md): Various methods of the AnyAnyMap in the GoFrame framework, including operations such as creation, cloning, iteration,…
