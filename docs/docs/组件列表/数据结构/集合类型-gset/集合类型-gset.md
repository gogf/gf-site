---
slug: '/docs/components/container-gset'
title: '集合类型-gset'
sidebar_position: 2
hide_title: true
keywords: [GoFrame, GoFrame框架, gset, 集合类型, 并发安全, 元素集合, Go语言, 集合操作, 集合接口, 泛型集合, TSet, Set, IntSet, StrSet, NilChecker, SetNilChecker]
description: '介绍GoFrame框架中的集合类型gset，提供不可重复元素集合及可选并发安全开关。涵盖传统内置集合Set、IntSet、StrSet以及v2.10+泛型集合TSet[T comparable]，同时说明NewTSetFrom、NewTSetWithChecker、NewTSetWithCheckerFrom与SetNilChecker自定义空值检查器的使用方式。'
---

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
- 需注意 `TSet` 中仅 `AddIfNotExist`、`AddIfNotExistFunc`、`AddIfNotExistFuncLock` 会触发 `NilChecker` 拦截空值并返回 `false`，`Add` 不会触发检查。详细说明请参见 [泛型容器-NilChecker与typed nil](../泛型容器-NilChecker与typed-nil.md)。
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

- [泛型容器-NilChecker与typed nil](../泛型容器-NilChecker与typed-nil.md)

import DocCardList from '@theme/DocCardList';

<DocCardList />
