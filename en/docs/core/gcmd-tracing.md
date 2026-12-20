---
title: "Command - Tracing"
url: "https://goframe.org/en/docs/core/gcmd-tracing"
markdown_url: "https://goframe.org/en/docs/core/gcmd-tracing.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Command Line"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed introduction to the cross-process tracing feature of the GoFrame framework's command management component. Based on the OpenTelemetry specification, it automatically propagates trace information between main and child processes, which is especially useful for short-lived processes by obtaining the initialization context via gctx.GetInitCtx()."
keywords: ["GoFrame", "GoFrame Framework", "Command Management", "Tracing", "OpenTelemetry", "Main Process", "Sub Process", "gcmd", "gproc", "gctx"]
---

# Command - Tracing

## Introduction

The `GoFrame` command management component also supports cross-process tracing, which is particularly useful for short-lived processes.

Tracing across the entire framework adheres to the `OpenTelemetry` specification.

## Usage Example

### Main Process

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

### Sub Process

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

### Execution Result

After execution, the terminal output is as follows:

```bash
$ go run main.go
2022-06-21 20:35:06.196 [DEBU] {00698a61e2a2fa1661da5d7993d72e8c} this is main process
2022-06-21 20:35:07.482 [DEBU] {00698a61e2a2fa1661da5d7993d72e8c} this is sub process
```

As you can see, the trace information has been automatically propagated to the sub-process.
