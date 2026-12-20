---
title: "错误处理"
url: "https://goframe.org/docs/core/gerror"
markdown_url: "https://goframe.org/docs/core/gerror.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2024-10-21"
updated: "2024-11-14"
description: "GoFrame框架提供了强大的错误处理能力，通过gerror组件实现，所有组件在返回错误时带有堆栈信息，方便开发者快速定位问题。使用该框架能有效提升编程效率及程序稳定性。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "gerror", "堆栈信息", "开发者", "接口文档", "统一错误处理", "Go", "编程"]
---

# 错误处理

## 基本介绍

`GoFrame` 框架提供了强大、丰富、统一的错误处理能力，由 `gerror` 组件实现。该组件也是框架统一的错误处理组件，框架所有组件如果存在错误返回时，均带有堆栈信息，方便开发者快速定位问题。

**使用方式**：

```go
import "github.com/gogf/gf/v2/errors/gerror"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror](https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror)

## 相关文档

## 目录导航

- [错误处理-常用方法](https://goframe.org/docs/core/gerror-funcs.md)：深入介绍 `GoFrame` 框架 `gerror` 错误处理组件的常用错误创建与包裹方法，包括创建带堆栈信息的 `New/Newf`、构建多级错误链并继承错误码的 `Wrap/Wrapf`，以及支持自定义忽略调用栈层级的 `NewSki…
- **[错误处理-错误码特性](https://goframe.org/docs/core/gerror-code.md)** (6 篇)：介绍`GoFrame`框架`gcode`组件的错误码特性和使用方法，作为文档导航页面引导开发者学习错误码的接口定义、使用方法、实现方式、扩展功能以及内置错误码列表。通过详细的示例和指南，帮助开发者轻松识别和处理错误，提高代码的可靠性和可维…
- [错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack.md)：深入讲解 `GoFrame` 框架 `gerror` 组件的错误堆栈追溯功能与多层包装下的重复栈帧自动去重机制，展示通过 `New`、`Wrap` 等方法自动记录错误调用链的方式。详细说明 `HasStack`、`Stack`、`Curr…
- [错误处理-错误比较](https://goframe.org/docs/core/gerror-comparison.md)：详细讲解 `GoFrame` 框架 `gerror` 组件的错误比较与类型转换功能，包括完整判断两个错误是否相同的 `Equal` 方法及其 `IEqual` 接口定义、沿错误链匹配目标错误的 `Is` 方法（附已废弃的 `HasErro…
- [错误处理-国际化支持](https://goframe.org/docs/core/gerror-i18n.md)：详细介绍 `GoFrame` 框架 `gerror` 组件自 `v2.9.8` 版本起提供的国际化支持能力，通过 `ITextArgs` 接口将错误消息模板与格式化参数解耦，方便在不同语言环境下先翻译模板再执行格式化。深入辨析 `Text…
- [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface.md)：完整汇总 `GoFrame` 框架错误处理组件 `gerror` 中公开的全部七个自定义错误扩展接口，包括错误比较接口、错误码接口、堆栈信息接口、根因追踪接口、当前层级错误接口、错误解包接口以及消息模板参数接口，深入解析各扩展接口与包级工…
- [错误处理-其他特性](https://goframe.org/docs/core/gerror-other.md)：详细介绍 `GoFrame` 框架 `gerror` 组件的多项高级特性，涵盖使用 `NewWithOption` 与包含 `Args` 参数字段的 `Option` 结构体自定义错误对象创建、通过 `fmt` 格式化符号（`%v`、`%…
- [错误处理-最佳实践](https://goframe.org/docs/core/gerror-practice.md)：总结 `GoFrame` 框架 `gerror` 错误处理组件的核心最佳实践，重点讲解如何通过 `%+v` 格式化输出错误堆栈、理解默认 `brief` 堆栈模式与 `GF_GERROR_STACK_MODE=detail` 详情模式的输…
- [错误处理-性能测试](https://goframe.org/docs/core/gerror-benchmark.md)：提供`GoFrame`框架`gerror`组件各种错误处理方法的基准性能测试结果，包括`New`、`Newf`、`Wrap`、`Wrapf`、`NewSkip`、`NewCode`等常用方法的性能数据。通过详细的`Benchmark`测试…
