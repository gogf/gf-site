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

- [错误处理-常用方法](https://goframe.org/docs/core/gerror-funcs.md)：深入介绍`GoFrame`框架`gerror`组件的常用方法，包括错误创建方法`New/Newf`（创建带堆栈信息的错误）、错误包装方法`Wrap/Wrapf`（构造多级错误链）、以及高级方法`NewSkip/NewSkipf`和`Wra…
- **[错误处理-错误码特性](https://goframe.org/docs/core/gerror-code.md)** (6 篇)：介绍`GoFrame`框架`gcode`组件的错误码特性和使用方法，作为文档导航页面引导开发者学习错误码的接口定义、使用方法、实现方式、扩展功能以及内置错误码列表。通过详细的示例和指南，帮助开发者轻松识别和处理错误，提高代码的可靠性和可维…
- [错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack.md)：深入讲解`GoFrame`框架`gerror`组件的堆栈追溯功能，通过`New`、`Wrap`等方法自动记录错误产生时的完整堆栈信息。介绍`HasStack`判断错误是否包含堆栈、`Stack`获取堆栈信息列表、`Current`获取当前…
- [错误处理-错误比较](https://goframe.org/docs/core/gerror-comparison.md)：详细讲解`GoFrame`框架`gerror`组件的错误比较功能，包括三个核心方法：`Equal`用于完整判断两个错误是否相同（比较错误码和错误信息）；`Is`用于判断错误链中是否包含特定目标错误；`As`用于将错误链中的错误转换为特定类…
- [错误处理-国际化支持](https://goframe.org/docs/core/gerror-i18n.md)：详细介绍`GoFrame`框架`gerror`组件的国际化支持功能（`v2.10.0+`），通过`ITextArgs`接口分离错误消息模板和参数，实现错误信息的多语言翻译。讲解`Text()`、`Args()`方法的使用，并提供国际化处理…
- [错误处理-其他特性](https://goframe.org/docs/core/gerror-other.md)：详细介绍`GoFrame`框架`gerror`组件的高级特性，包括使用`NewWithOption`自定义错误对象创建、`fmt`格式化符号（`%v`、`%+v`等）打印堆栈信息、`glog`日志组件对`gerror`的天然支持，以及通过…
- [错误处理-最佳实践](https://goframe.org/docs/core/gerror-practice.md)：总结`GoFrame`框架`gerror`组件的错误处理最佳实践，重点讲解两个核心要点：使用`%+v`格式化符号打印完整的错误堆栈信息以便调试；在使用`Wrap`方法包裹错误时避免将原错误信息再次打印到错误字符串中，防止错误信息重复显示。…
- [错误处理-性能测试](https://goframe.org/docs/core/gerror-benchmark.md)：提供`GoFrame`框架`gerror`组件各种错误处理方法的基准性能测试结果，包括`New`、`Newf`、`Wrap`、`Wrapf`、`NewSkip`、`NewCode`等常用方法的性能数据。通过详细的`Benchmark`测试…
