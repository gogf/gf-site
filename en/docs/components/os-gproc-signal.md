---
title: "Process - Signal"
url: "https://goframe.org/en/docs/components/os-gproc-signal"
markdown_url: "https://goframe.org/en/docs/components/os-gproc-signal.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 进程管理-gproc"
published: "2024-11-24"
updated: "2026-12-18"
description: "Guide to unified process signal listening and graceful shutdown callback handling using GoFrame's os/gproc component. Covers SigHandler, AddSigHandler, AddSigHandlerShutdown, and Listen, contrasts Go standard library os/signal (with buffered signal channels) against gproc, and explains how default OS signal handling is restored upon receiving a shutdown signal so a second signal can terminate a blocked handler."
keywords: ["GoFrame", "GoFrame Framework", "Signal Listening", "Process Management", "gproc", "Signal Handling", "Graceful Shutdown", "SigHandler", "AddSigHandler", "AddSigHandlerShutdown", "Listen", "SIGINT", "SIGTERM", "os/signal", "Signal Callback"]
---

# Process - Signal

## Introduction

The `gproc` component provides unified signal listening and callback handling to solve two common issues: redundant signal-handling logic across multiple components in an application, and the inability to shut down resources cleanly upon receiving an exit signal. Without centralized shutdown signal coordination, when multiple components listen for signals asynchronously in separate goroutines, the main goroutine often returns immediately or waits for an unpredictable duration, terminating the process before cleanup completes. Through unified registration and callback execution, `gproc` ensures every component receives exit signals reliably and performs clean teardown.

Relevant type and functions:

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

Brief description:

- `SigHandler` defines the signal callback function signature `func(sig os.Signal)`.
- `AddSigHandler` registers a callback for one or more specified OS signals.
- `AddSigHandlerShutdown` registers one or more `SigHandler` callbacks for common process shutdown signals (`SIGINT`, `SIGQUIT`, `SIGKILL`, `SIGTERM`, `SIGABRT`).
- `Listen` blocks to listen for signals and automatically invokes registered callbacks (guarded by `sync.Once` so concurrent `Listen()` calls are safe, and each handler runs inside `gutil.TryCatch` so a panic in one handler does not prevent subsequent handlers from running).

:::note Shutdown Signal Behavior
1. As soon as `Listen()` receives any shutdown signal (`SIGINT`, `SIGQUIT`, `SIGKILL`, `SIGTERM`, `SIGABRT`), it restores default OS signal behavior via `signal.Stop` before running shutdown handlers. This guarantees that a second shutdown signal (such as pressing `Ctrl+C` again or sending another `SIGTERM`) can terminate the process even if a shutdown handler blocks. Handlers registered after shutdown listening has ended will not be notified.
2. On Unix-like systems, `SIGKILL` cannot be caught or ignored by user-space processes (the kernel terminates immediately), though it is included in `shutdownSignalMap` as part of the shutdown signal set.
:::

Let's compare two examples.

## Example 1: Using Standard Library Signal Listening

Typical signal-handling code using the Go standard library is shown below (following Go's `os/signal.Notify` guideline, the channel should be buffered with capacity `1`):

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

Run it with `go run`, then press `Ctrl+C` (`Control+C` on macOS terminals as well) to send an interrupt signal:

```bash
$ go run signal_handler.go
Process start, pid: 21928
^CMainProcess is shutting down due to signal: interrupt
MQ is shutting down due to signal: interrupt
```

As shown above, `main` returns immediately and the process exits before the `MQ` goroutine finishes its graceful cleanup.

## Example 2: Using `gproc` Signal Listening

The improved version using `gproc` is as follows:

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

Run it with `go run`, then press `Ctrl+C` (`Control+C` on macOS terminals as well) to exit:

```bash
$ go run signal_handler_gproc.go
Process start, pid: 22876
^CMQ is shutting down due to signal: interrupt
MQ is shut down smoothly
MainProcess is shutting down due to signal: interrupt
```

Notice the difference: all registered shutdown handlers complete cleanly before `gproc.Listen()` returns and the process exits smoothly.
