---
title: "安全类型-gtype"
url: "https://goframe.org/docs/components/container-gtype"
markdown_url: "https://goframe.org/docs/components/container-gtype.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 安全类型-gtype"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架中的安全类型gtype，适用于任何需要并发安全的场景。通过提供对最常用基本数据类型的并发安全支持，gtype具备比互斥锁更高的性能，使用atomic原子操作简化并发控制，方便开发者在复杂场景下进行高效的并发编程。"
keywords: ["GoFrame", "安全类型", "并发编程", "并发安全", "gtype", "基本类型", "atomic操作", "性能优化", "数据类型", "锁机制"]
---

# 安全类型-gtype

## 基本介绍

并发安全基本类型。

**使用场景**：

`gtype` 使用得非常频繁，任何需要并发安全的场景下都适用。

在普通的并发安全场景中，一个基本类型的变量，特别是一个 `struct` 含有若干的属性，往往使用互斥(读写)锁或者多把(读写)锁来进行安全管理。 但这样的使用中， `变量/struct/属性` 的操作性能 **十分低下**，且由于互斥锁机制的存在往往使得操作变得相当复杂，必须小心翼翼地维护好 `变量/属性` 的并发安全控制（特别是 `(RW)Mutex`）。

`gtype` 针对于最常用的基本数据类型，提供了对应的并发安全数据类型，便于在并发安全场景下更好地维护变量/属性，开发者无需在 `struct` 中再创建和维护繁琐的 `(RW)Mutex`。由于 `gtype` 维护的是基本类型的并发安全，因此内部基本都使用了 `atomic` 原子操作来维护并发安全性，因此效率往往会比 `(RW)Mutex` 互斥锁高出数十倍。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gtype"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype](https://pkg.go.dev/github.com/gogf/gf/v2/container/gtype)

## 相关文档

## 目录导航

- [安全类型-基本使用](https://goframe.org/docs/components/container-gtype-example.md)：在GoFrame框架中使用gtype模块实现并发安全的基本类型操作。通过示例代码展示了如何创建和操作线程安全的基本类型，如整数类型的增减操作，以及gtype容器类型的JSON序列化和反序列化功能，帮助开发者便捷地管理数据。
- [安全类型-性能测试](https://goframe.org/docs/components/container-gtype-benchmark.md)：展示了GoFrame框架中gtype包的安全类型性能基准测试结果，通过详细测试数据对比，分析不同数据类型的方法执行效率，为Go语言的开发者提供参考，提高并发编程中的数据处理能力。
