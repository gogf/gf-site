---
title: "日志组件-调试信息"
url: "https://goframe.org/docs/core/glog-debug"
markdown_url: "https://goframe.org/docs/core/glog-debug.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍 GoFrame 框架日志组件 glog 中 Debug 与 Debugf 调试日志的使用方式，适用于开发与测试环境排查问题。详细讲解通过 SetDebug 方法动态开关调试输出，以及在 glog 包初始化阶段通过命令行启动参数 --gf.glog.debug=false 或系统环境变量 GF_GLOG_DEBUG=false 关闭默认调试日志的机制与注意事项。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "调试信息", "glog", "Debug", "Debugf", "SetDebug", "LEVEL_DEBU", "命令行参数", "环境变量", "GF_GLOG_DEBUG", "gf.glog.debug", "开发环境", "测试环境", "日志输出"]
---

# 日志组件-调试信息

## 基本使用

`Debug` / `Debugf` 是非常实用的调试信息记录方法，常用于开发与测试环境中。当应用上线之后，可以方便地通过 `SetDebug`、配置文件、命令行参数或环境变量进行开启或关闭（默认开启）。

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	ctx := context.TODO()
	gtimer.SetTimeout(ctx, 3*time.Second, func(ctx context.Context) {
		g.Log().SetDebug(false)
	})
	for {
		g.Log().Debug(ctx, gtime.Datetime())
		g.Log().Info(ctx, gtime.Datetime())
		time.Sleep(time.Second)
	}
}
```

该示例中使用 `g.Log().Debug` 方法输出调试信息，3 秒后通过 `g.Log().SetDebug(false)` 关闭调试信息的输出（内部会清除日志级别中的 `LEVEL_DEBU` 标志位）。执行后，输出结果如下，可以看到仅输出了 3 条 `[DEBU]` 调试日志，后续调试日志不再输出：

```text
2026-01-05T15:59:05.674+08:00 [DEBU] 2026-01-05 15:59:05
2026-01-05T15:59:05.675+08:00 [INFO] 2026-01-05 15:59:05
2026-01-05T15:59:06.684+08:00 [DEBU] 2026-01-05 15:59:06
2026-01-05T15:59:06.684+08:00 [INFO] 2026-01-05 15:59:06
2026-01-05T15:59:07.692+08:00 [DEBU] 2026-01-05 15:59:07
2026-01-05T15:59:07.692+08:00 [INFO] 2026-01-05 15:59:07
2026-01-05T15:59:08.708+08:00 [INFO] 2026-01-05 15:59:08
2026-01-05T15:59:09.717+08:00 [INFO] 2026-01-05 15:59:09
2026-01-05T15:59:10.728+08:00 [INFO] 2026-01-05 15:59:10
2026-01-05T15:59:11.733+08:00 [INFO] 2026-01-05 15:59:11
```

## 通过命令行参数或环境变量关闭

除了在代码中调用 `SetDebug(false)`，还可以通过命令行启动参数或系统环境变量在进程启动时关闭默认的调试日志输出：

1. **命令行启动参数**：`--gf.glog.debug=false`（例如 `./main --gf.glog.debug=false`，也兼容单横线 `-gf.glog.debug=false`）；
2. **系统环境变量**：`GF_GLOG_DEBUG=false`（例如 `GF_GLOG_DEBUG=false ./main`）。

:::note
- 上述命令行参数与环境变量会在 `glog` 包初始化（`init()`）阶段读取并生效，且命令行参数优先级高于环境变量。
- 该配置同时影响包级默认日志对象（`glog.DefaultLogger()`）以及后续通过 `glog.New()` 创建的日志对象（`DefaultConfig()` 默认会剔除 `LEVEL_DEBU` 级别）。
- 如果后续又通过配置文件中的 `level` 项（如 `level: "all"`）或代码调用 `SetLevel` / `SetLevelStr` / `SetDebug(true)` 显式修改了日志级别，则以后续显式配置为准。
:::
