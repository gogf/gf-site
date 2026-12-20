---
title: "日志组件"
url: "https://goframe.org/docs/core/glog"
markdown_url: "https://goframe.org/docs/core/glog.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "介绍 GoFrame 框架的 glog 高性能日志管理模块，涵盖基本使用、通用日志接口 ILogger、默认日志对象管理与单例模式。支持文件输出、日志级别、颜色打印、链式操作、异步输出、堆栈打印、链路跟踪、自定义 Handler（含 JSON 与结构化输出）、Rotate 滚动切分以及标准库 log/slog 桥接集成（SlogHandler）。"
keywords: ["GoFrame", "GoFrame框架", "glog", "日志组件", "日志管理", "高性能", "ILogger", "DefaultLogger", "SlogHandler", "NewSlogHandler", "HandlerStructure", "HandlerJson", "日志级别", "链式操作", "异步输出", "滚动切分", "单例模式"]
---

# 日志组件

`glog` 是通用的高性能日志管理模块，实现了强大易用的日志管理功能，是 `GoFrame` 开发框架的核心组件之一。

## 基本介绍

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/glog"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/glog](https://pkg.go.dev/github.com/gogf/gf/v2/os/glog)

**简要说明**：

1. `glog` 模块固定日志文件名称格式为 `*.log`，即固定使用 `.log` 作为日志文件名后缀。
2. `glog` 支持文件输出、日志级别、日志分类、调试管理、调用跟踪、链式操作、结构化输出、滚动切分以及标准库 `log/slog` 桥接等丰富特性。
3. 可以使用 `glog.New` 方法创建 `glog.Logger` 对象用于自定义日志打印，也可以通过 `glog.DefaultLogger()` / `glog.SetDefaultLogger` 访问或替换包级默认日志对象，日常场景推荐直接使用 `g.Log()` 单例或 `glog` 包方法打印日志。
4. 当使用包方法修改模块配置时，注意任何的 `glog.Set*` 设置方法都将会**全局生效**。
5. 日志内容默认格式为 `时间 [级别] 内容 换行`，其中 `时间` 默认格式为 `2006-01-02T15:04:05.000Z07:00`（精确到毫秒并携带时区信息），`级别` 为可选输出，`内容` 为调用端的参数输入，`换行` 为可选输出（部分方法自动为日志内容添加换行符号），日志内容示例：`2026-01-05T12:00:01.568+08:00 [ERRO] 产生错误`。
6. `Print*`/`Debug*`/`Info*` 方法输出日志内容到标准输出（`stdout`），为防止日志的错乱，`Notice*`/`Warning*`/`Error*`/`Critical*`/`Panic*`/`Fatal*` 方法也是将日志内容输出到标准输出（`stdout`）。
7. `Panic*` 方法在输出日志信息后会引发 `panic` 错误。
8. `Fatal*` 方法在输出日志信息之后会停止进程运行，并返回进程状态码值为 `1`（正常程序退出状态码为 `0`）；即使在开启异步输出时，`Fatal*` 也会强制同步输出以防日志丢失，详见 [日志组件-异步输出](https://goframe.org/docs/core/glog-async)。

## 组件特性

`glog` 组件具有以下显著特性：

- 使用简便，功能强大
- 支持配置管理，使用统一的配置组件，详见 [日志组件-配置管理](https://goframe.org/docs/core/glog-config)
- 支持日志级别，详见 [日志组件-日志级别](https://goframe.org/docs/core/glog-level)
- 支持颜色打印，详见 [日志组件-颜色打印](https://goframe.org/docs/core/glog-color)
- 支持链式操作，详见 [日志组件-链式操作](https://goframe.org/docs/core/glog-chaining)
- 支持指定输出日志文件或目录，详见 [日志组件-文件目录](https://goframe.org/docs/core/glog-file-folder)
- 支持链路跟踪与上下文变量输出，详见 [日志组件-Context](https://goframe.org/docs/core/glog-context)
- 支持异步输出（`Fatal*` 强制同步输出保障不丢失），详见 [日志组件-异步输出](https://goframe.org/docs/core/glog-async)
- 支持堆栈打印，详见 [日志组件-堆栈打印](https://goframe.org/docs/core/glog-stack)
- 支持调试信息开关，详见 [日志组件-调试信息](https://goframe.org/docs/core/glog-debug)
- 支持自定义 `Writer` 输出接口，详见 [日志组件-Writer接口](https://goframe.org/docs/core/glog-writer)
- 支持自定义日志 `Handler` 中间件处理与内置结构化日志处理器 `HandlerStructure`，详见 [日志组件-Handler](https://goframe.org/docs/core/glog-handler)
- 支持自定义日志 `CtxKeys` 键值
- 支持 `JSON` 格式打印（`HandlerJson`），详见 [日志组件-JSON格式](https://goframe.org/docs/core/glog-json)
- 支持 `Flags` 特性，详见 [日志组件-Flags特性](https://goframe.org/docs/core/glog-flags)
- 支持 `Rotate` 滚动切分特性，详见 [日志组件-Rotate特性](https://goframe.org/docs/core/glog-rotate)
- 支持标准库 `log/slog` 桥接集成（`glog.NewSlogHandler` / `glog.SlogHandler`，`v2.10.5+`），详见 [日志组件-Slog集成](https://goframe.org/docs/core/glog-slog)

## 通用日志接口与默认对象

### `ILogger` 通用日志接口

`glog` 定义了通用的日志接口 `glog.ILogger`，`*glog.Logger` 默认完整实现了该接口。在业务代码需要依赖注入或编写单元测试（Mock 日志组件）时，可以直接面向 `glog.ILogger` 编程：

```go
// ILogger is the API interface for logger.
type ILogger interface {
	Print(ctx context.Context, v ...any)
	Printf(ctx context.Context, format string, v ...any)
	Debug(ctx context.Context, v ...any)
	Debugf(ctx context.Context, format string, v ...any)
	Info(ctx context.Context, v ...any)
	Infof(ctx context.Context, format string, v ...any)
	Notice(ctx context.Context, v ...any)
	Noticef(ctx context.Context, format string, v ...any)
	Warning(ctx context.Context, v ...any)
	Warningf(ctx context.Context, format string, v ...any)
	Error(ctx context.Context, v ...any)
	Errorf(ctx context.Context, format string, v ...any)
	Critical(ctx context.Context, v ...any)
	Criticalf(ctx context.Context, format string, v ...any)
	Panic(ctx context.Context, v ...any)
	Panicf(ctx context.Context, format string, v ...any)
	Fatal(ctx context.Context, v ...any)
	Fatalf(ctx context.Context, format string, v ...any)
}
```

### 默认日志对象与标准库 `log/slog` 桥接

`glog` 包提供了默认日志对象的获取与替换方法：

```go
// DefaultLogger 返回 glog 包级默认日志对象。
func DefaultLogger() *Logger

// SetDefaultLogger 替换 glog 包级默认日志对象。
// 注意：该方法非并发安全，建议仅在程序启动初始化阶段调用。
func SetDefaultLogger(l *Logger)
```

自 `GoFrame v2.10.5` 起，若项目需要统一接管 `Go` 标准库与第三方库通过 `log/slog` 输出的日志，可使用 `glog.NewSlogHandler` 创建 `glog.SlogHandler` 桥接处理器，并将 `slog` 日志统一转发至 `g.Log()` 或指定的 `*glog.Logger`（未传参时默认使用 `glog.DefaultLogger()`），详见 [日志组件-Slog集成](https://goframe.org/docs/core/glog-slog)。

## 单例对象

日志组件支持单例模式，使用 `g.Log(单例名称)` 获取不同的单例日志管理对象。提供单例对象的目的在于针对不同业务场景可以使用不同配置的日志管理对象。我们推荐使用 `g.Log()` 方法获取单例对象来进行日志操作，该方法内部会自动读取配置文件并初始化单例对象，该初始化操作仅会执行一次。

## `glog.Print` 和 `g.Log().Print` 区别

- `glog` 是日志组件的包名，`g.Log()` 是一个日志组件单例对象。
- `g.Log()` 单例对象通过对象管理组件 `g` 包来维护，对象初始化时会自动读取日志配置，使用简便，大多数场景下推荐使用这种方式使用日志组件。
- `glog` 通过独立组件的形式使用，默认情况下会直接输出日志到终端。也可以通过配置管理方法设置全局配置，或者通过 `New` 创建独立的日志对象使用。

:::tip
**网友**：为什么会有两种日志打印方式？我应该用哪种方式呢？

**回答**：

由于框架的每个组件都是 **解耦化设计** 的，框架是 **可以作为独立的工具库使用** 的。比如项目只需要使用日志组件，那么可以直接使用 `glog` 包的方法即可，不会引入其他的组件。但在项目工程化使用中，工具库的使用方式会较为繁琐，往往会涉及到配置和组件初始化（大部分场景会引起二次封装），因此框架也提供了一个 **耦合包** 叫做 `g` 包，这个包下面默认加载了一些常用的组件。`g.Log()` 就是其中的日志组件，它会自动按照工程规范读取并初始化配置对象，快速初始化日志对象并实现单例管理，极大简化工程化下的日志使用。更多的介绍请参考：[对象管理](https://goframe.org/docs/core/g)
:::

## 相关文档

## 目录导航

- [日志组件-配置管理](https://goframe.org/docs/core/glog-config.md)：详细介绍 `GoFrame` 框架 `glog` 日志组件的配置管理功能，涵盖通过统一配置文件与编程接口两种方式灵活管理日志对象。完整列出 `glog.Config` 支持配置文件绑定的全部配置项、字段说明与默认值，包括默认时间格式 `t…
- [日志组件-日志级别](https://goframe.org/docs/core/glog-level.md)：详细介绍 GoFrame 框架日志组件 glog 的日志级别管理功能，涵盖全部日志级别常量（含 LEVEL_NONE、LEVEL_CRIT、LEVEL_PANI、LEVEL_FATA）与位运算组合过滤。讲解 SetLevel、GetLev…
- [日志组件-文件目录](https://goframe.org/docs/core/glog-file-folder.md)：介绍 GoFrame 框架日志组件 glog 中如何配置日志文件名称格式与输出目录。通过 SetFile 或链式 File 方法自定义支持 gtime 时间变量的日志文件名（默认 {Y-m-d}.log），通过 SetPath 与…
- [日志组件-链式操作](https://goframe.org/docs/core/glog-chaining.md)：详细介绍 GoFrame 框架日志组件 glog 的链式操作功能，完整列出 Expose、To、Path、Cat、File、Level、LevelStr、Skip、Stack、StackWithFilter、Stdout、Header、L…
- [日志组件-颜色打印](https://goframe.org/docs/core/glog-color.md)：详细介绍 GoFrame 框架日志组件 glog 的颜色打印功能，说明终端默认开启带级别日志的颜色输出而无级别 Print/Printf 与文件/Writer 默认不带颜色的机制。提供配置文件选项 stdoutColorDisabled…
- [日志组件-Context](https://goframe.org/docs/core/glog-context.md)：详细讲解 `GoFrame` 框架 `glog` 日志组件如何通过 `context.Context` 上下文变量实现日志打印（`v2` 及以上版本 `ctx` 为日志打印方法的必选首个参数）。全面介绍通过配置文件 `CtxKeys` 以…
- [日志组件-Handler](https://goframe.org/docs/core/glog-handler.md)：深入介绍 `GoFrame` 框架 `glog` 日志组件的中间件式自定义日志处理 `Handler` 特性，详细讲解 `Handler` 函数签名、`HandlerInput` 结构体字段及其常用导出方法 `ValuesContent`…
- [日志组件-JSON格式](https://goframe.org/docs/core/glog-json.md)：详细介绍如何在 `GoFrame` 框架中使用 `glog` 日志组件以 `JSON` 格式输出结构化日志，方便各类日志收集与检索分析平台直接解析。重点推荐使用内置 `glog.HandlerJson` 处理器实现每条日志整行纯 `JSO…
- [日志组件-异步输出](https://goframe.org/docs/core/glog-async.md)：介绍 GoFrame 框架日志组件 glog 的异步输出功能，利用单工作协程 grpool 降低资源占用并保证异步日志顺序。详细讲解通过 SetAsync/SetFlags 全局开启与通过 Async 链式方法按次控制异步输出的用法，并重…
- [日志组件-堆栈打印](https://goframe.org/docs/core/glog-stack.md)：详细介绍 `GoFrame` 框架 `glog` 日志组件的堆栈打印功能。明确指出仅 `Error*`、`Critical*`、`Panic*`、`Fatal*` 四个错误级别日志方法会在 `StStatus == 1` 时自动触发调用栈…
- [日志组件-调试信息](https://goframe.org/docs/core/glog-debug.md)：介绍 GoFrame 框架日志组件 glog 中 Debug 与 Debugf 调试日志的使用方式，适用于开发与测试环境排查问题。详细讲解通过 SetDebug 方法动态开关调试输出，以及在 glog 包初始化阶段通过命令行启动参数 --…
- [日志组件-Writer接口](https://goframe.org/docs/core/glog-writer.md)：详细介绍如何在 `GoFrame` 框架中使用 `glog` 日志模块的 `io.Writer` 接口实现灵活的自定义日志输出与外部组件对接。全面解析标准输出 `StdoutPrint`、磁盘日志文件 `Path` 与自定义 `Write…
- [日志组件-Flags特性](https://goframe.org/docs/core/glog-flags.md)：详细介绍 `GoFrame` 框架 `glog` 日志组件的 `Flags` 特性开关与位运算组合用法，全面列出 `F_ASYNC` 异步输出、`F_FILE_LONG` 完整路径调用行号、`F_FILE_SHORT` 简短文件名行号、`…
- [日志组件-Rotate特性](https://goframe.org/docs/core/glog-rotate.md)：详细介绍 GoFrame 框架中 glog 日志组件的 Rotate 滚动切分特性，包括按文件大小 RotateSize 与按过期时间 RotateExpire 切分、切分文件保留数量 RotateBackupLimit、过期清理…
- [日志组件-Slog集成](https://goframe.org/docs/core/glog-slog.md)：详细介绍 `GoFrame` 框架 `v2.10.5` 引入的标准库 `log/slog` 桥接处理器 `glog.SlogHandler` 与构造函数 `glog.NewSlogHandler`。涵盖基础用法、默认日志实例绑定与全局接管…
- [日志组件-常见问题](https://goframe.org/docs/core/glog-faq.md)：解答`GoFrame`框架日志组件使用过程中的常见问题。重点讲解如何正确打印`error`变量的堆栈信息，区分使用`Error`方法和`Printf`方法的不同效果。使用`Error`方法仅打印`error`的字符串描述和日志调用处的堆栈…
