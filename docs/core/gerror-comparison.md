---
title: "错误处理-错误比较"
url: "https://goframe.org/docs/core/gerror-comparison"
markdown_url: "https://goframe.org/docs/core/gerror-comparison.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细讲解 `GoFrame` 框架 `gerror` 组件的错误比较与类型转换功能，包括完整判断两个错误是否相同的 `Equal` 方法及其 `IEqual` 接口定义、沿错误链匹配目标错误的 `Is` 方法（附已废弃的 `HasError` 迁移说明）以及按类型提取错误的 `As` 方法，并说明与 `Go` 标准库 `Is`/`As` 自定义方法的直接兼容机制。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "错误比较", "gerror", "Equal", "Is", "As", "HasError", "IEqual", "errors.Is", "errors.As", "错误链", "自定义错误", "接口设计", "标准库"]
---

# 错误处理-错误比较

## `Equal` 比较方法

错误对象支持比较，`Equal` 方法用于完整判断两个 `error` 是否相同。主要通过以下方法：

```go
// Equal reports whether current error `err` equals to error `target`.
// Please note that, in default comparison logic for `Error`,
// the errors are considered the same if both the `code` and `text` of them are the same.
func Equal(err, target error) bool
```

### 接口定义

如果自定义的错误数据结构需要支持比较，需要实现 `gerror.IEqual` 接口（内嵌标准 `error` 接口，完整扩展接口汇总可参见 [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)）：

```go
// IEqual is the interface for Equal feature.
type IEqual interface {
    error
    Equal(target error) bool
}
```

通过 `GoFrame` 框架错误组件创建的错误对象已经实现了该接口，组件默认比较逻辑会同时判断错误码和当前层级错误信息。

:::info
需要注意，如果两个错误均不带错误码（即均为 `gcode.CodeNil`），并且错误信息相等，那么组件认为两个错误相等。
:::

### 使用示例

```go
func ExampleEqual() {
    err1 := errors.New("permission denied")
    err2 := gerror.New("permission denied")
    err3 := gerror.NewCode(gcode.CodeNotAuthorized, "permission denied")
    fmt.Println(gerror.Equal(err1, err2))
    fmt.Println(gerror.Equal(err2, err3))

    // Output:
    // true
    // false
}
```

## `Is` 判断错误链中是否包含目标错误

- 说明：`Is` 方法用于判断错误链中是否包含特定的目标错误。该方法直接封装了 `Go` 标准库 `errors.Is`，保证了与标准库完全一致的语义和性能。
- 格式：

    ```go
    // Is reports whether current error `err` has error `target` in its chaining errors.
    // There's similar function HasError which is designed and implemented early before errors.Is of go stdlib.
    // It is now alias of errors.Is of go stdlib, to guarantee the same performance as go stdlib.
    func Is(err, target error) bool
    ```

- 示例：

    ```go
    func ExampleIs() {
        // 创建一个特定的错误作为目标
        targetErr := gerror.New("target error")

        // 包装错误
        err1 := gerror.Wrap(targetErr, "wrap error 1")
        err2 := gerror.Wrap(err1, "wrap error 2")

        // 使用 Is 判断是否包含目标错误
        fmt.Println(gerror.Is(err2, targetErr))

        // 与不相关的错误进行判断
        otherErr := gerror.New("other error")
        fmt.Println(gerror.Is(err2, otherErr))

        // Output:
        // true
        // false
    }
    ```

:::warning `HasError` 已废弃
旧版本中的 `gerror.HasError(err, target error) bool` 方法早于 `Go` 标准库 `errors.Is` 设计，目前在源码中已标记为 `Deprecated`（内部直接委托给 `errors.Is`）。新代码请统一使用 `gerror.Is`，已有调用建议迁移至 `gerror.Is`。
:::

:::info 无需 `IIs` 接口，直接兼容标准库自定义匹配
`gerror` 包未定义专门的 `IIs` 接口。由于 `gerror.Is` 直接委托给标准库 `errors.Is`，自定义错误类型只需按 `Go` 标准库规范实现 `Is(error) bool` 方法（以及用于错误链遍历的 `Unwrap() error`），即可直接被 `gerror.Is` 和 `errors.Is` 识别。详见 [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)。
:::

## `As` 将错误转换为特定类型

