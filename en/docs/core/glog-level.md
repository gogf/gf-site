---
title: "Logging - Log Level"
url: "https://goframe.org/en/docs/core/glog-level"
markdown_url: "https://goframe.org/en/docs/core/glog-level.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to log level management in the GoFrame glog component, covering all log level constants (including LEVEL_NONE, LEVEL_CRIT, LEVEL_PANI, and LEVEL_FATA) and bitwise level filtering. Documents SetLevel, GetLevel, SetLevelStr, SetLevelPrint, and level prefix methods SetLevelPrefix, SetLevelPrefixes, and GetLevelPrefix with complete examples."
keywords: ["GoFrame", "GoFrame framework", "logging component", "log level", "glog", "SetLevel", "GetLevel", "SetLevelStr", "SetLevelPrint", "SetLevelPrefix", "SetLevelPrefixes", "GetLevelPrefix", "LEVEL_ALL", "LEVEL_PROD", "LEVEL_NONE", "level prefix"]
---

# Logging - Log Level

## Log Level

Log levels control which log entries are emitted, allowing you to enable or disable specific log levels as needed. `Logger` provides the following methods to configure and query log levels:

```go
func (l *Logger) SetLevel(level int)
func (l *Logger) GetLevel() int
func (l *Logger) SetLevelStr(levelStr string) error
func (l *Logger) SetLevelPrint(enabled bool)
```

Package-level functions (`glog.SetLevel`, `glog.GetLevel`, and `glog.SetLevelStr`) are also available for the default logger.

### `SetLevel` and `GetLevel` Methods

Use `SetLevel` to configure the log level bitmask and `GetLevel` to retrieve the current level bitmask. The `glog` package defines the following log level constants:

```go
const (
	LEVEL_ALL  = LEVEL_DEBU | LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT
	LEVEL_DEV  = LEVEL_ALL
	LEVEL_PROD = LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT
	LEVEL_NONE = 0
	LEVEL_DEBU = 1 << iota // 16
	LEVEL_INFO             // 32
	LEVEL_NOTI             // 64
	LEVEL_WARN             // 128
	LEVEL_ERRO             // 256
	LEVEL_CRIT             // 512
	LEVEL_PANI             // 1024
	LEVEL_FATA             // 2048
)
```

You can combine these constants using **bitwise operations**. For example, `LEVEL_ALL` is equivalent to `LEVEL_DEBU | LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT`, and `LEVEL_ALL & ^LEVEL_DEBU & ^LEVEL_INFO & ^LEVEL_NOTI` filters out `LEVEL_DEBU`, `LEVEL_INFO`, and `LEVEL_NOTI` logs. `LEVEL_NONE` (`0`) indicates no level prefix (used internally by `Print` / `Printf`).

:::warning
`LEVEL_CRIT`, `LEVEL_PANI`, and `LEVEL_FATA` represent severe errors and cannot be masked via `SetLevel`—`SetLevel` automatically ORs them in (`level | LEVEL_CRIT | LEVEL_PANI | LEVEL_FATA`). Additionally, `PANI` and `FATA` trigger extra system actions after logging: `panic` and `os.Exit(1)` respectively.
:::

Example:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	l := glog.New()
	l.Info(ctx, "info1")
	l.SetLevel(glog.LEVEL_ALL ^ glog.LEVEL_INFO)
	l.Info(ctx, "info2")
	fmt.Println("INFO enabled:", l.GetLevel()&glog.LEVEL_INFO != 0)
}
```

After execution, the output is:

```text
2026-01-05T11:16:57.272+08:00 [INFO] info1
INFO enabled: false
```

### `SetLevelStr` Method

In most scenarios, you can set the log level by string using `SetLevelStr`. The `level` option in configuration files also uses these case-insensitive level strings:

```go
"ALL":      LEVEL_DEBU | LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"DEV":      LEVEL_DEBU | LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"DEVELOP":  LEVEL_DEBU | LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"PROD":     LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"PRODUCT":  LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"DEBU":     LEVEL_DEBU | LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"DEBUG":    LEVEL_DEBU | LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"INFO":     LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"NOTI":     LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"NOTICE":   LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"WARN":     LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"WARNING":  LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT,
"ERRO":     LEVEL_ERRO | LEVEL_CRIT,
"ERROR":    LEVEL_ERRO | LEVEL_CRIT,
"CRIT":     LEVEL_CRIT,
"CRITICAL": LEVEL_CRIT,
```

As shown above, string-based level settings filter logs by severity: `DEBU < INFO < NOTI < WARN < ERRO < CRIT`, and also support common environment presets such as `ALL`, `DEV`, and `PROD`.

:::tip
If your project also bridges Go's standard library `log/slog` via `glog.NewSlogHandler`, refer to [Logging - Slog Integration](https://goframe.org/en/docs/core/glog-slog) for the exact `slog.Level` to `glog` level mapping rules.
:::

Example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	l := glog.New()
	l.Info(ctx, "info1")
	if err := l.SetLevelStr("notice"); err != nil {
		panic(err)
	}
	l.Info(ctx, "info2")
}
```

After execution, the output is:

```text
2026-01-05T11:20:15.019+08:00 [INFO] info1
```

### `SetLevelPrint` Method

Controls whether the default log output includes the log level tag (enabled by default).

Example:

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	l := glog.New()
	l.Info(ctx, "info1")
	l.SetLevelPrint(false)
	l.Info(ctx, "info2")
}
```

After execution, the output is:

```text
2026-01-05T10:28:18.598+08:00 [INFO] info1
2026-01-05T10:28:18.631+08:00 info2
```

## Level Name

Logs display a level label before the message body. The default level prefixes are:

```go
LEVEL_DEBU: "DEBU",
LEVEL_INFO: "INFO",
LEVEL_NOTI: "NOTI",
LEVEL_WARN: "WARN",
LEVEL_ERRO: "ERRO",
LEVEL_CRIT: "CRIT",
LEVEL_PANI: "PANI",
LEVEL_FATA: "FATA",
```

For clean, aligned formatting, the default level names use the first four letters of each English level name. If you need to customize or query level prefixes, use the following methods (package-level `glog.SetLevelPrefix`, `glog.SetLevelPrefixes`, and `glog.GetLevelPrefix` are also provided):

```go
func (l *Logger) SetLevelPrefix(level int, prefix string)
func (l *Logger) SetLevelPrefixes(prefixes map[int]string)
func (l *Logger) GetLevelPrefix(level int) string
```

Example:

```go
package main

import (
	"context"
	"fmt"

	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	l := glog.New()
	l.SetLevelPrefix(glog.LEVEL_DEBU, "debug")
	fmt.Println("DEBU prefix:", l.GetLevelPrefix(glog.LEVEL_DEBU))
	l.Debug(ctx, "test")
}
```

After execution, the console output is:

```text
DEBU prefix: debug
2026-01-05T11:21:45.754+08:00 [debug] test
```
