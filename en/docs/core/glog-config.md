---
title: "Logging - Configuration"
url: "https://goframe.org/en/docs/core/glog-config"
markdown_url: "https://goframe.org/en/docs/core/glog-config.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Core Components"
category: "Core Components / Logging"
published: "2024-11-24"
updated: "2026-12-18"
description: "A comprehensive guide to configuring the GoFrame glog logging component via configuration files and programmatic APIs. Documents every configuration field bound to glog.Config including default TimeFormat (2006-01-02T15:04:05.000Z07:00), flags, stSkip, stStatus, stFilter, levelPrint, levelPrefixes, and log rotation options, along with multi-logger setups, full method signatures, and SetConfigWithMap examples."
keywords: ["GoFrame", "GoFrame framework", "glog", "logging component", "configuration management", "Config", "DefaultConfig", "SetConfig", "GetConfig", "SetConfigWithMap", "DefaultLogger", "SetDefaultLogger", "log levels", "configuration file", "log rotation", "TimeFormat", "Flags", "StStatus"]
---

# Logging - Configuration

The logging component is one of the core components of the `GoFrame` framework and provides flexible, convenient configuration management.

## Configuration File (Recommended)

:::tip
Logging configuration builds on GoFrame's unified configuration component, supporting multiple file formats, configuration centers, and interface-based extensions. For details, refer to [Configuration](https://goframe.org/en/docs/core/gcfg).
:::

