---
title: "日志组件-文件目录"
url: "https://goframe.org/docs/core/glog-file-folder"
markdown_url: "https://goframe.org/docs/core/glog-file-folder.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍 GoFrame 框架日志组件 glog 中如何配置日志文件名称格式与输出目录。通过 SetFile 或链式 File 方法自定义支持 gtime 时间变量的日志文件名（默认 {Y-m-d}.log），通过 SetPath 与 GetPath 管理日志输出目录并利用 gfpool 文件指针池实现高效文件写入，同时支持通过 SetStdoutPrint 控制终端输出。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "文件目录", "日志文件", "glog", "SetFile", "File", "SetPath", "GetPath", "Path", "SetStdoutPrint", "gtime时间格式", "链式操作", "gfpool", "文件指针池"]
---

# 日志组件-文件目录

## 日志文件

默认情况下，日志文件名称以当前日期命名，默认格式为 `{Y-m-d}.log`（例如 `2026-01-05.log`）。我们可以使用 `SetFile` 方法（或链式 `File` 方法）来设置文件名称格式，并且文件名称格式支持 [时间管理-gtime](https://goframe.org/docs/components/os-gtime) 时间格式变量。

简单示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	path := "./glog"
	if err := glog.SetPath(path); err != nil {
		panic(err)
	}
	glog.SetStdoutPrint(false)
	// 使用默认文件名称格式
	glog.Print(ctx, "标准文件名称格式，使用当前日期")
	// 通过 SetFile 设置文件名称格式
	glog.SetFile("stdout.log")
	glog.Print(ctx, "设置日志输出文件名称格式为同一个文件")
	// 链式操作设置文件名称格式
	glog.File("stderr.log").Print(ctx, "支持链式操作")
	glog.File("error-{Ymd}.log").Print(ctx, "文件名称支持带 gtime 日期格式")
	glog.File("access-{Ymd}.log").Print(ctx, "文件名称支持带 gtime 日期格式")

	list, err := gfile.ScanDir(path, "*")
	g.Dump(err)
	g.Dump(list)
}
```

执行后，输出结果为：

```text
<nil>
[
    "/path/to/project/glog/2026-01-05.log",
    "/path/to/project/glog/access-20260105.log",
    "/path/to/project/glog/error-20260105.log",
    "/path/to/project/glog/stderr.log",
    "/path/to/project/glog/stdout.log",
]
```

可以看到，文件名称格式中如果需要使用 `gtime` 时间格式，格式内容需要使用 `{xxx}` 包含起来。该示例中也使用到了链式操作的特性，更多说明请参考：[日志组件-链式操作](https://goframe.org/docs/core/glog-chaining)。

## 日志目录

默认情况下，`glog` 仅会将日志内容输出到标准输出（`stdout`），不会写入磁盘文件。我们可以通过 `SetPath` 方法设置日志输出的目录路径，这样日志内容将会写入到指定目录下的日志文件中，并且由于其内部使用了 `gfpool` 文件指针池，文件写入的效率相当优秀；同时可通过 `GetPath` 方法获取当前配置的日志输出目录（未设置时返回空字符串 `""`）。

相关方法签名：

```go
// 包级方法
func SetPath(path string) error
func GetPath() string

// Logger 对象方法
func (l *Logger) SetPath(path string) error
func (l *Logger) GetPath() string
```

简单示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gfile"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	path := "./glog"
	if err := glog.SetPath(path); err != nil {
		panic(err)
	}
	glog.Print(ctx, "日志内容")
	g.Dump(glog.GetPath())
	list, err := gfile.ScanDir(path, "*")
	g.Dump(err)
	g.Dump(list)
}
```

执行后，输出内容为：

```text
2026-01-05T11:32:16.742+08:00 日志内容
"./glog"
<nil>
[
    "/path/to/project/glog/2026-01-05.log",
]
```

当通过 `SetPath` 设置日志的输出目录时，如果目录不存在，`SetPath` 会自动递归创建该目录路径。可以看到，调用 `glog.SetPath("./glog")` 与 `glog.Print` 之后，在当前工作目录下创建了日志目录 `./glog`，并且在其下生成了以当天日期命名的日志文件，同时 `glog.GetPath()` 返回当前设置的日志目录路径。此外，默认情况下日志内容不仅输出到了文件，也会同时输出到终端，我们可以通过 `SetStdoutPrint(false)` 方法来关闭终端的日志输出，使日志内容仅输出到日志文件中。
