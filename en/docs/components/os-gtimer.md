---
title: "Timer"
url: "https://goframe.org/en/docs/components/os-gtimer"
markdown_url: "https://goframe.org/en/docs/components/os-gtimer.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 定时器-gtimer"
published: "2024-11-24"
updated: "2026-12-18"
description: "Comprehensive overview of gtimer, the concurrency-safe high-performance timer in the GoFrame framework backed by a priority queue. Covers TimerOptions and DefaultOptions, standard and delayed job registration, SetTimeout and SetInterval, in-job Exit, status constants, and *Entry control methods for large-scale scheduling, timeouts, and rate control."
keywords: ["Timer", "Concurrent Safe", "High Performance", "GoFrame", "GoFrame Framework", "gtimer", "Task Scheduling", "Delayed Tasks", "Timeout Control", "Frequency Control", "Task Management", "Singleton Mode", "SetTimeout", "SetInterval", "TimerOptions", "PriorityQueue", "Entry"]
---

# Timer

## Introduction

`gtimer` is a concurrency-safe, high-performance timer similar to `Java`'s `Timer`. Under the hood, `gtimer` is implemented using a **Priority Queue** (`PriorityQueue`).

**Use Cases**:

Any scheduled task scenario, large-scale periodic or delayed tasks, business scenarios requiring timeout control or frequency control, and scenarios where strict wall-clock timing precision is not critical.

**Usage:**

