---
title: "数组类型-garray"
url: "https://goframe.org/docs/components/container-garray"
markdown_url: "https://goframe.org/docs/components/container-garray.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 数组类型-garray"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架garray数组类型模块的功能与选型指南。garray提供并发安全开关控制的普通数组与排序数组，支持数据项唯一性矫正与丰富的切片操作方法。除传统的Array、IntArray、StrArray及Sorted*Array外，v2.10+新增满足comparable约束的泛型数组TArray[T comparable]与SortedTArray[T comparable]，配合gutil.ComparatorT/ComparatorTStr享受编译期类型检查与更优性能。"
keywords: ["GoFrame", "GoFrame框架", "garray", "数组容器", "并发安全", "排序数组", "接口文档", "数据类型", "工具包", "数据项唯一性", "泛型数组", "TArray", "SortedTArray", "comparable", "ComparatorT", "ComparatorTStr"]
---

# 数组类型-garray

## 基本介绍

数组容器，提供普通数组及排序数组，支持数据项唯一性矫正，支持并发安全开关控制（默认 `safe = false`，传入 `true` 开启并发安全）。

**使用场景**：

各类数组、切片与有序列表操作场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/garray"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/garray](https://pkg.go.dev/github.com/gogf/gf/v2/container/garray)

简要说明：

1. `garray` 模块下的对象及方法较多，建议结合 [方法介绍](https://goframe.org/docs/components/container-garray-funcs) 与官方接口文档查阅。
2. 传统非泛型容器支持 `int`、`string`、`any`（`interface{}`）三种常用数据类型。
3. `garray` 支持普通数组和排序数组，普通数组的结构体名称定义为 `*Array` 格式，排序数组的结构体名称定义为 `Sorted*Array` 格式，如下：
   - 普通数组：`Array`、`IntArray`、`StrArray`
   - 排序数组：`SortedArray`、`SortedIntArray`、`SortedStrArray`
   - 传统排序数组 `SortedArray` 需要传入基于 `any` 参数的比较函数 `func(a, b any) int`，可直接使用 `gutil` 包提供的 `ComparatorInt`、`ComparatorString` 等 `Comparator*` 比较方法；`SortedIntArray` 和 `SortedStrArray` 内置默认升序比较器，也支持通过 `NewSortedIntArrayComparator` / `NewSortedStrArrayComparator` 自定义比较函数。
4. 从 `v2.10` 版本开始，`garray` 提供了泛型数组类型（元素类型需满足 `comparable` 约束）：
   - `TArray[T comparable]`：泛型普通数组，提供类型安全的数组操作。
   - `SortedTArray[T comparable]`：泛型排序数组，接收强类型比较函数 `func(a, b T) int`，可直接使用 `gutil.ComparatorT`（适用于 `cmp.Ordered` 有序类型）或 `gutil.ComparatorTStr`（按字符串化字典序比较；当比较函数传 `nil` 时默认回退至 `gutil.ComparatorTStr`）。
   - 注意：`T` 必须满足 Go 的 `comparable` 约束（支持 `==` / `!=` 比较），因此切片（`[]E`）、字典（`map[K]V`）、函数等不可比较类型不能直接作为 `T`，需要时可改用指针类型（如 `*MyStruct`）。
   - 推荐在新项目中使用泛型数组，享受编译期类型检查带来的安全性、避免类型断言开销及更好的 IDE 智能提示。

## 相关文档

## 目录导航

- [数组类型-基本使用](https://goframe.org/docs/components/container-garray-example.md)：详细介绍GoFrame框架garray数组类型的基本使用，涵盖v2.10+推荐的泛型数组TArray[T comparable]与SortedTArray[T comparable]以及传统数组类型。全面演示泛型构造器NewTArrayF…
- [数组类型-方法介绍](https://goframe.org/docs/components/container-garray-funcs.md)：全面介绍GoFrame框架garray数组类型的常用方法，涵盖普通数组（以StrArray为例）、v2.10+泛型数组构造器（TArray[T comparable]与SortedTArray[T comparable]）以及排序数组特有…
