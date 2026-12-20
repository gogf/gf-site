---
title: "日志组件-异步输出"
url: "https://goframe.org/docs/core/glog-async"
markdown_url: "https://goframe.org/docs/core/glog-async.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍 GoFrame 框架日志组件 glog 的异步输出功能，利用单工作协程 grpool 降低资源占用并保证异步日志顺序。详细讲解通过 SetAsync/SetFlags 全局开启与通过 Async 链式方法按次控制异步输出的用法，并重点说明 v2.10.5 起 Fatal/Fatalf 强制同步输出机制，避免进程退出前丢失致命错误日志。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "异步输出", "glog", "goroutine", "grpool", "SetAsync", "SetFlags", "F_ASYNC", "Async", "Fatal", "Fatalf", "链式操作", "日志优化", "资源占用"]
---

# 日志组件-异步输出

对于日志输出即时性要求不高的内容，可以通过异步的方式输出日志，异步输出使得日志打印调用可立即返回，因此效率较高。`glog` 支持异步输出特性，内部使用单工作协程的 `goroutine` 池（`grpool.New(1)`）来管理异步日志打印任务，在充分降低资源占用的同时保证异步日志的写入顺序。

异步输出可以通过日志对象的 `SetAsync` / `SetFlags`（设置 `glog.F_ASYNC` 标志）方法，或者通过链式操作 `Async` 方法实现。需要注意的是：如果通过对象设置方法开启异步输出，那么后续**除 `Fatal` / `Fatalf` 外的日志输出**都将是异步的；如果是通过链式操作 `Async` 输出，那么仅对当前日志输出生效（`Fatal` / `Fatalf` 同样会强制同步输出）。

:::warning
如果对于同一个文件日志输出既采用了同步打印，也采用了异步打印，注意日志文件的内容可能会出现乱序问题，这种情况应当尽量避免。
:::

## `SetAsync`

我们来看一个使用 `SetAsync` 方法实现异步打印的示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().SetAsync(true)
	for i := 0; i < 10; i++ {
		g.Log().Print(ctx, "async log", i)
	}
}
```

执行后，可以发现终端什么内容也没有输出，因为日志输出是异步的，该示例在异步日志任务执行完成之前进程就已经退出了。因此，我们可以稍作改进如下：

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().SetAsync(true)
	for i := 0; i < 10; i++ {
		g.Log().Print(ctx, "async log", i)
	}
	time.Sleep(time.Second)
}
```

执行后，终端输出结果为：

```text
2026-01-05T15:44:21.399+08:00 async log 0
2026-01-05T15:44:21.399+08:00 async log 1
2026-01-05T15:44:21.399+08:00 async log 2
2026-01-05T15:44:21.399+08:00 async log 3
2026-01-05T15:44:21.399+08:00 async log 4
2026-01-05T15:44:21.399+08:00 async log 5
2026-01-05T15:44:21.399+08:00 async log 6
2026-01-05T15:44:21.399+08:00 async log 7
2026-01-05T15:44:21.399+08:00 async log 8
2026-01-05T15:44:21.399+08:00 async log 9
```

## `Async` 链式操作

使用链式操作 `Async(enabled ...bool)` 仅对当前调用生效（不传参数时默认为 `true`，传入 `false` 可在异步日志对象上强制当前条日志同步输出）：

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	for i := 0; i < 10; i++ {
		g.Log().Async().Print(ctx, "async log", i)
	}
	g.Log().Print(ctx, "normal log")
	g.Log().Print(ctx, "normal log")
	g.Log().Print(ctx, "normal log")
	time.Sleep(time.Second)
}
```

执行后，终端输出结果示例：

```text
2026-01-05T15:00:44.101+08:00 normal log
2026-01-05T15:00:44.101+08:00 async log 0
2026-01-05T15:00:44.101+08:00 async log 1
2026-01-05T15:00:44.101+08:00 async log 2
2026-01-05T15:00:44.101+08:00 async log 3
2026-01-05T15:00:44.101+08:00 async log 4
2026-01-05T15:00:44.101+08:00 async log 5
2026-01-05T15:00:44.101+08:00 async log 6
2026-01-05T15:00:44.101+08:00 async log 7
2026-01-05T15:00:44.101+08:00 async log 8
2026-01-05T15:00:44.101+08:00 async log 9
2026-01-05T15:00:44.101+08:00 normal log
2026-01-05T15:00:44.103+08:00 normal log
```

## `Fatal` / `Fatalf` 强制同步输出

:::tip 版本支持
自 `GoFrame v2.10.5` 版本起（PR `#4930`），在开启异步日志输出时，`Fatal` 与 `Fatalf` 会自动强制同步输出。
:::

由于 `Fatal` 和 `Fatalf` 在打印日志后会立即调用 `os.Exit(1)` 终止当前进程，若仍将日志投递至异步 `goroutine` 池，进程会在异步任务实际落盘或输出到终端前直接退出，导致致命错误日志丢失。

因此，`glog` 在内部输出判断中明确排除了 `LEVEL_FATA` 级别（`l.config.Flags&F_ASYNC > 0 && level != LEVEL_FATA`）：

- 即使通过 `SetAsync(true)`、`SetFlags(glog.F_ASYNC | ...)` 或链式 `Async()` 开启了异步输出，`Fatal` / `Fatalf` 仍会**同步**完成日志格式化、自定义 `Handler` 执行以及终端/文件写入，随后再调用 `os.Exit(1)`；
- 在此情况下，传递给自定义 `Handler` 的 `HandlerInput.IsAsync` 为 `false`；
- 其他日志级别（`Print`、`Debug`、`Info`、`Notice`、`Warning`、`Error`、`Critical`、`Panic` 等）仍按异步配置进入异步池处理。

使用示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
)

func main() {
	ctx := context.TODO()
	g.Log().SetAsync(true)
	// 即使开启了异步输出，Fatal 也会同步输出日志后再退出进程
	g.Log().Fatal(ctx, "fatal error: failed to initialize service")
}
```

执行后，终端会完整输出 `[FATA]` 日志内容（附带错误堆栈），随后进程以退出码 `1` 终止：

```text
2026-01-05T15:10:02.128+08:00 [FATA] fatal error: failed to initialize service
Stack:
1.  main.main
    /path/to/main.go:13
exit status 1
```
