---
title: "Cron Job"
url: "https://goframe.org/en/docs/components/os-gcron"
markdown_url: "https://goframe.org/en/docs/components/os-gcron.md"
locale: "en"
version: "2.10.x(Latest)"
section: "Components"
category: "Components / OS & System / 定时任务-gcron"
published: "2024-11-24"
updated: "2026-12-18"
description: "Overview and core API reference for the gcron cron job module in the GoFrame framework, supporting Linux crontab-style 6-field and 5-field expressions with second-level scheduling. Covers creation, singleton, one-time, limited-times, and delayed registration, task inspection and control, logging, blocking and non-blocking graceful shutdown, and timezone considerations."
keywords: ["GoFrame", "GoFrame Framework", "gcron", "Scheduled Task", "crontab", "CRON Syntax", "Task Management", "Delayed Task", "Singleton Task", "Graceful Stop", "StopGracefully", "StopGracefullyNonBlocking", "DelayAdd", "Entry", "Logging", "Go Language"]
---

# Cron Job

## Introduction

The `gcron` module implements scheduled cron jobs with a configuration style similar to `crontab`, supporting scheduling down to `second`-level granularity.

**Usage**:

```go
import "github.com/gogf/gf/v2/os/gcron"
```

**API Documentation**:

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcron](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcron)

## Method Overview

`gcron` provides both out-of-the-box package-level functions (operating on a global default `*Cron` instance) and custom `*Cron` instances created via `gcron.New()`.

### Creation and Registration

1. `New() *Cron`: Creates a custom cron job manager instance (running by default).
2. `Add(ctx, pattern, job, name...) (*Entry, error)`: Adds a scheduled task, where:
   - `pattern` uses `CRON` syntax (see [Cron Job - Expressions](https://goframe.org/en/docs/components/os-gcron-pattern) for details).
   - `job` is the callback function to execute (type `JobFunc`, i.e., `func(ctx context.Context)`).
   - `name` is an optional parameter assigning a **unique** name to the task. If omitted, a unique name such as `cron-1` is generated automatically. Adding a task with an already existing name returns an error.
3. `AddSingleton(ctx, pattern, job, name...) (*Entry, error)`: Adds a singleton cron job, ensuring only one instance of the job runs at any given time (deduplicated in memory).
4. `AddOnce(ctx, pattern, job, name...) (*Entry, error)`: Adds a one-time cron job that automatically destroys itself after running once.
5. `AddTimes(ctx, pattern, times, job, name...) (*Entry, error)`: Adds a cron job that runs a specified number of times and automatically destroys itself after running `times` times.
6. `(*Cron).AddEntry(ctx, pattern, job, times, isSingleton, name...) (*Entry, error)`: The low-level general registration method on `*Cron`, allowing explicit control over both the execution limit `times` (`<= 0` means unlimited) and singleton mode `isSingleton`.

### Delayed Registration

The delayed registration methods wait for the specified `delay` duration before registering the cron job (implemented asynchronously via `gtimer.AddOnce`; if registration fails due to an invalid pattern or duplicate name, it panics inside the delayed callback):

1. `DelayAdd(ctx, delay, pattern, job, name...)`: Adds a cron job after `delay`.
2. `DelayAddSingleton(ctx, delay, pattern, job, name...)`: Adds a singleton cron job after `delay`.
3. `DelayAddOnce(ctx, delay, pattern, job, name...)`: Adds a one-time cron job after `delay`.
4. `DelayAddTimes(ctx, delay, pattern, times, job, name...)`: Adds a limited-times cron job after `delay`.
5. `(*Cron).DelayAddEntry(ctx, delay, pattern, job, times, isSingleton, name...)`: The low-level general delayed registration method on `*Cron`, allowing explicit specification of `times` and `isSingleton`.

### Inspection, Lifecycle, and Graceful Shutdown

1. `Entries() []*Entry`: Returns a slice of all currently registered cron jobs (sorted by registration time in ascending order).
2. `Size() int`: Returns the number of currently registered cron jobs.
3. `Search(name string) *Entry`: Searches for a cron job by name and returns its `*Entry` pointer, or `nil` if not found.
4. `Start(name ...string)`: Starts cron job execution (`Add*` starts jobs automatically). If `name` is provided, only the specified jobs are started; otherwise, the entire cron manager is started.
5. `Stop(name ...string)`: Pauses cron job execution (stops without deleting). If `name` is provided, only the specified jobs are stopped; otherwise, the entire cron manager is stopped. It returns immediately without waiting for currently executing jobs to finish.
6. `StopGracefully()`: Gracefully stops the entire cron manager so no new triggers run, and **blocks until** all currently executing jobs have completed.
7. `StopGracefullyNonBlocking() context.Context`: Gracefully stops the entire cron manager without blocking, immediately returning a `context.Context` whose `Done()` channel closes once all in-flight jobs finish, allowing callers to combine completion waiting with timeouts or other shutdown logic.
8. `Remove(name string)`: Stops and deletes the cron job with the specified name.
9. `(*Cron).Close()`: Stops and closes a custom `*Cron` manager instance.

### Logging

1. `SetLogger(logger glog.ILogger)` / `(*Cron).SetLogger(logger glog.ILogger)`: Sets the logger used for cron runtime and error logs (the default logger is `nil`; see [Cron Job - Logging](https://goframe.org/en/docs/components/os-gcron-logging)).
2. `GetLogger() glog.ILogger` / `(*Cron).GetLogger() glog.ILogger`: Returns the currently configured logger, or `nil` if unset.

### `*Entry` Task Object and Status Constants

`gcron` exports the following job/scheduler status constants (aliased from `gtimer`):

| Status Constant | Value | Description |
| --- | --- | --- |
| `StatusReady` | `0` | Ready state, waiting for the next trigger |
| `StatusRunning` | `1` | Currently running |
| `StatusStopped` | `2` | Paused / stopped |
| `StatusClosed` | `-1` | Closed |

The `*Entry` struct returned by registration methods or `Search` exposes exported fields `Name` (task name), `RegisterTime` (registration timestamp of type `time.Time`), and `Job` (callback function), along with per-entry control methods: `IsSingleton()`, `SetSingleton(enabled)`, `SetTimes(times)`, `Status()`, `SetStatus(status)`, `Start()`, `Stop()`, and `Close()`.

## Notes

- Influence of Global Timezone: Scheduled tasks strictly depend on time calculations, so the process-wide global timezone strongly affects execution timing. When adding cron jobs, pay attention to the current process's global timezone setting; if unset, the system timezone is used by default. For more details on timezone configuration, refer to: [Time - Time Zone](https://goframe.org/en/docs/components/os-gtime-timezone)

## Documentation

## Directory Index

- [Cron Job - Expressions](https://goframe.org/en/docs/components/os-gcron-pattern.md): Detailed guide to cron expression syntax and best practices in the GoFrame gcron module, covering 6-field second-level…
- [Cron Job - Usage](https://goframe.org/en/docs/components/os-gcron-example.md): Comprehensive usage examples for the GoFrame gcron cron job component, covering job registration, singleton, one-time,…
- [Cron Job - Logging](https://goframe.org/en/docs/components/os-gcron-logging.md): Detailed guide to logging management in the GoFrame gcron component, explaining the default nil logger behavior,…
- [Cron Job](https://goframe.org/en/docs/components/os-gcron-differ-with-gtimer.md): The difference between the scheduled task module gcron and the timer module gtimer in the GoFrame framework. gtimer is…
