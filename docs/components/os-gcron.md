---
title: "定时任务-gcron"
url: "https://goframe.org/docs/components/os-gcron"
markdown_url: "https://goframe.org/docs/components/os-gcron.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 定时任务-gcron"
published: "2024-10-21"
updated: "2026-12-18"
description: "GoFrame框架中gcron定时任务模块概览与核心API说明，支持类Linux crontab的6段与5段cron表达式及秒级调度。全面涵盖定时任务的创建、单例/单次/限次/延迟注册、任务查询与控制、日志配置、优雅停止与非阻塞优雅停止以及全局时区注意事项。"
keywords: ["GoFrame", "GoFrame框架", "gcron", "定时任务", "crontab", "CRON语法", "任务管理", "延迟任务", "单例任务", "优雅停止", "StopGracefully", "StopGracefullyNonBlocking", "DelayAdd", "Entry", "日志管理", "Go语言"]
---

# 定时任务-gcron

## 基本介绍

`gcron` 模块提供了对定时任务的实现，支持类似 `crontab` 的配置管理方式，并支持最小粒度到 `秒` 的定时任务管理。

**使用方式**：

```go
import "github.com/gogf/gf/v2/os/gcron"
```

**接口文档**：

[https://pkg.go.dev/github.com/gogf/gf/v2/os/gcron](https://pkg.go.dev/github.com/gogf/gf/v2/os/gcron)

## 方法概览

`gcron` 既提供了开箱即用的包级方法（内部操作全局默认 `*Cron` 对象），也支持通过 `gcron.New()` 创建独立的自定义 `*Cron` 对象进行管理。

### 创建与注册

1. `New() *Cron`：创建自定义的定时任务管理对象（默认已处于运行状态）。
2. `Add(ctx, pattern, job, name...) (*Entry, error)`：添加定时任务，其中：
   - `pattern` 参数使用 `CRON` 语法格式（具体说明见 [定时任务-表达式](https://goframe.org/docs/components/os-gcron-pattern)）。
   - `job` 参数为需要执行的任务回调函数（类型为 `JobFunc`，即 `func(ctx context.Context)`）。
   - `name` 为可选参数，用于给定时任务指定一个 **唯一的** 名称；如果不指定，系统会自动生成如 `cron-1` 的唯一名称；如果已存在相同名称的任务，添加将会返回错误。
3. `AddSingleton(ctx, pattern, job, name...) (*Entry, error)`：添加单例定时任务，即同时只能有一个该任务实例正在运行（在内存中进行去重判断）。
4. `AddOnce(ctx, pattern, job, name...) (*Entry, error)`：添加只运行一次的定时任务，当运行一次后该定时任务自动销毁。
5. `AddTimes(ctx, pattern, times, job, name...) (*Entry, error)`：添加运行指定次数的定时任务，当运行 `times` 次后该定时任务自动销毁。
6. `(*Cron).AddEntry(ctx, pattern, job, times, isSingleton, name...) (*Entry, error)`：`*Cron` 实例的底层通用注册方法，支持同时指定运行次数上限 `times`（`<= 0` 表示不限制次数）以及是否启用单例模式 `isSingleton`。

### 延迟注册

延迟注册系列方法会在等待 `delay` 时长后再向定时任务管理器注册任务（底层通过 `gtimer.AddOnce` 异步执行，若注册时出现表达式错误或任务名冲突会触发 `panic`）：

1. `DelayAdd(ctx, delay, pattern, job, name...)`：延迟 `delay` 时长后添加定时任务。
2. `DelayAddSingleton(ctx, delay, pattern, job, name...)`：延迟 `delay` 时长后添加单例定时任务。
3. `DelayAddOnce(ctx, delay, pattern, job, name...)`：延迟 `delay` 时长后添加只运行一次的定时任务。
4. `DelayAddTimes(ctx, delay, pattern, times, job, name...)`：延迟 `delay` 时长后添加运行指定次数的定时任务。
5. `(*Cron).DelayAddEntry(ctx, delay, pattern, job, times, isSingleton, name...)`：`*Cron` 实例的底层通用延迟注册方法，支持指定 `times` 与 `isSingleton`。

### 查询、启停与优雅停止

1. `Entries() []*Entry`：获取当前所有已注册的定时任务切片（按注册时间升序排列）。
2. `Size() int`：获取当前已注册的定时任务数量。
3. `Search(name string) *Entry`：根据任务名称搜索定时任务，找到则返回对应的 `*Entry` 指针，未找到返回 `nil`。
4. `Start(name ...string)`：启动定时任务（`Add*` 添加后默认自动启动）。传入 `name` 时启动指定的任务，不传 `name` 时启动整个定时任务管理对象。
5. `Stop(name ...string)`：暂停定时任务（仅暂停不会删除）。传入 `name` 时暂停指定的任务，不传 `name` 时暂停整个定时任务管理对象。该方法会立即返回，不等待正在执行中的任务完成。
6. `StopGracefully()`：优雅停止整个定时任务管理对象，不再触发新任务，并**阻塞等待**当前所有正在执行中的定时任务完成后再返回。
7. `StopGracefullyNonBlocking() context.Context`：非阻塞方式优雅停止整个定时任务管理对象，立即返回一个 `context.Context`；当所有正在执行中的定时任务都完成后，该上下文的 `Done()` 通道将被关闭，便于调用方结合超时控制或其他退出逻辑进行等待。
8. `Remove(name string)`：根据名称停止并删除指定的定时任务。
9. `(*Cron).Close()`：停止并关闭自定义的 `*Cron` 定时任务管理对象。

### 日志管理

1. `SetLogger(logger glog.ILogger)` / `(*Cron).SetLogger(logger glog.ILogger)`：设置定时任务运行与异常日志输出所使用的日志对象（默认日志对象为 `nil`，详见 [定时任务-日志管理](https://goframe.org/docs/components/os-gcron-logging)）。
2. `GetLogger() glog.ILogger` / `(*Cron).GetLogger() glog.ILogger`：获取当前设置的日志对象，未设置时返回 `nil`。

### 任务对象 `*Entry` 与状态常量

`gcron` 定义了以下任务/调度器状态常量（复用自 `gtimer`）：

| 状态常量 | 值 | 说明 |
| --- | --- | --- |
| `StatusReady` | `0` | 就绪状态，等待调度触发 |
| `StatusRunning` | `1` | 运行中状态 |
| `StatusStopped` | `2` | 已暂停状态 |
| `StatusClosed` | `-1` | 已关闭状态 |

注册方法或 `Search` 返回的 `*Entry` 结构体包含导出字段 `Name`（任务名称）、`RegisterTime`（注册时间，类型为 `time.Time`）和 `Job`（回调函数），并提供了针对单个任务的控制方法：`IsSingleton()`、`SetSingleton(enabled)`、`SetTimes(times)`、`Status()`、`SetStatus(status)`、`Start()`、`Stop()` 和 `Close()`。

## 注意事项

- 进程全局时区的影响：由于定时任务严格依赖时间计算，因此进程的全局时区对定时任务执行影响比较大。在添加定时任务时，请注意当前进程的全局时区设置，在没有设置全局时区时，默认使用的是系统时区。关于时区设置更多信息请参考：[时间管理-时区设置](https://goframe.org/docs/components/os-gtime-timezone)

## 相关文档

## 目录导航

- [定时任务-表达式](https://goframe.org/docs/components/os-gcron-pattern.md)：详细介绍GoFrame框架gcron模块中cron表达式的语法规则与使用技巧，涵盖6段秒级格式、忽略秒符号#转换为5段crontab格式、各字段允许值与月份星期英文缩写及全称、特殊字符与步长校验规则、预定义表达式以及基于gtime.Par…
- [定时任务-基本使用](https://goframe.org/docs/components/os-gcron-example.md)：详细演示GoFrame框架中gcron定时任务组件的基本使用与进阶控制，包括任务添加、单例任务、单次与限次任务、DelayAdd延迟注册、Entries列表遍历与RegisterTime字段、任务搜索、启停与删除、StopGraceful…
- [定时任务-日志管理](https://goframe.org/docs/components/os-gcron-logging.md)：详细介绍GoFrame框架中gcron组件的日志管理机制，说明默认Cron.logger为nil时的行为、未设置日志对象时仅在任务panic回退使用glog.DefaultLogger输出错误日志的机制，以及如何通过包级与*Cron实例的…
- [定时任务-gcron与gtimer](https://goframe.org/docs/components/os-gcron-differ-with-gtimer.md)：GoFrame框架中定时任务模块gcron与定时器模块gtimer的区别。gtimer是高性能模块，适用于各种定时任务场景，包括TCP通信和游戏开发。gcron支持crontab语法，基于gtimer实现，为用户提供了便捷的定时任务管理方…
