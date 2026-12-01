---
title: "集合类型-gset"
url: "https://goframe.org/docs/components/container-gset"
markdown_url: "https://goframe.org/docs/components/container-gset.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 集合类型-gset"
published: "2024-10-21"
updated: "2026-01-27"
description: "GoFrame框架中的集合类型gset，其特点是不重复元素集合，支持任意类型的元素。gset提供了并发安全的选项，是一种高效的集合操作工具，适合在Go语言中应用。v2.10版本新增泛型集合TSet，提供类型安全的集合操作。提供了详细的使用方式及接口文档链接，便于开发者查阅。"
keywords: ["GoFrame", "GoFrame框架", "gset", "集合类型", "并发安全", "元素集合", "Go语言", "集合操作", "GoFrame框架", "集合接口", "泛型集合", "TSet"]
---

# 集合类型-gset

## 基本介绍

集合，即不可重复的一组元素，元素项可以为任意类型。

同时， `gset` 支持可选的并发安全参数选项，支持并发安全的场景。

**使用场景**：

集合操作。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gset"
```

**接口文档**： [https://pkg.go.dev/github.com/gogf/gf/v2/container/gset](https://pkg.go.dev/github.com/gogf/gf/v2/container/gset)

**泛型支持**：

从 `v2.10` 版本开始，`gset` 提供了泛型集合类型：
- `TSet[T]`：泛型集合，提供类型安全的集合操作
- 支持 `NewTSetWithChecker` 系列函数，可自定义 `nil` 值检查器
- 推荐在新项目中使用泛型集合，享受编译时类型检查带来的安全性

## 相关文档

## 目录导航

- [集合类型-基本使用](https://goframe.org/docs/components/container-gset-example.md)：在GoFrame框架中使用集合类型及其基本操作方法，包括集合的创建、添加、删除、遍历等，并探讨了交集、差集、并集、补集等高级操作。v2.10版本新增泛型集合TSet，提供类型安全的集合操作。此外，文章还详细解释了包含判断、集合项出栈、子集…
- [集合类型-性能测试](https://goframe.org/docs/components/container-gset-benchmark.md)：在GoFrame框架中集合类型的性能测试结果，包含各种数据类型如整数、任意数据类型和字符串的集合操作的基准测试。这些基准测试展示了不同集合操作的性能指标，帮助开发者优化代码性能并在使用GoFrame框架构建高效应用时提高效率。
- [集合类型-方法介绍](https://goframe.org/docs/components/container-gset-funcs.md)：利用GoFrame库实现集合类型的基本操作方法，包括创建集合、新增元素、集合运算、元素检查与删除、集合迭代等多种功能，还提供了具体的代码示例以帮助理解和应用这些方法。