```go
import "github.com/gogf/gf/v2/os/gtimer"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gtimer](https://pkg.go.dev/github.com/gogf/gf/v2/os/gtimer)

## Method Overview

`gtimer` provides both package-level functions (operating on a global default timer) and isolated custom `*Timer` instances created via `gtimer.New(...)`. Unlike `gcron`, jobs in `gtimer` do not have names; each registration method returns an `*Entry` pointer directly for per-job control.

### Creation and Options

1. `New(options ...TimerOptions) *Timer`: Creates a custom timer instance (automatically started upon creation), optionally accepting `TimerOptions`:
   - `Interval time.Duration`: The underlying minimum `tick` interval of the timer. If omitted or `0`, the default interval (`100ms` by default) is used.
   - `Quick bool`: Enables quick mode (defaults to `false`). When `true`, newly added jobs run on the next tick without waiting for the first `interval` to elapse.
2. `DefaultOptions() TimerOptions`: Returns the default `TimerOptions` struct (with `Interval` set to the current default tick interval).

### Job Registration and Shorthand Helpers

The following registration methods are available both as package-level functions (targeting the default timer) and as `*Timer` methods. The callback signature is `JobFunc` (`func(ctx context.Context)`):

1. `Add(ctx, interval, job) *Entry`: Adds an unlimited repeating job running every `interval`.
2. `AddEntry(ctx, interval, job, isSingleton, times, status) *Entry`: Low-level registration method offering full control over singleton mode (`isSingleton`), execution count limit (`times`, where `<= 0` means unlimited), and initial job `status`.
3. `AddSingleton(ctx, interval, job) *Entry`: Adds a **singleton** job so that **at most one instance of the job runs at any time**.
4. `AddOnce(ctx, interval, job) *Entry`: Adds a one-time job that automatically closes and destroys itself after running once.
5. `AddTimes(ctx, interval, times, job) *Entry`: Adds a job limited to `times` executions that automatically closes and destroys itself afterward.

`gtimer` also provides `JavaScript`-style package-level shorthand helpers (with no return value):

6. `SetTimeout(ctx, delay, job)`: Runs the job once after `delay` (equivalent to `AddOnce`).
7. `SetInterval(ctx, interval, job)`: Runs the job repeatedly every `interval` (equivalent to `Add`).

### Delayed Registration

The delayed registration methods (available both at the package level and on `*Timer`) wait for `delay` before registering the job into the timer:

1. `DelayAdd(ctx, delay, interval, job)`: Registers a repeating job after `delay`.
2. `DelayAddEntry(ctx, delay, interval, job, isSingleton, times, status)`: Registers a job with full parameters after `delay`.
3. `DelayAddSingleton(ctx, delay, interval, job)`: Registers a singleton job after `delay`.
4. `DelayAddOnce(ctx, delay, interval, job)`: Registers a one-time job after `delay`.
5. `DelayAddTimes(ctx, delay, interval, times, job)`: Registers a limited-times job after `delay`.

### Timer Lifecycle Control and Job Exit

1. `(*Timer).Start()`: Starts or resumes a custom timer (timers created by `New` start automatically).
2. `(*Timer).Stop()`: Pauses a custom timer (halts tick processing while retaining queued jobs).
3. `(*Timer).Close()`: Closes a custom timer and exits its background loop goroutine.
4. `Exit()`: Package-level helper called inside a job callback to immediately terminate and close the current job (removing it from the timer queue). Implemented internally via `panic`-`recover`.

### Status Constants

`gtimer` defines the following timer/job status constants:

| Status Constant | Value | Description |
| --- | --- | --- |
| `StatusReady` | `0` | Ready state, waiting for the next trigger |
| `StatusRunning` | `1` | Currently running |
| `StatusStopped` | `2` | Paused / stopped |
| `StatusClosed` | `-1` | Closed, pending removal from the queue |

### `*Entry` Job Control Methods

The `*Entry` pointer returned by `Add*` methods provides full per-job control:

| Method | Description |
| --- | --- |
| `Run()` | Runs the job asynchronously immediately (respecting `times` limits) |
| `Start()` | Starts the job (sets status to `StatusReady`) |
| `Stop()` | Pauses the job (sets status to `StatusStopped`) |
| `Close()` | Closes the job (sets status to `StatusClosed` for queue removal) |
| `Reset()` | Resets the job's tick countdown for its next scheduled run |
| `Status() int` | Returns the current status of the job |
| `SetStatus(status int) int` | Sets a custom status and returns the previous status |
| `IsSingleton() bool` | Reports whether the job is in singleton mode |
| `SetSingleton(enabled bool)` | Dynamically enables or disables singleton mode |
| `SetTimes(times int)` | Dynamically sets the maximum execution count |
| `Job() JobFunc` | Returns the job callback function |
| `Ctx() context.Context` | Returns the context passed when the job was registered |

## Default Timer

In most scenarios, the default timer can be used directly. Its default tick detection interval is `100ms`, giving a theoretical interval tolerance of `0~100ms`. You can customize the default timer tick interval in either of two ways:

1. Command-line startup parameter
   - `gf.gtimer.interval=50`: Changes the default tick interval to `50ms`
2. Environment variable
   - `GF_GTIMER_INTERVAL=50`

:::warning
Keep in mind that a shorter default tick detection interval results in higher CPU usage.
:::

## Notes 🔥

1. Because modern computers implement timers in software, **all timers have inherent inaccuracy**. They are not completely exact and may trigger slightly late or even slightly early, though they will not be skipped. This is especially noticeable with large intervals or under high concurrency and heavy system load. Reference: [https://github.com/golang/go/issues/14410](https://github.com/golang/go/issues/14410)
2. Because inaccuracy is unavoidable, timer implementations (both in GoFrame and in the Go standard library) **do not rely on wall-clock system time**, instead advancing on a fixed `tick` interval. Do not measure intervals using wall-clock system time inside timer callbacks for business logic comparisons.
3. Ignoring timer jitter, the scheduled interval does not include the job's execution time. For example, if a job takes `3` minutes to finish and is scheduled every `5` minutes, there will only be `2` minutes of idle time between runs.
4. For **singleton mode** jobs, execution duration affects the **start time** of the next execution. For example, if a job runs every `1` second and takes `1` second to complete, starting at **second 1** causes the next run to begin at **second 3**, because the check at second 2 sees the previous run still active and skips until the following check.

## Difference Between Timer and `gcron`

Please refer to the section [Cron Job and Timer Comparison](https://goframe.org/en/docs/components/os-gcron-differ-with-gtimer)

## Documentation

## Directory Index

- [Timer - Usage](https://goframe.org/en/docs/components/os-gtimer-example.md): Practical usage examples for the GoFrame gtimer component, covering limited-times jobs, singleton tasks, DelayAdd…
- [Timer - Performance](https://goframe.org/en/docs/components/os-gtimer-benchmark.md): Detailed information on timer performance testing using the GoFrame framework in a Linux environment. By comparing…
