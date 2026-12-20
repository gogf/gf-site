---
title: "字典类型-gmap"
url: "https://goframe.org/docs/components/container-gmap"
markdown_url: "https://goframe.org/docs/components/container-gmap.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 字典类型-gmap"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍GoFrame框架中gmap字典类型容器的设计与选型指南，涵盖传统HashMap（AnyAnyMap）、ListMap、TreeMap以及v2.10+泛型映射KVMap[K comparable, V any]、ListKVMap与TreeKVMap，同时说明并发安全开关、时间复杂度、自定义NilChecker空值检查器与v2.10.3+带错误返回的惰性加载方法。"
keywords: ["GoFrame", "GoFrame框架", "gmap", "map容器", "HashMap", "AnyAnyMap", "TreeMap", "ListMap", "KVMap", "ListKVMap", "TreeKVMap", "NilChecker", "SetNilChecker", "泛型Map", "并发安全", "数据结构", "关联数组"]
---

# 字典类型-gmap

## 基本介绍

支持并发安全开关选项的 `map` 容器，最常用的数据结构。该模块包含多个数据结构的 `map` 容器：`HashMap`（`KVMap`）、`ListMap`（`ListKVMap`）和 `TreeMap`（`TreeKVMap`）。

| 类型 | 泛型对应类型（`v2.10+`） | 数据结构 | 平均复杂度 | 支持排序 | 有序遍历 | 说明 |
| --- | --- | --- | --- | --- | --- | --- |
| `HashMap` / `AnyAnyMap` | `KVMap[K comparable, V any]` | 哈希表 | `O(1)` | 否 | 否 | 高性能读写操作，内存占用较高，随机遍历 |
| `ListMap` | `ListKVMap[K comparable, V any]` | 哈希表+双向链表 | `O(1)` | 否 | 是 | 支持按照写入顺序遍历，内存占用较高 |
| `TreeMap` | `TreeKVMap[K comparable, V any]` | 红黑树 | `O(log N)` | 是 | 是 | 内存占用紧凑，支持键名排序及有序遍历 |

:::tip
1. **传统内置哈希 `map` 类型**：`gmap` 提供了多个以哈希表为基础数据结构的常见类型定义：`AnyAnyMap`（同时提供类型别名 `Map = AnyAnyMap`、`HashMap = AnyAnyMap`）、`IntIntMap`、`IntStrMap`、`IntAnyMap`、`StrIntMap`、`StrStrMap`、`StrAnyMap`。从 `v2.10` 版本开始，这些传统哈希映射及 `ListMap` 均已在底层重构为对泛型 `KVMap[K, V]` / `ListKVMap[K, V]` 的封装。
2. **泛型映射类型（`v2.10+`，推荐）**：推荐在新项目中直接使用泛型映射，获得编译期类型检查并减少 `any` 装箱开销：
   - `KVMap[K comparable, V any]`：泛型哈希映射，对应 `HashMap` / `AnyAnyMap`。
   - `ListKVMap[K comparable, V any]`：泛型有序映射，按插入顺序维护键值对，对应 `ListMap`。
   - `TreeKVMap[K comparable, V any]`：泛型树形映射，是 `gtree.RedBlackKVTree[K, V]` 的类型别名，对应 `TreeMap`。
3. **自定义 `nil` 值检查器（`NilChecker`）**：`gmap` 包为 `KVMap` 与 `ListKVMap` 提供了 `NewKVMapWithChecker`、`NewKVMapWithCheckerFrom`、`NewListKVMapWithChecker`、`NewListKVMapWithCheckerFrom` 构造函数，并支持通过实例方法 `SetNilChecker` 动态配置；需注意 `gmap` 包**不提供** `NewTreeKVMapWithChecker` 系列函数，如需为 `TreeKVMap` 配置自定义检查器，可调用实例方法 `SetNilChecker`，或直接使用 `gtree.NewRedBlackKVTreeWithChecker` / `gtree.NewRedBlackKVTreeWithCheckerFrom`。关于各容器触发 `NilChecker` 的精确方法边界，请参考 [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)。
4. **带错误返回的惰性加载（`v2.10.3+`）**：`KVMap` 与 `ListKVMap` 新增 `GetOrSetFuncWithError`、`GetOrSetFuncLockWithError`、`SetIfNotExistFuncWithError` 与 `SetIfNotExistFuncLockWithError` 方法，回调返回错误时不写入缓存。
:::

**使用场景**：

任何 `map`/哈希表/关联数组使用场景，尤其是并发安全、按插入顺序遍历或按键排序的场景中。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gmap"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap](https://pkg.go.dev/github.com/gogf/gf/v2/container/gmap)

## 相关文档

- [泛型容器-NilChecker与typed nil](https://goframe.org/docs/components/container-generic-nil-checker)

## 目录导航

- [字典类型-基本使用](https://goframe.org/docs/components/container-gmap-example.md)：GoFrame框架下gmap模块的基本使用方法，涵盖v2.10+泛型映射KVMap、ListKVMap、TreeKVMap的类型安全操作、自定义NilChecker空值检查器与SetNilChecker用法、v2.10.3+带错误返回的G…
- [字典类型-性能测试](https://goframe.org/docs/components/container-gmap-benchmark.md)：展示GoFrame框架中gmap字典类型在不同场景下的性能基准测试与分析，包含v2.10+基于泛型KVMap[K, V]重构后的并发安全与非并发安全实测对比（KVMap、IntIntMap、AnyAnyMap、ListKVMap、Tree…
- [字典类型-方法介绍](https://goframe.org/docs/components/container-gmap-funcs.md)：全面介绍GoFrame框架container/gmap模块的常用方法，涵盖v2.10+泛型字典KVMap、ListKVMap、TreeKVMap构造函数与NilChecker/SetNilChecker自定义空值检查器、v2.10.3+带…
