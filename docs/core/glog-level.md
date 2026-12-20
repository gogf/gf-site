---
title: "日志组件-日志级别"
url: "https://goframe.org/docs/core/glog-level"
markdown_url: "https://goframe.org/docs/core/glog-level.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍 GoFrame 框架日志组件 glog 的日志级别管理功能，涵盖全部日志级别常量（含 LEVEL_NONE、LEVEL_CRIT、LEVEL_PANI、LEVEL_FATA）与位运算组合过滤。讲解 SetLevel、GetLevel、SetLevelStr、SetLevelPrint 以及自定义级别名称的 SetLevelPrefix、SetLevelPrefixes、GetLevelPrefix 等方法与使用示例。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "日志级别", "glog", "SetLevel", "GetLevel", "SetLevelStr", "SetLevelPrint", "SetLevelPrefix", "SetLevelPrefixes", "GetLevelPrefix", "LEVEL_ALL", "LEVEL_PROD", "LEVEL_NONE", "级别名称"]
---

# 日志组件-日志级别

## 日志级别

日志级别用于管理日志的输出，我们可以通过设定特定的日志级别来关闭或开启特定的日志内容。`Logger` 提供了以下日志级别控制与查询方法：

```go
func (l *Logger) SetLevel(level int)
func (l *Logger) GetLevel() int
func (l *Logger) SetLevelStr(levelStr string) error
func (l *Logger) SetLevelPrint(enabled bool)
```

其中 `SetLevel`、`GetLevel`、`SetLevelStr` 也同时提供了对应的包级方法（`glog.SetLevel`、`glog.GetLevel`、`glog.SetLevelStr`）用于操作默认日志对象。

### `SetLevel` 与 `GetLevel` 方法

通过 `SetLevel` 方法可以设置日志级别，通过 `GetLevel` 方法可以获取当前的日志级别位掩码值。`glog` 模块定义了以下日志级别常量：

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

我们可以通过**位运算**组合使用这些级别，例如 `LEVEL_ALL` 等价于 `LEVEL_DEBU | LEVEL_INFO | LEVEL_NOTI | LEVEL_WARN | LEVEL_ERRO | LEVEL_CRIT`；也可以通过 `LEVEL_ALL & ^LEVEL_DEBU & ^LEVEL_INFO & ^LEVEL_NOTI` 来过滤掉 `LEVEL_DEBU` / `LEVEL_INFO` / `LEVEL_NOTI` 日志内容。`LEVEL_NONE`（值为 `0`）表示无级别标识（`Print` / `Printf` 内部使用）。

:::warning
`LEVEL_CRIT`、`LEVEL_PANI`、`LEVEL_FATA` 属于非常严重的错误级别，在调用 `SetLevel` 时框架会自动通过按位或保留这三个级别（`level | LEVEL_CRIT | LEVEL_PANI | LEVEL_FATA`），无法由开发者屏蔽。此外，`PANI` / `FATA` 错误级别在输出日志后还会触发额外的系统动作：`panic` / `os.Exit(1)`。
:::

使用示例：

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

执行后，输出结果为：

```text
2026-01-05T11:16:57.272+08:00 [INFO] info1
INFO enabled: false
```

### `SetLevelStr` 方法

大部分场景下我们可以通过 `SetLevelStr` 方法通过字符串设置日志级别，配置文件中的 `level` 配置项也是通过字符串来配置日志级别。支持的日志级别字符串如下，不区分大小写：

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

可以看到，通过级别名称设置的日志级别是按照日志级别的高低来进行过滤的：`DEBU < INFO < NOTI < WARN < ERRO < CRIT`，也支持 `ALL`、`DEV`、`PROD` 等常见部署模式配置名称。

:::tip
如果项目同时使用标准库 `log/slog` 并通过 `glog.NewSlogHandler` 桥接至 `glog`，`slog.Level` 与 `glog` 日志级别的详细映射规则请参考：[日志组件-Slog集成](https://goframe.org/docs/core/glog-slog)。
:::

使用示例：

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

执行后，输出结果为：

```text
2026-01-05T11:20:15.019+08:00 [INFO] info1
```

### `SetLevelPrint` 方法

控制默认日志输出是否打印日志级别标识，默认会打印日志级别标识。

使用示例：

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

执行后，输出结果为：

```text
2026-01-05T10:28:18.598+08:00 [INFO] info1
2026-01-05T10:28:18.631+08:00 info2
```

## 级别名称

在日志中我们会看到不同级别的打印内容，会在内容前面带有不同的日志级别名称。默认的日志级别名称如下：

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

为方便统一日志格式，保证比较优雅的排版风格，日志级别的名称默认都使用了级别英文单词的前四个字符。若有特殊需求需要修改或查询日志级别名称，可以通过以下方法（同样提供包级方法 `glog.SetLevelPrefix`、`glog.SetLevelPrefixes`、`glog.GetLevelPrefix`）：

```go
func (l *Logger) SetLevelPrefix(level int, prefix string)
func (l *Logger) SetLevelPrefixes(prefixes map[int]string)
func (l *Logger) GetLevelPrefix(level int) string
```

使用示例：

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

执行后，终端输出：

```text
DEBU prefix: debug
2026-01-05T11:21:45.754+08:00 [debug] test
```
