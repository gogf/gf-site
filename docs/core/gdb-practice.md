---
title: "ORM最佳实践"
url: "https://goframe.org/docs/core/gdb-practice"
markdown_url: "https://goframe.org/docs/core/gdb-practice.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据库ORM / ORM最佳实践"
published: "2024-10-21"
updated: "2024-11-11"
description: "使用GoFrame框架进行数据库操作的最佳实践。GoFrame提供了强大而灵活的数据库组件，支持各种复杂业务项目中的数据库操作。本文档中包含多个最佳实践案例，供开发者参考和学习，帮助您更高效地实现数据库操作。"
keywords: ["GoFrame", "GoFrame框架", "数据库操作", "ORM最佳实践", "数据库组件", "GoFrame数据库", "业务项目", "灵活操作", "最佳实践案例", "参考学习"]
---

# ORM最佳实践

数据库操作往往是业务项目中最复杂的部分， `GoFrame` 的数据库组件其实提供了非常强大和灵活的操作方式，我们在这里提供了一些最佳实践的案例，方便大家参考学习。

## 目录导航

- [利用指针属性和do对象实现灵活的修改接口](https://goframe.org/docs/core/gdb-practice-using-pointer-and-do-for-update-api.md)：介绍如何在GoFrame框架中利用指针类型的请求参数结合gf gen dao生成的do对象实现灵活的局部修改API接口。当请求未传递某个可选字段时指针为nil，do对象在执行Update操作时会自动过滤nil字段，从而优雅地支持单项或多项…
- [复杂类型尽量使用json存储，便于Scan到对象时自动化转换，避免自定义解析](https://goframe.org/docs/core/gdb-practice-using-json-for-complicated-field.md)：在数据库设计中使用JSON格式存储复杂类型数据的优势，主要通过GoFrame框架实现自动化转换，从而简化代码。以产品售卖规格为例，通过定义和使用Go结构体实现数据库的增删查改，避免自定义解析的复杂操作。此外，详细展示了如何在Go应用中进行…
- [查询时避免返回对象初始化及sql.ErrNoRows判断](https://goframe.org/docs/core/gdb-practice-avoid-object-initialization-and-sql-errnorows-error.md)：介绍在使用GoFrame框架ORM执行SQL查询时的最佳实践：避免提前初始化返回的结构体对象，直接传递空指针地址(&out)给Scan方法，并通过out == nil统一判断空结果，从而避免sql.ErrNoRows判断带来的错误处理复杂…
