---
title: "调试模式"
url: "https://goframe.org/docs/core/debugging"
markdown_url: "https://goframe.org/docs/core/debugging.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "核心组件"
category: "核心组件"
published: "2024-10-21"
updated: "2026-12-18"
description: "全面详细介绍 GoFrame 框架内部调试模式的工作机制与开启配置方法，说明如何通过命令行启动参数、系统环境变量或在程序启动初始化阶段调用代码开关函数将组件内部诊断日志输出到终端标准输出，深入解析新版调试日志自动关联分布式链路追踪标识与自动输出错误调用堆栈的排错增强能力，同时以表格清晰区分框架内部调试日志开关与应用运行环境模式之间的职责边界，避免开发中发生概念混淆。"
keywords: ["GoFrame", "GoFrame框架", "调试模式", "intlog", "INTE日志", "GF_DEBUG", "gf.debug", "g.SetDebug", "TraceID", "Caller Stack", "OpenTelemetry", "环境变量", "命令行参数", "终端标准输出", "gmode", "运行模式"]
---

# 调试模式

## 基本介绍

`GoFrame` 框架的各个组件在关键运行节点（例如数据库连接初始化、配置文件加载与监听、进程信号捕获、缓存或内部异常兜底等）会通过内部日志包 `internal/intlog` 记录诊断信息。默认情况下调试模式处于关闭状态，不会对生产性能产生影响；在排查框架底层行为或排错时，开发者可按需开启调试模式。

开启后，框架内部诊断日志会以 `[INTE]` 前缀直接输出到**终端标准输出（`stdout`）**，包含毫秒级时间戳、触发日志的源码文件名与行号；在 `GoFrame v2` 中还支持以下增强输出能力（源码位于 `internal/intlog/intlog.go`）：

1. **自动关联链路 ID（`{traceID}`）**：当传入的 `ctx` 包含有效的 `OpenTelemetry` `SpanContext`（`spanCtx.TraceID().IsValid()`）时，日志会自动在 `文件名:行号` 之后输出 `{traceID}`，便于将框架内部事件与分布式链路日志对齐。
2. **内部错误自动输出调用栈（`Caller Stack:`）**：当框架内部通过 `intlog.Error` / `intlog.Errorf` / `intlog.ErrorFunc` 记录异常时，日志正文下方会自动追加完整的 `Caller Stack:` 过滤后调用栈，快速定位问题来源。

### 输出示例

普通内部诊断日志与带 `OpenTelemetry` 链路 ID 的 `[INTE]` 日志输出示例如下：

```text
2026-03-10 15:24:52.954 [INTE] gdb_driver_wrapper_db.go:34 open new connection:{"host":"127.0.0.1","port":"3306","user":"root","pass":"12345678","name":"test","type":"mysql","link":"","role":"master","debug":false,"charset":"utf8mb4","protocol":"tcp"}
2026-03-10 15:24:53.012 [INTE] gdb_driver_wrapper_db.go:34 {4bf92f3577b34da6a3ce929d0e0e4736} open new connection:{"host":"127.0.0.1","port":"3306","user":"root","pass":"12345678","name":"test","type":"mysql","link":"","role":"master","debug":false,"charset":"utf8mb4","protocol":"tcp"}
```

当框架内部通过 `intlog.Error*` 记录内部异常时，会自动附带调用堆栈：

```text
2026-03-10 15:25:10.421 [INTE] gcfg_adapter_file.go:180 failed listen config file event[/app/manifest/config/config.yaml]: no such file or directory
Caller Stack:
1. github.com/gogf/gf/v2/os/gcfg.(*AdapterFile).addMonitor
    .../os/gcfg/gcfg_adapter_file.go:180
...
```

## 特性开启

框架内部调试开关由 `internal/utils/utils_debug.go` 在包初始化时通过 `command.GetOptWithEnv("gf.debug")` 自动读取（命令行参数优先级高于环境变量；除空字符串 `""`、`"0"`、`"false"` 外的任意非空值均视为开启），支持以下三种控制方式：

