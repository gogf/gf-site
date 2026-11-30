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

- [错误处理-错误码接口](https://goframe.org/docs/core/gerror-code-interface.md)：全面介绍`GoFrame`框架`gcode`错误码组件的接口化设计和高扩展性。详细讲解`Code`接口的三个核心方法：`Code()`返回错误码的整数值、`Message()`返回错误描述、`Detail()`返回错误详细信息。框架提供默…
- [错误处理-错误码使用](https://goframe.org/docs/core/gerror-code-example.md)：全面讲解`GoFrame`框架`gerror`组件中带错误码的`error`对象创建和操作方法。包括创建方法：`NewCode/NewCodef`用于创建带错误码和堆栈信息的错误对象；包裹方法：`WrapCode/WrapCodef`用于…
- [错误处理-错误码扩展](https://goframe.org/docs/core/gerror-code-extension.md)：详细讲解`GoFrame`框架`gcode`组件的错误码扩展功能，通过`Detail`参数实现复杂业务场景下的错误码自定义。示例展示如何定义包含用户信息的`BizCode`结构体，使用`gcode.WithCode`方法创建带扩展数据的错…
- [错误处理-错误码实现](https://goframe.org/docs/core/gerror-code-custom.md)：详细讲解`GoFrame`框架中如何自定义实现复杂的业务错误码。通过实现`gcode.Code`接口，定义包含`code`、`message`和自定义`detail`的错误码结构体`BizCode`。示例展示了如何定义业务错误码（如`Co…
- [错误处理-内置错误码](https://goframe.org/docs/core/gerror-code-builtin.md)：介绍`GoFrame`框架`gcode`组件预定义的常见内置错误码，开发者可直接引用使用。提供错误码定义文件的GitHub链接供查阅。特别强调错误码使用规范：框架预留了小于1000的整型错误码，业务自定义错误码应定义为大于1000的整数，…

## 延伸阅读

- [Go开发中如何优雅地使用错误码](https://goframe.org/articles/use-error-code-gracefully-in-golang)
