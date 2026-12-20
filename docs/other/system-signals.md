---
title: "附录：系统信号列表"
url: "https://goframe.org/docs/other/system-signals"
markdown_url: "https://goframe.org/docs/other/system-signals.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "其他资料"
category: "其他资料"
published: "2024-10-21"
updated: "2026-12-18"
description: "完整汇总 Linux 与 Windows 操作系统中常见进程信号的跨架构数值编号、系统默认处理动作及触发原因速查参考表，同时详细解析 GoFrame 框架进程管理组件 os/gproc 与内置网络服务默认监听并处理的标准退出关闭信号集合，以及类 Unix 平台上用于触发服务无缝热重启的用户自定义信号机制，帮助开发者深入理解信号语义并可靠实现应用进程的优雅关闭与热更新管理。"
keywords: ["GoFrame", "GoFrame框架", "系统信号", "Linux信号", "Windows信号", "信号处理", "gproc", "ghttp", "优雅关闭", "SIGHUP", "SIGINT", "SIGQUIT", "SIGKILL", "SIGTERM", "SIGABRT", "SIGUSR1"]
---

# 附录：系统信号列表

## Linux

:::note 表中缩写说明
- **取值列**：当列出三个数字（如 `30,10,16`）时，依次对应 `Alpha/SPARC`、`x86/ARM/主流架构`、`MIPS` 平台上的信号编号；`-` 表示该架构未定义此信号。
- **默认动作列**：`Term`（终止进程）、`Ign`（忽略信号）、`Core`（终止进程并生成核心转储）、`Stop`（暂停进程）、`Cont`（恢复已暂停进程）。
:::

