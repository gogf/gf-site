---
title: "日志组件-配置管理"
url: "https://goframe.org/docs/core/glog-config"
markdown_url: "https://goframe.org/docs/core/glog-config.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `glog` 日志组件的配置管理功能，涵盖通过统一配置文件与编程接口两种方式灵活管理日志对象。完整列出 `glog.Config` 支持配置文件绑定的全部配置项、字段说明与默认值，包括默认时间格式 `timeFormat`（`2006-01-02T15:04:05.000Z07:00`）、特性标志位 `flags`、堆栈控制参数 `stSkip`、`stStatus`、`stFilter`、级别输出与前缀映射 `levelPrint`、`levelPrefixes` 以及日志滚动切分与备份保留参数；同时提供多 `Logger` 单例配置、完整的包级与实例级配置方法签名列表及 `SetConfigWithMap` 实用代码示例。"
keywords: ["GoFrame", "GoFrame框架", "glog", "日志组件", "配置管理", "Config", "DefaultConfig", "SetConfig", "GetConfig", "SetConfigWithMap", "DefaultLogger", "SetDefaultLogger", "日志级别", "配置文件", "滚动切分", "TimeFormat", "Flags", "StStatus"]
---

# 日志组件-配置管理

日志组件是 `GoFrame` 框架核心的组件之一，支持非常方便的配置管理能力。

## 配置文件（推荐）

