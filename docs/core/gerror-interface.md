---
title: "错误处理-接口设计"
url: "https://goframe.org/docs/core/gerror-interface"
markdown_url: "https://goframe.org/docs/core/gerror-interface.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 错误处理"
published: "2026-12-18"
updated: "2026-12-18"
description: "完整汇总 `GoFrame` 框架错误处理组件 `gerror` 中公开的全部七个自定义错误扩展接口，包括错误比较接口、错误码接口、堆栈信息接口、根因追踪接口、当前层级错误接口、错误解包接口以及消息模板参数接口，深入解析各扩展接口与包级工具函数的协作与回退机制，同时明确说明错误链匹配与类型转换直接委托标准库的设计原则，并提供完整的自定义业务错误实现与验证示例。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "gerror", "接口设计", "自定义错误", "IEqual", "ICode", "IStack", "ICause", "ICurrent", "IUnwrap", "ITextArgs", "errors.Is", "errors.As", "扩展接口"]
---

# 错误处理-接口设计

## 基本介绍

`gerror` 组件在设计上充分面向接口解耦。虽然框架内置了 `*gerror.Error` 作为默认错误实现，但所有包级工具函数（如 `gerror.Code`、`gerror.Stack`、`gerror.Cause`、`gerror.Equal` 等）均通过**公开的扩展接口**与错误对象交互，而不是强绑定于 `*gerror.Error` 具体类型。

这意味着业务系统或第三方库可以按需实现自己的错误结构体，只要实现对应的扩展接口，就能无缝融入 `GoFrame` 生态的错误码提取、堆栈打印、根因追踪、错误比较与国际化翻译能力。

## 7 个公开扩展接口总览

源码位于 `errors/gerror/gerror.go`，以下 7 个接口均内嵌了标准 `error` 接口：

```go
// IEqual is the interface for Equal feature.
type IEqual interface {
	error
	Equal(target error) bool
}

// ICode is the interface for Code feature.
type ICode interface {
	error
	Code() gcode.Code
}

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

// ITextArgs is the interface for Text and Args features.
// This interface is mainly used for i18n features, that needs text and args separately.
type ITextArgs interface {
	error
	Text() string
	Args() []any
}
```

### 接口与包级函数协作机制对照表