1. **命令行启动参数**：`--gf.debug=true`（或 `--gf.debug=1`）。
2. **系统环境变量**：`GF_DEBUG=true`（或 `GF_DEBUG=1`）。
3. **代码手动控制**：在程序启动初始化阶段（例如 `main.go` 或 `internal/cmd` 启动入口，并发协程启动之前）调用 `g.SetDebug(true)` 手动打开或关闭（详见 [对象管理-g](https://goframe.org/docs/components/frame-g)）。

:::warning 并发安全提示
`g.SetDebug(enabled bool)` **非并发安全**，内部直接修改包级布尔标志位而无锁保护。请仅在程序启动初始化阶段调用，切勿在运行时多协程环境下动态切换，否则会引发 `DATA RACE`。
:::

:::tip
`GoFrame` 框架的许多核心特性开关均遵循统一的 **命令行参数 + 环境变量** 约定（例如 `gf.gcfg.file` / `GF_GCFG_FILE`、`gf.gmode` / `GF_GMODE` 等），命令行参数始终优先于同名环境变量。
:::

:::info
框架调试模式产生的 `[INTE]` 诊断信息仅输出到**终端标准输出（`stdout`）**，不支持写入 `glog` 日志文件。
:::

## 与运行模式（`util/gmode`）的区别

:::important 请勿混淆 `gf.debug` 与 `gf.gmode`
开发者经常将**框架调试模式**（`--gf.debug` / `GF_DEBUG` / `g.SetDebug`）与**应用运行模式**（`--gf.gmode` / `GF_GMODE` / `gmode.IsDevelop()`）混淆，二者职责完全不同且**互不联动**：

| 对比维度 | 框架调试模式（`g.SetDebug`） | 应用运行模式（`util/gmode`） |
| --- | --- | --- |
| **定位与用途** | 控制框架内部组件是否向终端标准输出打印 `[INTE]` 诊断日志 | 标识业务应用的部署环境阶段（`develop` / `testing` / `staging` / `product`） |
| **命令行参数** | `--gf.debug=true` | `--gf.gmode=develop` |
| **环境变量** | `GF_DEBUG=true` | `GF_GMODE=develop` |
| **代码 API** | `g.SetDebug(enabled bool)` | `gmode.Set*` / `gmode.Mode()` / `gmode.IsDevelop()` 等 |
| **默认行为** | 默认关闭（`false`） | 未配置时按源码文件是否存在自动推断（本地有源码为 `develop`，编译产物部署为 `product`） |
| **是否联动** | 相互独立：`gmode.IsDevelop()` 为 `true` **不会**自动开启 `gf.debug` | 相互独立：可在任意运行模式下按需开关 `gf.debug` |

关于应用运行模式的完整用法与自动推断规则，请参考：[运行模式-gmode](https://goframe.org/docs/components/util-gmode)。
:::

## 使用示例

### 通过环境变量启用调试模式

以 `GoLand IDE` 为例，在运行配置模板中添加 `GF_DEBUG=true` 环境变量即可（在 `Docker` / `Kubernetes` 容器中也同样可通过环境变量开启排查）：

![](https://goframe.org/markdown/ea1f4c4aa8ca8da50174f8240c34912a.png)

![](https://goframe.org/markdown/a4c6819caeacadf867d8ca621372cb8f.png)

### 通过命令行参数启用调试模式

启动程序时传入 `--gf.debug=true` 或 `--gf.debug=1` 即可，例如：

```bash
$ ./app --gf.debug=true
```

```bash
$ ./app --gf.debug true
```

或者：

```bash
$ ./app --gf.debug=1
```

```bash
$ ./app --gf.debug 1
```

![](https://goframe.org/markdown/38ed97756a955abfab1df56acaea5b07.png)

### 通过代码在启动阶段启用调试模式

```go
package main

import (
	"github.com/gogf/gf/v2/frame/g"
	"github.com/gogf/gf/v2/os/gctx"
)

func main() {
	// 仅在程序启动初始化阶段设置，切勿在并发运行时动态修改
	g.SetDebug(true)

	ctx := gctx.New()
	g.Log().Info(ctx, "application started with framework debug enabled")
}
```
