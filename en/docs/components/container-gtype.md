---
title: "Safe Type"
url: "https://goframe.org/en/docs/components/container-gtype"
markdown_url: "https://goframe.org/en/docs/components/container-gtype.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / Data Structures / 安全类型-gtype"
published: "2024-11-24"
updated: "2026-12-18"
description: "The concurrency-safe basic types package gtype in the GoFrame framework is built on sync/atomic primitives and provides 14 thread-safe types (Any, Interface, Bool, Byte, Bytes, Float32, Float64, Int, Int32, Int64, String, Uint, Uint32, Uint64) with far higher performance than mutex locks for high-concurrency scenarios."
keywords: ["GoFrame", "GoFrame framework", "safe type", "concurrent programming", "concurrency safety", "gtype", "basic type", "atomic operations", "performance optimization", "data type", "lock mechanism", "sync/atomic", "Any", "Interface", "Bool", "Int64", "String"]
---

# Safe Type

## Introduction

Concurrency-safe basic types.

**Usage Scenarios**:

`gtype` is used very frequently and is suitable for any scenario requiring concurrency safety.

In typical concurrent code, protecting basic-type variables — especially multiple fields inside a `struct` — often relies on mutexes or read-write locks (`sync.Mutex` / `sync.RWMutex`). However, mutex-based synchronization incurs **significantly lower performance** for simple scalar fields and complicates code maintenance because developers must carefully coordinate locking discipline across every access.

`gtype` provides concurrency-safe wrappers for the most commonly used basic data types so developers no longer need to embed and manage cumbersome `(RW)Mutex` locks in structs. Because `gtype` uses `sync/atomic` operations internally, it is often dozens of times faster than mutex-based locking.

**How to Use**:

```go
import "github.com/gogf/gf/v2/container/gtype"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype)

## Supported Types

`gtype` provides **14 concurrency-safe types** (`Any` is a type alias for `Interface`) along with their constructors:

| Safe Type | Underlying Go Type | Constructors |
| :--- | :--- | :--- |
| `Any` (`= Interface`) | `any` | `New(value ...any) *Any`, `NewAny(value ...any) *Any` |
| `Interface` | `any` | `NewInterface(value ...any) *Interface` |
| `Bool` | `bool` | `NewBool(value ...bool) *Bool` |
| `Byte` | `byte` (`uint8`) | `NewByte(value ...byte) *Byte` |
| `Bytes` | `[]byte` | `NewBytes(value ...[]byte) *Bytes` |
| `Float32` | `float32` | `NewFloat32(value ...float32) *Float32` |
| `Float64` | `float64` | `NewFloat64(value ...float64) *Float64` |
| `Int` | `int` | `NewInt(value ...int) *Int` |
| `Int32` | `int32` | `NewInt32(value ...int32) *Int32` |
| `Int64` | `int64` | `NewInt64(value ...int64) *Int64` |
| `String` | `string` | `NewString(value ...string) *String` |
| `Uint` | `uint` | `NewUint(value ...uint) *Uint` |
| `Uint32` | `uint32` | `NewUint32(value ...uint32) *Uint32` |
| `Uint64` | `uint64` | `NewUint64(value ...uint64) *Uint64` |

:::note
- `gtype` does **not** include `Int8`, `Int16`, `Uint8`, or `Uint16` (use `Byte` for `uint8`, and `Int32`/`Uint32` or `Int`/`Uint` for other narrow integer types).
- `gtype` does **not** provide a generic `TType[T]` type; for strongly typed atomic pointer operations on custom types, use Go's standard library `atomic.Pointer[T]` or `gtype.Any`.
- For complete method signatures, the capability matrix (`Add` and `Cas` support per type), and `atomic.Value` caveats, see [Safe Type - Methods](https://goframe.org/en/docs/components/container-gtype-funcs).
:::

## Documentation

## Directory Index

- [Safe Type - Usage](https://goframe.org/en/docs/components/container-gtype-example.md): Basic usage guide for concurrency-safe types in GoFrame's gtype package, including the complete method list of…
- [Safe Type - Performance](https://goframe.org/en/docs/components/container-gtype-benchmark.md): Performance benchmark source links and results for GoFrame's container/gtype concurrency-safe types, comparing Set/Val/…
- [Safe Type - Methods](https://goframe.org/en/docs/components/container-gtype-funcs.md): Complete API reference for all 14 concurrency-safe exported types in GoFrame's container/gtype package (Any, Interface,…