:::tip
日志的配置使用的是框架统一的配置组件，支持多种文件格式，也支持配置中心、接口化扩展等特性，更多细节请参考章节：[配置管理](https://goframe.org/docs/core/gcfg)
:::

日志组件支持配置文件，当使用 `g.Log(单例名称)` 获取 `Logger` 单例对象时，将会自动通过默认的配置管理对象获取对应的 `Logger` 配置。默认情况下会读取 `logger.单例名称` 配置项，当该配置项不存在时，将会读取默认的 `logger` 配置项。配置项请参考配置对象结构定义：[https://pkg.go.dev/github.com/gogf/gf/v2/os/glog#Config](https://pkg.go.dev/github.com/gogf/gf/v2/os/glog#Config)

完整配置文件配置项及说明如下，其中配置项名称不区分大小写（`Handlers` 与 `Writer` 字段带有 `json:"-"` 标签，仅支持通过代码设置）：

```yaml
logger:
  path:                  "/var/log/"                        # 日志文件路径。默认为空，表示关闭文件输出，仅输出到终端
  file:                  "{Y-m-d}.log"                      # 日志文件格式。默认为 "{Y-m-d}.log"
  prefix:                ""                                 # 日志内容输出前缀。默认为空
  level:                 "all"                              # 日志输出级别。默认为 "all"
  timeFormat:            "2006-01-02T15:04:05.000Z07:00"    # 自定义日志输出的时间格式，使用 Go 标准时间布局。默认为 "2006-01-02T15:04:05.000Z07:00"
  ctxKeys:               []                                 # 自定义 Context 上下文变量名称列表，自动打印 Context 变量到日志中。默认为空
  flags:                 40                                 # 额外特性标志位组合。默认为 F_TIME_STD（40），详见 Flags 特性章节
  stSkip:                0                                  # 堆栈打印跳过的栈帧层数。默认为 0
  stStatus:              1                                  # 堆栈打印开关（1：开启，默认；0：关闭）
  stFilter:              ""                                 # 堆栈过滤字符串，包含该路径关键字的栈帧将被过滤。默认为空
  header:                true                               # 是否打印日志的头信息。默认为 true
  stdout:                true                               # 日志是否同时输出到终端。默认为 true
  levelPrint:            true                               # 是否打印日志级别前缀（如 [INFO]）。默认为 true
  levelPrefixes:                                            # 各日志级别对应的前缀映射，默认为各级别对应的 4 字符大写缩写
    16:                  "DEBU"
    32:                  "INFO"
    64:                  "NOTI"
    128:                 "WARN"
    256:                 "ERRO"
    512:                 "CRIT"
    1024:                "PANI"
    2048:                "FATA"
  rotateSize:            0                                  # 按照日志文件大小对文件进行滚动切分（支持如 "100M" 字符串或字节数）。默认为 0，表示关闭
  rotateExpire:          0                                  # 按照日志文件修改时间间隔对文件滚动切分（支持如 "1d" / "24h"）。默认为 0，表示关闭
  rotateBackupLimit:     0                                  # 按照切分的文件数量清理切分文件，当滚动切分特性开启时有效。默认为 0，表示不备份，切分则删除
  rotateBackupExpire:    0                                  # 按照切分的文件有效期清理切分文件，当滚动切分特性开启时有效。默认为 0，表示备份文件不过期
  rotateBackupCompress:  0                                  # 滚动切分文件的 gzip 压缩比（0-9）。默认为 0，表示不压缩
  rotateCheckInterval:   "1h"                               # 滚动切分备份与过期文件的异步检测间隔，一般不需要设置。默认为 1 小时
  stdoutColorDisabled:   false                              # 是否关闭终端的颜色打印。默认为 false（即开启终端颜色）
  writerColorEnable:     false                              # 写入日志文件或自定义 Writer 时是否带上颜色。默认为 false（不带颜色）
```

说明：

- `level` 配置项支持使用字符串配置，按照日志级别从低到高为 `DEBU < INFO < NOTI < WARN < ERRO < CRIT`，也支持 `ALL`、`DEV`、`DEVELOP`、`PROD`、`PRODUCT` 等常见部署模式名称，且不区分大小写。关于日志级别的详细介绍请查看 [日志组件-日志级别](https://goframe.org/docs/core/glog-level) 章节。
- `timeFormat` 默认值为 `"2006-01-02T15:04:05.000Z07:00"`（自 `GoFrame v2.9.0` 起）。若希望通过 `flags` 中的 `F_TIME_*` 标志位控制时间格式，需先将 `timeFormat` 设为空字符串 `""`，详见 [日志组件-Flags特性](https://goframe.org/docs/core/glog-flags)。
- `rotateBackupExpire` 默认为 `0` 表示**切分备份文件不过期**，如需开启滚动切分并限制保留时长或数量，请参考 [日志组件-Rotate特性](https://goframe.org/docs/core/glog-rotate)。

### 示例1，默认配置项

```yaml
logger:
  path:    "/var/log"
  level:   "all"
  stdout:  false
```

随后可以使用 `g.Log()` 获取默认的单例对象，框架会自动读取并应用该配置。

### 示例2，多个配置项

多个 `Logger` 的配置示例：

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

我们可以通过单例对象名称获取对应配置的 `Logger` 单例对象：

```go
// 对应 logger.logger1 配置项
l1 := g.Log("logger1")
// 对应 logger.logger2 配置项
l2 := g.Log("logger2")
// 对应默认配置项 logger
l3 := g.Log("none")
// 对应默认配置项 logger
l4 := g.Log()
```

## 配置方法（高级）

配置方法用于模块化使用 `glog` 时由开发者通过代码进行配置管理。

### 方法列表

```go
// 包级默认配置与默认 Logger 管理
func DefaultConfig() Config
func DefaultLogger() *Logger
func SetDefaultLogger(l *Logger)
func SetConfig(config Config) error
func SetConfigWithMap(m map[string]any) error

// Logger 实例配置读写方法
func (l *Logger) GetConfig() Config
func (l *Logger) SetConfig(config Config) error
func (l *Logger) SetConfigWithMap(m map[string]any) error

// Logger 常用单项配置方法（部分方法同时提供 glog 包级快捷函数）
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

简要说明：

1. 可以通过 `DefaultConfig()` 获取默认配置结构体，修改后传入 `SetConfig`；也可以直接通过 `SetConfigWithMap` 按键值对增量设置。
2. 也可以使用 `Logger` 对象的 `Set*` 方法进行特定配置的设置，或使用 `DefaultLogger` / `SetDefaultLogger` 获取和替换包级默认日志对象。
3. 需要注意的是，所有配置方法均应在 `Logger` 对象正式并发输出日志之前调用，避免并发安全问题。

我们可以使用 `SetConfigWithMap` 方法通过 `Key-Value` 键值对来设置/修改 `Logger` 的特定配置，其余配置保持默认值。其中 `Key` 对应 `Config` 结构体中的字段名，不区分大小写，且支持使用 `-`、`_` 或空格连接单词，具体规则请参考 [类型转换-Struct转换](https://goframe.org/docs/core/gconv-struct) 章节。

### 使用示例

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

其中 `StStatus` 表示是否开启堆栈打印，设置为 `0` 表示关闭。键名也可以使用 `stStatus`、`st-status`、`st_status`、`St Status`，其他配置属性以此类推。

## 注意事项

常见问题：日志组件的配置为何没有对 `HTTP Server`、`gRPC Server`、`ORM` 组件打印的日志生效？

`GoFrame` 框架采用了模块化设计，日志组件是框架独立的组件，本章节介绍的配置均只对独立使用日志组件的方式生效，例如使用 `g.Log()` 或者 `glog.New()` 方法创建的日志对象。其他组件的日志配置有专门的配置项，或者通过各自组件的日志设置方法进行配置，请具体查看对应的组件文档和 `API`。
