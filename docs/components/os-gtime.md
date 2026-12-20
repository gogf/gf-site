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
- [时间管理-工具方法](https://goframe.org/docs/components/os-gtime-common-funcs.md)：系统介绍 GoFrame 框架中 os/gtime 时间管理组件的常用包级工具方法与时间单位常量，涵盖天、小时、分钟、秒、毫秒、微秒和纳秒时长简写常量、整型与字符串形式的多精度时间戳获取、多格式时间字符串智能解析、扩展支持天单位与小数天数…
- [时间管理-时区设置](https://goframe.org/docs/components/os-gtime-timezone.md)：详细说明在 GoFrame 框架中使用 os/gtime 组件设置进程全局时区与执行单个时间对象时区转换的完整方案，深入解释全局时区只允许设置一次的限制条件、标准库时间包提前初始化问题的产生原因与通过独立引导包在程序入口最先导入的规避做法…
- [时间管理-方法介绍](https://goframe.org/docs/components/os-gtime-funcs.md)：全面介绍 GoFrame 框架中 os/gtime 时间管理组件的核心公开方法与实用示例，系统涵盖时间对象构造系列、自定义与标准库时间格式化及原地转换、多精度时间戳获取与跨时区转换、时间加减与四舍五入截断运算、时间差值与深拷贝克隆、周期起…
