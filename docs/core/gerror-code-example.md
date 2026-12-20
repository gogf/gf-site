---
title: "错误处理-错误码使用"
url: "https://goframe.org/docs/core/gerror-code-example"
markdown_url: "https://goframe.org/docs/core/gerror-code-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理 / 错误处理-错误码特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面讲解 `GoFrame` 框架 `gerror` 组件中带错误码的 `error` 对象创建与操作方法，涵盖使用 `NewCode`/`NewCodef` 创建带错误码与堆栈信息的错误对象、使用 `WrapCode`/`WrapCodef` 包裹已有错误并附加错误码、使用 `NewCodeSkip`/`WrapCodeSkip` 跳过指定层数调用堆栈、使用 `Code`/`HasCode` 沿错误链递归提取与校验错误码、使用 `(*Error).SetCode` 动态更新错误码，以及通过自定义错误码扩展接口 `gerror.ICode` 无缝接入框架错误处理生态。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "错误码", "堆栈信息", "NewCode", "NewCodef", "NewCodeSkip", "WrapCode", "WrapCodef", "WrapCodeSkip", "HasCode", "SetCode", "ICode", "error", "gerror", "gcode"]
---

# 错误处理-错误码使用

## 创建带错误码的 `error`

### `NewCode/NewCodef`

- 说明：功能同 `New/Newf` 方法，用于创建一个带错误码与堆栈信息的 `error` 对象。其中 `NewCode` 的 `text` 为可选可变参数，传入多个字符串时会以 `", "` 拼接；若省略 `text`，调用 `err.Error()` 时会自动回退返回 `code.Message()`。
- 格式：

    ```go
    // NewCode creates and returns an error that has error code and given text.
    func NewCode(code gcode.Code, text ...string) error

    // NewCodef returns an error that has error code and formats as the given format and args.
    func NewCodef(code gcode.Code, format string, args ...any) error
    ```

- 示例：

    ```go
    func ExampleNewCode() {
        err := gerror.NewCode(gcode.New(10000, "", nil), "My Error")
        fmt.Println(err.Error())
        fmt.Println(gerror.Code(err))

        // Output:
        // My Error
        // 10000
    }

    func ExampleNewCodef() {
        err := gerror.NewCodef(gcode.New(10000, "", nil), "It's %s", "My Error")
        fmt.Println(err.Error())
        fmt.Println(gerror.Code(err).Code())

        // Output:
        // It's My Error
        // 10000
    }
    ```

### `WrapCode/WrapCodef`

- 说明：功能同 `Wrap/Wrapf` 方法，用于包裹其他 `error` 对象以构造多级错误信息并记录堆栈，同时附加指定的 `gcode.Code` 错误码。若传入的 `err` 为 `nil`，则直接返回 `nil`。
- 格式：

    ```go
    // WrapCode wraps error with code and text.
    // It returns nil if given err is nil.
    func WrapCode(code gcode.Code, err error, text ...string) error

    // WrapCodef wraps error with code and format specifier.
    // It returns nil if given `err` is nil.
    func WrapCodef(code gcode.Code, err error, format string, args ...any) error
    ```

- 示例：

    ```go
    func ExampleWrapCode() {
        err1 := errors.New("permission denied")
        err2 := gerror.WrapCode(gcode.New(10000, "", nil), err1, "Custom Error")
        fmt.Println(err2.Error())
        fmt.Println(gerror.Code(err2).Code())

        // Output:
        // Custom Error: permission denied
        // 10000
    }

    func ExampleWrapCodef() {
        err1 := errors.New("permission denied")
        err2 := gerror.WrapCodef(gcode.New(10000, "", nil), err1, "It's %s", "Custom Error")
        fmt.Println(err2.Error())
        fmt.Println(gerror.Code(err2).Code())

        // Output:
        // It's Custom Error: permission denied
        // 10000
    }
    ```

### `NewCodeSkip/NewCodeSkipf`

- 说明：功能同 `NewCode/NewCodef`，用于创建一个带错误码的 `error` 对象，但通过 `skip` 参数忽略部分堆栈信息（从当前调用方法位置向上跳过 `skip` 层调用帧）。常用于封装统一的业务错误构造方法，避免堆栈中出现多余的工具函数层。
- 格式：

    ```go
    // NewCodeSkip creates and returns an error which has error code and is formatted from given text.
    // The parameter `skip` specifies the stack callers skipped amount.
    func NewCodeSkip(code gcode.Code, skip int, text ...string) error

    // NewCodeSkipf returns an error that has error code and formats as the given format and args.
    // The parameter `skip` specifies the stack callers skipped amount.
    func NewCodeSkipf(code gcode.Code, skip int, format string, args ...any) error
    ```

