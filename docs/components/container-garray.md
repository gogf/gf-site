---
title: "数组类型-garray"
url: "https://goframe.org/docs/components/container-garray"
markdown_url: "https://goframe.org/docs/components/container-garray.md"
locale: "zh-Hans"
version: "2.8.x"
section: "文档"
category: "文档"
published: "2025-03-17"
updated: "2025-03-17"
description: "GoFrame框架中的数组类型garray及其基本功能。通过garray模块，用户能够使用并发安全的数组容器，支持普通数组与排序数组，提供对数据项唯一性矫正、int/string/interface{}数据类型的支持及详细的接口文档等功能。"
keywords: ["GoFrame", "GoFrame框架", "garray", "数组容器", "并发安全", "排序数组", "接口文档", "数据类型", "工具包", "数据项唯一性"]
---

# 数组类型-garray

## 基本介绍

数组容器，提供普通数组，及排序数组，支持数据项唯一性矫正，支持并发安全开关控制。

**使用场景**：

数组操作。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/garray"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/garray](https://pkg.go.dev/github.com/gogf/gf/v2/container/garray)

简要说明：

1. `garray` 模块下的对象及方法较多，建议仔细看看接口文档。
2. `garray` 支持 `int`/ `string`/ `interface{}` 三种常用的数据类型。
3. `garray` 支持普通数组和排序数组，普通数组的结构体名称定义为 `*Array` 格式，排序数组的结构体名称定义为 `Sorted*Array` 格式，如下：
   - `Array`, `intArray`, `StrArray`
   - `SortedArray`, `SortedIntArray`, `SortedStrArray`
   - 其中排序数组 `SortedArray`，需要给定排序比较方法，在工具包 `gutil` 中也定义了很多 `Comparator*` 比较方法

## 相关文档

## 目录导航

- [数组类型-基本使用](https://goframe.org/docs/components/container-garray-example.md)：在 GoFrame 框架中使用数组类型，包括创建并发安全的数组、排序数组、数组遍历与修改以及数组的随机获取和出栈操作。通过示例代码演示了基本的数组操作，提供了数组的排序、过滤及翻转等高级用法，帮助开发者更好地理解和掌握 GoFrame 框…
- [数组类型-方法介绍](https://goframe.org/docs/components/container-garray-funcs.md)：使用GoFrame框架处理数组类型的方法，包括Append、At、Chunk等常用方法。您将学习如何在数组中添加、访问元素，分割数组，清除数据，克隆数组及判定数组状态的方法。每个方法配有具体示例帮助理解和应用。
