---
title: "日志组件-颜色打印"
url: "https://goframe.org/docs/core/glog-color"
markdown_url: "https://goframe.org/docs/core/glog-color.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架日志组件 glog 的颜色打印功能，说明终端默认开启带级别日志的颜色输出而无级别 Print/Printf 与文件/Writer 默认不带颜色的机制。提供配置文件选项 stdoutColorDisabled 与 writerColorEnable、代码方法 SetStdoutColorDisabled 与 SetWriterColorEnable、全部 16 个 COLOR_* 颜色常量及默认日志级别颜色映射表。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "颜色打印", "glog", "日志等级", "日志配置", "stdoutColorDisabled", "writerColorEnable", "SetStdoutColorDisabled", "SetWriterColorEnable", "COLOR_RED", "COLOR_GREEN", "终端颜色输出", "文件日志", "日志调试"]
---

# 日志组件-颜色打印

## 颜色打印

颜色打印可以有效提升日志的可读性。在打印带日志级别的日志时，组件会通过为日志级别标识（如 `[DEBU]`、`[INFO]`、`[ERRO]` 等）添加字体颜色的方式将其突出显示。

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

默认情况下，终端（标准输出 `stdout`）对带日志级别标识的日志（`Debug`、`Info`、`Notice`、`Warning`、`Error`、`Critical`、`Panic`、`Fatal`）开启颜色输出，而无级别的 `Print` / `Printf` 方法不包含级别标识因此不带颜色（当关闭 `header` 或 `levelPrint` 时也不会输出级别颜色）。文件日志与自定义 `Writer` 默认不带颜色输出。

开发者可以通过配置文件关闭终端颜色输出，或开启文件与自定义 `Writer` 的颜色输出：

```yaml
logger:
  stdoutColorDisabled: false # 是否关闭终端的颜色打印。默认为 false，表示开启终端颜色输出
  writerColorEnable:   false # 是否开启 Writer/文件的颜色打印。默认为 false，表示不输出颜色到自定义 Writer 或文件
```

也可以在代码中通过 `Logger` 对象的方法动态设置：

```go
// 关闭或开启终端（stdout）的颜色打印
func (l *Logger) SetStdoutColorDisabled(disabled bool)

// 开启或关闭文件与自定义 Writer 的颜色打印（包级也提供了 glog.SetWriterColorEnable）
func (l *Logger) SetWriterColorEnable(enabled bool)
```

使用示例：

```go
// 关闭终端颜色打印（例如在不支持 ANSI 转义符的日志采集环境中）
g.Log().SetStdoutColorDisabled(true)

// 开启文件及自定义 Writer 的颜色打印
g.Log().SetWriterColorEnable(true)
```

开启文件日志颜色输出后的效果如下（红框部分是开启了文件日志颜色后的效果，其余部分为未开启时的效果）：

![](https://goframe.org/markdown/034442032ae97084b092395d8c9daa93.png)

## 颜色常量与默认映射

### 导出的颜色常量

`glog` 包导出了 `16` 个 ANSI 前景色常量（定义位于 `os/glog/glog_logger_color.go`），在编写自定义 `Handler` 处理 `HandlerInput.Color`（详见 [日志组件-Handler](https://goframe.org/docs/core/glog-handler)）时可直接引用：

```go
// 标准前景色
const (
	COLOR_BLACK = 30 + iota
	COLOR_RED
	COLOR_GREEN
	COLOR_YELLOW
	COLOR_BLUE
	COLOR_MAGENTA
	COLOR_CYAN
	COLOR_WHITE
)

// 高亮前景色（Hi-Intensity）
const (
	COLOR_HI_BLACK = 90 + iota
	COLOR_HI_RED
	COLOR_HI_GREEN
	COLOR_HI_YELLOW
	COLOR_HI_BLUE
	COLOR_HI_MAGENTA
	COLOR_HI_CYAN
	COLOR_HI_WHITE
)
```

| 标准前景色常量 | ANSI 值 | 高亮前景色常量 | ANSI 值 |
| --- | --- | --- | --- |
| `COLOR_BLACK` | `30` | `COLOR_HI_BLACK` | `90` |
| `COLOR_RED` | `31` | `COLOR_HI_RED` | `91` |
| `COLOR_GREEN` | `32` | `COLOR_HI_GREEN` | `92` |
| `COLOR_YELLOW` | `33` | `COLOR_HI_YELLOW` | `93` |
| `COLOR_BLUE` | `34` | `COLOR_HI_BLUE` | `94` |
| `COLOR_MAGENTA` | `35` | `COLOR_HI_MAGENTA` | `95` |
| `COLOR_CYAN` | `36` | `COLOR_HI_CYAN` | `96` |
| `COLOR_WHITE` | `37` | `COLOR_HI_WHITE` | `97` |

### 默认颜色对应表

默认情况下，不同日志等级对应的颜色如下：

```go
// os/glog/glog_logger_color.go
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