### `WrapCodeSkip/WrapCodeSkipf`

- 说明：功能同 `WrapCode/WrapCodef`，用于包裹一个带错误码的 `error` 对象，但通过 `skip` 参数忽略部分堆栈信息（从当前调用方法位置向上跳过 `skip` 层调用帧）。若传入的 `err` 为 `nil`，则直接返回 `nil`。
- 格式：

    ```go
    // WrapCodeSkip wraps error with code and text.
    // It returns nil if given err is nil.
    // The parameter `skip` specifies the stack callers skipped amount.
    func WrapCodeSkip(code gcode.Code, skip int, err error, text ...string) error

    // WrapCodeSkipf wraps error with code and text that is formatted with given format and args.
    // It returns nil if given err is nil.
    // The parameter `skip` specifies the stack callers skipped amount.
    func WrapCodeSkipf(code gcode.Code, skip int, err error, format string, args ...any) error
    ```

## `Code`

- 说明：获取错误对象中的错误码。当 `err == nil` 时返回 `gcode.CodeNil`；若当前错误实现了 `gerror.ICode` 接口则调用其 `Code()` 方法（对于 `*gerror.Error`，当当前层级错误码为 `gcode.CodeNil` 时会自动沿错误链递归查找下一层错误码）；若当前错误未实现 `ICode` 但实现了 `gerror.IUnwrap`，则会递归调用 `Code(e.Unwrap())` 向下追溯。当整条错误链均不带有错误码时，返回预定义的 `gcode.CodeNil`。
- 格式：

    ```go
    // Code returns the error code of `current error`.
    // It returns `CodeNil` if it has no error code neither it does not implement interface Code.
    func Code(err error) gcode.Code
    ```

- 示例：

    ```go
    func ExampleCode() {
        err1 := gerror.NewCode(gcode.CodeInternalError, "permission denied")
        err2 := gerror.Wrap(err1, "operation failed")
        fmt.Println(gerror.Code(err1))
        fmt.Println(gerror.Code(err2))

        // Output:
        // 50:Internal Error
        // 50:Internal Error
    }
    ```

## `HasCode`

- 说明：该方法判断给定的错误对象中是否包含指定的错误码。与 `Code` 方法类似，该方法会沿错误链（`IUnwrap`）向下追溯查找各级错误是否匹配指定错误码。
- 格式：

    ```go
    // HasCode checks and reports whether `err` has `code` in its chaining errors.
    func HasCode(err error, code gcode.Code) bool
    ```

- 示例：

    ```go
    func ExampleHasCode() {
        err1 := gerror.NewCode(gcode.CodeInternalError, "permission denied")
        err2 := gerror.Wrap(err1, "operation failed")
        fmt.Println(gerror.HasCode(err1, gcode.CodeOK))
        fmt.Println(gerror.HasCode(err2, gcode.CodeInternalError))

        // Output:
        // false
        // true
    }
    ```

## `(*Error).SetCode`

- 说明：`*gerror.Error` 结构体提供了 `SetCode` 方法，用于在错误对象创建后动态修改或补充其内部的 `gcode.Code` 错误码（若接收者为 `nil`，调用将安全忽略）。
- 格式：

    ```go
    // SetCode updates the internal code with given code.
    func (err *Error) SetCode(code gcode.Code)
    ```

- 示例：

    ```go
    package main

    import (
        "fmt"

        "github.com/gogf/gf/v2/errors/gcode"
        "github.com/gogf/gf/v2/errors/gerror"
    )

    func main() {
        err := gerror.New("invalid user id")
        fmt.Println("Before:", gerror.Code(err))

        var e *gerror.Error
        if gerror.As(err, &e) {
            e.SetCode(gcode.CodeInvalidParameter)
        }
        fmt.Println("After:", gerror.Code(err))
    }
    ```

    执行后，输出示例：

    ```text
    Before: -1
    After: 53:Invalid Parameter
    ```

## 自定义错误码扩展接口 `ICode`

`gerror.Code` 与 `gerror.HasCode` 面向接口设计，并不强依赖 `*gerror.Error` 具体类型。`gerror` 包公开了 `ICode` 接口（源码位于 `errors/gerror/gerror.go`）：

```go
// ICode is the interface for Code feature.
type ICode interface {
    error
    Code() gcode.Code
}
```

如果项目中定义了自定义错误结构体，只需实现 `Code() gcode.Code` 方法即可无缝接入 `gerror.Code`、`gerror.HasCode` 以及 `ghttp` 响应中间件等框架能力。关于 `gerror` 的全部扩展接口，可参阅 [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)。
