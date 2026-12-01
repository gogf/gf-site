---
title: "ORM结果处理"
url: "https://goframe.org/docs/core/gdb-result"
markdown_url: "https://goframe.org/docs/core/gdb-result.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM结果处理"
published: "2024-11-01"
updated: "2024-11-11"
description: "使用GoFrame框架中提供的功能进行ORM结果的处理，详细讲解了数据库结果的检索与转换过程，帮助开发者更高效地进行数据操作与管理，提升Web应用的开发效率。"
keywords: ["GoFrame", "GoFrame框架", "ORM结果处理", "数据库处理", "gdb", "数据检索", "结果转换", "SQL查询", "数据操作", "Web开发"]
---

# ORM结果处理

## 目录导航

- [ORM结果处理-结果类型](https://goframe.org/docs/core/gdb-result-types.md)：GoFrame框架中ORM结果处理的几种结果类型，包括Value、Record和Result的数据结构定义。通过示例详细讲解了如何将数据表记录转换为struct对象，以及Result/Record类型在特定字段检索场景下的应用。
- [ORM结果处理-为空判断](https://goframe.org/docs/core/gdb-result-empty-check.md)：使用GoFrame框架进行ORM结果处理中的为空判断。包括处理数据集合、多条数据记录、数据字段值，以及Struct对象和Struct数组的结果处理方法。通过使用IsEmpty和IsNil等方法，可以轻松地判断查询结果是否为空。
- [ORM结果处理-空数组结构返回](https://goframe.org/docs/core/gdb-result-empty-array.md)：在GoFrame框架中处理ORM查询结果，当未查询到数据时，通过初始化空数组避免返回null值，从而增强与前端的友好交互。这种改进可以在数据需要展示于网页时，确保返回格式的预测性与稳定性。
