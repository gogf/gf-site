---
title: "模板引擎-模板函数"
url: "https://goframe.org/docs/core/gview-funcs"
markdown_url: "https://goframe.org/docs/core/gview-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 模板引擎 / 模板引擎-模板函数"
published: "2024-11-05"
updated: "2026-02-11"
description: "介绍`GoFrame`框架`gview`模板引擎的模板函数系统，作为文档导航页面引导开发者掌握模板函数的使用。涵盖基础函数、内置函数和自定义函数三大类别，通过丰富的模板函数实现动态模板渲染和视图处理，支持函数扩展提升Web应用程序开发的灵活性和效率。"
keywords: ["GoFrame", "GoFrame框架", "模板引擎", "模板函数", "文档页面", "前端开发", "动态模板", "视图渲染", "函数扩展", "编程指南"]
---

# 模板引擎-模板函数

## 目录导航

- [模板函数-基础函数](https://goframe.org/docs/core/gview-funcs-index.md)：详细讲解 `GoFrame` 框架 `gview` 模板引擎支持的 `Golang` 标准库基础语法与基础模板函数及框架改进，包括管道传参、逻辑运算函数（`and`、`or`、`not`）、函数调用与索引长度函数（`call`、`inde…
- [模板函数-内置函数](https://goframe.org/docs/core/gview-funcs-builtin.md)：全面介绍 GoFrame 框架 gview 模板引擎注册的内置模板函数，涵盖可变多参数算术运算（plus、minus、times、divide 及管道传参顺序与除零行为）、HTML 与 URL 编解码（text、htmlencode、ht…
- [模板函数-自定义函数](https://goframe.org/docs/core/gview-funcs-custom.md)：详细讲解 `GoFrame` 框架 `gview` 模板引擎中自定义模板函数的注册与使用方法，包括单个绑定的 `BindFunc` 与通过 `gview.FuncMap` 批量绑定的 `BindFuncMap` 方法。说明自定义模板函数支…
