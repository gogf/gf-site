---
title: "日志组件-Handler"
url: "https://goframe.org/docs/core/glog-handler"
markdown_url: "https://goframe.org/docs/core/glog-handler.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "深入介绍 `GoFrame` 框架 `glog` 日志组件的中间件式自定义日志处理 `Handler` 特性，详细讲解 `Handler` 函数签名、`HandlerInput` 结构体字段及其常用导出方法 `ValuesContent`、`String`、`Next` 的职责与调用流程。提供前置自定义 `JSON` 格式化、后置第三方 `Graylog` 日志转发与全局默认处理器配置等完整可运行示例，并重点解析内置通用处理器 `HandlerJson`（含 `v2.10.3` 扁平 `JSON` 顶层字段输出、`CtxKeys` 自动提升、`CtxStr` 字段废弃说明与九大保留键防覆盖保护机制）、`HandlerStructure` 以及标准库 `log/slog` 桥接处理器 `SlogHandler`。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "glog", "Handler", "HandlerInput", "ValuesContent", "SetHandlers", "SetDefaultHandler", "GetDefaultHandler", "HandlerJson", "HandlerStructure", "SlogHandler", "扁平JSON", "结构化日志", "中间件设计", "ELK"]
---

# 日志组件-Handler

从 `v2.0` 版本开始，`glog` 组件提供了强大且可扩展的自定义日志处理 `Handler` 特性。`Handler` 采用了中间件设计模式，开发者可以为日志对象注册多个处理 `Handler`，也可以在 `Handler` 中完全覆盖默认的日志格式化与输出逻辑。

## 相关定义

### `Handler` 方法定义

```go
// Handler is function handler for custom logging content outputs.
type Handler func(ctx context.Context, in *HandlerInput)
```

第二个参数 `in` 为当前日志的上下文信息结构体指针 `*HandlerInput`，意味着在 `Handler` 中可以读取或修改该参数的任意导出字段，并将修改后的内容传递给下一个 `Handler`。

### `HandlerInput` 参数定义

```go
// HandlerInput is the input parameter struct for logging Handler.
//
// The logging content is consisted in:
// TimeFormat [LevelFormat] {TraceId} {CtxStr} Prefix CallerFunc CallerPath Content Values Stack
//
// The header in the logging content is:
// TimeFormat [LevelFormat] {TraceId} {CtxStr} Prefix CallerFunc CallerPath
type HandlerInput struct {
	Logger      *Logger       // Current Logger object.
	Buffer      *bytes.Buffer // Buffer for logging content outputs.
	Time        time.Time     // (ReadOnly) Logging time, which is the time that logging triggers.
	TimeFormat  string        // Formatted time string for output, e.g. "2006-01-02T15:04:05.000Z07:00".
	Color       int           // (ReadOnly) Using color constant value, like COLOR_RED, COLOR_BLUE, etc.
	Level       int           // (ReadOnly) Using level, like LEVEL_INFO, LEVEL_ERRO, etc.
	LevelFormat string        // Formatted level string for output, like "DEBU", "ERRO", etc.
	CallerFunc  string        // The source function name that calls logging, only available if F_CALLER_FN set.
	CallerPath  string        // The source file path and its line number that calls logging, only available if F_FILE_SHORT or F_FILE_LONG set.
	CtxStr      string        // The retrieved context value string from context, only available if Config.CtxKeys configured.
	TraceId     string        // Trace id, only available if OpenTelemetry is enabled, or else it's an empty string.
	Prefix      string        // Custom prefix string in logging content header part (takes no effect if HeaderPrint is disabled).
	Content     string        // Custom logging content for logging (empty by default unless set by a Handler).
	Values      []any         // The passed un-formatted values array to logger.
	Stack       string        // Stack string produced by logger, only available if Config.StStatus configured.
	IsAsync     bool          // IsAsync marks it is in asynchronous logging.
}
```

开发者有 **两种方式** 通过 `Handler` 自定义日志输出内容：

- 一种是直接修改 `HandlerInput` 中的字段属性，然后调用 `in.Next(ctx)` 继续执行链路，默认的最终输出逻辑会将 `HandlerInput` 中的各个属性拼接为文本输出。
- 另一种是将自定义格式化后的日志内容直接写入 `in.Buffer` 缓冲对象中并调用 `in.Next(ctx)`；当默认输出逻辑检测到 `in.Buffer` 已有内容时，将直接输出 `in.Buffer` 中的内容并跳过默认文本拼装逻辑。

