---
title: "错误处理-堆栈特性"
url: "https://goframe.org/docs/core/gerror-stack"
markdown_url: "https://goframe.org/docs/core/gerror-stack.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "深入讲解 `GoFrame` 框架 `gerror` 组件的错误堆栈追溯功能与多层包装下的重复栈帧自动去重机制，展示通过 `New`、`Wrap` 等方法自动记录错误调用链的方式。详细说明 `HasStack`、`Stack`、`Current`、`Unwrap`、`Cause` 方法的完整返回值行为与空值回退边界，同时给出 `IStack`、`ICause`、`ICurrent`、`IUnwrap` 四个公开扩展接口的源码定义，帮助开发者在自定义业务错误类型时无缝接入框架堆栈追踪能力。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "堆栈特性", "gerror", "Go语言", "错误追溯", "堆栈记录", "堆栈去重", "Wrap方法", "HasStack", "Stack", "Current", "Unwrap", "Cause", "IStack", "ICause", "ICurrent", "IUnwrap", "调用链"]
---

# 错误处理-堆栈特性

## 错误堆栈

标准库的 `error` 错误实现比较简单，无法进行堆栈追溯，对于产生错误时的上层调用者来讲不是很友好，无法获得错误的调用链详细信息。`gerror` 支持错误堆栈记录，通过 `New/Newf`、`NewSkip/NewSkipf`、`Wrap/Wrapf`、`WrapSkip/WrapSkipf` 等方法均会自动记录当前错误产生时的堆栈信息。

示例：

```go
package main

import (
    "fmt"

    "github.com/gogf/gf/v2/errors/gerror"
)

func OpenFile() error {
    return gerror.New("permission denied")
}

func OpenConfig() error {
    if err := OpenFile(); err != nil {
        return gerror.Wrap(err, "configuration file opening failed")
    }
    return nil
}

func ReadConfig() error {
    if err := OpenConfig(); err != nil {
        return gerror.Wrap(err, "reading configuration failed")
    }
    return nil
}

func main() {
    fmt.Printf("%+v", ReadConfig())
}
```

执行后，输出示例：

```text
reading configuration failed: configuration file opening failed: permission denied
1. reading configuration failed
   1).  main.ReadConfig
        /path/to/main.go:22
2. configuration file opening failed
   1).  main.OpenConfig
        /path/to/main.go:15
3. permission denied
   1).  main.OpenFile
        /path/to/main.go:10
   2).  main.OpenConfig
        /path/to/main.go:14
   3).  main.ReadConfig
        /path/to/main.go:21
   4).  main.main
        /path/to/main.go:28
```

:::tip 堆栈重复帧自动去重机制
1. 上述示例打印的源码路径为运行时的实际文件路径。
2. `gerror` 在格式化多层包装错误的堆栈时，内置了重复栈帧自动去重机制（源码中的 `filterLinesOfStackInfos`）：框架从最底层的根因错误向上逐层扫描，若上层包装错误中的某个调用栈帧（`文件:行号`）已在下层错误堆栈中出现过，则会自动从上层移除，仅保留该层新增的调用点。例如上例中，`1.` 和 `2.` 仅展示各自的 `Wrap` 调用位置，而不会重复打印已在 `3.` 中出现的 `main.main` 等公共调用链。
3. 若将内层函数调用与 `gerror.Wrap` 写在同一行（如 `return gerror.Wrap(OpenFile(), "...")`），由于该行与下层栈帧的 `文件:行号` 完全重合，上层包装错误将仅输出错误文本而不再重复输出栈帧。
:::

可以看到，调用端可以通过 `Wrap` 方法将底层的错误信息进行层级叠加，同时以精简、无冗余的方式保留完整的错误调用链堆栈信息。

## `HasStack` 判断错误是否带堆栈

- 说明：通过 `HasStack` 方法我们可以判断给定的 `error` 接口对象是否实现（包含）了堆栈信息。
- 格式：

    ```go
    // HasStack checks and reports whether `err` implemented interface `gerror.IStack`.
    func HasStack(err error) bool
    ```

- 示例：

    ```go
    func ExampleHasStack() {
        err1 := errors.New("sql error")
        err2 := gerror.New("write error")
        fmt.Println(gerror.HasStack(err1))
        fmt.Println(gerror.HasStack(err2))

        // Output:
        // false
        // true
    }
    ```

:::warning
该方法是通过判断错误对象是否实现 `gerror.IStack` 接口来实现的，如果自定义错误对象未实现该接口，那么将会无法识别其是否带有堆栈信息并返回 `false`。
:::

## `Stack` 获取堆栈信息

- 说明：通过 `Stack` 方法我们可以获得 `error` 对象的完整堆栈信息，返回堆栈列表字符串。
- 格式：

    ```go
    // Stack returns the stack callers as string.
    // It returns the error string directly if the `err` does not support stacks.
    func Stack(err error) string
    ```

