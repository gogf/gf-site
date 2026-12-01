---
title: "日志组件-调试信息"
url: "https://goframe.org/docs/core/glog-debug"
markdown_url: "https://goframe.org/docs/core/glog-debug.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍`GoFrame`框架日志组件中`Debug`和`Debugf`方法的使用，适用于开发和测试环境中记录调试信息。详细讲解如何通过`SetDebug`方法、配置文件、命令行参数或环境变量来控制调试信息的开启和关闭。通过代码示例演示如何动态切换调试日志的输出状态，提供了灵活的调试控制机制。"
keywords: ["GoFrame", "日志组件", "调试信息", "Debug方法", "测试环境", "SetDebug", "示例代码", "日志输出", "命令行参数", "环境变量"]
---

# 日志组件-调试信息

`Debug`/`Debugf`是非常有用的几个方法，用于调试信息的记录，常用于开发/测试环境中，当应用上线之后可以方便地使用`SetDebug`或者配置文件进行开启/关闭。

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

该示例中使用`glog.Debug`方法输出调试信息，3秒后关闭调试信息的输出。执行后，输出结果如下，可以看到只输出了3条日志信息，后续的调试日志信息由于通过`SetDebug`方法关闭后，便不再输出。

```html
2022-01-05 15:59:05.674 [DEBU] 2022-01-05 15:59:05
2022-01-05 15:59:05.675 [INFO] 2022-01-05 15:59:05
2022-01-05 15:59:06.684 [DEBU] 2022-01-05 15:59:06
2022-01-05 15:59:06.684 [INFO] 2022-01-05 15:59:06
2022-01-05 15:59:07.692 [DEBU] 2022-01-05 15:59:07
2022-01-05 15:59:07.692 [INFO] 2022-01-05 15:59:07
2022-01-05 15:59:08.708 [INFO] 2022-01-05 15:59:08
2022-01-05 15:59:09.717 [INFO] 2022-01-05 15:59:09
2022-01-05 15:59:10.728 [INFO] 2022-01-05 15:59:10
2022-01-05 15:59:11.733 [INFO] 2022-01-05 15:59:11
```

> 我们还可以通过命令行参数或者系统环境变量参数的方式关闭掉调试信息。
>
> 1. 修改命令行启动参数 - `gf.glog.debug=false`；
> 2. 修改指定的环境变量 - `GF_GLOG_DEBUG=false`；
