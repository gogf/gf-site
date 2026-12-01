---
title: "错误处理-错误码特性"
url: "https://goframe.org/docs/core/gerror-code"
markdown_url: "https://goframe.org/docs/core/gerror-code.md"
locale: "zh-Hans"
version: "2.9.x"
section: "文档"
category: "文档"
published: "2026-01-27"
updated: "2026-01-27"
description: "在GoFrame框架中进行错误处理，特别是错误码特性的使用。通过详细的示例和指南，帮助开发者轻松识别和处理错误，提高代码的可靠性和可维护性。这是了解GoFrame框架错误处理机制的重要资源。"
keywords: ["GoFrame", "GoFrame框架", "错误码特性", "错误处理", "Golang", "编程", "Web开发", "软件框架", "开发文档", "技术指南"]
---

# 错误处理-错误码特性

## 文档列表

## 目录导航

- [错误处理-错误码接口](https://goframe.org/docs/core/gerror-code-interface.md)：GoFrame框架中用于错误处理的错误码接口，基本描述了错误码组件gcode的接口化设计和高扩展性。通过实现Code接口，开发者可以自定义错误码。框架提供了默认实现，开发者也可以根据需求自行扩展，实现自己的错误码逻辑。
- [错误处理-错误码使用](https://goframe.org/docs/core/gerror-code-example.md)：在GoFrame框架中使用NewCode和WrapCode方法进行错误处理，通过这些方法可以创建和包裹带有自定义错误码和堆栈信息的error对象。文档提供了基于GoFrame框架的示例代码，帮助开发者更好地理解错误码在程序中的应用。
- [错误处理-错误码扩展](https://goframe.org/docs/core/gerror-code-extension.md)：在GoFrame框架中进行错误处理，尤其是错误码的扩展。通过使用错误码的Detail参数，可以根据业务需求自定义错误码。在具体场景中，我们可以通过WithCode方法灵活地创建新的错误码，并在中间件中进行应用和处理。该解决方案不仅增强了业…
- [错误处理-错误码实现](https://goframe.org/docs/core/gerror-code-custom.md)：在GoFrame框架中自定义实现业务的错误码，通过实现gcode.Code接口，可以定义复杂的错误码；并提供错误处理的代码实例，展示如何使用自定义错误码与中间件结合。
- [错误处理-内置错误码](https://goframe.org/docs/core/gerror-code-builtin.md)：GoFrame框架提供的常见内置错误码定义，供开发者直接使用。注意，业务使用的整型错误码应定义在大于1000，以避免与框架预留错误码冲突。提供了错误码定义文件的链接，帮助开发者更好地进行错误处理与使用。

## 延伸阅读

- [Go开发中如何优雅地使用错误码](https://goframe.org/articles/use-error-code-gracefully-in-golang)
