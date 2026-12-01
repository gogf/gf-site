---
title: "调试功能-gdebug"
url: "https://goframe.org/组件列表/功能调试/调试功能-gdebug"
markdown_url: "https://goframe.org/组件列表/功能调试/调试功能-gdebug.md"
locale: "zh-Hans"
version: "2.0.x"
section: "文档"
category: "文档"
published: "2024-10-31"
updated: "2024-10-31"
description: "goframe 框架提供了丰富的调试功能，由 gdebug 组件实现。"
---

# 调试功能-gdebug

`goframe` 框架提供了丰富的调试功能，由 `gdebug` 组件实现。

所谓的“调试”方法大多数和开发环境有一定关系，包含堆栈和调用链信息分析，并且性能往往不是特别高。

**使用方式：**

```go
import "github.com/gogf/gf/v2/debug/gdebug"
```

**接口文档：**

[https://pkg.go.dev/github.com/gogf/gf/v2/debug/gdebug](https://pkg.go.dev/github.com/gogf/gf/v2/debug/gdebug)

**方法列表：**

```go
func BinVersion() string
func BinVersionMd5() string
func Caller(skip ...int) (function string, path string, line int)
func CallerDirectory() string
func CallerFileLine() string
func CallerFileLineShort() string
func CallerFilePath() string
func CallerFunction() string
func CallerPackage() string
func CallerWithFilter(filter string, skip ...int) (function string, path string, line int)
func FuncName(f interface{}) string
func FuncPath(f interface{}) string
func GoroutineId() int
func PrintStack(skip ...int)
func Stack(skip ...int) string
func StackWithFilter(filter string, skip ...int) string
func StackWithFilters(filters []string, skip ...int) string
func TestDataPath(names ...string) string
```

> 熟悉 `PHP` 的同学可能比较好理解，这里某些方法其实和 `PHP` 的部分 [魔术常量](https://www.php.net/manual/en/language.constants.predefined.php) 功能一致。 `CallerDirectory` 对应 `__DIR__`， `CallerFilePath` 对应 `__FILE__`， `CallerFunction` 对应 `__FUNCTION__`。
