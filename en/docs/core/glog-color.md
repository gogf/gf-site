---
title: "Logging - Color Printing"
url: "https://goframe.org/en/docs/core/glog-color"
markdown_url: "https://goframe.org/en/docs/core/glog-color.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A detailed guide to color printing in the GoFrame glog component, explaining how leveled logs default to colored terminal output while unleveled Print/Printf and file/writer outputs have color disabled by default. Covers stdoutColorDisabled and writerColorEnable config options, SetStdoutColorDisabled and SetWriterColorEnable methods, all 16 exported COLOR_* constants, and the default level-to-color mapping."
keywords: ["GoFrame", "GoFrame framework", "logging component", "color printing", "glog", "log level", "log configuration", "stdoutColorDisabled", "writerColorEnable", "SetStdoutColorDisabled", "SetWriterColorEnable", "COLOR_RED", "COLOR_GREEN", "terminal color output", "file logging", "log debugging"]
---

# Logging - Color Printing

## Color Printing

Color printing significantly improves log readability. When printing leveled logs, the component highlights the log level prefix (such as `[DEBU]`, `[INFO]`, `[ERRO]`) using distinct foreground colors.

## Effect Example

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

## Configuration

By default, terminal (`stdout`) output enables color printing for leveled logs (`Debug`, `Info`, `Notice`, `Warning`, `Error`, `Critical`, `Panic`, `Fatal`), whereas unleveled `Print` / `Printf` calls have no level tag and therefore produce no color (disabling `header` or `levelPrint` also omits the colored level tag). File logs and custom `Writer` outputs have color disabled by default.

You can disable terminal color output or enable color output for files and custom `Writer`s in your configuration file:

```yaml
logger:
  stdoutColorDisabled: false # Whether to disable terminal color printing. Default is false (enabled)
  writerColorEnable:   false # Whether to enable color printing for files and custom Writers. Default is false (disabled)
```

You can also configure these dynamically in Go code on a `Logger` instance:

```go
// Disables or enables terminal (stdout) color printing
func (l *Logger) SetStdoutColorDisabled(disabled bool)

// Enables or disables file and custom Writer color printing (package-level glog.SetWriterColorEnable is also available)
func (l *Logger) SetWriterColorEnable(enabled bool)
```

Example:

```go
// Disable terminal color output (e.g., for log collectors that do not parse ANSI escape codes)
g.Log().SetStdoutColorDisabled(true)

// Enable color output for log files and custom Writers
g.Log().SetWriterColorEnable(true)
```

The result after enabling file log color output is shown below (the red box shows logs written with file color enabled, while the other section shows output when disabled):

![](https://goframe.org/markdown/034442032ae97084b092395d8c9daa93.png)

## Color Constants and Default Mapping

### Exported Color Constants

The `glog` package exports `16` ANSI foreground color constants (defined in `os/glog/glog_logger_color.go`), which can be referenced directly when inspecting `HandlerInput.Color` in custom `Handler` implementations (see [Logging - Handler](https://goframe.org/en/docs/core/glog-handler)):

```go
// Standard foreground text colors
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

// High-intensity foreground text colors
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

| Standard Color Constant | ANSI Value | High-Intensity Color Constant | ANSI Value |
| --- | --- | --- | --- |
| `COLOR_BLACK` | `30` | `COLOR_HI_BLACK` | `90` |
| `COLOR_RED` | `31` | `COLOR_HI_RED` | `91` |
| `COLOR_GREEN` | `32` | `COLOR_HI_GREEN` | `92` |
| `COLOR_YELLOW` | `33` | `COLOR_HI_YELLOW` | `93` |
| `COLOR_BLUE` | `34` | `COLOR_HI_BLUE` | `94` |
| `COLOR_MAGENTA` | `35` | `COLOR_HI_MAGENTA` | `95` |
| `COLOR_CYAN` | `36` | `COLOR_HI_CYAN` | `96` |
| `COLOR_WHITE` | `37` | `COLOR_HI_WHITE` | `97` |

### Default Level Color Mapping

By default, each log level maps to the following color:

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