### `HandlerInput` 常用方法

`*HandlerInput` 提供了三个核心导出方法，便于自定义 `Handler` 读取原始日志内容或参与中间件流转：

| 方法签名 | 说明 |
| --- | --- |
| `in.ValuesContent() string` | 将 `in.Values` 中传入的所有参数通过 `gconv.String` 转换并拼接为完整字符串。注意：调用 `Debug`/`Info`/`Error` 等方法传入的参数保存在 `in.Values` 中而非 `in.Content`，因此自定义 `Handler` 获取日志正文时应使用 `in.ValuesContent()` |
| `in.String(withColor ...bool) string` | 返回按照默认日志格式渲染后的完整日志字符串，可选参数 `withColor` 控制是否包含终端颜色转义符（默认 `false`） |
| `in.Next(ctx context.Context)` | 调用中间件链中的下一个 `Handler`；当所有用户 `Handler` 执行完成后会自动触发内置的 `doFinalPrint` 完成最终输出 |

### 注册 `Handler` 到 `Logger`

```go
// 为当前 Logger 对象注册一个或多个 Handler
func (l *Logger) SetHandlers(handlers ...Handler)

// 为包级默认 Logger 注册一个或多个 Handler
func SetHandlers(handlers ...Handler)
```

## 使用示例

我们通过两个示例快速了解前置与后置 `Handler` 的使用方式。

### 示例1，将日志输出转换为自定义 `JSON` 格式

在本示例中，我们采用了前置中间件的设计，通过自定义 `Handler` 读取 `in.ValuesContent()` 与 `in.Stack`，将日志内容格式化为自定义 `JSON` 结构写入 `in.Buffer`。

```go
package main

import (
	"context"
	"encoding/json"
	"os"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/text/gstr"
)

// JsonOutputsForLogger is for JSON marshaling in sequence.
type JsonOutputsForLogger struct {
	Time    string `json:"time"`
	Level   string `json:"level"`
	Content string `json:"content"`
	Stack   string `json:"stack,omitempty"`
}

// LoggingJsonHandler is an example handler for logging JSON format content.
var LoggingJsonHandler glog.Handler = func(ctx context.Context, in *glog.HandlerInput) {
	jsonForLogger := JsonOutputsForLogger{
		Time:    in.TimeFormat,
		Level:   gstr.Trim(in.LevelFormat, "[]"),
		Content: gstr.Trim(in.ValuesContent()),
		Stack:   in.Stack,
	}
	jsonBytes, err := json.Marshal(jsonForLogger)
	if err != nil {
		_, _ = os.Stderr.WriteString(err.Error())
		return
	}
	in.Buffer.Write(jsonBytes)
	in.Buffer.WriteString("\n")
	in.Next(ctx)
}

func main() {
	g.Log().SetHandlers(LoggingJsonHandler)
	ctx := context.TODO()
	g.Log().Debug(ctx, "Debugging...")
	g.Log().Warning(ctx, "It is warning info")
	g.Log().Error(ctx, "Error occurs, please have a check")
}
```

可以看到，我们可以通过操作 `in.Buffer` 来完全控制最终输出的日志内容。如果在所有前置 `Handler` 处理完成后 `in.Buffer` 仍为空，则继续执行 `in.Next(ctx)` 后会走日志组件的默认格式化输出逻辑。执行本示例代码后，终端输出：

```json
{"time":"2026-07-02T11:03:25.438+08:00","level":"DEBU","content":"Debugging..."}
{"time":"2026-07-02T11:03:25.438+08:00","level":"WARN","content":"It is warning info"}
{"time":"2026-07-02T11:03:25.438+08:00","level":"ERRO","content":"Error occurs, please have a check","stack":"1.  main.main\n    /path/to/demo/main.go:44\n"}
```

### 示例2，将内容输出到第三方日志收集服务中

在本示例中，我们采用了后置中间件的设计：先调用 `in.Next(ctx)` 完成默认日志输出（此时 `in.Buffer` 已填充最终格式化结果），再通过 `in.Buffer.String()` 将日志内容同步发送一份到第三方 `Graylog` 服务，不影响原有终端与文件输出。

> `Graylog` 是与 `ELK` 可以相提并论的一款集中式日志管理方案，支持数据收集、检索、可视化 `Dashboard`。在本示例中使用到了一个第三方 `Graylog` 客户端组件。

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
	gelf "github.com/robertkowalski/graylog-golang"
)

