---
title: "错误处理-常用方法"
url: "https://goframe.org/docs/core/gerror-funcs"
markdown_url: "https://goframe.org/docs/core/gerror-funcs.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "深入介绍 `GoFrame` 框架 `gerror` 错误处理组件的常用错误创建与包裹方法，包括创建带堆栈信息的 `New/Newf`、构建多级错误链并继承错误码的 `Wrap/Wrapf`，以及支持自定义忽略调用栈层级的 `NewSkip/NewSkipf` 与 `WrapSkip/WrapSkipf`，帮助开发者高效管理与定位错误。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "gerror", "错误创建", "错误包装", "New", "Newf", "Wrap", "Wrapf", "NewSkip", "NewSkipf", "WrapSkip", "WrapSkipf", "堆栈信息", "错误码", "NewWithOption"]
---

# 错误处理-常用方法

本章节仅介绍 `gerror` 组件最常用的错误创建与包裹方法，完整的接口列表请参考官方文档：[https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror](https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror)。

如果需要创建带错误码的错误对象（如 `NewCode*` / `WrapCode*`），请参考 [错误处理-错误码使用](https://goframe.org/docs/core/gerror-code-example)；如需通过配置项灵活控制堆栈与错误码，请参考 [错误处理-其他特性](https://goframe.org/docs/core/gerror-other) 中的 `NewWithOption`；如需了解自定义错误扩展接口，请参考 [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)。

## `New/Newf`

- 说明：用于创建一个自定义错误信息的 `error` 对象，并包含堆栈信息。
- 格式：

    ```go
    // New creates and returns an error which is formatted from given text.
    func New(text string) error

    // Newf returns an error that formats as the given format and args.
    func Newf(format string, args ...any) error
    ```

## `Wrap/Wrapf`

- 说明：用于包裹其他错误 `error` 对象，构造成多级的错误信息，包含堆栈信息。如果传入的 `err` 为 `nil`，则直接返回 `nil`；同时会自动继承被包裹错误对象的错误码。
- 格式：

    ```go
    // Wrap wraps error with text. It returns nil if given err is nil.
    // Note that it does not lose the error code of wrapped error, as it inherits the error code from it.
    func Wrap(err error, text string) error

    // Wrapf returns an error annotating err with a stack trace at the point Wrapf is called, and the format specifier.
    // It returns nil if given `err` is nil.
    // Note that it does not lose the error code of wrapped error, as it inherits the error code from it.
    func Wrapf(err error, format string, args ...any) error
    ```

## `NewSkip/NewSkipf`

- 说明：用于创建一个自定义错误信息的 `error` 对象，并且忽略部分堆栈信息（按照当前调用方法位置往上忽略 `skip` 层）。属于高级功能，一般用于封装公共错误处理函数，普通业务开发中较少直接使用。
- 格式：

    ```go
    // NewSkip creates and returns an error which is formatted from given text.
    // The parameter `skip` specifies the stack callers skipped amount.
    func NewSkip(skip int, text string) error

    // NewSkipf returns an error that formats as the given format and args.
    // The parameter `skip` specifies the stack callers skipped amount.
    func NewSkipf(skip int, format string, args ...any) error
    ```

## `WrapSkip/WrapSkipf`

- 说明：类似于 `Wrap/Wrapf` 方法，但会忽略部分堆栈信息（按照当前调用方法位置往上忽略 `skip` 层），同样会在 `err` 为 `nil` 时返回 `nil` 并继承原错误码。
- 格式：

    ```go
    // WrapSkip wraps error with text. It returns nil if given err is nil.
    // The parameter `skip` specifies the stack callers skipped amount.
    // Note that it does not lose the error code of wrapped error, as it inherits the error code from it.
    func WrapSkip(skip int, err error, text string) error

    // WrapSkipf wraps error with text that is formatted with given format and args. It returns nil if given err is nil.
    // The parameter `skip` specifies the stack callers skipped amount.
    // Note that it does not lose the error code of wrapped error, as it inherits the error code from it.
    func WrapSkipf(skip int, err error, format string, args ...any) error
    ```

## 相关文档

- [错误处理-错误码使用](https://goframe.org/docs/core/gerror-code-example)（`NewCode*` / `WrapCode*` 等带错误码创建与包裹方法）
- [错误处理-其他特性](https://goframe.org/docs/core/gerror-other)（`NewWithOption` 自定义错误创建与格式化输出）
- [错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack)
- [错误处理-错误比较](https://goframe.org/docs/core/gerror-comparison)
- [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)
