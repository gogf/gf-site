---
title: "日志组件-文件目录"
url: "https://goframe.org/docs/core/glog-file-folder"
markdown_url: "https://goframe.org/docs/core/glog-file-folder.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍`GoFrame`框架日志组件中如何设置日志文件的名称和输出目录。通过`SetFile`方法可以自定义日志文件名称格式，支持`gtime`时间格式变量，方便按日期分割日志文件。通过`SetPath`方法可以指定日志输出目录，利用`gfpool`文件指针池实现高效的文件写入操作。默认日志文件名称格式为`YYYY-MM-DD.log`，目录不存在时会自动递归创建。"
keywords: ["GoFrame", "日志组件", "文件目录", "日志文件", "SetFile方法", "gtime时间格式", "链式操作", "SetPath方法", "gfpool文件指针池", "日志目录"]
---

# 日志组件-文件目录

## 日志文件

默认情况下，日志文件名称以当前时间日期命名，格式为`YYYY-MM-DD.log`，我们可以使用`SetFile`方法来设置文件名称的格式，并且文件名称格式支持[时间管理-gtime](https://goframe.org/docs/components/os-gtime)时间格式。简单示例：

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gfile"
    "github.com/gogf/gf/v2/os/glog"
)

// 设置日志等级
func main() {
    ctx := context.TODO()
    path := "./glog"
    glog.SetPath(path)
    glog.SetStdoutPrint(false)
    // 使用默认文件名称格式
    glog.Print(ctx, "标准文件名称格式，使用当前时间时期")
    // 通过SetFile设置文件名称格式
    glog.SetFile("stdout.log")
    glog.Print(ctx, "设置日志输出文件名称格式为同一个文件")
    // 链式操作设置文件名称格式
    glog.File("stderr.log").Print(ctx, "支持链式操作")
    glog.File("error-{Ymd}.log").Print(ctx, "文件名称支持带gtime日期格式")
    glog.File("access-{Ymd}.log").Print(ctx, "文件名称支持带gtime日期格式")

    list, err := gfile.ScanDir(path, "*")
    g.Dump(err)
    g.Dump(list)
}

```

执行后，输出结果为：

```html
<nil>
[
    "C:\hailaz\test\glog\2021-12-31.log",
    "C:\hailaz\test\glog\access-20211231.log",
    "C:\hailaz\test\glog\error-20211231.log",
    "C:\hailaz\test\glog\stderr.log",
    "C:\hailaz\test\glog\stdout.log",
]
```

可以看到，文件名称格式中如果需要使用`gtime`时间格式，格式内容需要使用`{xxx}`包含起来。该示例中也使用到了`链式操作`的特性，具体请看后续说明。

## 日志目录

默认情况下，`glog`将会输出日志内容到标准输出，我们可以通过`SetPath`方法设置日志输出的目录路径，这样日志内容将会写入到日志文件中，并且由于其内部使用了`gfpool`文件指针池，文件写入的效率相当优秀。简单示例：

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
    "github.com/gogf/gf/v2/os/gfile"
    "github.com/gogf/gf/v2/os/glog"
)

// 设置日志等级
func main() {
    ctx := context.TODO()
    path := "./glog"
    glog.SetPath(path)
    glog.Print(ctx, "日志内容")
    list, err := gfile.ScanDir(path, "*")
    g.Dump(err)
    g.Dump(list)
}

```

执行后，输出内容为：

```html
2021-12-31 11:32:16.742 日志内容
<nil>
[
    "C:\hailaz\test\glog\2021-12-31.log",
]
```

当通过`SetPath`设置日志的输出目录，如果目录不存在时，将会递归创建该目录路径。可以看到，执行`Println`之后，在`/tmp`下创建了日志目录`glog`，并且在其下生成了日志文件。同时，我们也可以看见日志内容不仅输出到了文件，默认情况下也输出到了终端，我们可以通过`SetStdoutPrint(false)`方法来关闭终端的日志输出，这样日志内容仅会输出到日志文件中。