- 说明：`As` 方法用于将错误链中的错误转换为特定类型。它会在错误链中查找第一个与目标**类型匹配**的错误，如果找到，则将其赋值给目标指针并返回 `true`。该方法直接封装了 `Go` 标准库 `errors.As`，保证了与标准库完全一致的语义和性能。
- 格式：

    ```go
    // As finds the first error in err's chain that matches target, and if so, sets
    // target to that error value and returns true.
    func As(err error, target any) bool
    ```

:::info 无需 `IAs` 接口，直接兼容标准库自定义类型转换
与 `gerror.Is` 同理，`gerror` 包未定义专门的 `IAs` 接口。由于 `gerror.As` 直接委托给标准库 `errors.As`，自定义错误类型如需定制类型断言转换行为，直接按 `Go` 标准库规范实现 `As(any) bool` 方法（以及 `Unwrap() error`）即可。详见 [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)。
:::

- 示例：

    ```go
    // 自定义错误类型
    type MyError struct {
        Message string
        Code    int
    }

    // 实现 error 接口
    func (e *MyError) Error() string {
        return fmt.Sprintf("code: %d, message: %s", e.Code, e.Message)
    }

    // 另一种错误类型
    type OtherError struct{}

    func (e *OtherError) Error() string {
        return "other error"
    }

    func ExampleAs() {
        // 创建一个自定义错误
        originalErr := &MyError{Message: "database connection failed", Code: 500}

        // 包装错误
        err := gerror.Wrap(originalErr, "operation failed")

        // 尝试将错误转换为 MyError 类型
        var myErr *MyError
        if gerror.As(err, &myErr) {
            fmt.Println("Error code:", myErr.Code)
            fmt.Println("Error message:", myErr.Message)
        }

        // 尝试转换为不匹配的类型
        var otherErr *OtherError
        fmt.Println(gerror.As(err, &otherErr))

        // Output:
        // Error code: 500
        // Error message: database connection failed
        // false
    }
    ```

`As` 方法在以下场景中特别有用：

1. **类型断言**：当您需要从错误链中提取特定类型的错误信息时。
2. **错误处理**：根据错误类型执行不同的处理逻辑。
3. **自定义错误恢复**：当需要从错误中提取特定信息来实现错误恢复机制时。

下面是一个实际应用的例子：

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/errors/gerror"
)

// 数据库错误
type DBError struct {
	Table   string
	Message string
}

func (e *DBError) Error() string {
	return fmt.Sprintf("database error on table '%s': %s", e.Table, e.Message)
}

// 认证错误
type AuthError struct {
	Username string
	Message  string
}

func (e *AuthError) Error() string {
	return fmt.Sprintf("authentication error for user '%s': %s", e.Username, e.Message)
}

// 模拟数据库操作
func queryDatabase() error {
	return gerror.Wrap(&DBError{
		Table:   "users",
		Message: "connection timeout",
	}, "database query failed")
}

// 模拟用户认证
func authenticateUser() error {
	return gerror.Wrap(&AuthError{
		Username: "john_doe",
		Message:  "invalid password",
	}, "authentication failed")
}

// 处理不同类型的错误
func handleError(err error) {
	// 尝试将错误转换为数据库错误
	var dbErr *DBError
	if gerror.As(err, &dbErr) {
		fmt.Println("Database error detected:")
		fmt.Println("  Table:", dbErr.Table)
		fmt.Println("  Message:", dbErr.Message)
		fmt.Println("  Recommended action: Check database connection and retry")
		return
	}

	// 尝试将错误转换为认证错误
	var authErr *AuthError
	if gerror.As(err, &authErr) {
		fmt.Println("Authentication error detected:")
		fmt.Println("  Username:", authErr.Username)
		fmt.Println("  Message:", authErr.Message)
		fmt.Println("  Recommended action: Verify credentials and try again")
		return
	}

	// 其他错误类型
	fmt.Println("Unknown error:", err.Error())
}

func main() {
	// 模拟数据库错误
	err1 := queryDatabase()
	handleError(err1)

	fmt.Println()

	// 模拟认证错误
	err2 := authenticateUser()
	handleError(err2)
}
```

运行结果：

```text
Database error detected:
  Table: users
  Message: connection timeout
  Recommended action: Check database connection and retry

Authentication error detected:
  Username: john_doe
  Message: invalid password
  Recommended action: Verify credentials and try again
```

## 相关文档

- [错误处理-接口设计](https://goframe.org/docs/core/gerror-interface)
- [错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack)
- [错误处理-常用方法](https://goframe.org/docs/core/gerror-funcs)
- [错误处理-错误码使用](https://goframe.org/docs/core/gerror-code-example)
