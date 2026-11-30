---
title: "Error Code - Built-in Codes"
url: "https://goframe.org/en/docs/core/gerror-code-builtin"
markdown_url: "https://goframe.org/en/docs/core/gerror-code-builtin.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Error Handling / 错误处理-错误码特性"
published: "2024-11-24"
updated: "2024-11-24"
description: "Common built-in error codes provided by the GoFrame framework for developers to use directly. Note that business-used integer error codes should be defined greater than 1000 to avoid conflict with framework-reserved error codes. A link to the error code definition file is provided to help developers better handle and use error codes."
keywords: ["GoFrame framework", "error handling", "built-in error codes", "error code definition", "business error codes", "gcode", "GoFrame", "framework reserved", "error code usage", "integer error codes"]
---

# Error Code - Built-in Codes

The framework predefines some common error codes that developers can use directly:

[https://github.com/gogf/gf/blob/master/errors/gcode/gcode.go](https://github.com/gogf/gf/blob/master/errors/gcode/gcode.go)

:::warning
Please note, if business uses integer error codes, `<1000` error codes are reserved by the framework, and business error codes should be defined as `>1000`.
:::
