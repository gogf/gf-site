---
title: "进程管理-gproc"
url: "https://goframe.org/docs/components/os-gproc"
markdown_url: "https://goframe.org/docs/components/os-gproc.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 进程管理-gproc"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架os/gproc进程管理组件概览文档，全面介绍多进程管理对象Manager、单进程对象Process及构造函数NewProcess与NewProcessCmd、Shell命令执行方法Shell/ShellRun/ShellExec及其Must变体、进程状态查询（Pid、PPid、PPidOS、IsChild、SetPPid、StartTime、Uptime）、可执行文件查找（SearchBinary、SearchBinaryPath），以及进程通信、信号监听与跨进程链路跟踪能力。"
keywords: ["GoFrame", "GoFrame框架", "进程管理", "gproc", "进程间通信", "信号监听", "Shell执行", "MustShell", "MustShellRun", "MustShellExec", "NewProcess", "NewProcessCmd", "Manager", "Process", "SearchBinary", "SearchBinaryPath", "IsChild", "Uptime"]
---

# 进程管理-gproc

## 基本介绍

进程管理、命令执行、信号监听以及进程间通信是通过 `gproc` 模块实现的，其中进程间通信采用的是本地 `TCP Socket` 通信机制，并且支持跨进程的 `OpenTelemetry` 链路跟踪上下文传递。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gproc"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gproc](https://pkg.go.dev/github.com/gogf/gf/v2/os/gproc)

## 核心对象与能力概览

1. **`Manager` 进程管理器**：通过 `NewManager()` 创建，可同时创建、添加、查询并批量控制多个子进程或外部进程（提供 `NewProcess`、`GetProcess`、`AddProcess`、`RemoveProcess`、`Processes`、`Pids`、`WaitAll`、`KillAll`、`SignalAll`、`Send`、`SendTo`、`Clear`、`Size` 等方法）。
2. **`Process` 单进程对象**：内嵌标准库 `exec.Cmd`，表示特定执行或获取的单个进程资源，可通过 `NewProcess`、`NewProcessCmd` 或 `manager.NewProcess` 创建，提供 `Start`、`Run`、`Pid`、`Send`、`Release`、`Kill`、`Signal` 等方法，并在启动时自动注入 `GPROC_PPID` 与链路跟踪环境变量。
3. **`Shell` 指令执行**：提供 `Shell`、`ShellRun`、`ShellExec` 及其出错即 `panic` 的 `Must*` 变体，在 `Windows` 下自动调用 `cmd.exe /c`，在 `Unix` 类系统下自动查找 `/bin/bash`、`/bin/sh` 或 `PATH` 中的 `bash`/`sh` 并通过 `-c` 执行；结合 `goroutine` 即可实现异步执行（如 `go gproc.ShellRun(...)`）。
4. **进程信息与二进制查找**：提供当前进程 `PID`、父进程 `PPID`、子进程判定、启动时间与运行时长以及跨平台可执行文件查找工具函数。
5. **进程通信与信号监听**：提供基于本地 `TCP` 的实验性进程间消息传递（`Send`、`Receive`）与统一的平滑退出信号监听机制（`AddSigHandler`、`AddSigHandlerShutdown`、`Listen`）。

## 包级常用方法

### 进程创建与管理

| 方法签名 | 说明 |
| --- | --- |
| `NewManager() *Manager` | 创建一个并发安全的进程管理器对象，可同时维护多个进程。 |
| `NewProcess(path string, args []string, environment ...[]string) *Process` | 创建一个新的 `*Process` 进程对象，继承当前进程环境变量并可追加自定义 `environment`（格式 `KEY=VALUE`）。 |
| `NewProcessCmd(cmd string, environment ...[]string) *Process` | 使用当前系统默认 `Shell`（`cmd.exe /c` 或 `bash`/`sh -c`）封装指定命令字符串并返回 `*Process` 对象。 |

### `Shell` 指令执行

