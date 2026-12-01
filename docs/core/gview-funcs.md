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

- [模板函数-基础函数](https://goframe.org/docs/core/gview-funcs-index.md)：详细讲解`Golang`标准库模板引擎的基础函数及`GoFrame`框架的改进，包括逻辑运算函数（`and`、`or`、`not`）、函数调用（`call`、`index`）、输出函数（`print`、`printf`、`println`…
- [模板函数-内置函数](https://goframe.org/docs/core/gview-funcs-builtin.md)：全面介绍`GoFrame`框架`gview`模板引擎的内置函数库，包括数学运算函数（`plus`、`minus`、`times`、`divide`）、HTML处理函数（`text`、`htmlencode`、`htmldecode`）、U…
- [模板函数-自定义函数](https://goframe.org/docs/core/gview-funcs-custom.md)：讲解`GoFrame`框架`gview`模板引擎中自定义模板函数的实现方法，通过`BindFunc`方法将自定义函数全局绑定到视图对象。提供完整示例展示如何定义自定义函数`funcHello`并绑定到模板引擎，支持普通方式和管道方式两种参…
