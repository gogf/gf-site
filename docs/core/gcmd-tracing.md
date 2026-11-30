---
title: "命令管理-链路跟踪"
url: "https://goframe.org/docs/core/gcmd-tracing"
markdown_url: "https://goframe.org/docs/core/gcmd-tracing.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 命令管理"
published: "2024-10-21"
updated: "2026-02-11"
description: "详细介绍`GoFrame`框架命令管理组件的跨进程链路跟踪功能，基于`OpenTelemetry`规范实现主进程与子进程之间的链路信息自动传递，特别适用于临时运行的进程场景，通过`gctx.GetInitCtx()`获取初始化上下文实现链路信息的传递。"
keywords: ["GoFrame", "GoFrame框架", "命令管理", "链路跟踪", "OpenTelemetry", "主进程", "子进程", "gcmd", "gproc", "gctx"]
---

# 命令管理-链路跟踪

## 基本介绍

`GoFrame`命令管理组件也支持跨进程的链路跟踪特性，特别是对于一些临时运行的进程特别有用。

框架整体的链路跟踪都是采用的`OpenTelemetry`规范。

## 使用示例

### 主进程

`main.go`

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gcmd"
    "github.com/gogf/gf/v2/os/gctx"
    "github.com/gogf/gf/v2/os/gproc"
)

var (
    Main = &gcmd.Command{
        Name:  "main",
        Brief: "main process",
        Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
            g.Log().Debug(ctx, `this is main process`)
            return gproc.ShellRun(ctx, `go run sub.go`)
        },
    }
)

func main() {
    Main.Run(gctx.GetInitCtx())
}
```

### 子进程

`sub.go`

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gcmd"
    "github.com/gogf/gf/v2/os/gctx"
)

var (
    Sub = &gcmd.Command{
        Name:  "sub",
        Brief: "sub process",
        Func: func(ctx context.Context, parser *gcmd.Parser) (err error) {
            g.Log().Debug(ctx, `this is sub process`)
            return nil
        },
    }
)

func main() {
    Sub.Run(gctx.GetInitCtx())
}
```

### 执行结果

执行后，终端输出如下：

```bash
$ go run main.go
2022-06-21 20:35:06.196 [DEBU] {00698a61e2a2fa1661da5d7993d72e8c} this is main process
2022-06-21 20:35:07.482 [DEBU] {00698a61e2a2fa1661da5d7993d72e8c} this is sub process
```

可以看到，链路信息已经自动传递给了子进程。