| 方法签名 | 说明 |
| --- | --- |
| `Shell(ctx context.Context, cmd string, out io.Writer, in io.Reader) error` | 同步执行 `Shell` 指令，支持自定义标准输出 `out` 与标准输入 `in`。 |
| `ShellRun(ctx context.Context, cmd string) error` | 同步执行 `Shell` 指令，直接将命令输出打印到当前进程标准输出。 |
| `ShellExec(ctx context.Context, cmd string, environment ...[]string) (result string, err error)` | 同步执行 `Shell` 指令并捕获合并后的标准输出与标准错误内容作为字符串返回，支持追加自定义环境变量。 |
| `MustShell(ctx context.Context, cmd string, out io.Writer, in io.Reader)` | 同 `Shell`，发生错误时直接 `panic`。 |
| `MustShellRun(ctx context.Context, cmd string)` | 同 `ShellRun`，发生错误时直接 `panic`。 |
| `MustShellExec(ctx context.Context, cmd string, environment ...[]string) string` | 同 `ShellExec`，发生错误时直接 `panic`，否则返回输出字符串。 |

### 进程信息与二进制查找

| 方法签名 | 说明 |
| --- | --- |
| `Pid() int` | 返回当前进程的 `PID`。 |
| `PPid() int` | 若当前进程不是由 `gproc` 启动的子进程，返回当前进程 `Pid()`；若是子进程且设置了自定义父进程环境变量 `GPROC_PPID`，返回自定义父进程 `PID`，否则回退返回系统父进程 `PPidOS()`。 |
| `PPidOS() int` | 返回操作系统层面的父进程 `PID`（直接调用 `os.Getppid()`）。 |
| `IsChild() bool` | 判断当前进程是否为由 `gproc` 启动的子进程（检查环境变量 `GPROC_PPID` 是否非空且不为 `"0"`）。 |
| `SetPPid(ppid int) error` | 为当前进程设置自定义父进程 `PID`（写入环境变量 `GPROC_PPID`）；当 `ppid <= 0` 时移除该环境变量。 |
| `StartTime() time.Time` | 返回当前进程的启动时间（包初始化时记录的 `time.Now()`）。 |
| `Uptime() time.Duration` | 返回当前进程自启动以来已运行的时长（`time.Since(StartTime())`）。 |
| `SearchBinary(file string) string` | 优先检查 `file` 是否在当前工作目录或作为绝对路径存在，若不存在则继续调用 `SearchBinaryPath` 在 `PATH` 环境变量中查找。 |
| `SearchBinaryPath(file string) string` | 在环境变量 `PATH`（`Windows` 下兼容 `Path`，且若无 `.exe` 后缀会自动补齐）中查找可执行文件路径，未找到返回空字符串 `""`。 |

### 进程通信与信号监听

- **进程通信**：`Send(pid int, data []byte, group ...string) error`、`Receive(group ...string) *MsgRequest`，详见 [进程管理-进程通信](https://goframe.org/docs/components/os-gproc-communication-between-processes)。
- **信号监听**：`AddSigHandler(handler SigHandler, signals ...os.Signal)`、`AddSigHandlerShutdown(handler ...SigHandler)`、`Listen()`，详见 [进程管理-信号监听](https://goframe.org/docs/components/os-gproc-signal)。

## 相关文档

## 目录导航

- [进程管理-基本使用](https://goframe.org/docs/components/os-gproc-example.md)：在GoFrame框架下进行进程管理，包括如何执行Shell命令、判断主进程与子进程的关系，以及多进程管理的基本用法。通过示例代码演示了gproc包的使用，如创建子进程、管理现有进程，并在Linux环境中实现对特定进程的监控和控制。
- [进程管理-进程通信](https://goframe.org/docs/components/os-gproc-communication-between-processes.md)：详细介绍GoFrame框架os/gproc组件的进程间通信（IPC）机制与使用方法，对比管道、信号、共享内存与本地Socket通信的优缺点，重点讲解基于本地TCP监听实现的Send与Receive完整函数签名、可选消息分组参数group、…
- [进程管理-信号监听](https://goframe.org/docs/components/os-gproc-signal.md)：详细介绍如何使用GoFrame框架os/gproc组件实现统一的进程信号监听与优雅退出回调处理，解决多组件异步监听信号导致的冗余逻辑与无法平滑析构问题。文档涵盖SigHandler、AddSigHandler、AddSigHandlerS…
- [进程管理-链路跟踪](https://goframe.org/docs/components/os-gproc-tracing.md)：使用GoFrame框架进行进程管理和链路跟踪的方法。通过使用OpenTelemetry规范，支持跨进程的链路跟踪特性，非常适用于临时运行的进程。示例代码展示了如何在主进程中启动子进程并进行链路信息传递，展示了GoFrame框架在进程管理中…
