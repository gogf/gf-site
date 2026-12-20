---
title: "进程管理-信号监听"
url: "https://goframe.org/docs/components/os-gproc-signal"
markdown_url: "https://goframe.org/docs/components/os-gproc-signal.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 进程管理-gproc"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍如何使用GoFrame框架os/gproc组件实现统一的进程信号监听与优雅退出回调处理，解决多组件异步监听信号导致的冗余逻辑与无法平滑析构问题。文档涵盖SigHandler、AddSigHandler、AddSigHandlerShutdown与Listen的完整定义，对比标准库os/signal（含缓冲通道规范）与gproc的差异，并说明收到退出信号后自动恢复默认信号处理以支持二次信号强制终止的行为细节。"
keywords: ["GoFrame", "GoFrame框架", "信号监听", "进程管理", "gproc", "信号处理", "平滑退出", "优雅关闭", "SigHandler", "AddSigHandler", "AddSigHandlerShutdown", "Listen", "SIGINT", "SIGTERM", "os/signal", "信号回调"]
---

# 进程管理-信号监听

## 基本介绍

`gproc` 组件提供了统一的信号监听和回调处理功能，目的是解决在程序中多个不同组件冗余的信号处理逻辑，以及接收退出信号后无法平滑析构的痛点。在没有统一退出信号监听的组件下，当多个组件通过 `goroutine` 异步监听信号，主 `goroutine` 接收到退出信号往往会直接退出，或者等待一段无法预测的时间退出，造成程序其实无法平滑退出，可能引起一些不可预料的问题。`gproc` 通过统一的信号注册和回调处理，使得各个组件能够有效地接收到退出信号并做相应析构处理，使得程序的信号处理逻辑更加严谨。

相关类型与方法：

```go
// SigHandler defines a function type for signal handling.
type SigHandler func(sig os.Signal)

// AddSigHandler adds custom signal handler for custom one or more signals.
func AddSigHandler(handler SigHandler, signals ...os.Signal)

// AddSigHandlerShutdown adds custom signal handler for shutdown signals:
// syscall.SIGINT,
// syscall.SIGQUIT,
// syscall.SIGKILL,
// syscall.SIGTERM,
// syscall.SIGABRT.
func AddSigHandlerShutdown(handler ...SigHandler)

// Listen blocks and does signal listening and handling.
func Listen()
```

简要介绍：

- `SigHandler` 定义信号处理回调的函数类型 `func(sig os.Signal)`。
- `AddSigHandler` 方法用于添加对指定一个或多个信号的监听和对应回调函数注册。
- `AddSigHandlerShutdown` 方法用于添加对常见进程退出信号（`SIGINT`、`SIGQUIT`、`SIGKILL`、`SIGTERM`、`SIGABRT`）的监听和对应回调函数注册，支持一次注册多个 `SigHandler`。
- `Listen` 方法用于阻塞监听信号并自动执行回调函数调用（内部由 `sync.Once` 保证并发多次调用安全，且每次回调执行均包裹在 `gutil.TryCatch` 中，防止单个回调 `panic` 中断其他回调）。

:::note 退出信号处理行为说明
1. 当 `Listen()` 收到任一退出信号（`SIGINT`、`SIGQUIT`、`SIGKILL`、`SIGTERM`、`SIGABRT`）时，会在执行退出回调前先调用 `signal.Stop` 恢复操作系统默认信号行为：如果某个退出回调发生阻塞，再次发送退出信号（如再次按下 `Ctrl+C` 或发送 `SIGTERM`）即可立即终止进程，而不会被静默吞掉；同时退出监听结束后再调用 `AddSigHandler` / `AddSigHandlerShutdown` 注册的新回调不会被触发。
2. 在类 `Unix` 系统中，`SIGKILL` 无法被用户态进程捕获或忽略（内核会直接终止进程），但 `shutdownSignalMap` 中仍包含该常量以便统一归类退出信号。
:::

我们来看两个示例。

## 示例 1，使用标准库信号监听

使用标准库信号监听机制的常见代码逻辑如下（按 `Go` 标准库 `os/signal.Notify` 规范，接收通道应使用带缓冲的通道，例如容量 `1`）：

```go
package main

import (
	"fmt"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func signalHandlerForMQ() {
	var (
		sig          os.Signal
		receivedChan = make(chan os.Signal, 1)
	)
	signal.Notify(
		receivedChan,
		syscall.SIGINT,
		syscall.SIGQUIT,
		syscall.SIGTERM,
		syscall.SIGABRT,
	)
	for {
		sig = <-receivedChan
		fmt.Println("MQ is shutting down due to signal:", sig.String())
		time.Sleep(time.Second)
		fmt.Println("MQ is shut down smoothly")
		return
	}
}

func main() {
	fmt.Println("Process start, pid:", os.Getpid())
	go signalHandlerForMQ()

	var (
		sig          os.Signal
		receivedChan = make(chan os.Signal, 1)
	)
	signal.Notify(
		receivedChan,
		syscall.SIGINT,
		syscall.SIGQUIT,
		syscall.SIGTERM,
		syscall.SIGABRT,
	)
	for {
		sig = <-receivedChan
		fmt.Println("MainProcess is shutting down due to signal:", sig.String())
		return
	}
}
```

我们通过 `go run` 命令来执行一下，随后在终端中通过 `Ctrl+C`（`macOS` 终端同样是 `Control+C`）发送中断信号退出：

```bash
$ go run signal_handler.go
Process start, pid: 21928
^CMainProcess is shutting down due to signal: interrupt
MQ is shutting down due to signal: interrupt
```

可以看到，好可惜，那个 `MQ` 的 `goroutine` 还没完全退出，主协程就返回导致进程被强行关闭。

## 示例 2，使用 `gproc` 信号监听

使用 `gproc` 组件改进后的信号监听机制如下：

```go
package main

import (
	"fmt"
	"os"
	"time"

	"github.com/gogf/gf/v2/os/gproc"
)

func signalHandlerForMQ(sig os.Signal) {
	fmt.Println("MQ is shutting down due to signal:", sig.String())
	time.Sleep(time.Second)
	fmt.Println("MQ is shut down smoothly")
}

func signalHandlerForMain(sig os.Signal) {
	fmt.Println("MainProcess is shutting down due to signal:", sig.String())
}

func main() {
	fmt.Println("Process start, pid:", os.Getpid())
	gproc.AddSigHandlerShutdown(
		signalHandlerForMQ,
		signalHandlerForMain,
	)
	gproc.Listen()
}
```

我们通过 `go run` 命令来执行一下，随后在终端中通过 `Ctrl+C`（`macOS` 终端同样是 `Control+C`）发送中断信号退出：

```bash
$ go run signal_handler_gproc.go
Process start, pid: 22876
^CMQ is shutting down due to signal: interrupt
MQ is shut down smoothly
MainProcess is shutting down due to signal: interrupt
```

看到差别了吧！所有注册的信号回调都会完整执行完毕，随后 `gproc.Listen()` 返回、进程平滑退出。
