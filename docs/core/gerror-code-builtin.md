---
title: "错误处理-内置错误码"
url: "https://goframe.org/docs/core/gerror-code-builtin"
markdown_url: "https://goframe.org/docs/core/gerror-code-builtin.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理 / 错误处理-错误码特性"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍`GoFrame`框架`gcode`组件预定义的常见内置错误码，开发者可直接引用使用。提供错误码定义文件的GitHub链接供查阅。特别强调错误码使用规范：框架预留了小于1000的整型错误码，业务自定义错误码应定义为大于1000的整数，以避免与框架预留错误码冲突，确保错误处理的稳定性和兼容性。"
keywords: ["GoFrame框架", "错误处理", "内置错误码", "错误码定义", "业务错误码", "gcode", "GoFrame", "框架预留", "错误码使用", "整型错误码"]
---

# 错误处理-内置错误码

框架预定义了一些常见的错误码，开发者可直接使用：

[https://github.com/gogf/gf/blob/master/errors/gcode/gcode.go](https://github.com/gogf/gf/blob/master/errors/gcode/gcode.go)

:::warning
需要注意，如果业务使用整型错误码，`<1000`的错误码都被框架预留，业务错误码请定义`>1000`。
:::
