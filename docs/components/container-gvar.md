---
title: "泛型类型-gvar"
url: "https://goframe.org/docs/components/container-gvar"
markdown_url: "https://goframe.org/docs/components/container-gvar.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 数据结构 / 泛型类型-gvar"
published: "2024-10-21"
updated: "2024-11-11"
description: "GoFrame框架中的gvar类型，它是一种运行时泛型实现，旨在提高开发便捷性和效率。gvar支持内置数据类型转换，并可作为interface{}的替代类型，其与并发安全特性使其在需要频繁数据转换的场景下表现出色。此外，还介绍了gvar类型的使用方式和相关接口文档。"
keywords: ["GoFrame", "GoFrame框架", "gvar", "泛型类型", "运行时泛型", "并发安全", "数据类型转换", "g.Var", "开发效率"]
---

# 泛型类型-gvar

![](https://goframe.org/markdown/cd9ed75865d6b5efe704f58156a42fa4.png)

## 基本介绍

`gvar` 是一种 **运行时泛型** 实现，以较小的运行时开销提高开发便捷性以及研发效率，支持各种内置的数据类型转换，可以作为 `interface{}` 类型的替代数据类型，并且该类型支持并发安全开关。
:::tip
框架同时提供了 `g.Var` 的数据类型，其实也是 `gvar.Var` 数据类型的别名。
:::
**使用场景**：

使用 `interface{}` 的场景，各种不固定数据类型格式，或者需要对变量进行频繁的数据类型转换的场景。

**使用方式**：

```go
import "github.com/gogf/gf/v2/container/gvar"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar](https://pkg.go.dev/github.com/gogf/gf/v2/container/gvar)

## 相关文档

## 目录导航

- [泛型类型-基本使用](https://goframe.org/docs/components/container-gvar-example.md)：在使用GoFrame框架时，利用gvar.Var容器进行泛型类型的基本使用，包括基本类型转换和slice转换。还展示了如何实现JSON格式的数据序列化和反序列化操作，借助GoFrame框架提供的接口，用户能够轻松操作复杂数据结构，实现高效…
- [泛型类型-方法介绍](https://goframe.org/docs/components/container-gvar-funcs.md)：GoFrame框架中的常用方法，包括创建新变量、克隆变量、设置变量、获取变量值等操作。通过示例代码讲解每个方法的使用方式，帮助用户更好地理解和应用这些方法。
- [泛型类型-注意事项](https://goframe.org/docs/components/container-gvar-notice.md)：使用GoFrame框架中的泛型类型的注意事项。尽管泛型提高了开发便捷性，但在复杂业务项目中可能影响长期维护。建议在基础组件和中间件项目中使用泛型，同时明确业务模型的数据类型以发挥编译型语言的优势。
