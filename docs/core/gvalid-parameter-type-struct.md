---
title: "数据校验-Struct校验"
url: "https://goframe.org/docs/core/gvalid-parameter-type-struct"
markdown_url: "https://goframe.org/docs/core/gvalid-parameter-type-struct.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验 / 数据校验-参数类型 / 数据校验-Struct校验"
published: "2024-11-05"
updated: "2026-02-11"
description: "介绍`GoFrame`框架`gvalid`组件中对Struct类型数据进行校验的功能，作为文档导航页面引导开发者学习Struct校验的基本使用方法和高级特性。通过Struct校验功能，开发者可以更高效地进行输入验证和参数类型检查，确保数据的正确性，提高服务器端的可靠性和安全性。"
keywords: ["数据校验", "Struct校验", "GoFrame", "GoFrame框架", "参数类型", "数据验证", "输入验证", "服务器开发", "后端架构", "参数检查"]
---

# 数据校验-Struct校验

## 目录导航

- [Struct校验-基本使用](https://goframe.org/docs/core/gvalid-parameter-type-struct-example.md)：全面讲解`GoFrame`框架`gvalid`组件中Struct类型数据的校验方法。详细介绍校验tag规则格式：`[属性别名@]校验规则[#错误提示]`，包括属性别名、校验规则（使用`|`组合多个规则）和自定义错误提示的使用。通过完整代码…
- [Struct校验-Assoc关联](https://goframe.org/docs/core/gvalid-parameter-type-struct-assoc.md)：详细讲解`GoFrame`框架`gvalid`组件中`Assoc`方法的使用（`v2.0+`），用于解决结构体属性默认值导致的校验困惑问题。`Assoc`方法使结构体校验严格按照给定的参数进行，而不是按照结构体属性值，避免默认值影响校验结…
