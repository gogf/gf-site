---
title: "日志组件-Slog集成"
url: "https://goframe.org/docs/core/glog-slog"
markdown_url: "https://goframe.org/docs/core/glog-slog.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2026-12-18"
updated: "2026-12-18"
description: "详细介绍 `GoFrame` 框架 `v2.10.5` 引入的标准库 `log/slog` 桥接处理器 `glog.SlogHandler` 与构造函数 `glog.NewSlogHandler`。涵盖基础用法、默认日志实例绑定与全局接管 `slog.SetDefault`、日志级别完整映射规则、结构化属性与多级嵌套分组展开、`HandlerStructure` 与 `HandlerJson` 无缝兼容，以及基于 `record.PC` 还原业务侧真实调用位置与兼容 `-trimpath` 构建的错误调用栈机制，帮助开发者统一管理标准库及第三方库日志输出。"
keywords: ["GoFrame", "GoFrame框架", "日志组件", "glog", "slog", "log/slog", "SlogHandler", "NewSlogHandler", "结构化日志", "日志桥接", "HandlerStructure", "HandlerJson", "日志级别映射", "调用栈", "trimpath", "第三方库日志"]
---

# 日志组件-Slog集成

:::tip 版本支持
该特性自 `GoFrame v2.10.5` 版本开始支持（PR `#4986`）。
:::

## 基本介绍

`Go` 标准库自 `1.21` 起引入了官方结构化日志包 `log/slog`，越来越多的标准库组件与第三方库选择通过 `slog` 输出日志。为了让使用 `GoFrame` 的应用能够统一接管标准库与第三方库的 `slog` 日志，复用 `glog` 已有的配置管理、文件轮转（`Rotate`）、上下文链路追踪（`TraceId` / `CtxKeys`）、日志级别与自定义 `Handler` 能力，`os/glog` 包提供了原生的 `slog.Handler` 桥接实现：`glog.SlogHandler`。

## 核心 API

源码位于 `os/glog/glog_slog.go`：

```go
// SlogHandler 是将 log/slog 日志记录转发至 glog.Logger 的 slog.Handler 实现。
type SlogHandler struct { ... }

// NewSlogHandler 创建并返回转发至指定 logger 的 *SlogHandler。
// 当未传入 logger 或传入 nil 时，默认使用 glog.DefaultLogger()。
func NewSlogHandler(logger ...*Logger) *SlogHandler
```

`SlogHandler` 完整实现了标准库 `log/slog.Handler` 接口的全部方法：

| 方法签名 | 说明 |
| --- | --- |
| `Enabled(ctx context.Context, level slog.Level) bool` | 将 `slog.Level` 映射为 `glog` 级别后，根据底层 `*glog.Logger` 的级别配置判断是否输出 |
| `Handle(ctx context.Context, record slog.Record) error` | 转发日志消息、属性、分组、`Context`、真实调用点 `record.PC` 与错误堆栈至底层 `*glog.Logger` |
| `WithAttrs(attrs []slog.Attr) slog.Handler` | 返回携带预绑定属性的新 `SlogHandler`（内部深拷贝切片，不可变且并发安全） |
| `WithGroup(name string) slog.Handler` | 返回追加分组前缀的新 `SlogHandler`（`name` 为空时直接返回原处理器） |

## 基本用法

### 1. 绑定 `g.Log()` 或自定义 `*glog.Logger`

可以通过 `glog.NewSlogHandler(g.Log())` 将 `slog.Logger` 绑定到 `GoFrame` 默认日志对象，或传入自定义实例 `g.Log("custom")` / `glog.New()`；若不传参数或传入 `nil`，则默认转发至 `glog.DefaultLogger()`：

```go
package main

import (
	"log/slog"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := gctx.New()

	// 方式 1：绑定到 g.Log()（可复用 config.yaml 中的 logger 配置）
	slogger := slog.New(glog.NewSlogHandler(g.Log()))

	// 方式 2：不传参数或传 nil，默认使用 glog.DefaultLogger()
	// defaultSlogger := slog.New(glog.NewSlogHandler())

	slogger.InfoContext(ctx, "user login",
		slog.Int("uid", 1001),
		slog.String("ip", "127.0.0.1"),
	)
}
```

### 2. 使用 `slog.SetDefault` 全局接管标准库与第三方库日志

在应用启动阶段调用 `slog.SetDefault`，即可让整个进程中所有调用 `slog.Info`、`slog.ErrorContext` 以及依赖默认 `slog.Default()` 的第三方库日志统一汇聚到 `glog`：

```go
package main

import (
	"log/slog"

	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := gctx.New()

	// 统一接管全局默认 slog
	slog.SetDefault(slog.New(glog.NewSlogHandler(g.Log())))

	slog.InfoContext(ctx, "service started", slog.String("addr", ":8000"))
	slog.WarnContext(ctx, "slow query detected", slog.Int64("cost_ms", 320))
}
```