When retrieving a `Logger` singleton via `g.Log(instanceName)`, the framework automatically loads the corresponding configuration through the default configuration object. By default, it reads the `logger.<instanceName>` node; if that node does not exist, it falls back to the top-level `logger` node. For the struct definition, see [https://pkg.go.dev/github.com/gogf/gf/v2/os/glog#Config](https://pkg.go.dev/github.com/gogf/gf/v2/os/glog#Config).

The complete list of configuration-file options and their defaults is shown below (option names are case-insensitive; `Handlers` and `Writer` carry `json:"-"` tags and can only be set in Go code):

```yaml
logger:
  path:                  "/var/log/"                        # Log directory path. Empty by default (file logging disabled; stdout only)
  file:                  "{Y-m-d}.log"                      # Log filename pattern. Default: "{Y-m-d}.log"
  prefix:                ""                                 # Prefix string for every log entry. Empty by default
  level:                 "all"                              # Output log level. Default: "all"
  timeFormat:            "2006-01-02T15:04:05.000Z07:00"    # Custom log timestamp format using Go time layout. Default: "2006-01-02T15:04:05.000Z07:00"
  ctxKeys:               []                                 # Context keys to read and print automatically from context.Context. Empty by default
  flags:                 40                                 # Extra feature flags bitmask. Default: F_TIME_STD (40); see Logging - Flags
  stSkip:                0                                  # Stack frame skip offset. Default: 0
  stStatus:              1                                  # Stack trace switch (1: enabled by default; 0: disabled)
  stFilter:              ""                                 # Stack path filter substring; matching stack frames are omitted. Empty by default
  header:                true                               # Whether to print log headers. Default: true
  stdout:                true                               # Whether to print logs to stdout. Default: true
  levelPrint:            true                               # Whether to print level prefix strings such as [INFO]. Default: true
  levelPrefixes:                                            # Mapping from level integer values to prefix strings (default 4-char uppercase prefixes)
    16:                  "DEBU"
    32:                  "INFO"
    64:                  "NOTI"
    128:                 "WARN"
    256:                 "ERRO"
    512:                 "CRIT"
    1024:                "PANI"
    2048:                "FATA"
  rotateSize:            0                                  # Rotate log file when its size exceeds this value (supports strings like "100M" or byte integers). Default: 0 (disabled)
  rotateExpire:          0                                  # Rotate log file when its mtime exceeds this duration (e.g., "1d", "24h"). Default: 0 (disabled)
  rotateBackupLimit:     0                                  # Max number of rotated backup files to retain when rotation is enabled. Default: 0 (no backups; deleted on rotation)
  rotateBackupExpire:    0                                  # Expiration duration for rotated backup files when rotation is enabled. Default: 0 (no expiration)
  rotateBackupCompress:  0                                  # Gzip compression level (0-9) for rotated backup files. Default: 0 (no compression)
  rotateCheckInterval:   "1h"                               # Async interval for checking rotated backups and expiration. Default: "1h"
  stdoutColorDisabled:   false                              # Whether to disable ANSI colors on stdout. Default: false (stdout color enabled)
  writerColorEnable:     false                              # Whether to include ANSI colors in file/custom Writer output. Default: false (no color)
```

Notes:

- `level` accepts case-insensitive strings ordered from lowest to highest as `DEBU < INFO < NOTI < WARN < ERRO < CRIT`, as well as deployment aliases such as `ALL`, `DEV`, `DEVELOP`, `PROD`, and `PRODUCT`. For details, see [Logging - Log Level](https://goframe.org/en/docs/core/glog-level).
- `timeFormat` defaults to `"2006-01-02T15:04:05.000Z07:00"` (since `GoFrame v2.9.0`). If you want `F_TIME_*` bits in `flags` to control timestamp formatting, set `timeFormat: ""` first; see [Logging - Flags](https://goframe.org/en/docs/core/glog-flags).
- `rotateBackupExpire` defaults to `0`, meaning **rotated backup files do not expire**. For rotation cleanup and compression details, refer to [Logging - Rotate](https://goframe.org/en/docs/core/glog-rotate).

### Example 1: Default Configuration

```yaml
logger:
  path:    "/var/log"
  level:   "all"
  stdout:  false
```

Calling `g.Log()` retrieves the default singleton logger and automatically applies this configuration.

### Example 2: Multiple Logger Configurations

Example configuration for multiple named `Logger` instances:

```yaml
logger:
  path:    "/var/log"
  level:   "all"
  stdout:  false
  logger1:
    path:    "/var/log/logger1"
    level:   "dev"
    stdout:  false
  logger2:
    path:    "/var/log/logger2"
    level:   "prod"
    stdout:  true
```

Retrieve the corresponding configured `Logger` singletons by name:

```go
// Uses logger.logger1 configuration
l1 := g.Log("logger1")
// Uses logger.logger2 configuration
l2 := g.Log("logger2")
// Falls back to default logger configuration
l3 := g.Log("none")
// Uses default logger configuration
l4 := g.Log()
```

## Configuration Methods (Advanced)

Programmatic configuration methods allow developers to configure `glog` directly in Go code when using it as a standalone module.

### Method List

```go
// Package-level default configuration and default logger management
func DefaultConfig() Config
func DefaultLogger() *Logger
func SetDefaultLogger(l *Logger)
func SetConfig(config Config) error
func SetConfigWithMap(m map[string]any) error

// Logger instance configuration getters and setters
func (l *Logger) GetConfig() Config
func (l *Logger) SetConfig(config Config) error
func (l *Logger) SetConfigWithMap(m map[string]any) error

// Common per-field Logger setters/getters (many also have package-level shortcuts in glog)
func (l *Logger) SetPath(path string) error
func (l *Logger) GetPath() string
func (l *Logger) SetFile(pattern string)
func (l *Logger) SetLevel(level int)
func (l *Logger) GetLevel() int
func (l *Logger) SetLevelStr(levelStr string) error
func (l *Logger) SetLevelPrefix(level int, prefix string)
func (l *Logger) SetLevelPrefixes(prefixes map[int]string)
func (l *Logger) GetLevelPrefix(level int) string
func (l *Logger) SetTimeFormat(timeFormat string)
func (l *Logger) SetPrefix(prefix string)
func (l *Logger) SetFlags(flags int)
func (l *Logger) GetFlags() int
func (l *Logger) SetDebug(debug bool)
func (l *Logger) SetAsync(enabled bool)
func (l *Logger) SetStack(enabled bool)
func (l *Logger) SetStackSkip(skip int)
func (l *Logger) SetStackFilter(filter string)
func (l *Logger) SetCtxKeys(keys ...any)
func (l *Logger) AppendCtxKeys(keys ...any)
func (l *Logger) GetCtxKeys() []any
func (l *Logger) SetHeaderPrint(enabled bool)
func (l *Logger) SetStdoutPrint(enabled bool)
func (l *Logger) SetLevelPrint(enabled bool)
func (l *Logger) SetStdoutColorDisabled(disabled bool)
func (l *Logger) SetWriterColorEnable(enabled bool)
func (l *Logger) SetWriter(writer io.Writer)
func (l *Logger) GetWriter() io.Writer
func (l *Logger) SetHandlers(handlers ...Handler)
```

Brief notes:

1. You can obtain the default configuration struct via `DefaultConfig()`, customize its fields, and pass it to `SetConfig`; alternatively, use `SetConfigWithMap` to update selected fields by key-value pairs.
2. You can also configure individual options with `Logger`'s `Set*` methods, or inspect and replace the package-level default logger using `DefaultLogger` and `SetDefaultLogger`.
3. All configuration methods should be called before concurrent log output begins to avoid race conditions.

With `SetConfigWithMap`, you can override specific fields while leaving all other fields at their defaults. Keys correspond to field names in `Config`, are case-insensitive, and may use `-`, `_`, or spaces between words. For conversion details, refer to [Type Conversion - Struct](https://goframe.org/en/docs/core/gconv-struct).

### Usage Example

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.Background()
	logger := glog.New()
	err := logger.SetConfigWithMap(g.Map{
		"path":     "/var/log",
		"level":    "all",
		"stdout":   false,
		"StStatus": 0,
	})
	if err != nil {
		panic(err)
	}
	logger.Print(ctx, "test")
}
```

Here, `StStatus` controls whether stack printing is enabled (`0` disables it). The key name can also be written as `stStatus`, `st-status`, `st_status`, or `St Status`, and the same convention applies to all other configuration fields.

## Precautions

Common question: Why does the logging component configuration not affect logs printed by `HTTP Server`, `gRPC Server`, or `ORM` components?

`GoFrame` adopts a modular architecture in which `glog` is an independent component. The configurations covered in this section apply only to standalone logger usage—such as `g.Log()` or `glog.New()`. Other components maintain their own dedicated logging configuration sections or logger setter APIs; please refer to the documentation and API reference of each respective component.