| 接口名 | 核心方法 | 协作的 `gerror` 函数 / 使用方式 | 未实现时的默认行为 / 链式回退机制 |
| --- | --- | --- | --- |
| `IEqual` | `Equal(target error) bool` | `gerror.Equal(err, target)` | 先判断 `err == target`；否则依次检查 `err.(IEqual)` 与 `target.(IEqual)`；均未实现时返回 `false` |
| `ICode` | `Code() gcode.Code` | `gerror.Code(err)`、`gerror.HasCode(err, code)` | 未实现 `ICode` 时，若实现了 `IUnwrap` 则沿错误链递归查找下一层；仍无结果时 `Code` 返回 `gcode.CodeNil`、`HasCode` 返回 `false` |
| `IStack` | `Stack() string` | `gerror.Stack(err)`、`gerror.HasStack(err)` | `gerror.Stack` 未命中 `IStack` 时直接回退返回 `err.Error()`；`gerror.HasStack` 返回 `false` |
| `ICause` | `Cause() error` | `gerror.Cause(err)` | 优先调用 `e.Cause()`；未实现 `ICause` 但实现 `IUnwrap` 时递归调用 `gerror.Cause(e.Unwrap())`；否则返回 `err` 本身 |
| `ICurrent` | `Current() error` | `gerror.Current(err)` | 命中 `ICurrent` 时返回 `e.Current()`（剥离下层包装错误）；未实现时直接返回 `err` 本身 |
| `IUnwrap` | `Unwrap() error` | `gerror.Unwrap(err)`，以及 `Cause`、`Code`、`HasCode` 的链式回溯 | 未实现时 `gerror.Unwrap` 返回 `nil`；同时该签名与 `Go` 标准库 `errors.Unwrap` / `errors.Is` / `errors.As` 完全兼容 |
| `ITextArgs` | `Text() string`、`Args() []any` | 通过类型断言 `err.(gerror.ITextArgs)` 或 `gerror.As` 获取原始消息模板与格式化参数（`v2.10.0+`） | 主要用于错误消息多语言 `i18n` 翻译、结构化日志与错误聚合（详见 [错误处理-国际化支持](https://goframe.org/docs/core/gerror-i18n)） |

:::tip 联动协作亮点：`IUnwrap` 是错误链的核心枢纽
在自定义错误类型中实现 `Unwrap() error` 具有一举多得的效果：
1. 让 `gerror.Unwrap`、`gerror.Cause`、`gerror.Code`、`gerror.HasCode` 自动具备沿错误链向下检索的能力；
2. 同时天然兼容 `Go` 标准库 `errors.Unwrap`、`errors.Is`、`errors.As`（以及 `gerror.Is`、`gerror.As`）。
:::

## 关于 `gerror.Is` 与 `gerror.As` 的说明

:::info 没有独立的 `IIs` / `IAs` 接口
`gerror` 包**没有**定义独立的 `IIs` 或 `IAs` 接口。在 `errors/gerror/gerror_api_stack.go` 中，`gerror.Is` 与 `gerror.As` 直接委托给 `Go` 标准库实现，以保证与标准库一致的行为与性能：

```go
func Is(err, target error) bool {
	return errors.Is(err, target)
}

func As(err error, target any) bool {
	return errors.As(err, target)
}
```

因此，如果自定义错误类型需要定制匹配或类型转换逻辑，直接按照 `Go` 标准库 `errors` 包规范实现以下方法即可：

- 自定义匹配：实现 `Is(target error) bool` 方法；
- 自定义类型断言转换：实现 `As(target any) bool` 方法；
- 支持错误链遍历：实现 `Unwrap() error` 方法（即 `gerror.IUnwrap`）。
:::

## 完整示例：实现自定义扩展错误类型

下面的示例构造了一个自定义业务错误类型 `BizError`，按需实现了 `gerror` 的 7 个扩展接口以及标准库的 `Is(error) bool` 方法，演示其与 `gerror` 各包级函数的无缝协作：

```go
package main

import (
	"errors"
	"fmt"

	"github.com/gogf/gf/v2/errors/gcode"
	"github.com/gogf/gf/v2/errors/gerror"
)

// 编译期接口实现检查（按业务需要选择性实现即可，无需全部实现）
var (
	_ gerror.IEqual    = (*BizError)(nil)
	_ gerror.ICode     = (*BizError)(nil)
	_ gerror.IStack    = (*BizError)(nil)
	_ gerror.ICause    = (*BizError)(nil)
	_ gerror.ICurrent  = (*BizError)(nil)
	_ gerror.IUnwrap   = (*BizError)(nil)
	_ gerror.ITextArgs = (*BizError)(nil)
)

type BizError struct {
	code  gcode.Code
	text  string
	args  []any
	cause error
	stack string
}

func (e *BizError) Error() string {
	msg := fmt.Sprintf(e.text, e.args...)
	if e.cause != nil {
		return fmt.Sprintf("%s: %s", msg, e.cause.Error())
	}
	return msg
}

func (e *BizError) Code() gcode.Code { return e.code }
func (e *BizError) Stack() string    { return e.stack }
func (e *BizError) Unwrap() error    { return e.cause }
func (e *BizError) Text() string     { return e.text }
func (e *BizError) Args() []any      { return e.args }

func (e *BizError) Current() error {
	return &BizError{code: e.code, text: e.text, args: e.args, stack: e.stack}
}

func (e *BizError) Cause() error {
	if e.cause != nil {
		return gerror.Cause(e.cause)
	}
	return e
}

func (e *BizError) Equal(target error) bool {
	if target == nil {
		return false
	}
	return e.code == gerror.Code(target) && fmt.Sprintf(e.text, e.args...) == target.Error()
}

// 按 Go 标准库规范实现 Is，直接被 gerror.Is / errors.Is 识别
func (e *BizError) Is(target error) bool {
	t, ok := target.(*BizError)
	if !ok {
		return false
	}
	return e.code == t.code
}

func main() {
	rootErr := errors.New("connection refused")
	bizCode := gcode.New(10001, "db error", nil)

	err := &BizError{
		code:  bizCode,
		text:  "query user %d failed",
		args:  []any{42},
		cause: rootErr,
		stack: "1. query user 42 failed\n   1). main.main\n        main.go:80",
	}

	// 1. 通过 gerror 包级函数透明使用自定义错误
	fmt.Println("Code:", gerror.Code(err).Code())
	fmt.Println("HasCode:", gerror.HasCode(err, bizCode))
	fmt.Println("Current:", gerror.Current(err))
	fmt.Println("Cause:", gerror.Cause(err))
	fmt.Println("Unwrap:", gerror.Unwrap(err))
	fmt.Println("HasStack:", gerror.HasStack(err))
	fmt.Println("Stack:\n" + gerror.Stack(err))

	// 2. 通过 ITextArgs 获取模板与参数
	if ta, ok := any(err).(gerror.ITextArgs); ok {
		fmt.Printf("Text=%q Args=%v\n", ta.Text(), ta.Args())
	}

	// 3. 标准库 Is / As 与 gerror.Is / gerror.As 完全互通
	fmt.Println("Is rootErr:", gerror.Is(err, rootErr))
	fmt.Println("Is same BizError code:", gerror.Is(err, &BizError{code: bizCode}))

	var target *BizError
	if gerror.As(err, &target) {
		fmt.Println("As matched BizError code:", target.Code().Code())
	}
}
```

## 相关文档

- [错误处理-常用方法](https://goframe.org/docs/core/gerror-funcs)
- [错误处理-堆栈特性](https://goframe.org/docs/core/gerror-stack)
- [错误处理-错误比较](https://goframe.org/docs/core/gerror-comparison)
- [错误处理-错误码特性](https://goframe.org/docs/core/gerror-code)
- [错误处理-国际化支持](https://goframe.org/docs/core/gerror-i18n)
