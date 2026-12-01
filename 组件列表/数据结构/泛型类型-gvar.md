---
title: "泛型类型-gvar"
url: "https://goframe.org/组件列表/数据结构/泛型类型-gvar"
markdown_url: "https://goframe.org/组件列表/数据结构/泛型类型-gvar.md"
locale: "zh-Hans"
version: "2.0.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "基本介绍"
---

# 泛型类型-gvar

![](https://goframe.org/markdown/f5bc803ffd0854b9237fc1cfb37f550b.png)

## 基本介绍

`gvar` 是一种 **运行时泛型** 实现，以较小的运行时开销提高开发便捷性以及研发效率，支持各种内置的数据类型转换，可以作为 `interface{}` 类型的替代数据类型，并且该类型支持并发安全开关。

框架同时提供了 `g.Var` 的数据类型，其实也是 `gvar.Var` 数据类型的别名。

**使用场景**：

使用 `interface{}` 的场景，各种不固定数据类型格式，或者需要对变量进行频繁的数据类型转换的场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gvar"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar](https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar)