- 示例：

    ```go
    func ExampleStack() {
        var err error
        err = errors.New("sql error")
        err = gerror.Wrap(err, "adding failed")
        err = gerror.Wrap(err, "api calling failed")
        fmt.Println(gerror.Stack(err))
    }
    ```

    执行后，输出示例信息：

    ```text
    1. api calling failed
       1).  main.main
            /path/to/main.go:15
    2. adding failed
       1).  main.main
            /path/to/main.go:14
    3. sql error
    ```

:::note 返回值行为说明
对照 `errors/gerror/gerror_api_stack.go` 源码，`gerror.Stack(err)` 的返回逻辑如下：
- 当 `err == nil` 时，返回空字符串 `""`；
- 当 `err` 实现了 `gerror.IStack` 接口时，返回 `err.Stack()` 完整堆栈信息；
- 当 `err != nil` 但未实现 `gerror.IStack` 接口（例如标准库 `errors.New` 创建的错误）时，**直接返回 `err.Error()` 错误字符串**，而非空字符串。
:::

## `Current` 获取当前 `error`

- 说明：`Current` 方法用于获取当前层级的错误信息，通过 `error` 接口对象返回。当 `err == nil` 时返回 `nil`；当 `err` 未实现 `gerror.ICurrent` 接口时，直接返回 `err` 本身。
- 格式：

    ```go
    // Current creates and returns the current level error.
    // It returns nil if current level error is nil.
    func Current(err error) error
    ```

- 示例：

    ```go
    func ExampleCurrent() {
        var err error
        err = errors.New("sql error")
        err = gerror.Wrap(err, "adding failed")
        err = gerror.Wrap(err, "api calling failed")
        fmt.Println(err)
        fmt.Println(gerror.Current(err))

        // Output:
        // api calling failed: adding failed: sql error
        // api calling failed
    }
    ```

## `Unwrap` 获取下一层 `error`

- 说明：`Unwrap` 方法用于获取层级错误的下一级错误 `error` 接口对象。当 `err == nil`、未实现 `gerror.IUnwrap` 接口或下一层级不存在时，返回 `nil`。
- 格式：

    ```go
    // Unwrap returns the next level error.
    // It returns nil if current level error or the next level error is nil.
    func Unwrap(err error) error
    ```

- 示例 1：简单的错误层级访问示例。

    ```go
    func ExampleUnwrap() {
        var err error
        err = errors.New("sql error")
        err = gerror.Wrap(err, "adding failed")
        err = gerror.Wrap(err, "api calling failed")

        fmt.Println(err)

        err = gerror.Unwrap(err)
        fmt.Println(err)

        err = gerror.Unwrap(err)
        fmt.Println(err)

        // Output:
        // api calling failed: adding failed: sql error
        // adding failed: sql error
        // sql error
    }
    ```

- 示例 2：常见遍历逻辑代码示例。

    ```go
    func IsGrpcErrorNotFound(err error) bool {
        if err != nil {
            for e := err; e != nil; e = gerror.Unwrap(e) {
                if s, ok := status.FromError(e); ok && s != nil && s.Code() == codes.NotFound {
                    return true
                }
            }
        }
        return false
    }
    ```

## `Cause` 获取根错误 `error`

- 说明：通过 `Cause` 方法我们可以获得 `error` 对象的根错误信息（原始错误）。如果 `err` 实现了 `gerror.ICause` 则直接调用 `e.Cause()`；否则若实现了 `gerror.IUnwrap` 则递归向下查找；均未实现时返回 `err` 本身（`err == nil` 时返回 `nil`）。
- 格式：

    ```go
    // Cause returns the root cause error of `err`.
    func Cause(err error) error
    ```

- 示例：

    ```go
    package main

    import (
        "fmt"

        "github.com/gogf/gf/v2/errors/gerror"
    )

    func OpenFile() error {
        return gerror.New("permission denied")
    }

    func OpenConfig() error {
        return gerror.Wrap(OpenFile(), "configuration file opening failed")
    }

    func ReadConfig() error {
        return gerror.Wrap(OpenConfig(), "reading configuration failed")
    }

    func main() {
        fmt.Println(gerror.Cause(ReadConfig()))
    }

    // Output:
    // permission denied
    ```

## 相关扩展接口定义

上述堆栈与错误链操作函数均通过公开接口与错误对象解耦（源码位于 `errors/gerror/gerror.go`），定义如下：

```go
// IStack is the interface for Stack feature.
type IStack interface {
    error
    Stack() string
}

// ICause is the interface for Cause feature.
type ICause interface {
    error
    Cause() error
}

// ICurrent is the interface for Current feature.
type ICurrent interface {
    error
    Current() error
}

// IUnwrap is the interface for Unwrap feature.
type IUnwrap interface {
    error
    Unwrap() error
}
```

当需要自定义业务错误类型时，只需按需实现以上接口，即可与 `gerror.HasStack`、`gerror.Stack`、`gerror.Current`、`gerror.Unwrap`、`gerror.Cause` 及标准库 `errors.Unwrap`/`errors.Is`/`errors.As` 透明协作。更多扩展接口与完整自定义示例请参阅 [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)。
