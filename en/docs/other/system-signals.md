---
title: "Appendix: System Signals List"
url: "https://goframe.org/en/docs/other/system-signals"
markdown_url: "https://goframe.org/en/docs/other/system-signals.md"
locale: "en"
version: "2.10.x(Latest)"
section: "References"
category: "References"
published: "2024-11-24"
updated: "2026-12-18"
description: "Quick reference for common Linux and Windows system signals, numeric values, default actions, and meanings, plus details on GoFrame os/gproc and ghttp.Server default shutdown signal handling (SIGINT, SIGQUIT, SIGKILL, SIGTERM, SIGABRT) and Unix graceful reload via SIGUSR1 for reliable service lifecycle management."
keywords: ["GoFrame", "GoFrame Framework", "system signals", "Linux signals", "Windows signals", "signal handling", "gproc", "ghttp", "graceful shutdown", "SIGHUP", "SIGINT", "SIGQUIT", "SIGKILL", "SIGTERM", "SIGABRT", "SIGUSR1"]
---

# Appendix: System Signals List

## Linux

:::note Legend
- **Value column**: Where three numbers appear (e.g., `30,10,16`), they correspond to `Alpha/SPARC`, `x86/ARM/most architectures`, and `MIPS`, respectively; `-` indicates the signal is absent on that architecture.
- **Default Action column**: `Term` (terminate process), `Ign` (ignore signal), `Core` (terminate and dump core), `Stop` (stop/pause process), `Cont` (continue if stopped).
:::

| Signal | Value | Default Action | Meaning (Reason for Signal) |
| --- | --- | --- | --- |
| `SIGHUP` | 1 | Term | Hangup detected on controlling terminal or death of controlling process |
| `SIGINT` | 2 | Term | Interrupt signal from keyboard (`Ctrl+C`) |
| `SIGQUIT` | 3 | Core | Quit signal from keyboard (`Ctrl+\`) |
| `SIGILL` | 4 | Core | Illegal instruction |
| `SIGABRT` | 6 | Core | Abort signal from `abort(3)` |
| `SIGFPE` | 8 | Core | Floating-point arithmetic exception |
| `SIGKILL` | 9 | Term | Kill signal (cannot be caught, blocked, or ignored) |
| `SIGSEGV` | 11 | Core | Invalid memory reference (segmentation fault) |
| `SIGPIPE` | 13 | Term | Broken pipe: write to a pipe or socket with no readers |
| `SIGALRM` | 14 | Term | Timer signal from `alarm(2)` |
| `SIGTERM` | 15 | Term | Termination signal (default graceful exit signal sent by `kill` and container orchestrators) |
| `SIGUSR1` | 30,10,16 | Term | User-defined signal 1 |
| `SIGUSR2` | 31,12,17 | Term | User-defined signal 2 |
| `SIGCHLD` | 20,17,18 | Ign | Child process stopped or terminated |
| `SIGCONT` | 19,18,25 | Cont | Continue execution if stopped |
| `SIGSTOP` | 17,19,23 | Stop | Stop process (cannot be caught, blocked, or ignored) |
| `SIGTSTP` | 18,20,24 | Stop | Stop typed at terminal (`Ctrl+Z`) |
| `SIGTTIN` | 21,21,26 | Stop | Terminal input for background process |
| `SIGTTOU` | 22,22,27 | Stop | Terminal output for background process |
| `SIGBUS` | 10,7,10 | Core | Bus error (bad memory access) |
| `SIGPOLL` | Same as `SIGIO` | Term | Pollable event (System V), synonym for `SIGIO` |
| `SIGPROF` | 27,27,29 | Term | Profiling timer expired |
| `SIGSYS` | 12,-,12 | Core | Bad system call (SVr4) |
| `SIGTRAP` | 5 | Core | Trace/breakpoint trap |
| `SIGURG` | 16,23,21 | Ign | Urgent condition on socket (4.2BSD) |
| `SIGVTALRM` | 26,26,28 | Term | Virtual alarm clock expired (4.2BSD) |
| `SIGXCPU` | 24,24,30 | Core | CPU time limit exceeded (4.2BSD) |
| `SIGXFSZ` | 25,25,31 | Core | File size limit exceeded (4.2BSD) |
| `SIGIOT` | 6 | Core | IOT trap, synonym for `SIGABRT` |
| `SIGEMT` | 7,-,7 | Term | Emulator trap (architecture-dependent) |
| `SIGSTKFLT` | -,16,- | Term | Stack fault on coprocessor (unused on Linux) |
| `SIGIO` | 23,29,22 | Term | I/O now possible on descriptor |
| `SIGCLD` | -,-,18 | Ign | Synonym for `SIGCHLD` |
| `SIGPWR` | 29,30,19 | Term | Power failure/restart (System V) |
| `SIGINFO` | 29,-,- | Term | Synonym for `SIGPWR` on Linux (typically `Ign` with status info on BSD/macOS) |
| `SIGLOST` | -,-,- | Term | File lock lost (unused) |
| `SIGWINCH` | 28,28,20 | Ign | Window resize signal (4.3BSD, Sun) |
| `SIGUNUSED` | -,31,- | Term | Unused signal (synonym for `SIGSYS`) |

## Windows

| Signal | Description |
| --- | --- |
| **`SIGABRT`** | Abnormal termination |
| **`SIGFPE`** | Floating-point arithmetic error |
| **`SIGILL`** | Illegal instruction |
| **`SIGINT`** | `Ctrl+C` interrupt signal |
| **`SIGSEGV`** | Illegal storage access |
| **`SIGTERM`** | Termination request |

## Default Signal Handling in `GoFrame`

Process signal management in `GoFrame` is centralized in `os/gproc` (`os/gproc/gproc_signal.go`) and directly powers graceful shutdown and reload in `ghttp.Server`:

### 1. Default Shutdown Signals in `gproc`

`gproc.AddSigHandlerShutdown` registers graceful shutdown callbacks against the following `5` signals (defined in `shutdownSignalMap`):

- `syscall.SIGINT`
- `syscall.SIGQUIT`
- `syscall.SIGKILL` (note: at the OS kernel level `SIGKILL` cannot be caught or ignored by user-space processes; it is included here as part of the standard shutdown signal set)
- `syscall.SIGTERM`
- `syscall.SIGABRT`

Calling `gproc.Listen()` (or its facade alias `g.Listen()`) blocks to handle incoming signals. Upon receiving any shutdown signal above, `gproc` immediately restores default OS signal delivery via `signal.Stop` (so a second shutdown signal can still terminate the process if a shutdown handler hangs), executes all registered handlers, waits for them to finish, and exits the listener loop.

### 2. Default Signals Handled by `ghttp.Server`

- **All platforms (Linux / macOS / Windows)**: Registers `gproc.AddSigHandlerShutdown` to trigger graceful HTTP server shutdown (stopping new connections while draining in-flight requests).
- **Non-Windows (Unix / Linux / macOS)**: Additionally registers `syscall.SIGUSR1` via `gproc.AddSigHandler` to trigger graceful hot reload when enabled (logging a warning if graceful reload is disabled).

See also: [Process - Signal Listening](https://goframe.org/en/docs/components/os-gproc-signal) and [Object Management-g](https://goframe.org/en/docs/components/frame-g).
