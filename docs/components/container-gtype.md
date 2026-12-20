---
title: "安全类型-gtype"
url: "https://goframe.org/docs/components/container-gtype"
markdown_url: "https://goframe.org/docs/components/container-gtype.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 安全类型-gtype"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架中的并发安全基本类型组件gtype，基于sync/atomic原子操作实现，提供Any、Interface、Bool、Byte、Bytes、Float32、Float64、Int、Int32、Int64、String、Uint、Uint32、Uint64共14个并发安全类型，性能远超互斥锁，适用于高并发状态管理与无锁编程场景。"
keywords: ["GoFrame", "GoFrame框架", "安全类型", "并发编程", "并发安全", "gtype", "基本类型", "atomic操作", "性能优化", "数据类型", "锁机制", "原子操作", "Any", "Interface", "Bool", "Int64", "String"]
---

# 安全类型-gtype

## 基本介绍

并发安全基本类型。

**使用场景**：

`gtype` 使用得非常频繁，任何需要并发安全的场景下都适用。

在普通的并发安全场景中，一个基本类型的变量，特别是一个 `struct` 含有若干属性时，往往使用互斥（读写）锁或者多把（读写）锁来进行安全管理。但这样的使用中，`变量/struct/属性` 的操作性能**十分低下**，且由于互斥锁机制的存在往往使得操作变得相当复杂，必须小心翼翼地维护好 `变量/属性` 的并发安全控制（特别是 `(RW)Mutex`）。

`gtype` 针对于最常用的基本数据类型，提供了对应的并发安全数据类型，便于在并发安全场景下更好地维护变量/属性，开发者无需在 `struct` 中再创建和维护繁琐的 `(RW)Mutex`。由于 `gtype` 维护的是基本类型的并发安全，因此内部基本都使用了 `sync/atomic` 原子操作来维护并发安全性，效率往往会比 `(RW)Mutex` 互斥锁高出数十倍。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gtype"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype)

## 支持的类型列表

`gtype` 共提供了 **14 个并发安全类型**（其中 `Any` 为 `Interface` 的类型别名）及对应的构造函数：

| 并发安全类型 | 对应 Go 类型 | 构造函数 |
| :--- | :--- | :--- |
| `Any`（`= Interface`） | `any` | `New(value ...any) *Any`、`NewAny(value ...any) *Any` |
| `Interface` | `any` | `NewInterface(value ...any) *Interface` |
| `Bool` | `bool` | `NewBool(value ...bool) *Bool` |
| `Byte` | `byte`（`uint8`） | `NewByte(value ...byte) *Byte` |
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
- `gtype` **不包含** `Int8`、`Int16`、`Uint8`、`Uint16` 类型（`uint8` 可直接使用 `Byte`，其他窄整型建议使用 `Int32`/`Uint32` 或 `Int`/`Uint` 替代）。
- `gtype` **不提供**泛型包装类型 `TType[T]`；如需对自定义类型指针执行强类型原子存取，可结合 Go 标准库 `atomic.Pointer[T]` 或使用 `gtype.Any`。
- 各类型完整的方法签名、能力差异（如 `Add` 与 `Cas` 的支持范围）及 `atomic.Value` 使用注意事项，请参阅 [安全类型-方法介绍](https://goframe.org/docs/components/container-gtype-funcs)。
:::

## 相关文档

## 目录导航

- [安全类型-基本使用](https://goframe.org/docs/components/container-gtype-example.md)：介绍GoFrame框架中gtype并发安全基本类型的基本使用方法，涵盖gtype.Int完整导出方法列表、数值类型与引用类型的方法能力差异（Add/Cas）、基础原子读写增减示例以及JSON序列化和反序列化操作，帮助开发者高效构建并发安全…
- [安全类型-性能测试](https://goframe.org/docs/components/container-gtype-benchmark.md)：展示GoFrame框架中container/gtype并发安全类型的性能基准测试源码链接与测试结果，涵盖Int、Int32、Int64、Uint、Bool、String、Bytes、Interface与标准库atomic.Value的Se…
- [安全类型-方法介绍](https://goframe.org/docs/components/container-gtype-funcs.md)：全面梳理GoFrame框架container/gtype组件的全部14个并发安全导出类型（Any、Interface、Bool、Byte、Bytes、Float32、Float64、Int、Int32、Int64、String、Uint、…
