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

- [ORM结果处理-结果类型](https://goframe.org/docs/core/gdb-result-types.md)：全面介绍GoFrame框架ORM结果处理的核心数据类型，涵盖Value、Array(gvar.Vars)、Record、Result、Map、List以及写操作结果SqlResult的定义与常用方法，详细说明Record/Result转S…
- [ORM结果处理-为空判断](https://goframe.org/docs/core/gdb-result-empty-check.md)：详细讲解在GoFrame框架中进行ORM查询结果的为空判断方法，覆盖Result多条记录集合、Record单条数据记录、Value单列字段值、Array字段值切片以及Struct对象和Struct数组扫描时的nil判断与errors.Is…
- [ORM结果处理-空数组结构返回](https://goframe.org/docs/core/gdb-result-empty-array.md)：在GoFrame框架中处理ORM查询结果，当未查询到数据时，通过初始化空数组避免返回null值，从而增强与前端的友好交互。这种改进可以在数据需要展示于网页时，确保返回格式的预测性与稳定性。