:::tip 传递 `ctx` 保留链路追踪与上下文信息
建议使用 `InfoContext`、`WarnContext`、`ErrorContext` 等带 `ctx` 的方法输出日志，这样 `glog` 可以继续自动提取 `OpenTelemetry` 的 `TraceId` 以及通过 `CtxKeys` 配置的上下文字段（详见 [日志组件-Context](https://goframe.org/docs/core/glog-context)）。
:::

## 日志级别映射规则

`SlogHandler` 内部通过 `slogLevelToGlogLevel` 将 `slog.Level`（整数区间）映射到对应的 `glog` 日志级别，同时 `Enabled` 与 `Handle` 均遵循同一套映射规则：

| `slog.Level` 范围 | 示例值 | 映射后的 `glog` 级别 | 输出前缀 |
| --- | --- | --- | --- |
| `level < slog.LevelInfo` | `slog.LevelDebug` (`-4`)、`slog.LevelInfo - 1` | `glog.LEVEL_DEBU` | `[DEBU]` |
| `level == slog.LevelInfo` | `slog.LevelInfo` (`0`) | `glog.LEVEL_INFO` | `[INFO]` |
| `slog.LevelInfo < level < slog.LevelWarn` | `slog.LevelInfo + 2` (`2`) | `glog.LEVEL_NOTI` | `[NOTI]` |
| `slog.LevelWarn <= level < slog.LevelError` | `slog.LevelWarn` (`4`)、`slog.LevelWarn + 2` | `glog.LEVEL_WARN` | `[WARN]` |
| `level >= slog.LevelError` | `slog.LevelError` (`8`)、`slog.LevelError + 4` | `glog.LEVEL_ERRO` | `[ERRO]` |

注意：

- 当在 `glog` 侧配置日志级别过滤（如 `logger.SetLevel(glog.LEVEL_WARN | glog.LEVEL_ERRO | glog.LEVEL_CRIT)`）时，`SlogHandler.Enabled` 会返回 `false`，`slog` 在构造复杂参数前即可提前短路，避免额外开销。
- 自定义中间级别（例如 `slog.LevelInfo + 2`）会精准落入 `glog.LEVEL_NOTI`，可通过 `logger.SetLevel(glog.LEVEL_NOTI)` 单独控制。

## 结构化属性与分组展开规则

在调用 `Handle` 时，`SlogHandler` 会按以下顺序组装 `HandlerInput.Values` 切片：

```text
[record.Message, attrKey1, attrVal1, attrKey2, attrVal2, ...]
```

具体处理规则如下：

1. **消息与属性拼接**：首元素固定为 `record.Message`，随后依次追加通过 `WithAttrs` 预绑定的属性键值对，再追加单条 `record` 携带的属性键值对。
2. **嵌套分组扁平化**：无论是通过 `WithGroup("req")` 衍生的分组，还是日志调用中内联的 `slog.Group("user", ...)`（即 `slog.KindGroup`），都会自动按点号 `.` 展开为 `"group.key"` 形式（多层嵌套展开为 `"g1.g2.key"`）。若内联 `slog.Group` 的分组名为空字符串 `""`，则直接将子属性展开到当前前缀下，不追加额外点号。
3. **`slog.LogValuer` 与空属性处理**：每个属性在展开前都会调用 `attr.Value.Resolve()` 解析延迟求值的 `slog.LogValuer`；空属性 `slog.Attr{}`（或解析后为空的属性）会被自动忽略，不会产生多余的 `<nil>` 或空键。
4. **值序列化**：展开后的每个非分组属性会以 `(prefix + attr.Key, attr.Value.String())` 的键值序列写入 `HandlerInput.Values`。
5. **不可变与并发安全**：`WithAttrs` 与 `WithGroup` 均通过 `slices.Clone` 复制底层切片，由同一个基础 `SlogHandler` 派生出的多个子 `slog.Logger` 在多协程并发写入时互不干扰。

### 与 `HandlerStructure`、`HandlerJson` 无缝兼容

因为 `SlogHandler` 将消息放在 `Values[0]`、属性按 `key, value` 成对追加到 `Values[1:]`（总长度为奇数），所以与 `glog` 内置的结构化处理器天然契合（详见 [日志组件-Handler](https://goframe.org/docs/core/glog-handler) 与 [日志组件-JSON格式](https://goframe.org/docs/core/glog-json)）：

- **`glog.HandlerStructure`**：自动将 `Values[0]` 识别为 `Content=<message>`，将其余成对元素格式化为 `key=value`（对含空格、引号、换行符等特殊字符的值自动加引号转义，防止日志注入）；
- **`glog.HandlerJson`**：将时间、级别、链路 `TraceId`、上下文 `CtxKeys`、调用位置、日志内容与堆栈输出为单行 JSON 字符串。

```go
package main

import (
	"log/slog"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func main() {
	ctx := gctx.New()

	// 1. 搭配 HandlerStructure 输出结构化 key=value 日志
	structLogger := glog.New()
	structLogger.SetLevel(glog.LEVEL_ALL)
	structLogger.SetHandlers(glog.HandlerStructure)

	slogger := slog.New(glog.NewSlogHandler(structLogger)).
		With("app", "order-svc").
		WithGroup("req")

	slogger.InfoContext(ctx, "create order",
		slog.String("id", "ORD-2026"),
		slog.Group("user", slog.Int("uid", 42), slog.String("name", "alice")),
	)

	// 2. 搭配 HandlerJson 输出 JSON 格式日志
	jsonLogger := glog.New()
	jsonLogger.SetLevel(glog.LEVEL_ALL)
	jsonLogger.SetHandlers(glog.HandlerJson)

	jsonSlogger := slog.New(glog.NewSlogHandler(jsonLogger))
	jsonSlogger.InfoContext(ctx, "payment succeeded",
		slog.String("order_id", "ORD-2026"),
		slog.Float64("amount", 99.5),
	)
}
```

执行后，终端输出类似如下内容：

```text
Time=2026-10-01T12:00:00.123+08:00 TraceId=a06c90221b38f2180e2f6d1c353eb61d Level=INFO Content="create order" app=order-svc req.id=ORD-2026 req.user.uid=42 req.user.name=alice
{"Content":"payment succeeded order_id ORD-2026 amount 99.5","Level":"INFO","Time":"2026-10-01T12:00:00.123+08:00","TraceId":"a06c90221b38f2180e2f6d1c353eb61d"}
```

## 真实调用点与错误堆栈还原

在普通的日志桥接封装中，直接把 `slog` 转发给第三方日志库往往会导致文件名、行号和函数名错指到 `log/slog` 或桥接层内部。`glog.SlogHandler` 通过 `record.PC` 彻底解决了这一问题：

### 1. 业务侧调用点还原（`F_FILE_SHORT` / `F_FILE_LONG` / `F_CALLER_FN`）

`SlogHandler.Handle` 将标准库记录的业务侧程序计数器 `record.PC` 直接传递给底层的 `printWithCaller` 方法。当启用以下 `Flags` 标志（详见 [日志组件-Flags特性](https://goframe.org/docs/core/glog-flags)）时，`glog` 直接从 `record.PC` 解析出真实业务调用位置：

- `glog.F_FILE_SHORT`：输出短文件名与业务行号（如 `main.go:25:`）；
- `glog.F_FILE_LONG`：输出完整文件路径与业务行号；
- `glog.F_CALLER_FN`：输出真实业务函数名（如 `[main.handleOrder]`）。

### 2. 错误堆栈还原与 `-trimpath` 构建兼容

当映射后的日志级别为 `glog.LEVEL_ERRO` 且底层 `Logger` 开启了堆栈打印（`StStatus == 1`，默认开启）时：

- 若 `record.PC != 0`，`SlogHandler` 通过 `slogStackFromPC` 直接从 `record.PC` 所在的业务栈帧开始采集调用栈，而非从 `SlogHandler.Handle` 开始回溯：
  - 天然跳过 `log/slog` 标准库和 `SlogHandler` 自身栈帧；
  - **完整兼容 `go build -trimpath` 构建**：在 `-trimpath` 模式下 `runtime.GOROOT()` 返回空字符串，传统依赖 `GOROOT` 前缀过滤的做法无法过滤 `log/slog` 栈帧，而锚定 `record.PC` 后依然能精确从业务调用点输出干净的堆栈；
  - 同时继续应用 `GOROOT` 过滤（非 `-trimpath` 环境）、`Logger` 配置的 `StFilter` 自定义过滤路径、`glog` 内部路径过滤以及框架简略堆栈模式（`GF_GERROR_STACK_MODE`）。
- 若外部手动构造的 `slog.Record` 中 `record.PC == 0`，则自动回退调用 `logger.GetStack()`。

```go
package main

import (
	"log/slog"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
)

func doWork() {
	ctx := gctx.New()
	slog.InfoContext(ctx, "processing request", slog.String("step", "validate"))
	slog.ErrorContext(ctx, "database query failed", slog.String("table", "users"))
}

func main() {
	logger := glog.New()
	logger.SetLevel(glog.LEVEL_ALL)
	logger.SetFlags(glog.F_TIME_STD | glog.F_FILE_SHORT | glog.F_CALLER_FN)

	slog.SetDefault(slog.New(glog.NewSlogHandler(logger)))
	doWork()
}
```

执行后，输出中的函数名与行号将精确指向 `main.doWork` 与业务代码行号，且 `ErrorContext` 附带的 `Stack:` 同样从 `main.doWork` 起步，不包含任何 `log/slog` 或 `SlogHandler` 内部调用帧。

## 相关文档

- [日志组件-日志级别](https://goframe.org/docs/core/glog-level)
- [日志组件-Handler](https://goframe.org/docs/core/glog-handler)
- [日志组件-JSON格式](https://goframe.org/docs/core/glog-json)
- [日志组件-Flags特性](https://goframe.org/docs/core/glog-flags)
- [日志组件-堆栈打印](https://goframe.org/docs/core/glog-stack)
- [日志组件-Context](https://goframe.org/docs/core/glog-context)
