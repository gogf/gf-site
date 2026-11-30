---
title: "数据校验-Map校验"
url: "https://goframe.org/docs/core/gvalid-parameter-type-map"
markdown_url: "https://goframe.org/docs/core/gvalid-parameter-type-map.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验 / 数据校验-参数类型 / 数据校验-Map校验"
published: "2024-11-05"
updated: "2026-02-11"
description: "介绍`GoFrame`框架`gvalid`组件中Map类型数据的校验方法，作为文档导航页面引导开发者学习Map校验的基本使用方法和校验顺序性。通过`GoFrame`框架，开发者可以轻松实现对Map类型输入数据的验证，确保数据的有效性和完整性，提升应用程序的安全性和可靠性。"
keywords: ["GoFrame", "数据校验", "Map校验", "参数校验", "GoFrame框架", "验证规则", "输入验证", "数据完整性", "Golang", "开发框架"]
---

# 数据校验-Map校验

## 目录导航

- [Map校验-基本使用](https://goframe.org/docs/core/gvalid-parameter-type-map-example.md)：详细讲解`GoFrame`框架`gvalid`组件中对Map类型数据进行校验的基本使用方法。包括两个实用示例：使用默认错误提示进行校验，以及使用自定义错误提示进行校验。展示如何定义`rules`和`messages`参数，对`passpo…
- [Map校验-校验顺序性](https://goframe.org/docs/core/gvalid-parameter-type-map-sequence.md)：详细讲解`GoFrame`框架`gvalid`组件中实现Map校验顺序性的方法。由于`Golang`中`map`类型无序性导致校验结果随机，通过将`rules`参数类型修改为`[]string`切片类型，并按照`字段@规则#错误提示`的格…
