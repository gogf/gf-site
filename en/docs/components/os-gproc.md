---
title: "Process"
url: "https://goframe.org/en/docs/components/os-gproc"
markdown_url: "https://goframe.org/en/docs/components/os-gproc.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 进程管理-gproc"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview of the os/gproc process management component in GoFrame. Covers the Manager multi-process controller, Process wrapper and constructors NewProcess/NewProcessCmd, Shell/ShellRun/ShellExec and their Must* variants, process introspection utilities (Pid, PPid, PPidOS, IsChild, SetPPid, StartTime, Uptime), binary lookup helpers (SearchBinary, SearchBinaryPath), as well as IPC, signal handling, and cross-process tracing."
keywords: ["GoFrame", "GoFrame Framework", "Process Management", "gproc", "Inter-process Communication", "Signal Handling", "Shell Execution", "MustShell", "MustShellRun", "MustShellExec", "NewProcess", "NewProcessCmd", "Manager", "Process", "SearchBinary", "SearchBinaryPath", "IsChild", "Uptime"]
---

# Process

## Introduction

Process management, command execution, unified signal handling, and inter-process communication are implemented by the `gproc` module. Its inter-process communication uses a local `TCP Socket` mechanism, and subprocess creation supports automatic cross-process `OpenTelemetry` trace context propagation.

**Usage**:

```go
import "github.com/gogf/gf/v2/os/gproc"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gproc](https://pkg.go.dev/github.com/gogf/gf/v2/os/gproc)

## Core Objects and Capabilities

1. **`Manager` Process Manager**: Created via `NewManager()`, manages multiple child or external processes concurrently (providing `NewProcess`, `GetProcess`, `AddProcess`, `RemoveProcess`, `Processes`, `Pids`, `WaitAll`, `KillAll`, `SignalAll`, `Send`, `SendTo`, `Clear`, `Size`).
2. **`Process` Single Process Object**: Embeds the standard `exec.Cmd` struct and represents an individual process resource. Created via `NewProcess`, `NewProcessCmd`, or `manager.NewProcess`, offering `Start`, `Run`, `Pid`, `Send`, `Release`, `Kill`, and `Signal`, while automatically injecting `GPROC_PPID` and tracing context environment variables on start.
3. **`Shell` Command Execution**: Provides `Shell`, `ShellRun`, `ShellExec`, and their panic-on-error `Must*` variants. Uses `cmd.exe /c` on `Windows` and automatically locates `/bin/bash`, `/bin/sh`, or `bash`/`sh` in `PATH` with `-c` on Unix-like systems. Combine with a `goroutine` (e.g., `go gproc.ShellRun(...)`) for asynchronous execution.
4. **Process Introspection and Binary Lookup**: Provides helpers to query current `PID`, custom or OS parent `PPID`, child status, start time, uptime, and cross-platform executable lookup.
5. **IPC and Signal Handling**: Offers experimental local-TCP inter-process messaging (`Send`, `Receive`) and unified graceful-shutdown signal handling (`AddSigHandler`, `AddSigHandlerShutdown`, `Listen`).

## Common Package-Level Functions

### Process Creation and Management

| Signature | Description |
| --- | --- |
| `NewManager() *Manager` | Creates a concurrency-safe process manager capable of managing multiple processes. |
| `NewProcess(path string, args []string, environment ...[]string) *Process` | Creates a new `*Process` inheriting the current process environment and optionally appending custom `environment` entries (`KEY=VALUE`). |
| `NewProcessCmd(cmd string, environment ...[]string) *Process` | Wraps a shell command string using the OS default shell (`cmd.exe /c` or `bash`/`sh -c`) and returns a `*Process`. |

### `Shell` Command Execution

| Signature | Description |
| --- | --- |
| `Shell(ctx context.Context, cmd string, out io.Writer, in io.Reader) error` | Executes a shell command synchronously with custom output writer `out` and input reader `in`. |
| `ShellRun(ctx context.Context, cmd string) error` | Executes a shell command synchronously and streams output directly to standard output. |
| `ShellExec(ctx context.Context, cmd string, environment ...[]string) (result string, err error)` | Executes a shell command synchronously, capturing combined stdout and stderr as a string, with optional additional environment variables. |
| `MustShell(ctx context.Context, cmd string, out io.Writer, in io.Reader)` | Same as `Shell`, but panics if an error occurs. |
| `MustShellRun(ctx context.Context, cmd string)` | Same as `ShellRun`, but panics if an error occurs. |
| `MustShellExec(ctx context.Context, cmd string, environment ...[]string) string` | Same as `ShellExec`, returning the output string and panicking if an error occurs. |

### Process Info and Binary Lookup

| Signature | Description |
| --- | --- |
| `Pid() int` | Returns the `PID` of the current process. |
| `PPid() int` | Returns `Pid()` if the current process is not a `gproc` child process; otherwise returns the custom parent `PID` from `GPROC_PPID` if set and non-zero, falling back to `PPidOS()`. |
| `PPidOS() int` | Returns the operating system parent `PID` (calls `os.Getppid()`). |
| `IsChild() bool` | Reports whether the current process is a child process launched by `gproc` (checks whether `GPROC_PPID` is non-empty and not `"0"`). |
| `SetPPid(ppid int) error` | Sets the custom parent `PID` in `GPROC_PPID` when `ppid > 0`, or unsets it when `ppid <= 0`. |
| `StartTime() time.Time` | Returns the start time of the current process (captured at package initialization). |
| `Uptime() time.Duration` | Returns the elapsed duration since the current process started (`time.Since(StartTime())`). |
| `SearchBinary(file string) string` | Checks whether `file` exists as an absolute path or in the current working directory first; if not, searches `PATH` via `SearchBinaryPath`. |
| `SearchBinaryPath(file string) string` | Searches the `PATH` environment variable (also checking `Path` and automatically appending `.exe` when missing on `Windows`) and returns the full file path or `""` if not found. |

### IPC and Signal Handling

- **Inter-process Communication**: `Send(pid int, data []byte, group ...string) error`, `Receive(group ...string) *MsgRequest` — see [Process - Communication](https://goframe.org/en/docs/components/os-gproc-communication-between-processes).
- **Signal Listening**: `AddSigHandler(handler SigHandler, signals ...os.Signal)`, `AddSigHandlerShutdown(handler ...SigHandler)`, `Listen()` — see [Process - Signal](https://goframe.org/en/docs/components/os-gproc-signal).

## Documentation

## Directory Index

- [Process - Usage](https://goframe.org/en/docs/components/os-gproc-example.md): Process management under the GoFrame framework, including how to execute Shell commands, determine the relationship…
- [Process - Communication](https://goframe.org/en/docs/components/os-gproc-communication-between-processes.md): Detailed guide to the inter-process communication (IPC) mechanism in GoFrame's os/gproc component. Compares pipes,…
- [Process - Signal](https://goframe.org/en/docs/components/os-gproc-signal.md): Guide to unified process signal listening and graceful shutdown callback handling using GoFrame's os/gproc component.…
- [Process - Tracing](https://goframe.org/en/docs/components/os-gproc-tracing.md): Methods for process management and tracinging using the GoFrame framework. By utilizing the OpenTelemetry specification…
