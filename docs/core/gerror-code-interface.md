---
title: "错误处理-错误码接口"
url: "https://goframe.org/docs/core/gerror-code-interface"
markdown_url: "https://goframe.org/docs/core/gerror-code-interface.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理 / 错误处理-错误码特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍 `GoFrame` 框架 `gcode` 错误码组件的接口化设计和高扩展性，详细讲解 `Code` 接口的 `Code()`、`Message()`、`Detail() any` 三个核心方法，提供框架默认实现的 `New` 与 `WithCode` 构造函数签名和示例，并说明默认实现支持 `fmt.Stringer` 的字符串格式化规则及自定义错误码接入方式。"
keywords: ["GoFrame", "GoFrame框架", "gcode", "gerror", "错误处理", "错误码接口", "Code", "New", "WithCode", "Detail", "Message", "fmt.Stringer", "ICode", "高扩展性", "自定义错误码", "接口化设计"]
---

# 错误处理-错误码接口

## 基本介绍

前面章节主要介绍了 `gerror` 组件的错误管理能力，本部分将重点讲解 `gcode` 组件的使用。`gcode` 组件用于扩展 `gerror` 组件的能力，提供统一的错误码特性；其采用面向接口的设计，具备良好的扩展性（与 `gerror.ICode` 扩展接口配合使用，详见 [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)）。

**使用方式**：

```go
import "github.com/gogf/gf/v2/errors/gcode"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/errors/gcode](https://pkg.go.dev/github.com/gogf/gf/v2/errors/gcode)

## 接口定义

```go
// Code is universal error code interface definition.
type Code interface {
    // Code returns the integer number of current error code.
    Code() int

    // Message returns the brief message for current error code.
    Message() string

    // Detail returns the detailed information of current error code,
    // which is mainly designed as an extension field for error code.
    Detail() any
}
```

## 默认实现

框架内置了默认实现 `gcode.Code` 接口的结构体，开发者可以直接通过 `gcode` 组件的 `New` 和 `WithCode` 方法创建错误码：

- 格式：

    ```go
    // New creates and returns an error code.
    // Note that it returns an interface object of Code.
    func New(code int, message string, detail any) Code

    // WithCode creates and returns a new error code based on given Code.
    // The code and message is from given `code`, but the detail is from given `detail`.
    func WithCode(code Code, detail any) Code
    ```

- 示例：

    ```go
    func ExampleNew() {
        c := gcode.New(1, "custom error", "detailed description")
        fmt.Println(c.Code())
        fmt.Println(c.Message())
        fmt.Println(c.Detail())
        fmt.Println(c)

        // Output:
        // 1
        // custom error
        // detailed description
        // 1:custom error detailed description
    }

    func ExampleWithCode() {
        c := gcode.WithCode(gcode.CodeInternalError, "extra detail")
        fmt.Println(c.Code())
        fmt.Println(c.Message())
        fmt.Println(c.Detail())
        fmt.Println(c)

        // Output:
        // 50
        // Internal Error
        // extra detail
        // 50:Internal Error extra detail
    }
    ```

### 字符串格式化（`fmt.Stringer`）

框架的默认实现同时实现了 `fmt.Stringer` 接口（`String() string`），因此可以直接配合 `fmt.Println`、`fmt.Sprintf("%s", code)` 或日志组件格式化输出。不同字段组合下的输出格式如下：

| 字段状态 | 输出格式 | 示例 |
| --- | --- | --- |
| `detail != nil` | `code:message detail` | `1:custom error detailed description` |
| `detail == nil` 且 `message != ""` | `code:message` | `50:Internal Error` |
| `detail == nil` 且 `message == ""` | `code` | `-1`（如 `gcode.CodeNil`） |

如果开发者觉得框架默认实现 `gcode.Code` 的结构体不满足需求，可以自行定义结构体，只需实现 `gcode.Code` 接口即可（详见 [错误处理-错误码实现](https://goframe.org/docs/core/gerror-code-custom)）。

## 相关文档

- [错误处理-错误码使用](https://goframe.org/docs/core/gerror-code-example)
- [错误处理-错误码扩展](https://goframe.org/docs/core/gerror-code-extension)
- [错误处理-错误码实现](https://goframe.org/docs/core/gerror-code-custom)
- [错误处理-内置错误码](https://goframe.org/docs/core/gerror-code-builtin)
- [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)
