---
title: "定时器-gtimer"
url: "https://goframe.org/docs/components/os-gtimer"
markdown_url: "https://goframe.org/docs/components/os-gtimer.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 定时器-gtimer"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍GoFrame框架中并发安全的高性能定时器gtimer组件，基于优先级队列实现，适用于大批量定时任务、延迟任务、超时与频率控制场景。全面涵盖TimerOptions与DefaultOptions配置、任务与延迟任务注册、SetTimeout/SetInterval、Exit退出机制、状态常量以及*Entry任务对象控制方法。"
keywords: ["定时器", "并发安全", "高性能", "GoFrame", "GoFrame框架", "gtimer", "任务调度", "延迟任务", "超时控制", "频率控制", "任务管理", "单例模式", "SetTimeout", "SetInterval", "TimerOptions", "PriorityQueue", "Entry"]
---

# 定时器-gtimer

## 基本介绍

`gtimer` 是一个并发安全的高性能定时器，类似于 `Java` 的 `Timer`。`gtimer` 底层采用了 **优先级队列**（`PriorityQueue`）实现。

**使用场景**：

任何定时任务场景，大批量定时任务/延迟任务的场景，超时控制/频率控制的业务场景，对于定时时间准确度要求不高的业务场景。

**使用方式：**

```go
import "github.com/gogf/gf/v2/os/gtimer"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gtimer](https://pkg.go.dev/github.com/gogf/gf/v2/os/gtimer)

## 方法概览

`gtimer` 既提供了包级方法（操作全局默认定时器），也支持通过 `gtimer.New(...)` 创建独立的自定义 `*Timer` 对象。与 `gcron` 不同，`gtimer` 中的定时任务没有名称属性，每个注册方法都会直接返回 `*Entry` 任务对象指针用于单独控制。

### 创建与配置

1. `New(options ...TimerOptions) *Timer`：创建自定义的任务定时器对象（创建时会自动启动后台调度循环），可选传入 `TimerOptions` 参数：
   - `Interval time.Duration`：指定定时器的最小 `tick` 时间间隔；未设置或为 `0` 时使用默认间隔（默认 `100ms`）。
   - `Quick bool`：是否启用快速模式（默认为 `false`）。启用后，新添加的任务无需等待首个 `interval` 周期，会在下一个 `tick` 立即执行一次。
2. `DefaultOptions() TimerOptions`：返回默认的 `TimerOptions` 配置对象（其中 `Interval` 为当前默认检测间隔）。

### 任务注册与快捷方法

以下注册方法均同时提供包级函数（作用于默认定时器）和 `*Timer` 实例方法，其中任务回调函数类型为 `JobFunc`（即 `func(ctx context.Context)`）：

1. `Add(ctx, interval, job) *Entry`：添加按固定 `interval` 间隔无限重复执行的定时任务。
2. `AddEntry(ctx, interval, job, isSingleton, times, status) *Entry`：底层通用注册方法，支持完整指定是否单例（`isSingleton`）、最大执行次数（`times`，`<= 0` 表示不限制次数）以及任务初始状态（`status`）。
3. `AddSingleton(ctx, interval, job) *Entry`：添加 **单例** 定时任务，即 **同时只能有一个该任务实例正在运行**。
4. `AddOnce(ctx, interval, job) *Entry`：添加只运行一次的定时任务，运行一次后自动关闭并销毁。
5. `AddTimes(ctx, interval, times, job) *Entry`：添加运行指定次数的定时任务，当运行 `times` 次后自动关闭并销毁。

此外，`gtimer` 还提供了仿 `JavaScript` 风格的包级快捷函数（无返回值）：

6. `SetTimeout(ctx, delay, job)`：在 `delay` 时长后执行一次任务（等价于 `AddOnce`）。
7. `SetInterval(ctx, interval, job)`：每隔 `interval` 时长重复执行任务（等价于 `Add`）。

### 延迟注册

延迟注册系列方法（同时提供包级函数和 `*Timer` 实例方法）会在等待 `delay` 时长后再将定时任务注册到定时器中：

1. `DelayAdd(ctx, delay, interval, job)`：延迟 `delay` 后添加定时任务。
2. `DelayAddEntry(ctx, delay, interval, job, isSingleton, times, status)`：延迟 `delay` 后添加带详细参数的定时任务。
3. `DelayAddSingleton(ctx, delay, interval, job)`：延迟 `delay` 后添加单例定时任务。
4. `DelayAddOnce(ctx, delay, interval, job)`：延迟 `delay` 后添加只运行一次的定时任务。
5. `DelayAddTimes(ctx, delay, interval, times, job)`：延迟 `delay` 后添加运行指定次数的定时任务。

### 定时器控制与任务退出

1. `(*Timer).Start()`：启动或恢复自定义定时器（通过 `New` 创建定时器时默认已启动）。
2. `(*Timer).Stop()`：暂停自定义定时器（不再推进任务调度，但保留队列中的任务）。
3. `(*Timer).Close()`：关闭自定义定时器并退出其后台调度协程。
4. `Exit()`：包级函数，用于在定时任务回调函数内部主动退出并关闭当前任务（任务后续会从定时器队列中移除）。底层通过 `panic`-`recover` 机制实现。

### 状态常量

`gtimer` 定义了以下定时器/任务状态常量：

| 状态常量 | 值 | 说明 |
| --- | --- | --- |
| `StatusReady` | `0` | 就绪状态，等待下一次触发运行 |
| `StatusRunning` | `1` | 运行中状态 |
| `StatusStopped` | `2` | 已暂停状态 |
| `StatusClosed` | `-1` | 已关闭状态，等待从队列移除 |

### 任务对象 `*Entry` 方法

调用 `Add*` 方法返回的 `*Entry` 对象提供了完整的单任务控制能力：

| 方法 | 说明 |
| --- | --- |
| `Run()` | 异步立即触发执行一次任务（受 `times` 次数限制） |
| `Start()` | 启动任务（将任务状态设为 `StatusReady`） |
| `Stop()` | 暂停任务（将任务状态设为 `StatusStopped`） |
| `Close()` | 关闭任务（将任务状态设为 `StatusClosed`，后续从队列移除） |
| `Reset()` | 重置任务下一次执行的 `ticks` 计时 |
| `Status() int` | 获取任务当前状态 |
| `SetStatus(status int) int` | 自定义设置任务状态，并返回设置前的旧状态 |
| `IsSingleton() bool` | 查询当前任务是否处于单例模式 |
| `SetSingleton(enabled bool)` | 动态开启或关闭任务的单例模式 |
| `SetTimes(times int)` | 动态设置任务的最大可执行次数 |
| `Job() JobFunc` | 获取任务回调函数 |
| `Ctx() context.Context` | 获取任务初始化时传入的上下文对象 |

## 默认定时器

大部分的场景下使用默认的定时器即可。使用 `gtimer` 的默认定时器时，默认的定时检测间隔时间为 `100ms`，因此理论的时间间隔误差范围为 `0~100ms`。可以使用以下两种方式修改默认的定时器参数：

1. 使用启动参数
   - `gf.gtimer.interval=50`：修改默认的时间刻度为 `50毫秒`
2. 使用环境变量
   - `GF_GTIMER_INTERVAL=50`

:::warning
需要注意，定时器默认检测间隔时间越短，对 `CPU` 的使用量会越大。
:::

## 注意事项🔥

1. 由于现代的计算机都是使用软件实现的定时器，**任何的定时器都是存在误差的**，不会完全精准，可能延迟，也甚至会提前，但是不会不执行。并且在定时间隔比较大，或者并发量大、负载较高的系统中尤其明显。参考链接：[https://github.com/golang/go/issues/14410](https://github.com/golang/go/issues/14410)
2. 由于误差是不可避免的，任何定时器的实现（不仅是框架的定时器，标准库的定时器亦是如此）**都不会使用系统时间**，而是使用一种固定的 `tick` 间隔。不要在定时器任务逻辑中使用系统时间来判断间隔做逻辑运算，这个时间的判断没有任何意义。
3. 在不考虑误差的前提下，定时间隔不会考虑任务的执行时间。例如，如果一项工作需要 `3` 分钟才能执行完成，并且计划每隔 `5` 分钟运行一次，那么每次任务之间只有 `2` 分钟的空闲时间。
4. 需要注意的是 **单例模式** 运行的定时任务，任务的执行时间会影响该任务下一次执行的 **开始时间**。例如：一个每间隔 `1` 秒执行的任务，运行耗时为 `1` 秒，那么在 **第1秒** 开始运行后，下一次任务将会在 **第3秒** 开始执行。因为中间有一次运行检查时发现当前任务仍在运行，因此跳过并等待下一次执行检查。

## 定时器与 `gcron` 区别

具体请查看章节 [定时任务-gcron与gtimer](https://goframe.org/docs/components/os-gcron-differ-with-gtimer)

## 相关文档

## 目录导航

- [定时器-基本使用](https://goframe.org/docs/components/os-gtimer-example.md)：详细介绍在GoFrame框架中使用gtimer定时器组件的各类实战示例，包括基础限次任务、单例任务、DelayAdd延迟任务、SetTimeout与SetInterval、Exit内部退出、使用TimerOptions与Quick模式创建…
- [定时器-性能测试](https://goframe.org/docs/components/os-gtimer-benchmark.md)：使用GoFrame框架在Linux环境下进行定时器性能测试的详细信息。通过对Benchmark_Add和Benchmark_StartStop的对比，能够更清晰地了解到定时器在不同操作下的效率和资源分配情况。测试结果显示出Go语言在执行定…
