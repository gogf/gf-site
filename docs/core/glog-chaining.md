---
title: "日志组件-链式操作"
url: "https://goframe.org/docs/core/glog-chaining"
markdown_url: "https://goframe.org/docs/core/glog-chaining.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架日志组件 glog 的链式操作功能，完整列出 Expose、To、Path、Cat、File、Level、LevelStr、Skip、Stack、StackWithFilter、Stdout、Header、Line、Async 等链式方法签名与用法。通过实际示例演示分类目录输出、调用行号打印及封装日志时的文件回溯跳层（Skip）配置。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "链式操作", "glog", "Expose", "To", "Path", "Cat", "File", "Level", "LevelStr", "Skip", "Stack", "StackWithFilter", "Stdout", "Header", "Line", "Async"]
---

# 日志组件-链式操作

## 链式方法

完整的方法列表可参考接口文档：[https://pkg.go.dev/github.com/gogf/gf/v2/os/glog](https://pkg.go.dev/github.com/gogf/gf/v2/os/glog)

`glog` 模块支持非常简便的链式操作方式。首次调用链式方法时内部会自动克隆当前 `Logger` 对象（`l.Clone()`），因此链式配置仅对当前日志打印语句生效，不会修改原日志对象的全局或实例配置。

`glog` 包级链式操作方法如下（除 `Expose` 为包级入口外，其余方法均同时定义在 `*glog.Logger` 对象上）：

```go
// 获取包级默认日志对象（包级链式入口）
func Expose() *Logger
// 重定向日志输出接口
func To(writer io.Writer) *Logger
// 日志内容输出到指定目录
func Path(path string) *Logger
// 设置日志文件分类（子目录，支持多级路径如 "module/user"）
func Cat(category string) *Logger
// 设置日志文件名称格式
func File(pattern string) *Logger
// 设置日志打印级别
func Level(level int) *Logger
// 设置日志打印级别（字符串）
func LevelStr(levelStr string) *Logger
// 设置调用栈回溯跳过层数
func Skip(skip int) *Logger
// 是否开启堆栈打印，可选指定堆栈跳过的层数 skip
func Stack(enabled bool, skip ...int) *Logger
// 开启堆栈打印并设定过滤堆栈路径的字符串
func StackWithFilter(filter string) *Logger
// 是否开启终端输出
func Stdout(enabled ...bool) *Logger
// 是否输出日志头信息
func Header(enabled ...bool) *Logger
// 输出日志调用行号信息（long 为 true 时输出完整路径，默认输出短文件名）
func Line(long ...bool) *Logger
// 是否开启异步输出日志
func Async(enabled ...bool) *Logger
```

## 示例 1：基本使用

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfile"
)

func main() {
	ctx := context.TODO()
	path := "/tmp/glog-cat"
	if err := g.Log().SetPath(path); err != nil {
		panic(err)
	}
	g.Log().Stdout(false).Cat("cat1").Cat("cat2").Print(ctx, "test")
	list, err := gfile.ScanDir(path, "*", true)
	g.Dump(err)
	g.Dump(list)
}
```

执行后，输出结果为：

```text
<nil>
[
    "/tmp/glog-cat/cat1",
    "/tmp/glog-cat/cat1/cat2",
    "/tmp/glog-cat/cat1/cat2/2026-01-05.log",
]
```

## 示例 2：打印调用行号

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().Line().Print(ctx, "this is the short file name with its line number")
	g.Log().Line(true).Print(ctx, "long file name with line number")
}
```

执行后，终端输出结果为：

```text
2026-01-05T09:22:58.141+08:00 main.go:11: this is the short file name with its line number
2026-01-05T09:22:58.142+08:00 /path/to/project/main.go:12: long file name with line number
```

## 示例 3：文件回溯 `Skip`

有时我们通过一些模块封装了 `glog` 模块来打印日志，例如封装了一个 `logger` 包通过 `logger.Print` 来打印日志，这个时候打印出来的调用文件行号总是同一个位置，因为对于 `glog` 来讲，它的调用方总是 `logger.Print` 方法。这个时候，我们可以通过设置回溯值来跳过回溯的文件层数，使用 `SetStackSkip` 或者链式方法 `Skip` 实现。

:::note
文件回溯值的设置同样也会影响 `Stack` 错误堆栈打印的起始调用帧。
:::

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func PrintLog(ctx context.Context, content string) {
	g.Log().Skip(1).Line().Print(ctx, "line number with skip:", content)
	g.Log().Line().Print(ctx, "line number without skip:", content)
}

func main() {
	ctx := context.TODO()
	PrintLog(ctx, "just test")
}
```

执行后，终端输出结果为：

```text
2026-01-05T19:30:10.984+08:00 main.go:16: line number with skip: just test
2026-01-05T19:30:10.984+08:00 main.go:11: line number without skip: just test
```
