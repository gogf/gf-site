---
title: "错误处理-常用方法"
url: "https://goframe.org/docs/core/gerror-funcs"
markdown_url: "https://goframe.org/docs/core/gerror-funcs.md"
locale: "zh-Hans"
version: "2.7.x"
section: "文档"
category: "文档"
published: "2024-11-13"
updated: "2024-11-13"
description: "GoFrame框架中关于错误处理的常用方法，包括错误创建、错误包装以及错误码相关的函数，提供了创建和包装自定义错误信息的多种方式，以便开发者在使用GoFrame框架时能够有效管理错误和调试代码。"
keywords: ["GoFrame", "GoFrame框架", "错误处理", "错误创建", "New", "Wrap", "NewSkip", "错误码", "gerror", "堆栈信息"]
---

# 错误处理-常用方法

本章节仅介绍一些常用方法，完整的错误方法请参考接口文档： [https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror](https://pkg.go.dev/github.com/gogf/gf/v2/errors/gerror)

## 错误创建

### `New/Newf`

- 说明：用于创建一个自定义错误信息的 `error` 对象，并包含堆栈信息。
- 格式：

```go
New(text string) error
Newf(format string, args ...interface{}) error
```

### `Wrap/Wrapf`

- 说明：用于包裹其他错误 `error` 对象，构造成多级的错误信息，包含堆栈信息。
- 格式：

```go
func Wrap(err error, text string) error
func Wrapf(err error, format string, args ...interface{}) error
```

### `NewSkip/NewSkipf`

- 说明：用于创建一个自定义错误信息的 `error` 对象，并且忽略部分堆栈信息（按照当前调用方法位置往上忽略）。高级功能，一般开发者很少用得到。
- 格式：

```go
func NewSkip(skip int, text string) error
func NewSkipf(skip int, format string, args ...interface{}) error
```

## 错误码相关方法

```go
func NewCode(code int, text string) error
func NewCodef(code int, format string, args ...interface{}) error
func NewCodeSkip(code, skip int, text string) error
func NewCodeSkipf(code, skip int, format string, args ...interface{}) error
func WrapCode(code int, err error, text string) error
func WrapCodef(code int, err error, format string, args ...interface{}) error
```

具体介绍请参考后续 [错误处理-错误码使用](https://goframe.org/docs/core/gerror-code-example) 章节。
