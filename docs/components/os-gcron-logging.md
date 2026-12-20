---
title: "定时任务-日志管理"
url: "https://goframe.org/docs/components/os-gcron-logging"
markdown_url: "https://goframe.org/docs/components/os-gcron-logging.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 定时任务-gcron"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中gcron组件的日志管理机制，说明默认Cron.logger为nil时的行为、未设置日志对象时仅在任务panic回退使用glog.DefaultLogger输出错误日志的机制，以及如何通过包级与*Cron实例的SetLogger和GetLogger方法启用和自定义运行调试日志。"
keywords: ["GoFrame", "GoFrame框架", "gcron", "日志管理", "定时任务", "日志组件", "SetLogger", "GetLogger", "DefaultLogger", "glog", "ILogger", "调试日志", "异常捕获", "panic日志", "日志级别"]
---

# 定时任务-日志管理

## 基本介绍

`gcron` 组件集成了 `GoFrame` 统一的日志接口 `glog.ILogger`，因此可以复用框架日志组件的所有特性（如输出到文件、日志轮转、级别过滤、链路追踪等）。

`gcron` 的日志记录行为如下：

- **默认状态（`logger == nil`）**：`Cron` 对象初始化时内部的 `logger` 默认为 `nil`。在未调用 `SetLogger` 设置日志对象时：
  - **运行调试日志**（任务开始、结束、停止或被移除等，内部通过 `Debugf` 记录）会直接跳过，**不会输出任何运行日志**。
  - **异常错误日志**：当定时任务回调函数执行发生 `panic` 时，`gcron` 会自动 `recover` 捕获异常；如果当前 `Cron` 未设置日志对象（`logger == nil`），则会回退使用全局默认日志对象 `glog.DefaultLogger()` 的 `Errorf` 方法输出错误日志，确保任务异常不会被静默吞掉。
- **自定义日志对象**：调用 `SetLogger` 传入实现了 `glog.ILogger` 的日志对象后，`gcron` 的运行日志（`Debugf` 级别）与异常日志（`Errorf` 级别）均会交由该日志对象输出，具体是否输出完全由所传入 `logger` 自身的日志级别等配置决定（`gcron` 内部不再做额外的硬编码级别掩码过滤）。

相关方法（同时支持包级默认 `Cron` 对象和 `*Cron` 自定义实例）：

```go
// 包级方法（作用于全局默认 Cron 对象）
func SetLogger(logger glog.ILogger)
func GetLogger() glog.ILogger

// 实例方法（作用于通过 gcron.New() 创建的自定义 Cron 对象）
func (c *Cron) SetLogger(logger glog.ILogger)
func (c *Cron) GetLogger() glog.ILogger
```

:::tip
日志组件特性请参考 [日志组件](https://goframe.org/docs/core/glog) 章节。
:::

## 使用示例

### 全局默认 `gcron` 设置日志

通过 `gcron.SetLogger` 为默认定时任务对象设置自定义 `glog.Logger`，启用 `DEBUG` 级别以输出任务的完整运行轨迹：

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

执行后，终端输出结果为：

![](https://goframe.org/markdown/673cee2f61375b3979a03c30934fd8d8.png)

### 自定义 `*Cron` 实例设置日志

如果业务中使用 `gcron.New()` 创建了独立的定时任务管理器，可以通过实例方法 `(*Cron).SetLogger` 和 `(*Cron).GetLogger` 单独管理其日志对象，互不干扰：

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

	// 未设置前 GetLogger 返回 nil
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

执行后，输出类似如下结果：

```text
default logger: <nil>
logger configured: true
2026-12-18 15:50:01.002 [DEBU] {189cwi9ngk0cfp7l8gcwciw100sr9cuu} cron job "main.main.func1(@every 1s)" starts
2026-12-18 15:50:01.002 [INFO] {189cwi9ngk0cfp7l8gcwciw100sr9cuu} custom cron job running
2026-12-18 15:50:01.002 [DEBU] {189cwi9ngk0cfp7l8gcwciw100sr9cuu} cron job "main.main.func1(@every 1s)" ends
```
