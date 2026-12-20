---
title: "日志组件-Writer接口"
url: "https://goframe.org/docs/core/glog-writer"
markdown_url: "https://goframe.org/docs/core/glog-writer.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何在 `GoFrame` 框架中使用 `glog` 日志模块的 `io.Writer` 接口实现灵活的自定义日志输出与外部组件对接。全面解析标准输出 `StdoutPrint`、磁盘日志文件 `Path` 与自定义 `Writer` 三路输出通道相互独立且可同时生效的底层工作机制，重点提醒封装内部 `Logger` 时通过 `SetStdoutPrint(false)` 避免终端重复打印日志的注意事项，介绍 `SetWriter`、`GetWriter`、`NewWithWriter`、`To` 与 `SetWriterColorEnable` 等常用方法，并提供可编译运行的严重错误监控告警 `HOOK` 与 `Graylog` 集成完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "Writer接口", "io.Writer", "SetWriter", "GetWriter", "NewWithWriter", "SetStdoutPrint", "SetWriterColorEnable", "日志自定义输出", "自定义Writer", "glog模块", "日志HOOK", "Graylog", "集中式日志管理"]
---

# 日志组件-Writer接口

:::tip
`Writer` 接口是最底层的 `IO` 写入接口，如果业务需要自定义日志格式或结构化输出，建议优先使用 `Handler` 特性，参考章节：[日志组件-Handler](https://goframe.org/docs/core/glog-handler)
:::

## 自定义 `Writer` 接口

`glog` 模块原生实现了标准输出（`StdoutPrint`）以及文件输出（`Path`）的日志内容打印。同时，开发者也可以通过实现标准库 `io.Writer` 接口自定义日志输出目标，`io.Writer` 定义如下：

```go
type Writer interface {
	Write(p []byte) (n int, err error)
}
```

可以通过以下方法配置自定义 `Writer`：

| 方法签名 | 归属 | 说明 |
| --- | --- | --- |
| `NewWithWriter(writer io.Writer) *Logger` | `glog` 包方法 | 创建并返回一个绑定自定义 `io.Writer` 的 `*glog.Logger` 实例 |
| `SetWriter(writer io.Writer)` | `glog` 包方法 / `*glog.Logger` | 为日志对象设置自定义 `io.Writer` |
| `GetWriter() io.Writer` | `glog` 包方法 / `*glog.Logger` | 获取当前设置的自定义 `io.Writer`，未设置时返回 `nil` |
| `To(writer io.Writer) *Logger` | `glog` 包方法 / `*glog.Logger` | 链式方法，为当次日志输出临时指定自定义 `io.Writer` |
| `SetWriterColorEnable(enabled bool)` | `glog` 包方法 / `*glog.Logger` | 控制写入自定义 `Writer` 及文件时是否保留颜色转义符，默认 `false` |

此外，`glog.Logger` 对象本身也实现了 `io.Writer` 接口（`Write(p []byte) (int, error)` 内部通过 `l.Header(false).Print(...)` 写入），因此开发者可以非常方便地将 `glog` 整合到其他接收 `io.Writer` 的模块中。

## 三路输出独立控制机制

:::warning 避免重复输出到终端
在 `glog` 内部（`doFinalPrint`）中，**标准输出（`StdoutPrint`）**、**磁盘文件输出（`Path`）**与**自定义 `Writer`** 是**三条相互独立的输出通道，彼此不再互斥**，可以按需任意组合同时生效：

1. `StdoutPrint` 为 `true`（默认开启）时，日志会输出到标准输出；
2. `Path` 不为空时，日志会写入对应目录下的日志文件；
3. `Writer` 不为 `nil` 时，日志会写入自定义 `io.Writer`。

因此，如果开发者在自定义 `Writer` 内部又封装并调用了另一个 `glog.New()` 实例（其 `StdoutPrint` 默认也为 `true`），请务必在外层日志对象上调用 `SetStdoutPrint(false)` 关闭外层终端输出，否则同一条日志会在终端重复打印两次。若自定义 `Writer` 仅负责向第三方服务（如监控告警、`Graylog`、`Kafka` 等）转发日志，则无需在内部再包装额外的 `glog.Logger`，直接与外层的标准输出和文件输出共存即可。
:::

## 示例1，实现日志 `HOOK`

在该示例中，我们实现了一个自定义的 `Writer` 对象 `MyWriter`。在 `Write` 方法中对日志内容进行判断：如果出现了 `PANI` 或 `FATA` 级别错误，说明发生了严重异常，将第一时间通过 `HTTP` 请求通知 `Monitor` 监控服务，随后再通过内部的 `w.logger` 按需写入日志。由于日志最终由 `w.logger` 输出到终端，我们在外层调用了 `glog.SetStdoutPrint(false)` 以避免重复打印。

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/text/gregex"
)

type MyWriter struct {
	logger *glog.Logger
}

func (w *MyWriter) Write(p []byte) (n int, err error) {
	var (
		s   = string(p)
		ctx = context.Background()
	)
	if gregex.IsMatchString(`PANI|FATA`, s) {
		fmt.Println("SERIOUS ISSUE OCCURRED!! I'd better tell monitor in first time!")
		g.Client().PostContent(ctx, "http://monitor.mydomain.com", s)
	}
	return w.logger.Write(p)
}

func main() {
	var ctx = context.Background()
	// 关闭外层默认标准输出，避免与 MyWriter 内部的 w.logger 重复打印到终端
	glog.SetStdoutPrint(false)
	glog.SetWriter(&MyWriter{
		logger: glog.New(),
	})
	glog.Fatal(ctx, "FATAL ERROR")
}
```

执行后，输出结果为：

```text
SERIOUS ISSUE OCCURRED!! I'd better tell monitor in first time!
2026-07-02T20:14:49.374+08:00 [FATA] FATAL ERROR
Stack:
1.  main.main
    /path/to/demo/main.go:35
```

## 示例2，整合 `Graylog`

假如我们需要输出日志到文件及标准输出，并且同时也需要输出日志到 `Graylog`，可以利用三路输出共存机制：保持外层 `glog` 的标准输出（默认开启）与文件输出（`SetPath`），同时在自定义 `Writer` 中仅负责将数据发送至 `Graylog`。当然同理，我们也可以自定义输出到 `Kafka`、数据库或其他日志收集组件中。

> `Graylog` 是与 `ELK` 可以相提并论的一款集中式日志管理方案，支持数据收集、检索、可视化 `Dashboard`。

示例代码：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
	gelf "github.com/robertkowalski/graylog-golang"
)

type MyGrayLogWriter struct {
	gelf *gelf.Gelf
}

func (w *MyGrayLogWriter) Write(p []byte) (n int, err error) {
	w.gelf.Send(p)
	return len(p), nil
}

func main() {
	var ctx = context.Background()
	// StdoutPrint 默认为 true，可同时开启文件输出和自定义 Writer，三路输出相互独立
	_ = glog.SetPath("/var/log/app")
	glog.SetWriter(&MyGrayLogWriter{
		gelf: gelf.New(gelf.Config{
			GraylogPort:     80,
			GraylogHostname: "graylog-host.com",
			Connection:      "wan",
			MaxChunkSizeWan: 42,
			MaxChunkSizeLan: 1337,
		}),
	})
	glog.Print(ctx, "test log")
}
```
