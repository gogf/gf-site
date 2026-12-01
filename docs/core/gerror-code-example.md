---
title: "错误处理-错误码使用"
url: "https://goframe.org/docs/core/gerror-code-example"
markdown_url: "https://goframe.org/docs/core/gerror-code-example.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "在GoFrame框架中使用NewCode和WrapCode方法进行错误处理，通过这些方法可以创建和包裹带有自定义错误码和堆栈信息的error对象。文档提供了基于GoFrame框架的示例代码，帮助开发者更好地理解错误码在程序中的应用。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "错误码", "堆栈信息", "NewCode", "WrapCode", "error", "gerror", "gcode"]
---

# 错误处理-错误码使用

## 创建带错误码的 `error`

### `NewCode/NewCodef`

- 说明：功能同 `New/Newf` 方法，用于创建一个自定义错误信息的 `error` 对象，并包含堆栈信息，并增加错误码对象的输入。
- 格式：

```go
NewCode(code gcode.Code, text ...string) error
NewCodef(code gcode.Code, format string, args ...interface{}) error
```

- 实例：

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

- 说明：功能同 `Wrap/Wrapf` 方法，用于包裹其他错误 `error` 对象，构造成多级的错误信息，包含堆栈信息，并增加错误码参数的输入。
- 格式：

```go
WrapCode(code gcode.Code, err error, text ...string) error
WrapCodef(code gcode.Code, err error, format string, args ...interface{}) error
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

### NewCodeSkip/NewCodeSkipf

- 说明：高级方法，开发者一般很少会用到。功能同 `NewSkip/NewSkipf`，用于创建一个自定义错误信息的 `error` 对象，并且忽略部分堆栈信息（按照当前调用方法位置往上忽略），并增加错误参数输入。
- 格式：

```go
func NewCodeSkip(code, skip int, text string) error
func NewCodeSkipf(code, skip int, format string, args ...interface{}) error
```

## 获取 `error` 中的错误码接口

```go
func Code(err error) gcode.Code
```

当给定的 `error` 参数不带有错误码信息时，该方法返回预定义的错误码 `gcode.CodeNil`