var grayLogClient = gelf.New(gelf.Config{
	GraylogPort:     80,
	GraylogHostname: "graylog-host.com",
	Connection:      "wan",
	MaxChunkSizeWan: 42,
	MaxChunkSizeLan: 1337,
})

// LoggingGrayLogHandler is an example handler for logging content to remote GrayLog service.
var LoggingGrayLogHandler glog.Handler = func(ctx context.Context, in *glog.HandlerInput) {
	in.Next(ctx)
	grayLogClient.Log(in.Buffer.String())
}

func main() {
	g.Log().SetHandlers(LoggingGrayLogHandler)
	ctx := context.TODO()
	g.Log().Debug(ctx, "Debugging...")
	g.Log().Warning(ctx, "It is warning info")
	g.Log().Error(ctx, "Error occurs, please have a check")
	glog.Print(ctx, "test log")
}
```

## 全局默认 `Handler`

日志对象默认不设置任何自定义 `Handler`。从 `v2.1` 版本开始，框架支持设置全局默认 `Handler`：全局默认 `Handler` 将对所有未单独设置 `SetHandlers` 的日志对象生效，同时也会影响 `glog` 包级方法的日志打印行为。

开发者可以通过以下两个方法来设置和获取全局默认 `Handler`：

```go
// SetDefaultHandler sets default handler for package.
func SetDefaultHandler(handler Handler)

// GetDefaultHandler returns the default handler of package.
func GetDefaultHandler() Handler
```

需要注意的是，全局默认 `Handler` 的设置不是并发安全的，应在项目启动初始化阶段的最顶部调用。

使用示例：将项目所有日志统一按单行 `JSON` 格式输出，便于日志采集器采集解析：

```go
package main

import (
	"context"
	"encoding/json"
	"os"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/text/gstr"
)

// JsonOutputsForLogger is for JSON marshaling in sequence.
type JsonOutputsForLogger struct {
	Time    string `json:"time"`
	Level   string `json:"level"`
	Content string `json:"content"`
}

// LoggingJsonHandler is an example handler for logging JSON format content.
var LoggingJsonHandler glog.Handler = func(ctx context.Context, in *glog.HandlerInput) {
	jsonForLogger := JsonOutputsForLogger{
		Time:    in.TimeFormat,
		Level:   gstr.Trim(in.LevelFormat, "[]"),
		Content: gstr.Trim(in.ValuesContent()),
	}
	jsonBytes, err := json.Marshal(jsonForLogger)
	if err != nil {
		_, _ = os.Stderr.WriteString(err.Error())
		return
	}
	in.Buffer.Write(jsonBytes)
	in.Buffer.WriteString("\n")
	in.Next(ctx)
}

func main() {
	ctx := context.TODO()
	glog.SetDefaultHandler(LoggingJsonHandler)

	g.Log().Debug(ctx, "Debugging...")
	glog.Warning(ctx, "It is warning info")
	glog.Error(ctx, "Error occurs, please have a check")
}
```

执行后，终端输出：

```json
{"time":"2026-07-02T10:51:50.235+08:00","level":"DEBU","content":"Debugging..."}
{"time":"2026-07-02T10:51:50.235+08:00","level":"WARN","content":"It is warning info"}
{"time":"2026-07-02T10:51:50.235+08:00","level":"ERRO","content":"Error occurs, please have a check"}
```

## 组件通用 `Handler`

`glog` 内置了开箱即用的通用日志 `Handler`，开发者无需重复造轮子即可直接实现结构化日志输出。

### `HandlerJson`

`glog.HandlerJson` 将每条日志格式化为单行 `JSON` 字符串（`JSONL` 格式），可直接接入 `Elasticsearch`（`ELK`）、`Loki`、`LTS` 等日志分析平台。

:::tip 扁平 `JSON` 输出特性（`GoFrame v2.10.3+`）
自 `GoFrame v2.10.3`（PR `#4791`）起，`glog.HandlerJson` 支持扁平顶层字段输出与防覆盖保护，核心规则如下：

