---
title: "日志组件"
url: "https://goframe.org/docs/core/glog"
markdown_url: "https://goframe.org/docs/core/glog.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件 / 日志组件"
published: "2024-10-21"
updated: "2026-02-11"
description: "介绍 GoFrame 框架的 glog 高性能日志管理模块，支持文件输出、日志级别、链式操作、异步输出、堆栈打印、链路跟踪等特性，提供单例模式与自定义 Handler 支持。"
keywords: ["glog", "日志管理", "高性能", "GoFrame", "日志组件", "调试管理", "日志级别", "链式操作", "滚动切分", "单例模式"]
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

**简要说明：**

1. `glog` 模块固定日志文件名称格式为 `*.log`，即固定使用 `.log` 作为日志文件名后缀。
2. `glog` 支持文件输出、日志级别、日志分类、调试管理、调用跟踪、链式操作、滚动切分等等丰富特性。
3. 可以使用 `glog.New` 方法创建 `glog.Logger` 对象用于自定义日志打印，也可以并推荐使用 `glog` 默认提供的包方法来打印日志。
4. 当使用包方法修改模块配置时，注意任何的 `glog.Set*` 设置方法都将会**全局生效**。
5. 日志内容默认时间格式为 `时间 [级别] 内容 换行`，其中 `时间` 精确到毫秒级别，`级别` 为可选输出，`内容` 为调用端的参数输入，`换行` 为可选输出（部分方法自动为日志内容添加换行符号），日志内容示例：`2018-10-10 12:00:01.568 [ERRO] 产生错误`。
6. `Print*`/`Debug*`/`Info*` 方法输出日志内容到标准输出（`stdout`），为防止日志的错乱，`Notice*`/`Warning*`/`Error*`/`Critical*`/`Panic*`/`Fatal*` 方法也是将日志内容输出到标准输出（`stdout`）。
7. `Panic*` 方法在输出日志信息后会引发 `panic` 错误方法。
8. `Fatal*` 方法在输出日志信息之后会停止进程运行，并返回进程状态码值为 `1`（正常程序退出状态码为 `0`）。

## 组件特性

`glog` 组件具有以下显著特性：

- 使用简便，功能强大
- 支持配置管理，使用统一的配置组件
- 支持日志级别
- 支持颜色打印
- 支持链式操作
- 支持指定输出日志文件或目录
- 支持链路跟踪
- 支持异步输出
- 支持堆栈打印
- 支持调试信息开关
- 支持自定义 `Writer` 输出接口
- 支持自定义日志 `Handler` 处理
- 支持自定义日志 `CtxKeys` 键值
- 支持 `JSON` 格式打印
- 支持 `Flags` 特性
- 支持 `Rotate` 滚动切分特性

## 单例对象

日志组件支持单例模式，使用 `g.Log(单例名称)` 获取不同的单例日志管理对象。提供单例对象的目的在于针对不同业务场景可以使用不同配置的日志管理对象。我们推荐使用 `g.Log()` 方法获取单例对象来进行日志操作，该方法内部会自动读取配置文件并初始化单例对象，该初始化操作仅会执行一次。

## `glog.Print` 和 `g.Log().Print` 区别

- `glog` 是日志组件的包名， `g.Log()` 是一个日志组件单例对象。
- `g.Log()` 单例对象通过对象管理组件 `g` 包来维护，对象初始化时会自动读取日志配置，使用简便，大多数场景下推荐使用这种方式使用日志组件。
- `glog` 通过独立组件的形式使用，默认情况下会直接输出日志到终端。也可以通过配置管理方法设置全局配置，或者通过 `New` 创建独立的日志对象使用。
:::tip
**网友**：为什么会有两种日志打印方式？我应该用哪种方式呢？

**回答**：

