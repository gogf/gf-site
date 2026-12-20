---
title: "集合类型-gset"
url: "https://goframe.org/docs/components/container-gset"
markdown_url: "https://goframe.org/docs/components/container-gset.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 集合类型-gset"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame框架中的集合类型gset，提供不可重复元素集合及可选并发安全开关。涵盖传统内置集合Set、IntSet、StrSet以及v2.10+泛型集合TSet[T comparable]，同时说明NewTSetFrom、NewTSetWithChecker、NewTSetWithCheckerFrom与SetNilChecker自定义空值检查器的使用方式。"
keywords: ["GoFrame", "GoFrame框架", "gset", "集合类型", "并发安全", "元素集合", "Go语言", "集合操作", "集合接口", "泛型集合", "TSet", "Set", "IntSet", "StrSet", "NilChecker", "SetNilChecker"]
---

# 集合类型-gset

## 基本介绍

集合，即不可重复的一组元素，底层基于哈希表（`map[T]struct{}`）实现，支持可选的并发安全参数选项，适用于高并发或单协程场景下的集合去重与集合运算。

`gset` 提供泛型集合（`v2.10+` 推荐）与内置非泛型集合类型：

| 类型 | 元素类型 | 构造函数 | 说明 |
| --- | --- | --- | --- |
| `TSet[T comparable]` | 任意可比较类型 `T`（`v2.10+` 推荐） | `NewTSet`、`NewTSetFrom`、`NewTSetWithChecker`、`NewTSetWithCheckerFrom` | 泛型集合，编译期类型安全，支持 `SetNilChecker` 自定义 `nil` 值检查器 |
| `Set` | `any` | `New`、`NewSet`、`NewFrom` | 通用任意类型集合（`v2.10+` 底层封装 `*TSet[any]`） |
| `IntSet` | `int` | `NewIntSet`、`NewIntSetFrom` | 整型集合（`v2.10+` 底层封装 `*TSet[int]`） |
| `StrSet` | `string` | `NewStrSet`、`NewStrSetFrom` | 字符串集合（`v2.10+` 底层封装 `*TSet[string]`），额外提供不区分大小写的 `ContainsI` 方法 |

:::tip
从 `v2.10` 版本开始，`gset` 提供了泛型集合 `TSet[T comparable]`，推荐在新项目中优先使用：
- 支持通过 `NewTSet`、`NewTSetFrom` 创建泛型集合，或通过 `NewTSetWithChecker`、`NewTSetWithCheckerFrom` 指定自定义 `NilChecker[T]`。
- 支持在运行时调用 `SetNilChecker(nilChecker NilChecker[T])` 动态设置或清除自定义空值检查器（传入 `nil` 恢复默认的 `empty.IsNil` 反射检查）。
- 需注意 `TSet` 中仅 `AddIfNotExist`、`AddIfNotExistFunc`、`AddIfNotExistFuncLock` 会触发 `NilChecker` 拦截空值并返回 `false`，`Add` 不会触发检查。详细说明请参见 [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。
:::

**使用场景**：

集合去重、成员判断以及交集、并集、差集、补集等集合运算场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gset"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gset](https://pkg.go.dev/github.com/gogf/gf/v2/container/gset)

## 相关文档

- [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)

## 目录导航

- [集合类型-基本使用](https://goframe.org/docs/components/container-gset-example.md)：介绍在GoFrame框架中使用集合类型gset的基本操作方法，包括v2.10+泛型集合TSet[T comparable]的创建、集合运算、自定义NilChecker与SetNilChecker及Add与AddIfNotExist*的行为…
- [集合类型-性能测试](https://goframe.org/docs/components/container-gset-benchmark.md)：在GoFrame框架中集合类型的性能测试结果，包含各种数据类型如整数、任意数据类型和字符串的集合操作的基准测试。这些基准测试展示了不同集合操作的性能指标，帮助开发者优化代码性能并在使用GoFrame框架构建高效应用时提高效率。
- [集合类型-方法介绍](https://goframe.org/docs/components/container-gset-funcs.md)：全面介绍GoFrame框架container/gset模块的常用方法，涵盖v2.10+泛型集合TSet[T comparable]的全部构造函数、NilChecker与SetNilChecker自定义空值检查器、DeepCopy深拷贝，以…
