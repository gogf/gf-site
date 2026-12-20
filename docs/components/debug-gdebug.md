---
title: "调试功能-gdebug"
url: "https://goframe.org/docs/components/debug-gdebug"
markdown_url: "https://goframe.org/docs/components/debug-gdebug.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 功能调试"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架通过debug/gdebug组件提供丰富的运行时调试能力，涵盖调用方包名、函数名与文件路径行号获取、支持自定义路径过滤的调用栈采集与打印、当前协程ID解析、函数路径与名称反射获取以及当前运行二进制版本指纹计算，适用于开发环境排查与调用链分析。"
keywords: ["GoFrame", "GoFrame框架", "调试功能", "gdebug", "GoFrame调试", "gdebug组件", "堆栈分析", "调用链信息", "GoroutineID", "CallerWithFilter", "StackWithFilter", "StackWithFilters", "FuncName", "FuncPath", "BinVersion", "BinVersionMd5"]
---

# 调试功能-gdebug

## 基本介绍

`GoFrame` 框架提供了丰富的运行时调试功能，由 `gdebug` 组件实现。

:::warning
所谓的“调试”方法大多数与开发环境及运行时反射/堆栈解析相关，包含堆栈和调用链信息分析（例如 `GoroutineID`、`Stack`、`Caller` 等底层均调用了 `runtime` 相关能力），性能通常不高，不建议在高频核心业务逻辑路径中直接调用。
:::

**使用方式**：

```go
import "github.com/gogf/gf/v2/debug/gdebug"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/debug/gdebug](https://pkg.go.dev/github.com/gogf/gf/v2/debug/gdebug)

## 方法列表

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
func CallerWithFilter(filters []string, skip ...int) (function string, path string, line int)
func FuncName(f any) string
func FuncPath(f any) string
func GoroutineID() int
func PrintStack(skip ...int)
func Stack(skip ...int) string
func StackWithFilter(filters []string, skip ...int) string
func StackWithFilters(filters []string, skip ...int) string
```

:::tip
1. `v1` 版本中的 `gdebug.TestDataPath` 方法已在 `v2` 中移除并迁移至单元测试模块，请改用 `gtest.DataPath(names ...string) string`，详见 [单元测试-gtest](https://goframe.org/docs/components/test-gtest)。
2. 熟悉 `PHP` 的开发者可以类比 `PHP` 的部分 [魔术常量](https://www.php.net/manual/en/language.constants.predefined.php)：`CallerDirectory` 对应 `__DIR__`，`CallerFilePath` 对应 `__FILE__`，`CallerFunction` 对应 `__FUNCTION__`。
:::

## 功能分类说明

### 调用方信息

| 方法签名 | 说明 |
| --- | --- |
| `Caller(skip ...int) (function string, path string, line int)` | 获取调用方的完整函数名、绝对文件路径及行号，可通过可选参数 `skip` 指定向上跳过的调用层级 |
| `CallerWithFilter(filters []string, skip ...int) (function string, path string, line int)` | 与 `Caller` 类似，但支持通过 `filters` 字符串切片过滤包含指定路径片段的调用栈帧；内部默认自动过滤 `gdebug` 包及 `GOROOT` 标准库路径 |
| `CallerPackage() string` | 获取调用方所在的包路径 |
| `CallerFunction() string` | 获取调用方的函数名（不含包路径前缀） |
| `CallerFilePath() string` | 获取调用方所在源文件的绝对路径 |
| `CallerDirectory() string` | 获取调用方所在源文件的目录路径 |
| `CallerFileLine() string` | 获取调用方源文件的绝对路径与行号，格式为 `path:line` |
| `CallerFileLineShort() string` | 获取调用方源文件名与行号，格式为 `filename:line` |

### 调用栈与协程

| 方法签名 | 说明 |
| --- | --- |
| `PrintStack(skip ...int)` | 将当前 `goroutine` 格式化后的调用栈信息直接打印输出 |
| `Stack(skip ...int) string` | 返回当前 `goroutine` 格式化后的调用栈字符串，默认过滤 `gdebug` 包及 `GOROOT` 栈帧 |
| `StackWithFilter(filters []string, skip ...int) string` | 返回过滤掉 `filters` 中指定路径片段后的调用栈字符串（内部直接调用 `StackWithFilters`） |
| `StackWithFilters(filters []string, skip ...int) string` | 同 `StackWithFilter`，支持通过多个路径关键字切片过滤调用栈帧 |
| `GoroutineID() int` | 通过解析 `runtime.Stack` 输出获取当前 `goroutine` 的 ID，仅建议用于调试场景 |

### 函数反射与二进制版本

| 方法签名 | 说明 |
| --- | --- |
| `FuncPath(f any) string` | 获取给定函数 `f` 的完整包路径及函数名（例如 `github.com/gogf/gf/v2/debug/gdebug.Caller`） |
| `FuncName(f any) string` | 获取给定函数 `f` 的简短名称（截取最后一个路径分隔符之后的部分，例如 `gdebug.Caller`） |
| `BinVersion() string` | 计算当前运行二进制文件的唯一版本标识（基于 `ghash.BKDR` 哈希并转换为 36 进制字符串，结果缓存复用） |
| `BinVersionMd5() string` | 计算当前运行二进制文件内容的 `MD5` 十六进制摘要（结果缓存复用） |

## 使用示例

```go
package main

import (
	"fmt"

	"github.com/gogf/gf/v2/debug/gdebug"
)

func demoFunc() {
	fmt.Println("CallerPackage:      ", gdebug.CallerPackage())
	fmt.Println("CallerFunction:     ", gdebug.CallerFunction())
	fmt.Println("CallerFilePath:     ", gdebug.CallerFilePath())
	fmt.Println("CallerDirectory:    ", gdebug.CallerDirectory())
	fmt.Println("CallerFileLine:     ", gdebug.CallerFileLine())
	fmt.Println("CallerFileLineShort:", gdebug.CallerFileLineShort())
	fmt.Println("GoroutineID:        ", gdebug.GoroutineID())
	fmt.Println("FuncPath:           ", gdebug.FuncPath(demoFunc))
	fmt.Println("FuncName:           ", gdebug.FuncName(demoFunc))
	fmt.Println("BinVersion:         ", gdebug.BinVersion())
	fmt.Println("BinVersionMd5:      ", gdebug.BinVersionMd5())

	// 获取并过滤指定路径片段的调用栈
	stack := gdebug.StackWithFilter([]string{"runtime/"})
	fmt.Println("Stack:\n" + stack)
}

func main() {
	demoFunc()
}
```
