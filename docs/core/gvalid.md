---
title: "数据校验"
url: "https://goframe.org/docs/core/gvalid"
markdown_url: "https://goframe.org/docs/core/gvalid.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 数据校验"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍 GoFrame 框架的 gvalid 数据校验组件，提供数十种内置校验规则、多数据多规则批量校验、自定义错误信息、国际化支持、结构体标签绑定等功能。"
keywords: ["GoFrame", "GoFrame框架", "数据校验", "表单校验", "gvalid", "校验规则", "自定义校验", "国际化", "结构体属性校验", "服务器自动化校验"]
---

# 数据校验

## 基本介绍

GoFrame 框架提供了功能强大、使用便捷、灵活易扩展的数据和表单校验组件，由 `gvalid` 组件实现。`gvalid` 组件实现了非常强大的数据校验功能，内置了数十种常用的校验规则，支持单数据多规则校验、多数据多规则批量校验、自定义错误信息、自定义正则校验、自定义校验规则注册、支持 `i18n` 国际化处理、支持 `struct tag` 规则及提示信息绑定等等特性，是目前功能最强大的 Go 数据校验模块。
:::tip
数据校验设计的灵感来源于经典的 `PHP Laravel` 框架 [https://laravel.com/docs/8.x/validation](https://laravel.com/docs/8.x/validation) 感谢 `Laravel` ❤️
:::
**使用方式**：

```go
import "github.com/gogf/gf/v2/util/gvalid"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid](https://pkg.go.dev/github.com/gogf/gf/v2/util/gvalid)

## 组件特性

`gvalid` 组件具有以下显著特性：

- 内置数十种常见数据校验规则，支持大部分业务场景
- 支持 `Server` 层及命令行组件自动化校验
- 支持基础类型及复杂对象类型参数校验
- 支持顺序校验、灵活的校验结果处理
- 支持自定义校验错误提示
- 支持结构体属性递归校验
- 支持自定义校验规则
- 支持 `I18n` 国际化特性

## 相关文档

## 目录导航

- [数据校验-校验规则](https://goframe.org/docs/core/gvalid-rules.md)：全面介绍 `GoFrame` 框架 `gvalid` 数据校验组件内置的全部 67 项校验规则及其使用方法，涵盖修饰规则（`ci`、`bail`、`foreach`）与功能规则（`required*` 系列、日期时间、数值与容器长度、枚举…
- [数据校验-校验对象](https://goframe.org/docs/core/gvalid-validator.md)：全面介绍 `GoFrame` 框架数据校验组件 `gvalid` 的核心校验对象 `Validator` 及其完整链式操作方法列表。详细说明支持可选静态标签解析缓存开关的 `New(cached ...bool)` 构造方法，逐一解析关联…
- [数据校验-校验结果](https://goframe.org/docs/core/gvalid-result-handling.md)：详细介绍 `GoFrame` 框架数据校验组件 `gvalid` 的校验结果对象与错误处理机制，完整解析 `gvalid.Error` 接口定义的全部导出方法（包括错误码获取、当前错误、错误字符串、首条错误项、首条出错规则、首条错误对象、…
- **[数据校验-参数类型](https://goframe.org/docs/core/gvalid-parameter-type.md)** (5 篇)：介绍`GoFrame`框架`gvalid`组件支持的各种参数类型校验方式，涵盖单数据校验、结构体校验、映射校验等不同场景。本章节作为数据校验参数类型的导航页面，帮助开发者根据实际业务需求选择合适的校验方式，有效处理和验证各种类型的输入数据…
- [数据校验-可选校验](https://goframe.org/docs/core/gvalid-optional-rule.md)：详细讲解 `GoFrame` 框架 `gvalid` 数据校验组件中的可选校验规则使用方法。当校验规则中不包含 `required*` 规则时，对于 `nil` 或空字符串将忽略校验。通过空字符串、空指针属性、空整型属性和 `map` 传…
- [数据校验-递归校验](https://goframe.org/docs/core/gvalid-recursive-validating.md)：详细介绍 `GoFrame` 框架 `gvalid` 数据校验组件的递归校验（嵌套校验）特性。支持对 `struct`、`slice`、`array`、`map` 等复杂数据类型进行自动递归校验，通过多个示例演示嵌套结构体的校验行为，重点…
- [数据校验-跳过校验](https://goframe.org/docs/core/gvalid-skip-validation.md)：详细介绍 `GoFrame` 框架 `gvalid` 数据校验组件内置的两种跳过递归校验机制：结构体字段标签 `nv`（`gtag.NoValidation`）以及 `NoValidation()` 方法接口（`iNoValidation…
- **[数据校验-自定义规则](https://goframe.org/docs/core/gvalid-custom-rules.md)** (3 篇)：介绍`GoFrame`框架`gvalid`组件的自定义校验规则功能，虽然`gvalid`已内置几十种常用校验规则，但在特殊业务场景下开发者可以自定义可重复使用的校验规则。本章节作为自定义规则的导航页面，引导开发者掌握高灵活性、高复用性的校…
- [数据校验-自定义错误](https://goframe.org/docs/core/gvalid-custom-validating-message.md)：详细介绍 `GoFrame` 框架 `gvalid` 数据校验组件自定义错误提示及 `i18n` 国际化配置机制。包含错误消息查找优先级、内置规则全局国际化键名规范 `gf.gvalid.rule.<规则名>` 与兜底键 `gf.gval…
- [数据校验-方法介绍](https://goframe.org/docs/core/gvalid-funcs.md)：全面介绍 `GoFrame` 框架数据校验组件 `gvalid` 的校验对象链式操作方法与全部包级导出函数。详细说明支持可选静态标签解析缓存开关的构造方法 `New(cached ...bool)`，逐一讲解执行校验、对象克隆、国际化消息…
- [数据校验-常见问题](https://goframe.org/docs/core/gvalid-faq.md)：解决使用`GoFrame`框架进行数据校验时，`Struct`默认值对`required`规则的影响及其解决方案。提供三种解决方法：使用指针类型绕过默认值影响、使用组合校验规则弥补默认值影响、以及使用`Assoc`联合校验方法设置联合校验…
