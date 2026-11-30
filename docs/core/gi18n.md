---
title: "I18N国际化"
url: "https://goframe.org/docs/core/gi18n"
markdown_url: "https://goframe.org/docs/core/gi18n.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / I18N国际化"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架中的I18N国际化组件，它由gi18n模块实现。通过导入相关模块，开发者能够在软件项目中轻松实现多语言支持，从而提高应用的国际化能力。详细接口文档可通过提供的网址查看，以获得更多技术细节。"
keywords: ["GoFrame", "GoFrame框架", "I18N", "国际化", "gi18n模块", "Go语言", "编程框架", "开源项目", "软件开发", "多语言支持"]
---

# I18N国际化

## 基本介绍

`GoFrame` 框架提供了常用的 `I18N` 国际化组件，由 `gi18n` 模块实现。

**使用方式：**

```go
import "github.com/gogf/gf/v2/i18n/gi18n"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/i18n/gi18n](https://pkg.go.dev/github.com/gogf/gf/v2/i18n/gi18n)

## 相关文档

## 目录导航

- [I18N国际化-配置管理](https://goframe.org/docs/core/gi18n-config.md)：I18N国际化组件是GoFrame框架的核心组件之一，支持多种配置文件格式如xml、ini、yaml、toml等，并兼容多种目录结构和文件格式，开发者可通过配置实现多语言支持。系统自动识别语言文件，支持自定义路径设置，推荐使用标准国际化语…
- [I18N国际化-使用介绍](https://goframe.org/docs/core/gi18n-example.md)：在GoFrame框架中使用i18n国际化功能，包括对象创建、语言设置、常用方法以及与视图引擎的集成。详细描述了通过单例和独立对象管理语言转译的方式，使用SetLanguage和WithLanguage方法进行语言设定，并通过T和Tf方法实…
