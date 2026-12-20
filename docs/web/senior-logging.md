---
title: "服务日志管理"
url: "https://goframe.org/docs/web/senior-logging"
markdown_url: "https://goframe.org/docs/web/senior-logging.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "WEB 服务开发"
category: "WEB 服务开发 / 高级特性"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面介绍GoFrame框架HTTP Server的服务日志管理，涵盖ServerConfig全部日志配置属性（含LogLevel与各属性默认值及配置方法差异）、SetLogPath自动开启访问与错误日志的行为说明、YAML配置文件管理、访问日志与v2.10.6错误日志格式（统一秒级耗时与业务错误码三元组）、自定义日志处理以及Server日志与glog业务日志的区别。"
keywords: ["GoFrame", "GoFrame框架", "ghttp", "Server日志管理", "access log", "error log", "LogPath", "LogLevel", "LogStdout", "ErrorStack", "ErrorLogPattern", "AccessLogPattern", "日志配置", "日志格式", "自定义日志处理", "glog"]
---

# 服务日志管理

`GoFrame` 框架提供了完善的 `Server` 日志管理功能，包括 `access log`（请求访问日志）以及 `error log`（服务错误日志），推荐使用配置文件的方式统一配置管理。

## 日志配置

### 配置对象

请查看 API 文档：

