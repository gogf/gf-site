---
title: "Cron Job - Logging"
url: "https://goframe.org/en/docs/components/os-gcron-logging"
markdown_url: "https://goframe.org/en/docs/components/os-gcron-logging.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 定时任务-gcron"
published: "2024-11-24"
updated: "2026-12-18"
description: "Detailed guide to logging management in the GoFrame gcron component, explaining the default nil logger behavior, automatic fallback to glog.DefaultLogger on task panics, and how to enable and customize runtime debug logging via both package-level and *Cron instance SetLogger and GetLogger methods."
keywords: ["GoFrame", "GoFrame Framework", "gcron", "Log Management", "Scheduled Task", "Log Component", "SetLogger", "GetLogger", "DefaultLogger", "glog", "ILogger", "Debug Log", "Panic Recovery", "Error Log", "Log Level"]
---

# Cron Job - Logging

## Introduction

The `gcron` component integrates GoFrame's unified logging interface `glog.ILogger`, allowing you to reuse all features of the logging component (file output, log rotation, level filtering, distributed tracing, etc.).

The logging behavior of `gcron` works as follows:

- **Default State (`logger == nil`)**: A `Cron` instance initializes with its internal `logger` set to `nil`. When `SetLogger` has not been called:
  - **Runtime debug logs** (job start, end, stop, or removal, recorded internally via `Debugf`) are skipped directly, so **no runtime logs are written**.
  - **Panic error logs**: When a scheduled job panics during execution, `gcron` automatically recovers the exception. If no logger is configured on the `Cron` instance (`logger == nil`), it falls back to `glog.DefaultLogger().Errorf(...)` so task failures are never silently swallowed.
- **Custom Logger**: Once a `glog.ILogger` implementation is configured via `SetLogger`, both runtime logs (`Debugf`) and error logs (`Errorf`) are dispatched to that logger. Whether specific levels are emitted depends entirely on the configured logger's own level settings (`gcron` applies no hardcoded level mask internally).

Relevant methods (available both at the package level for the default `Cron` instance and as methods on custom `*Cron` instances):

```go
// Package-level functions (operating on the global default Cron instance)
func SetLogger(logger glog.ILogger)
func GetLogger() glog.ILogger

// Instance methods (operating on a custom Cron instance created via gcron.New())
func (c *Cron) SetLogger(logger glog.ILogger)
func (c *Cron) GetLogger() glog.ILogger
```

:::tip
For full logging component features, please refer to the [Logging](https://goframe.org/en/docs/core/glog) section.
:::

## Usage Examples

### Configuring the Global Default `gcron` Logger

Use `gcron.SetLogger` to assign a custom `glog.Logger` to the default cron manager and enable `DEBUG`-level logging to observe the full lifecycle of each job:

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	var (
		err    error
		ctx    = gctx.New()
		logger = glog.New()
	)
	logger.SetLevel(glog.LEVEL_ALL)
	gcron.SetLogger(logger)

	_, err = gcron.Add(ctx, "* * * * * ?", func(ctx context.Context) {
		g.Log().Info(ctx, "test")
	})
	if err != nil {
		panic(err)
	}
	time.Sleep(3 * time.Second)
}
```

After execution, the terminal output is:

![](https://goframe.org/markdown/673cee2f61375b3979a03c30934fd8d8.png)

### Configuring a Custom `*Cron` Instance Logger

When using an isolated cron manager created with `gcron.New()`, you can configure and inspect its logger independently using `(*Cron).SetLogger` and `(*Cron).GetLogger`:

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gcron"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	var (
		ctx    = gctx.New()
		cron   = gcron.New()
		logger = glog.New()
	)
	defer cron.Close()

	// GetLogger returns nil before a logger is set
	fmt.Println("default logger:", cron.GetLogger())

	logger.SetLevel(glog.LEVEL_ALL)
	cron.SetLogger(logger)
	fmt.Println("logger configured:", cron.GetLogger() != nil)

	_, err := cron.AddOnce(ctx, "@every 1s", func(ctx context.Context) {
		logger.Info(ctx, "custom cron job running")
	})
	if err != nil {
		panic(err)
	}
	time.Sleep(2 * time.Second)
}
```

After execution, the output looks similar to:

```text
default logger: <nil>
logger configured: true
2026-12-18 15:50:01.002 [DEBU] {189cwi9ngk0cfp7l8gcwciw100sr9cuu} cron job "main.main.func1(@every 1s)" starts
2026-12-18 15:50:01.002 [INFO] {189cwi9ngk0cfp7l8gcwciw100sr9cuu} custom cron job running
2026-12-18 15:50:01.002 [DEBU] {189cwi9ngk0cfp7l8gcwciw100sr9cuu} cron job "main.main.func1(@every 1s)" ends
```
