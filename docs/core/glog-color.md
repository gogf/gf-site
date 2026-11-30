---
title: "日志组件-颜色打印"
url: "https://goframe.org/docs/core/glog-color"
markdown_url: "https://goframe.org/docs/core/glog-color.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-02-11"
description: "详细介绍`GoFrame`框架日志组件的颜色打印功能，通过为不同日志级别添加颜色突出显示，提高日志的可读性。默认情况下终端自带颜色输出，文件日志不带颜色。讲解如何通过配置文件中的`stdoutColorDisabled`和`writerColorEnable`选项，或者通过代码中的`SetWriterColorEnable`方法来启用文件日志颜色输出。提供了不同日志级别（`Debug`、`Info`、`Notice`、`Warning`、`Error`等）的默认颜色对应表。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "颜色打印", "日志等级", "日志配置", "日志可查看性", "终端颜色输出", "文件日志", "日志调试"]
---

# 日志组件-颜色打印

## 颜色打印

可以增加日志的可查看性，打印日志时，会将错误等级文字通过添加字体颜色的方式突出显示。

## 效果示例

```go
package main

import (
    "context"

    "github.com/gogf/gf/v2/frame/g"
)

func main() {
    ctx := context.TODO()
    g.Log().Debug(ctx, "Debug")
    g.Log().Info(ctx, "Info")
    g.Log().Notice(ctx, "Notice")
    g.Log().Warning(ctx, "Warning")
    g.Log().Error(ctx, "Error")
}
```

![](https://goframe.org/markdown/14e84e84c66a71247cfb1d19dd4bc07d.png)

## 使用配置

控制台是必然会自带颜色输出的，文件日志默认不带颜色

若需要在文件中的日志也带上颜色可以在配置文件中添加配置

```yaml
logger:
  stdoutColorDisabled: false # 是否关闭终端的颜色打印。默认否，表示终端的颜色输出。
  writerColorEnable:   false # 是否开启Writer的颜色打印。默认否，表示不输出颜色到自定义的Writer或者文件。
```

也可以在代码中添加

```go
g.Log().SetWriterColorEnable(true)
```

得到效果如下（红框部分是添加了文件日志颜色后的效果，另外部分为未开启时的效果）

![](https://goframe.org/markdown/034442032ae97084b092395d8c9daa93.png)

## 默认颜色对应表

默认情况下，不同日志等级对应的颜色如下：

```go
// \v2\os\glog\glog_logger_color.go
var defaultLevelColor = map[int]int{
    LEVEL_DEBU: COLOR_YELLOW,
    LEVEL_INFO: COLOR_GREEN,
    LEVEL_NOTI: COLOR_CYAN,
    LEVEL_WARN: COLOR_MAGENTA,
    LEVEL_ERRO: COLOR_RED,
    LEVEL_CRIT: COLOR_HI_RED,
    LEVEL_PANI: COLOR_HI_RED,
    LEVEL_FATA: COLOR_HI_RED,
}
```
