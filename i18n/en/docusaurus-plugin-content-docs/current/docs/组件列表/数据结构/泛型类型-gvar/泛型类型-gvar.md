---
slug: '/docs/components/container-gvar'
title: 'Generic'
sidebar_position: 4
hide_title: true
keywords: [GoFrame, GoFrame Framework, gvar, gvar.Var, gvar.Vars, g.Var, Runtime Dynamic Variable, Universal Variable, Generic Type, Runtime Generics, Concurrent Safe, Data Type Conversion, any, gconv, Development Efficiency]
description: "GoFrame's container/gvar package provides the runtime dynamic universal variable gvar.Var and the slice wrapper gvar.Vars, wrapping any with built-in gconv dynamic type conversions and optional concurrency safety, while clarifying its distinction from Go compile-time generics and v2.10+ generic containers."
---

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

Scenarios where `any` would otherwise be used, data formats are not fixed, or frequent dynamic type conversions are needed. See [Generic - Precautions](./泛型类型-注意事项.md) for business modeling guidelines and [Generic - Methods](./泛型类型-方法介绍.md) for the complete API reference.

**How to Use**:

```go
import "github.com/gogf/gf/v2/container/gvar"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar](https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar)

## Documentation

import DocCardList from '@theme/DocCardList';

<DocCardList />