1. **`CtxKeys` 提升为顶层字段**：自动遍历 `in.Logger.GetCtxKeys()`，将从 `ctx` 中读取到的非空键值直接输出为独立的顶层 `JSON` 字段（例如 `"Env":"prod"`、`"ClientIP":"1.2.3.4"`）。
2. **`CtxStr` 字段已标记废弃（`Deprecated`）**：原有的拼接字符串字段 `"CtxStr"` 为保持向后兼容仍会输出，但已在源码中标记为 `Deprecated`，将在下个大版本中移除；请迁移至独立的顶层上下文字段进行检索。
3. **`JSON` 对象内容自动展平**：当日志正文（合并 `in.Content` 与 `in.ValuesContent()`）本身为合法的 `JSON` 对象（例如直接传入 `g.Map`、Go 结构体或 `JSON` 对象字符串）时，`HandlerJson` 会自动将其各键值展平到顶层 `JSON` 字段中（不再嵌套在 `"Content"` 字符串里）；若日志正文为普通文本，则保留在 `"Content"` 字段中。
4. **保留键与上下文字段防覆盖保护**：为防止日志内容注入或篡改核心元数据，以下 9 个保留键禁止被 `CtxKeys` 或内容展平覆盖：
   `Time`、`TraceId`、`CtxStr`、`Level`、`CallerFunc`、`CallerPath`、`Prefix`、`Content`、`Stack`。
   同时，在展平日志内容对象时，若某个键已存在于输出中（例如已由 `CtxKeys` 写入的上下文字段），也会被跳过而不会覆盖上下文值。
:::

使用示例：

```go
package main

import (
	"context"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	logger := glog.New()
	logger.SetHandlers(glog.HandlerJson)
	logger.SetCtxKeys("Env", "ClientIP")

	ctx := context.Background()
	ctx = context.WithValue(ctx, "Env", "prod")
	ctx = context.WithValue(ctx, "ClientIP", "1.2.3.4")

	// 1. 普通文本日志输出到 Content 字段
	logger.Debug(ctx, "Debugging...")
	// 2. map/struct 等 JSON 对象内容自动展平至顶层，并自动跳过保留键（Level）与已有上下文键（Env）
	logger.Info(ctx, g.Map{
		"uid":   100,
		"name":  "john",
		"Level": "spoofed",
		"Env":   "spoofed",
	})
	// 3. Error 日志自动附带 Stack 字段
	logger.Error(ctx, "Error occurs, please have a check")
}
```

执行后，终端输出：

```json
{"ClientIP":"1.2.3.4","Content":"Debugging...","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"DEBU","Time":"2026-07-02T20:04:04.725+08:00"}
{"ClientIP":"1.2.3.4","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"INFO","Time":"2026-07-02T20:04:04.725+08:00","name":"john","uid":100}
{"ClientIP":"1.2.3.4","Content":"Error occurs, please have a check","CtxStr":"prod, 1.2.3.4","Env":"prod","Level":"ERRO","Stack":"1.  main.main\n    /path/to/demo/main.go:29\n","Time":"2026-07-02T20:04:04.725+08:00"}
```

关于 `JSON` 日志格式的更多用法，也可参考章节：[日志组件-JSON格式](https://goframe.org/docs/core/glog-json)。

### `HandlerStructure`

`glog.HandlerStructure` 将日志内容转换为 `key=value` 结构化文本格式打印，与 `Go` 标准库 `log/slog` 的 `TextHandler` 风格保持一致。需要注意，日志结构化打印的特性建议在整个项目中统一采用键值对参数风格，以获得最佳的可解析性。使用示例：

```go
package main

import (
	"context"
	"net"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := context.TODO()
	glog.SetDefaultHandler(glog.HandlerStructure)

	g.Log().Info(ctx, "caution", "name", "admin")
	glog.Error(ctx, "oops", net.ErrClosed, "status", 500)
}
```

执行后，终端输出：

```text
Time=2026-07-02T21:00:08.671+08:00 Level=INFO Content=caution name=admin
Time=2026-07-02T21:00:08.671+08:00 Level=ERRO oops="use of closed network connection" status=500 Stack="1.  main.main\n    /path/to/demo/main.go:16\n"
```

## 标准库 `log/slog` 桥接（`SlogHandler`）

自 `GoFrame v2.10.5` 起，`os/glog` 额外提供了标准库 `log/slog.Handler` 的原生桥接实现 `glog.SlogHandler` 与构造函数 `glog.NewSlogHandler(logger ...*Logger)`，可将标准库与第三方库输出的 `slog` 日志统一转发至 `glog`，并与 `HandlerStructure`、`HandlerJson` 及自定义 `glog.Handler` 无缝协作。详细用法请参考章节：[日志组件-Slog集成](https://goframe.org/docs/core/glog-slog)。
