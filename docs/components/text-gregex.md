---
title: "正则表达式-gregex"
url: "https://goframe.org/docs/components/text-gregex"
markdown_url: "https://goframe.org/docs/components/text-gregex.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 文本处理 / 正则表达式-gregex"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架中gregex库的基本功能和用法。gregex是对标准库regexp的封装，提供了简化的正则表达式使用方式，并通过解析缓存设计优化了执行效率，使得正则操作更加高效便捷。"
keywords: ["GoFrame", "GoFrame框架", "gregex", "正则表达式", "正则库", "正则解析", "解析缓存", "执行效率", "项目文档", "golang"]
---

# 正则表达式-gregex

## 基本介绍

`gregex` 提供了对正则表达式的支持，底层是对标准库 `regexp` 的封装，极大地简化了正则的使用，并采用了解析缓存设计，提高了执行效率。

**使用方式：**

```go
import "github.com/gogf/gf/v2/text/gregex"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/text/gregex](https://pkg.go.dev/github.com/gogf/gf/v2/text/gregex)

## 相关文档

## 目录导航

- [正则表达式-基本使用](https://goframe.org/docs/components/text-gregex-example.md)：展示了如何在GoFrame框架中使用正则表达式进行基本的文本匹配操作。通过一个简单的示例代码，您可以了解如何提取和处理字符串中的信息，是开发者进行文本处理的重要参考。
- [正则表达式-方法介绍](https://goframe.org/docs/components/text-gregex-funcs.md)：使用GoFrame框架进行正则表达式匹配，包括了IsMatch、Match、MatchAll等常用方法，并提供了函数定义和示例。GoFrame框架以其高效的执行性能被用于多种正则处理场景，本文档通过具体示例教学，帮助您更好地理解和应用这些…
