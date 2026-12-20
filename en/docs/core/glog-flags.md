---
title: "Logging - Flags"
url: "https://goframe.org/en/docs/core/glog-flags"
markdown_url: "https://goframe.org/en/docs/core/glog-flags.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to the Flags feature of the GoFrame glog component. Covers all exported flag constants including F_ASYNC, F_FILE_LONG, F_FILE_SHORT, F_CALLER_FN, F_TIME_DATE, F_TIME_TIME, F_TIME_MILLI, and F_TIME_STD, explains how default TimeFormat (2006-01-02T15:04:05.000Z07:00) takes precedence over F_TIME_* flags, and demonstrates using SetTimeFormat(\"\") with SetFlags."
keywords: ["GoFrame", "GoFrame framework", "glog", "logging component", "Flags", "SetFlags", "GetFlags", "F_ASYNC", "F_FILE_LONG", "F_FILE_SHORT", "F_CALLER_FN", "F_TIME_DATE", "F_TIME_TIME", "F_TIME_MILLI", "F_TIME_STD", "TimeFormat", "SetTimeFormat", "caller line number", "caller function"]
---

# Logging - Flags

## Flag Constants

`flags` control additional output features of the logging component and can be combined using bitwise OR (`|`):

```go
const (
	F_ASYNC      = 1 << iota // Print logging content asynchronously
	F_FILE_LONG              // Print full file path and line number, e.g., /a/b/c/d.go:23:
	F_FILE_SHORT             // Print final file name and line number, e.g., d.go:23: (overrides F_FILE_LONG)
	F_TIME_DATE              // Print date in local time zone, e.g., 2009-01-23 (requires empty TimeFormat)
	F_TIME_TIME              // Print time in local time zone, e.g., 01:23:23 (requires empty TimeFormat)
	F_TIME_MILLI             // Print time with milliseconds in local time zone, e.g., 01:23:23.675 (requires empty TimeFormat)
	F_CALLER_FN              // Print caller package and function name, e.g., [main.main]
	F_TIME_STD   = F_TIME_DATE | F_TIME_MILLI // Default Flags value (40); prints 2009-01-23 01:23:23.675 when TimeFormat is cleared
)
```

Detailed summary of each constant:

| Constant | Bit Value | Description |
| --- | --- | --- |
| `F_ASYNC` | `1` | Enables asynchronous log output (except `Fatal`/`Fatalf`, which always print synchronously before process exit) |
| `F_FILE_LONG` | `2` | Prints full caller file path and line number, e.g., `/path/to/main.go:23:` |
| `F_FILE_SHORT` | `4` | Prints short caller filename and line number, e.g., `main.go:23:`; overrides `F_FILE_LONG` when both are set |
| `F_TIME_DATE` | `8` | Prints local date formatted as `2006-01-02` (e.g., `2026-07-02`) |
| `F_TIME_TIME` | `16` | Prints local time formatted as `15:04:05` (e.g., `16:05:35`) |
| `F_TIME_MILLI` | `32` | Prints local time with milliseconds formatted as `15:04:05.000` (e.g., `16:05:35.108`) |
| `F_CALLER_FN` | `64` | Prints caller package and function name enclosed in brackets, e.g., `[main.main]` |
| `F_TIME_STD` | `40` | Combination of `F_TIME_DATE \| F_TIME_MILLI`; default value of `Config.Flags` |

## Precedence Between `TimeFormat` and `F_TIME_*`

:::warning Important
Starting from `GoFrame v2.9.0` (PR `#4134`), `glog.DefaultConfig()` sets `TimeFormat` to `"2006-01-02T15:04:05.000Z07:00"` by default.

When formatting the timestamp of a log entry, `glog` **checks `Config.TimeFormat` first**:
- Whenever `TimeFormat != ""`, `TimeFormat` is used directly and **`F_TIME_DATE`, `F_TIME_TIME`, `F_TIME_MILLI`, and `F_TIME_STD` are ignored**;
- To make `F_TIME_*` flags take effect, you must first clear `TimeFormat` via `l.SetTimeFormat("")` (or set `timeFormat: ""` in your configuration file);
- Non-time flags (`F_ASYNC`, `F_FILE_LONG`, `F_FILE_SHORT`, `F_CALLER_FN`) are unaffected by `TimeFormat` and always work immediately.
:::

## Configuration Methods

You can configure `Flags` programmatically or via configuration files:

```go
// Package-level functions (apply to default logger)
func SetFlags(flags int)
func GetFlags() int

// Logger instance methods
func (l *Logger) SetFlags(flags int)
func (l *Logger) GetFlags() int
func (l *Logger) SetTimeFormat(timeFormat string)
```

You can also specify `flags` (integer bitmask) and `timeFormat` in configuration files; see [Logging - Configuration](https://goframe.org/en/docs/core/glog-config).

## Usage Example

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	l := glog.New()

	// Default TimeFormat is "2006-01-02T15:04:05.000Z07:00"; F_CALLER_FN and F_FILE_SHORT take effect directly
	l.SetFlags(glog.F_CALLER_FN | glog.F_FILE_SHORT)
	l.Print(ctx, "default time format with caller func and short line number")

	// Clear default TimeFormat first so F_TIME_* flags take effect
	l.SetTimeFormat("")
	l.SetFlags(glog.F_TIME_TIME | glog.F_FILE_SHORT)
	l.Print(ctx, "time and short line number")

	l.SetFlags(glog.F_TIME_MILLI | glog.F_FILE_LONG)
	l.Print(ctx, "time with millisecond and long line number")

	l.SetFlags(glog.F_TIME_STD | glog.F_CALLER_FN | glog.F_FILE_LONG)
	l.Print(ctx, "standard time format, caller func and long line number")
}
```

After execution, the terminal output is:

```text
2026-07-02T16:05:35.107+08:00 [main.main] main.go:15: default time format with caller func and short line number
16:05:35 main.go:20: time and short line number
16:05:35.108 /path/to/test/main.go:23: time with millisecond and long line number
2026-07-02 16:05:35.109 [main.main] /path/to/test/main.go:26: standard time format, caller func and long line number
```
