---
title: "时间管理-gtime"
url: "https://goframe.org/docs/components/os-gtime"
markdown_url: "https://goframe.org/docs/components/os-gtime.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 时间管理-gtime"
published: "2024-10-21"
updated: "2024-11-13"
description: "gtime模块是GoFrame框架的通用时间管理模块，拓展了Golang标准库time的功能，提供了自定义的日期格式化语法，对PHP的date函数格式有良好兼容性，使PHP开发者在Go中实现时间管理时更加便利。"
keywords: ["GoFrame", "GoFrame框架", "时间管理", "gtime", "日期格式化", "PHP date", "通用时间模块", "时间扩展", "时间日期方法", "自定义格式"]
---

# 时间管理-gtime

## 基本介绍

通用时间管理模块，封装了常用的时间/日期相关的方法，作为标准库 `time` 的功能性扩展，提供了更多的功能特性。支持自定义的日期格式化语法，格式化语法灵感来源于 `PHP` 的 `date` 函数语法 ( [http://php.net/manual/zh/function.date.php](http://php.net/manual/zh/function.date.php) )。
:::tip
`gtime` 的时间格式语法对于熟悉 `PHP` 的开发者来说非常友好。
:::
**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gtime"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime](https://pkg.go.dev/github.com/gogf/gf/v2/os/gtime)

## 相关文档

## 目录导航

- [时间管理-时间格式](https://goframe.org/docs/components/os-gtime-format.md)：GoFrame框架中的时间管理模块，重点讲解gtime.Time对象的时间格式自定义功能。通过对比标准库time.Time的Format方法，gtime提供了Layout方法以实现标准格式日期转换，同时列出了gtime模块支持的各种时间格…
- [时间管理-时间对象](https://goframe.org/docs/components/os-gtime-time.md)：通过GoFrame创建和管理时间对象，包括通过标准库time.Time对象、Unix时间戳、时间字符串等创建gtime.Time对象的方法。同时讲解了如何使用自定义和标准库格式对时间进行格式化，并展示了时间对象的链式操作示例，帮助开发者更…
- [时间管理-工具方法](https://goframe.org/docs/components/os-gtime-common-funcs.md)：使用GoFrame框架进行时间管理工具方法，包括获取当前时间戳、日期和时间设置的方法，如Timestamp、Date和SetTimeZone，以及如何通过StrToTime解析常见时间格式字符串为gtime.Time对象。通过GoFram…
- [时间管理-时区设置](https://goframe.org/docs/components/os-gtime-timezone.md)：使用GoFrame框架中的gtime组件进行全局时区设置，解释SetTimeZone方法的使用限制及注意事项，并提供代码示例展示程序中如何正确管理和转换时间，尤其是在涉及多个时区的业务场景中。
- [时间管理-方法介绍](https://goframe.org/docs/components/os-gtime-funcs.md)：GoFrame框架中与时间管理相关的方法，包括如何创建时间对象、格式化时间、设置时区与获取时间戳等多种功能的实现，可以帮助开发者更加方便地进行时间操作与管理。