[https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig](https://pkg.go.dev/github.com/gogf/gf/v2/net/ghttp#ServerConfig)

### 配置属性

`ServerConfig` 中日志相关的全部配置属性如下：

```go
Logger           *glog.Logger `json:"logger"`           // Logger directly specifies the logger for server.
LogPath          string       `json:"logPath"`          // LogPath specifies the directory for storing logging files.
LogLevel         string       `json:"logLevel"`         // LogLevel specifies the logging level for logger.
LogStdout        bool         `json:"logStdout"`        // LogStdout specifies whether printing logging content to stdout.
ErrorStack       bool         `json:"errorStack"`       // ErrorStack specifies whether logging stack information when error.
ErrorLogEnabled  bool         `json:"errorLogEnabled"`  // ErrorLogEnabled enables error logging content to files.
ErrorLogPattern  string       `json:"errorLogPattern"`  // ErrorLogPattern specifies the error log file pattern like: error-{Ymd}.log
AccessLogEnabled bool         `json:"accessLogEnabled"` // AccessLogEnabled enables access logging content to files.
AccessLogPattern string       `json:"accessLogPattern"` // AccessLogPattern specifies the access log file pattern like: access-{Ymd}.log
```

各配置项默认值与对应方法对照如下：

| 配置属性 | 类型 | 默认值 | `Server` 读写方法 | 说明 |
| --- | --- | --- | --- | --- |
| `Logger` | `*glog.Logger` | `glog.New()` | `SetLogger` / `Logger` | 自定义服务日志对象 |
| `LogPath` | `string` | `""` | `SetLogPath` / `GetLogPath` | 日志文件存放目录，为空时不输出日志文件 |
| `LogLevel` | `string` | `"all"` | `SetLogLevel` | 服务日志过滤级别（如 `"all"`、`"dev"`、`"prod"`、`"error"` 等） |
| `LogStdout` | `bool` | `true` | `SetLogStdout` | 是否将服务日志同时输出到标准输出（终端） |
| `ErrorStack` | `bool` | `true` | `SetErrorStack` | 记录错误日志时是否附带错误堆栈信息 |
| `ErrorLogEnabled` | `bool` | `true` | `SetErrorLogEnabled` / `IsErrorLogEnabled` | 是否启用错误日志 |
| `ErrorLogPattern` | `string` | `"error-{Ymd}.log"` | 无单独 `Set*` 方法 | 错误日志文件名模板，需通过配置文件、`SetConfig` 或 `SetConfigWithMap` 设置 |
| `AccessLogEnabled` | `bool` | `false` | `SetAccessLogEnabled` / `IsAccessLogEnabled` | 是否启用请求访问日志 |
| `AccessLogPattern` | `string` | `"access-{Ymd}.log"` | 无单独 `Set*` 方法 | 访问日志文件名模板，需通过配置文件、`SetConfig` 或 `SetConfigWithMap` 设置 |

简要说明：

1. 默认情况下，`LogPath` 为空，日志不会写入文件而仅输出到终端；默认 `ErrorLogEnabled` 为 `true`（开启），`AccessLogEnabled` 为 `false`（关闭），`LogLevel` 为 `"all"`。
2. 大部分日志属性可通过 `Server.Set*` 方法设置，但 **`ErrorLogPattern` 和 `AccessLogPattern` 没有提供单独的 `Set*` 方法**，需通过配置文件、`s.SetConfig(...)` 或 `s.SetConfigWithMap(...)` 进行配置。
3. `Logger` 支持传入自定义的 `*glog.Logger` 对象，便于复用已有的日志 handler、格式化或切分策略。
4. `LogPath` 用于设置日志文件目录，只有在设置了日志目录后，`Server` 才会将日志写入到对应文件中。
5. `ErrorLogPattern` 与 `AccessLogPattern` 用于配置日志文件名称格式，默认为 `error-{Ymd}.log` 及 `access-{Ymd}.log`，例如：`error-20260420.log`、`access-20260420.log`。

:::warning
**注意 `s.SetLogPath(path)` 与配置文件的行为差异**：

在 Go 代码中调用 `s.SetLogPath(path)` 方法时，源码会**自动将 `ErrorLogEnabled` 与 `AccessLogEnabled` 同时置为 `true`**；而如果在 `config.yaml` 中仅配置 `logPath`（或通过 `SetConfig` / `SetConfigWithMap` 设置），则不会自动开启 `accessLogEnabled`（仍保持默认 `false`），需显式配置 `accessLogEnabled: true`。如果调用 `s.SetLogPath(path)` 后不希望输出访问日志，请在其后再显式调用 `s.SetAccessLogEnabled(false)`。
:::

### 配置文件

官方推荐使用配置文件的方式来统一管理服务配置与日志配置。以下是一个参考的 `yaml` 配置示例：

```yaml
server:
  logPath:          "/var/log/gf-demos/server"
  logLevel:         "all"
  logStdout:        false
  errorStack:       true
  errorLogEnabled:  true
  errorLogPattern:  "error.{Ymd}.log"
  accessLogEnabled: true
  accessLogPattern: "access.{Ymd}.log"
```

当 `Server` 启动时会自动读取默认配置文件 `config.yaml` 中的 `server`（或 `httpserver`）节点配置。

### 配置方法

日志配置也可以通过 `Server` 对象的 `Set*`、`SetConfig`、`SetConfigWithMap` 等方法设置，更多配置细节请参考 [服务配置](https://goframe.org/docs/web/server-config) 章节。

## 日志格式

### 请求日志（`Access Log`）

请求日志示例：

```text
2026-04-20 18:11:57.344 200 "GET http 127.0.0.1:8199 /log/access HTTP/1.1" 0.120, 127.0.0.1, "", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
```

日志格式说明：

```text
请求时间(精确到毫秒) HTTP状态码 "请求方式 请求协议前缀 Host 请求URI 请求协议版本" 执行时间(秒), 客户端IP, "来源URL", "UserAgent"
```

其中，`请求协议前缀` 为 `http` 或 `https`，`请求协议版本` 常见为 `HTTP/1.0`、`HTTP/1.1` 或 `HTTP/2.0`。

:::warning
日志中记录的 `执行时间` 单位为 **`秒`**（格式 `%.3f`，精确到毫秒）。绝大多数情况下看到的耗时都是 `0.xxx` 秒，表示实际执行时间不足 `1` 秒。
:::

### 错误日志（`Error Log`）

错误日志示例：

```text
2026-04-20 20:10:56.484 500 "GET http 127.0.0.1:8199 /log/error HTTP/1.1" 0.210, 127.0.0.1, "", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36", 68, "Internal Panic", ""
Stack:
1. exception recovered: OMG
   1).  main.main.func1
        /path/to/main.go:10
```

错误日志格式说明：

```text
请求时间(精确到毫秒) HTTP状态码 "请求方式 请求协议前缀 Host 请求URI 请求协议版本" 执行时间(秒), 客户端IP, "来源URL", "UserAgent", 业务错误码, "错误码消息", "错误码详情"
Stack:
<错误堆栈信息>
```

格式要点说明：

1. 错误日志内部关闭了日志级别前缀打印（无 `[ERRO]` 标识），且 `HTTP 状态码`（如 `500`）与请求信息之间以空格分隔（无逗号）。
2. 请求执行耗时与访问日志完全一致，统一以**秒**为单位格式化输出（`%.3f`）。
3. 末尾追加由 `gerror.Code(err)` 提取的业务错误码三元组：`code.Code()`、`"code.Message()"`、`"code.Detail()"`（当 `code.Detail()` 含换行符时会自动替换为空格）。
4. 当 `ErrorStack` 开启且错误携带堆栈信息时，会换行打印 `Stack:` 堆栈（堆栈中已自动过滤框架内部调用帧，便于快速定位业务代码）；当 `ErrorStack` 关闭或错误不含堆栈时，则在同行末尾追加 `, ` 与 `err.Error()` 文本。

:::tip
`Server` 在请求处理过程中产生的任何 `panic` 错误都会被自动捕获并记录到错误日志中（状态码 `500`，错误码默认对应 `gcode.CodeInternalPanic` 即 `68`）。在规范路由或业务代码中，推荐优先通过返回 `error` 交由框架与中间件统一处理。
:::

## 自定义日志处理

开发者可以通过以下方式自定义处理 `Server` 的请求日志与审计日志：

1. 通过 `Logger` 配置项或 `s.SetLogger(...)` 传入自定义的 `*glog.Logger` 对象（可结合自定义 `Handler` 将日志接入 JSON 结构化日志或外部采集系统）。
2. 通过路由中间件统一拦截并自定义记录请求上下文、入参、出参和耗时，参考 [中间件拦截器-基本介绍](https://goframe.org/docs/web/router-middleware-intro) 章节；如需将日志中间件及附属路由封装为跨项目复用的独立模块，可参考 [Server插件开发](https://goframe.org/docs/web/senior-plugin)。

## `Server` 日志与业务日志

这是一个常见 `FAQ`。

这里介绍的日志属于 `Server` 服务层日志，类似于 `Nginx`、`Apache`、`Tomcat` 等 `Web Server` 自身的访问日志与错误日志，由 `Server` 框架在请求生命周期中自动写入，格式固定，业务代码通常不会直接向其中写入业务内容。

`GoFrame` 框架另行提供了由 `glog` 组件实现的业务日志模块。开发者通过 `g.Log()` 打印的日志属于**业务日志**，由业务代码完全控制输出内容、级别、格式和目的地，并支持自动读取配置文件中的 `logger` 配置节点。具体请参考 [日志组件](https://goframe.org/docs/core/glog) 章节。
