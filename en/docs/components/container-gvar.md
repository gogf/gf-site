---
title: "Generic"
url: "https://goframe.org/en/docs/components/container-gvar"
markdown_url: "https://goframe.org/en/docs/components/container-gvar.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 泛型类型-gvar"
published: "2024-11-24"
updated: "2026-12-18"
description: "GoFrame's container/gvar package provides the runtime dynamic universal variable gvar.Var and the slice wrapper gvar.Vars, wrapping any with built-in gconv dynamic type conversions and optional concurrency safety, while clarifying its distinction from Go compile-time generics and v2.10+ generic containers."
keywords: ["GoFrame", "GoFrame Framework", "gvar", "gvar.Var", "gvar.Vars", "g.Var", "Runtime Dynamic Variable", "Universal Variable", "Generic Type", "Runtime Generics", "Concurrent Safe", "Data Type Conversion", "any", "gconv", "Development Efficiency"]
---

# Generic

## Introduction

`gvar.Var` is a **runtime dynamic universal variable** (historically also referred to as "runtime generics") in `GoFrame`. It wraps an `any` value with rich built-in dynamic type conversion capabilities (powered by `gconv`) to improve development convenience with modest runtime overhead, serving as an enhanced alternative to `any` with an optional concurrency-safety toggle.

:::info Difference from Compile-Time Generics
Go 1.18+ introduced native **compile-time generics**, and `GoFrame v2.10+` provides compile-time type-safe generic containers (such as `garray.TArray[T]`, `gmap.KVMap[K, V]`, `glist.TList[T]`, `gset.TSet[T]`, and `gqueue.TQueue[T]`). Keep their distinct roles in mind:
- **`gvar.Var` (Runtime Dynamic Variable)**: Wraps an arbitrary `any` value at runtime and converts it on demand. It excels when schemas are dynamic, heterogeneous, or require frequent cross-type conversions (e.g., configuration reads, JSON, Redis, or dynamic database values).
- **Compile-Time Generic Containers (`TArray`, `KVMap`, etc.)**: Enforce element types at compile time with zero type assertions and no reflection overhead. Whenever element types are statically known, **prefer compile-time generic containers**.
:::

## Core Types

The `gvar` package exports two primary data types:

1. **`gvar.Var`** (aliased as `g.Var`): A single runtime dynamic universal variable supporting scalar, time, slice, `Map`, and `Struct` conversions, `JSON` marshaling/unmarshaling, and runtime type checks. Create instances via `gvar.New(value, safe...)` or `g.NewVar(value, safe...)`.
2. **`gvar.Vars`** (`type Vars []*Var`): A slice wrapper over `*gvar.Var` providing 16 batch conversion and struct-scanning methods (including `Strings()`, `Ints()`, `Int64s()`, `Bools()`, `Float64s()`, `Interfaces()`, and `Scan()`). It is widely used across `GoFrame` — for example, `gdb.Array` is a type alias for `gvar.Vars`, and multi-element `gredis` commands (such as `HMGet`, `LRange`, and `SMembers`) return `gvar.Vars`.

**Usage Scenarios**:

Scenarios where `any` would otherwise be used, data formats are not fixed, or frequent dynamic type conversions are needed. See [Generic - Precautions](https://goframe.org/en/docs/components/container-gvar-notice) for business modeling guidelines and [Generic - Methods](https://goframe.org/en/docs/components/container-gvar-funcs) for the complete API reference.

**How to Use**:

```go
import "github.com/gogf/gf/v2/container/gvar"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar](https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar)

## Documentation

## Directory Index

- [Generic - Usage](https://goframe.org/en/docs/components/container-gvar-example.md): When using the GoFrame framework, utilize the gvar.Var container for the basic usage of generic types, including basic…
- [Generic - Methods](https://goframe.org/en/docs/components/container-gvar-funcs.md): Complete API reference for GoFrame v2.10.6's container/gvar package, covering gvar.Var creation, read/write,…
- [Generic - Precautions](https://goframe.org/en/docs/components/container-gvar-notice.md): Precautions for using GoFrame's gvar.Var runtime dynamic universal variable. While gvar.Var simplifies dynamic data…
