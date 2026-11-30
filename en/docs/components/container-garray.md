---
title: "Array"
url: "https://goframe.org/en/docs/components/container-garray"
markdown_url: "https://goframe.org/en/docs/components/container-garray.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 数组类型-garray"
published: "2024-11-24"
updated: "2024-11-27"
description: "Array type garray in the GoFrame framework and its basic functions. Through the garray module, users can use concurrency-safe array containers, supporting regular arrays and sorted arrays, providing data item uniqueness correction, int/string/interface{} data type support, and detailed interface documentation."
keywords: ["GoFrame", "GoFrame Framework", "garray", "array container", "concurrent safe", "sorted array", "interface documentation", "data type", "toolkit", "data item uniqueness"]
---

# Array

## Introduction

Array container that provides regular arrays and sorted arrays, supporting data item uniqueness correction and concurrency-safe toggle control.

**Application Scenarios**:

Array operations.

**Usage**:

```go
import "github.com/gogf/gf/v2/container/garray"
```

**Interface Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/garray](https://pkg.go.dev/github.com/gogf/gf/v2/container/garray)

Brief Description:

1. There are many objects and methods under the `garray` module, so it is recommended to look carefully at the interface documentation.
2. `garray` supports the three common data types: `int`, `string`, `interface{}`.
3. `garray` supports both regular arrays and sorted arrays. The structure name of a regular array is defined in the format `*Array`, and the structure name of a sorted array is defined in the format `Sorted*Array`, as follows:
   - `Array`, `intArray`, `StrArray`
   - `SortedArray`, `SortedIntArray`, `SortedStrArray`
   - Among them, the sorted array `SortedArray` requires a given sorting comparison method, and many `Comparator*` comparison methods are also defined in the toolkit `gutil`.

## Documentation

## Directory Index

- [Array - Usage](https://goframe.org/en/docs/components/container-garray-example.md): Using array types in the GoFrame framework, including creating concurrency-safe arrays, sorted arrays, array traversal…
- [Array - Methods](https://goframe.org/en/docs/components/container-garray-funcs.md): Methods for handling array types using the GoFrame framework, including commonly used methods such as Append, At, Chunk…