| 信号 | 取值 | 默认动作 | 含义（发出信号的原因） |
| --- | --- | --- | --- |
| `SIGHUP` | 1 | Term | 终端的挂断或控制进程死亡 |
| `SIGINT` | 2 | Term | 来自键盘的中断信号（`Ctrl+C`） |
| `SIGQUIT` | 3 | Core | 来自键盘的退出信号（`Ctrl+\`） |
| `SIGILL` | 4 | Core | 非法指令 |
| `SIGABRT` | 6 | Core | 来自 `abort` 的异常中止信号 |
| `SIGFPE` | 8 | Core | 浮点算术异常 |
| `SIGKILL` | 9 | Term | 强制杀死进程（不可被捕获、阻塞或忽略） |
| `SIGSEGV` | 11 | Core | 段非法错误（无效内存引用） |
| `SIGPIPE` | 13 | Term | 管道损坏：向一个没有读端的管道或套接字写数据 |
| `SIGALRM` | 14 | Term | 来自 `alarm` 的计时器到时信号 |
| `SIGTERM` | 15 | Term | 终止信号（`kill` 命令与容器编排默认发送的优雅退出信号） |
| `SIGUSR1` | 30,10,16 | Term | 用户自定义信号 1 |
| `SIGUSR2` | 31,12,17 | Term | 用户自定义信号 2 |
| `SIGCHLD` | 20,17,18 | Ign | 子进程停止或终止 |
| `SIGCONT` | 19,18,25 | Cont | 如果进程已停止，则继续执行 |
| `SIGSTOP` | 17,19,23 | Stop | 非来自终端的停止信号（不可被捕获、阻塞或忽略） |
| `SIGTSTP` | 18,20,24 | Stop | 来自终端的停止信号（`Ctrl+Z`） |
| `SIGTTIN` | 21,21,26 | Stop | 后台进程尝试读终端 |
| `SIGTTOU` | 22,22,27 | Stop | 后台进程尝试写终端 |
| `SIGBUS` | 10,7,10 | Core | 总线错误（内存访问错误） |
| `SIGPOLL` | 同 `SIGIO` | Term | Pollable 事件发生（System V），与 `SIGIO` 同义 |
| `SIGPROF` | 27,27,29 | Term | 性能分析计时器到时 |
| `SIGSYS` | 12,-,12 | Core | 非法系统调用（SVr4） |
| `SIGTRAP` | 5 | Core | 跟踪 / 断点自陷 |
| `SIGURG` | 16,23,21 | Ign | Socket 紧急数据信号（4.2BSD） |
| `SIGVTALRM` | 26,26,28 | Term | 虚拟计时器到时（4.2BSD） |
| `SIGXCPU` | 24,24,30 | Core | 超过 CPU 时间限制（4.2BSD） |
| `SIGXFSZ` | 25,25,31 | Core | 超过文件长度限制（4.2BSD） |
| `SIGIOT` | 6 | Core | IOT 自陷，与 `SIGABRT` 同义 |
| `SIGEMT` | 7,-,7 | Term | 仿真器陷阱（Emulator trap，部分架构） |
| `SIGSTKFLT` | -,16,- | Term | 协处理器堆栈错误（Linux 未使用） |
| `SIGIO` | 23,29,22 | Term | 文件描述符上可以进行 I/O 操作 |
| `SIGCLD` | -,-,18 | Ign | 与 `SIGCHLD` 同义 |
| `SIGPWR` | 29,30,19 | Term | 电力故障 / 重启（System V） |
| `SIGINFO` | 29,-,- | Term | 在 Linux 中与 `SIGPWR` 同义（在 BSD/macOS 上通常为 `Ign` 并输出状态信息） |
| `SIGLOST` | -,-,- | Term | 文件锁丢失（未使用） |
| `SIGWINCH` | 28,28,20 | Ign | 终端窗口大小改变（4.3BSD, Sun） |
| `SIGUNUSED` | -,31,- | Term | 未使用信号（与 `SIGSYS` 同义） |

## Windows

| 信号 | 说明 |
| --- | --- |
| **`SIGABRT`** | 异常终止 |
| **`SIGFPE`** | 浮点算术错误 |
| **`SIGILL`** | 非法指令 |
| **`SIGINT`** | `Ctrl+C` 中断信号 |
| **`SIGSEGV`** | 非法存储区访问 |
| **`SIGTERM`** | 终止请求 |

## `GoFrame` 默认信号处理说明

在 `GoFrame` 框架中，进程信号管理由 `os/gproc`（源码：`os/gproc/gproc_signal.go`）统一封装，并被 `ghttp.Server` 直接用于服务的优雅关闭与平滑重启：

### 1. `gproc` 默认关闭信号集合

`gproc.AddSigHandlerShutdown` 会将用户注册的优雅退出回调函数统一绑定到以下 `5` 个关闭信号（定义在 `shutdownSignalMap` 中）：

- `syscall.SIGINT`
- `syscall.SIGQUIT`
- `syscall.SIGKILL`（注：在操作系统内核层面 `SIGKILL` 无法被用户态进程捕获或忽略，此处作为标准退出信号集合成员统一登记）
- `syscall.SIGTERM`
- `syscall.SIGABRT`

调用 `gproc.Listen()`（或其门面别名 `g.Listen()`）后会阻塞监听已注册信号；一旦收到上述任一关闭信号，`gproc` 会先调用 `signal.Stop` 恢复系统默认信号行为（确保优雅关闭钩子阻塞时，再次发送信号仍可正常终止进程），然后并发执行所有已注册的关闭回调并等待其全部完成后退出监听循环。

### 2. `ghttp.Server` 默认监听的信号

- **全平台（Linux / macOS / Windows）**：通过 `gproc.AddSigHandlerShutdown` 监听上述关闭信号，在收到退出信号时自动触发 HTTP 服务优雅关闭（停止接收新连接并等待存量请求处理完成）。
- **非 Windows（Unix / Linux / macOS）**：额外通过 `gproc.AddSigHandler` 监听 `syscall.SIGUSR1`；当开启平滑重启特性时触发热重启，未开启时打印警告日志。

相关文档请参考：[进程管理-信号监听](https://goframe.org/docs/components/os-gproc-signal) 与 [对象管理-g](https://goframe.org/docs/components/frame-g)。
