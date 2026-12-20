---
title: "错误处理-错误码特性"
url: "https://goframe.org/docs/core/gerror-code"
markdown_url: "https://goframe.org/docs/core/gerror-code.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理 / 错误处理-错误码特性"
published: "2024-11-05"
updated: "2026-02-11"
description: "介绍`GoFrame`框架`gcode`组件的错误码特性和使用方法，作为文档导航页面引导开发者学习错误码的接口定义、使用方法、实现方式、扩展功能以及内置错误码列表。通过详细的示例和指南，帮助开发者轻松识别和处理错误，提高代码的可靠性和可维护性。延伸阅读提供`Go`开发中优雅使用错误码的最佳实践。"
keywords: ["GoFrame", "GoFrame框架", "错误码特性", "错误处理", "Golang", "编程", "Web开发", "软件框架", "开发文档", "技术指南"]
---

# 错误处理-错误码特性

## 文档列表

## 目录导航

- [错误处理-错误码接口](https://goframe.org/docs/core/gerror-code-interface.md)：全面介绍 `GoFrame` 框架 `gcode` 错误码组件的接口化设计和高扩展性，详细讲解 `Code` 接口的 `Code()`、`Message()`、`Detail() any` 三个核心方法，提供框架默认实现的 `New` 与…
- [错误处理-错误码使用](https://goframe.org/docs/core/gerror-code-example.md)：全面讲解 `GoFrame` 框架 `gerror` 组件中带错误码的 `error` 对象创建与操作方法，涵盖使用 `NewCode`/`NewCodef` 创建带错误码与堆栈信息的错误对象、使用 `WrapCode`/`WrapCod…
- [错误处理-错误码扩展](https://goframe.org/docs/core/gerror-code-extension.md)：详细讲解 `GoFrame` 框架 `gcode` 组件的错误码扩展功能，通过 `Detail` 扩展字段实现复杂业务场景下的错误码定制。结合包含用户信息的 `BizCode` 结构体示例，展示如何使用 `gcode.WithCode`…
- [错误处理-错误码实现](https://goframe.org/docs/core/gerror-code-custom.md)：详细讲解在 `GoFrame` 框架中如何根据复杂业务场景自定义实现错误码体系。通过实现 `gcode.Code` 接口定义包含整型码、提示消息与扩展详情（如字符串业务错误码和对应 HTTP 状态码）的自定义错误码结构体 `BizCode…
- [错误处理-内置错误码](https://goframe.org/docs/core/gerror-code-builtin.md)：完整列出 `GoFrame` 框架 `gcode` 组件中预定义的全部 22 个内置错误码（覆盖从 `CodeNil` 到 `CodeBusinessValidationFailed` 的所有常见系统与业务状态），详述每个内置错误码对应的…

## 延伸阅读

- [Go开发中如何优雅地使用错误码](https://goframe.org/articles/use-error-code-gracefully-in-golang)
