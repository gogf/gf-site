---
title: "Logging - Debug Info"
url: "https://goframe.org/en/docs/core/glog-debug"
markdown_url: "https://goframe.org/en/docs/core/glog-debug.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "Learn how to record and control debug logs using Debug and Debugf in the GoFrame glog component for development and testing environments. Covers dynamically toggling debug output with SetDebug, as well as disabling default debug logging at package initialization via the --gf.glog.debug=false command-line flag or the GF_GLOG_DEBUG=false environment variable."
keywords: ["GoFrame", "GoFrame framework", "logging component", "debug information", "glog", "Debug", "Debugf", "SetDebug", "LEVEL_DEBU", "command-line flags", "environment variables", "GF_GLOG_DEBUG", "gf.glog.debug", "development environment", "testing environment", "log output"]
---

# Logging - Debug Info

## Basic Usage

`Debug` / `Debugf` are convenient methods for recording debug information, commonly used in development and testing environments. In production, you can easily enable or disable debug logging via `SetDebug`, configuration files, command-line arguments, or environment variables (enabled by default).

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

In this example, `g.Log().Debug` emits debug logs, and after 3 seconds `g.Log().SetDebug(false)` disables debug output (which clears the `LEVEL_DEBU` bit from the logger's level mask). After execution, only 3 `[DEBU]` entries are printed, and subsequent debug logs are suppressed:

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

## Disabling via Command-Line Flag or Environment Variable

In addition to calling `SetDebug(false)` in code, you can disable default debug logging at process startup via a command-line argument or an environment variable:

1. **Command-line startup argument**: `--gf.glog.debug=false` (for example, `./main --gf.glog.debug=false`; single-dash `-gf.glog.debug=false` is also accepted);
2. **Environment variable**: `GF_GLOG_DEBUG=false` (for example, `GF_GLOG_DEBUG=false ./main`).

:::note
- Both the command-line argument and environment variable are evaluated during `glog` package initialization (`init()`), with command-line arguments taking precedence over environment variables.
- This setting applies to both the package-level default logger (`glog.DefaultLogger()`) and subsequently created `glog.New()` instances (`DefaultConfig()` clears `LEVEL_DEBU` when debug is disabled).
- If a logger's level is later explicitly configured via a configuration file (`level: "all"`) or via `SetLevel` / `SetLevelStr` / `SetDebug(true)`, the explicit setting takes effect.
:::
