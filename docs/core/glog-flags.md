---
title: "日志组件-Flags特性"
url: "https://goframe.org/docs/core/glog-flags"
markdown_url: "https://goframe.org/docs/core/glog-flags.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `glog` 日志组件的 `Flags` 特性开关与位运算组合用法，全面列出 `F_ASYNC` 异步输出、`F_FILE_LONG` 完整路径调用行号、`F_FILE_SHORT` 简短文件名行号、`F_CALLER_FN` 调用方包名与函数名以及 `F_TIME_DATE`、`F_TIME_TIME`、`F_TIME_MILLI`、`F_TIME_STD` 等全部公开常量。重点解析默认 `TimeFormat`（`2006-01-02T15:04:05.000Z07:00`）与 `F_TIME_*` 时间标志位之间的优先级覆盖关系，并提供先调用 `SetTimeFormat(\"\")` 清空默认时间格式再配合 `SetFlags` 组合输出的可运行完整代码示例。"
keywords: ["GoFrame", "GoFrame框架", "glog", "日志组件", "Flags特性", "SetFlags", "GetFlags", "F_ASYNC", "F_FILE_LONG", "F_FILE_SHORT", "F_CALLER_FN", "F_TIME_DATE", "F_TIME_TIME", "F_TIME_MILLI", "F_TIME_STD", "TimeFormat", "SetTimeFormat", "调用行号", "函数名"]
---

# 日志组件-Flags特性

## 常量定义

`flags` 用于控制日志组件的额外特性开关，可以通过位运算（`|`）组合使用多个标志位常量：

```go
const (
	F_ASYNC      = 1 << iota // 开启日志异步输出
	F_FILE_LONG              // 打印调用行号信息，完整绝对路径，例如：/a/b/c/d.go:23:
	F_FILE_SHORT             // 打印调用行号信息，仅打印文件名，例如：d.go:23:（覆盖 F_FILE_LONG）
	F_TIME_DATE              // 打印当前日期，如：2009-01-23（需先清空 TimeFormat 才生效）
	F_TIME_TIME              // 打印当前时间，如：01:23:23（需先清空 TimeFormat 才生效）
	F_TIME_MILLI             // 打印当前时间+毫秒，如：01:23:23.675（需先清空 TimeFormat 才生效）
	F_CALLER_FN              // 打印调用方包名与函数名，如：[main.main]
	F_TIME_STD   = F_TIME_DATE | F_TIME_MILLI // 默认 Flags 值（40），清空 TimeFormat 后按 2009-01-23 01:23:23.675 输出
)
```

各常量取值及说明如下：

| 常量 | 位值 | 说明 |
| --- | --- | --- |
| `F_ASYNC` | `1` | 开启日志异步输出（`Fatal`/`Fatalf` 除外，会保持同步输出避免进程退出前丢失日志） |
| `F_FILE_LONG` | `2` | 打印调用位置的完整文件路径和行号，如 `/path/to/main.go:23:` |
| `F_FILE_SHORT` | `4` | 打印调用位置的文件名和行号，如 `main.go:23:`；同时设置时会覆盖 `F_FILE_LONG` |
| `F_TIME_DATE` | `8` | 打印本地时区日期，格式 `2006-01-02`（如 `2026-07-02`） |
| `F_TIME_TIME` | `16` | 打印本地时区时间，格式 `15:04:05`（如 `16:05:35`） |
| `F_TIME_MILLI` | `32` | 打印本地时区时间含毫秒，格式 `15:04:05.000`（如 `16:05:35.108`） |
| `F_CALLER_FN` | `64` | 打印调用方的包名和函数名，格式如 `[main.main]` |
| `F_TIME_STD` | `40` | `F_TIME_DATE \| F_TIME_MILLI` 的组合，为 `Config.Flags` 的默认值 |

## `TimeFormat` 与 `F_TIME_*` 的优先级说明

:::warning 重要提示
自 `GoFrame v2.9.0`（PR `#4134`）起，`glog.DefaultConfig()` 默认将 `TimeFormat` 设置为 `"2006-01-02T15:04:05.000Z07:00"`。

在日志渲染时间字段时，`glog` 会**优先检查 `Config.TimeFormat`**：
- 当 `TimeFormat != ""` 时，直接使用 `TimeFormat` 格式化时间，**`F_TIME_DATE`、`F_TIME_TIME`、`F_TIME_MILLI`、`F_TIME_STD` 等时间标志位会被忽略**；
- 只有通过 `l.SetTimeFormat("")`（或在配置文件中配置 `timeFormat: ""`）清空 `TimeFormat` 后，`F_TIME_*` 时间标志位才会生效；
- 非时间类标志位（`F_ASYNC`、`F_FILE_LONG`、`F_FILE_SHORT`、`F_CALLER_FN`）不受 `TimeFormat` 影响，始终直接生效。
:::

## 配置方法

开发者可以通过方法或配置文件设置 `Flags`：

```go
// 包级方法（作用于默认 Logger）
func SetFlags(flags int)
func GetFlags() int

// Logger 实例方法
func (l *Logger) SetFlags(flags int)
func (l *Logger) GetFlags() int
func (l *Logger) SetTimeFormat(timeFormat string)
```

在配置文件中也可以通过 `flags`（整型位值组合）与 `timeFormat` 配置，详见 [日志组件-配置管理](https://goframe.org/docs/core/glog-config)。

## 使用示例

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	l := glog.New()

	// 默认 TimeFormat 为 "2006-01-02T15:04:05.000Z07:00"，此时 F_CALLER_FN / F_FILE_SHORT 直接生效
	l.SetFlags(glog.F_CALLER_FN | glog.F_FILE_SHORT)
	l.Print(ctx, "default time format with caller func and short line number")

	// 清空默认 TimeFormat 后，F_TIME_* 时间标志位才会生效
	l.SetTimeFormat("")
	l.SetFlags(glog.F_TIME_TIME | glog.F_FILE_SHORT)
	l.Print(ctx, "time and short line number")

	l.SetFlags(glog.F_TIME_MILLI | glog.F_FILE_LONG)
	l.Print(ctx, "time with millisecond and long line number")

	l.SetFlags(glog.F_TIME_STD | glog.F_CALLER_FN | glog.F_FILE_LONG)
	l.Print(ctx, "standard time format, caller func and long line number")
}
```

执行后，终端输出结果为：

```text
2026-07-02T16:05:35.107+08:00 [main.main] main.go:15: default time format with caller func and short line number
16:05:35 main.go:20: time and short line number
16:05:35.108 /path/to/test/main.go:23: time with millisecond and long line number
2026-07-02 16:05:35.109 [main.main] /path/to/test/main.go:26: standard time format, caller func and long line number
```