由于框架的每个组件都是 **解耦化设计** 的，框架是 **可以作为独立的工具库使用** 的。比如项目只需要使用日志组件，那么可以直接使用 `glog` 包的方法即可，不会引入其他的组件。但在项目工程化使用中，工具库的使用方式会较为繁琐，往往会涉及到配置和组件初始化（大部分场景会引起二次封装），因此框架也提供了一个 **耦合包** 叫做 `g` 包，这个包下面默认加载了一些常用的组件。 `g.Log()` 就是其中的日志组件，它会自动按照工程规范读取并初始化配置对象，快速初始化日志对象并实现单例管理，极大简化工程化下的日志使用。更多的介绍请参考： [对象管理](https://goframe.org/docs/core/g)
:::
    

## 相关文档

## 目录导航

- [日志组件-配置管理](https://goframe.org/docs/core/glog-config.md)：详细介绍`GoFrame`框架日志组件的配置管理功能，包括通过配置文件和配置方法两种方式管理`Logger`对象。配置文件支持多种格式和配置中心，可设置日志路径、文件格式、输出级别、终端显示、滚动切分等多项配置。支持多个`Logger`单…
- [日志组件-日志级别](https://goframe.org/docs/core/glog-level.md)：详细介绍`GoFrame`框架日志组件的日志级别管理功能。讲解三种设置日志级别的方法：`SetLevel`通过常量值设置，支持位操作组合；`SetLevelStr`通过字符串设置，支持多种级别名称包括`ALL`、`DEV`、`PROD`等…
- [日志组件-文件目录](https://goframe.org/docs/core/glog-file-folder.md)：介绍`GoFrame`框架日志组件中如何设置日志文件的名称和输出目录。通过`SetFile`方法可以自定义日志文件名称格式，支持`gtime`时间格式变量，方便按日期分割日志文件。通过`SetPath`方法可以指定日志输出目录，利用`gf…
- [日志组件-链式操作](https://goframe.org/docs/core/glog-chaining.md)：详细介绍`GoFrame`框架日志组件的链式操作功能，支持通过一系列链式方法灵活设置日志输出参数。包括设置输出目录、文件分类、日志级别、开启堆栈打印、终端输出、异步输出等功能。通过多个实际代码示例展示了如何使用`Path`、`Cat`、`…
- [日志组件-颜色打印](https://goframe.org/docs/core/glog-color.md)：详细介绍`GoFrame`框架日志组件的颜色打印功能，通过为不同日志级别添加颜色突出显示，提高日志的可读性。默认情况下终端自带颜色输出，文件日志不带颜色。讲解如何通过配置文件中的`stdoutColorDisabled`和`writerC…
- [日志组件-Context](https://goframe.org/docs/core/glog-context.md)：详细讲解`GoFrame`框架`glog`日志组件如何通过`Context`上下文变量实现日志打印（`v2+`版本`ctx`为必选参数）。重点介绍自定义`CtxKeys`配置，通过配置文件指定需要从`context.Context`中读取…
- [日志组件-Handler](https://goframe.org/docs/core/glog-handler.md)：文章介绍了从v2.0版本开始，GoFrame框架的glog组件新增的可自定义日志处理的Handler特性。开发者可以通过Handler实现日志输出的自定义内容，例如将日志转为Json格式输出或者输出至第三方服务如Graylog。详细示例展…
- [日志组件-JSON格式](https://goframe.org/docs/core/glog-json.md)：使用GoFrame框架中的glog组件以JSON格式输出日志，适合日志分析工具解析。您将学习如何通过map或struct参数实现JSON日志格式输出，以及结合gjson.MustEncode方法实现更复杂的JSON内容输出。
- [日志组件-异步输出](https://goframe.org/docs/core/glog-async.md)：介绍`GoFrame`框架日志组件的异步输出功能，用于提高日志打印效率。详细讲解两种设置异步输出的方式：通过`SetAsync`方法对日志对象设置全局异步输出，或通过`Async`链式方法对单个日志调用设置异步输出。异步输出使用`goro…
- [日志组件-堆栈打印](https://goframe.org/docs/core/glog-stack.md)：介绍`GoFrame`框架日志组件的堆栈打印功能，该功能可自动打印出错误日志调用方法的完整堆栈信息。支持通过`Notice`、`Warning`、`Error`等错误级别日志方法自动触发堆栈输出，也可以通过`GetStack`和`Prin…
- [日志组件-调试信息](https://goframe.org/docs/core/glog-debug.md)：介绍`GoFrame`框架日志组件中`Debug`和`Debugf`方法的使用，适用于开发和测试环境中记录调试信息。详细讲解如何通过`SetDebug`方法、配置文件、命令行参数或环境变量来控制调试信息的开启和关闭。通过代码示例演示如何动…
- [日志组件-Writer接口](https://goframe.org/docs/core/glog-writer.md)：在GoFrame框架中使用glog模块的Writer接口来自定义日志输出。通过实现自定义Writer对象，可以灵活地将日志输出到不同的目标如文件、标准输出和Graylog等。此外，还提供了示例代码说明如何实现日志HOOK功能，以便及时将严…
- [日志组件-Flags特性](https://goframe.org/docs/core/glog-flags.md)：详细介绍`GoFrame`框架`glog`日志组件的`Flags`特性，通过常量组合控制日志输出的额外特性。包括`F_ASYNC`异步输出、`F_FILE_LONG`和`F_FILE_SHORT`调用行号信息打印（完整路径或仅文件名）、`…
- [日志组件-Rotate特性](https://goframe.org/docs/core/glog-rotate.md)：GoFrame框架中glog组件的日志滚动切分特性，包括通过设置日志文件名称按照日期输出、通过设置RotateSize和RotateExpire进行日志滚动切分、支持日志文件压缩与备份、配置示例，以及注意事项等内容。提供详细的配置项说明和…
- [日志组件-常见问题](https://goframe.org/docs/core/glog-faq.md)：解答`GoFrame`框架日志组件使用过程中的常见问题。重点讲解如何正确打印`error`变量的堆栈信息，区分使用`Error`方法和`Printf`方法的不同效果。使用`Error`方法仅打印`error`的字符串描述和日志调用处的堆栈…
