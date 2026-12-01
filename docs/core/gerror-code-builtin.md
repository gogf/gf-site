---
title: "错误处理-内置错误码"
url: "https://goframe.org/docs/core/gerror-code-builtin"
markdown_url: "https://goframe.org/docs/core/gerror-code-builtin.md"
locale: "zh-Hans"
version: "2.8.x"
section: "文档"
category: "文档"
published: "2025-03-17"
updated: "2025-03-17"
description: "GoFrame框架提供的常见内置错误码定义，供开发者直接使用。注意，业务使用的整型错误码应定义在大于1000，以避免与框架预留错误码冲突。提供了错误码定义文件的链接，帮助开发者更好地进行错误处理与使用。"
keywords: ["GoFrame框架", "错误处理", "内置错误码", "错误码定义", "业务错误码", "gcode", "GoFrame", "框架预留", "错误码使用", "整型错误码"]
---

# 错误处理-内置错误码

框架预定义了一些常见的错误码，开发者可直接使用：

[https://github.com/gogf/gf/blob/master/errors/gcode/gcode.go](https://github.com/gogf/gf/blob/master/errors/gcode/gcode.go)

:::warning
需要注意，如果业务使用整型错误码， `<1000` 的错误码都被框架预留，业务错误码请定义 `>1000`。
:::
