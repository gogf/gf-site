---
title: "定时器-基本使用"
url: "https://goframe.org/docs/components/os-gtimer-example"
markdown_url: "https://goframe.org/docs/components/os-gtimer-example.md"
locale: "zh-Hans"
version: "2.10.x(Latest)"
section: "组件列表"
category: "组件列表 / 系统相关 / 定时器-gtimer"
published: "2024-10-21"
updated: "2026-12-18"
description: "详细介绍在GoFrame框架中使用gtimer定时器组件的各类实战示例，包括基础限次任务、单例任务、DelayAdd延迟任务、SetTimeout与SetInterval、Exit内部退出、使用TimerOptions与Quick模式创建自定义定时器，以及通过*Entry控制单个任务启停、重置与限次。"
keywords: ["定时器", "基本使用", "单例任务", "延迟任务", "SetTimeout", "SetInterval", "任务退出", "Exit", "自定义定时器", "TimerOptions", "Quick模式", "Entry控制", "Reset", "SetTimes", "GoFrame", "GoFrame框架", "gtimer"]
---

# 定时器-基本使用

## 基本示例

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx = gctx.New()
		now = time.Now()
	)
	gtimer.AddTimes(ctx, time.Second, 10, func(ctx context.Context) {
		fmt.Println(gtime.Now(), time.Since(now))
		now = time.Now()
	})

	select {}
}
```

执行后，输出结果为：

```text
2026-12-18 15:28:19 1.004516s
2026-12-18 15:28:20 997.262ms
2026-12-18 15:28:21 999.972ms
2026-12-18 15:28:22 1.00112s
2026-12-18 15:28:23 998.773ms
2026-12-18 15:28:24 999.957ms
2026-12-18 15:28:25 1.002468s
2026-12-18 15:28:26 997.468ms
2026-12-18 15:28:27 999.981ms
2026-12-18 15:28:28 1.002504s
```

## 单例任务

```go
package main

import (
	"context"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/glog"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx      = gctx.New()
		interval = time.Second
	)

	gtimer.AddSingleton(ctx, interval, func(ctx context.Context) {
		glog.Print(ctx, "doing")
		time.Sleep(5 * time.Second)
	})

	select {}
}
```

执行后，输出结果为：

```text
2026-12-18 15:50:42.192 {189cwi9mo40cfp73guzhugo100tnuedg} doing
2026-12-18 15:50:48.190 {189cwi9mo40cfp73guzhugo100tnuedg} doing
2026-12-18 15:50:54.192 {189cwi9mo40cfp73guzhugo100tnuedg} doing
2026-12-18 15:51:00.189 {189cwi9mo40cfp73guzhugo100tnuedg} doing
...
```

## 延迟任务

延迟任务是指在指定时间后生效的定时任务。我们可以通过 `DelayAdd*` 相关方法实现延迟任务的创建。

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx      = gctx.New()
		delay    = time.Second
		interval = time.Second
	)
	fmt.Println("Start:", gtime.Now())
	gtimer.DelayAdd(
		ctx,
		delay,
		interval,
		func(ctx context.Context) {
			fmt.Println("Running:", gtime.Now())
		},
	)
	select {}
}
```

执行后，终端输出：

```text
Start: 2026-12-18 15:26:02
Running: 2026-12-18 15:26:04
Running: 2026-12-18 15:26:05
Running: 2026-12-18 15:26:06
Running: 2026-12-18 15:26:07
Running: 2026-12-18 15:26:08
...
```

## `SetTimeout` 与 `SetInterval`

这两个方法来源于 `JavaScript` 常用定时方法。其中 `SetTimeout` 用于创建只执行一次的定时任务，不过可以通过递归调用 `SetTimeout` 来实现无限间隔执行；`SetInterval` 用于创建间隔执行不退出的定时任务。

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx      = gctx.New()
		timeout  = time.Second
		interval = time.Second
	)
	gtimer.SetTimeout(ctx, timeout, func(ctx context.Context) {
		fmt.Println("SetTimeout:", gtime.Now())
	})
	gtimer.SetInterval(ctx, interval, func(ctx context.Context) {
		fmt.Println("SetInterval:", gtime.Now())
	})
	select {}
}
```

执行后，终端输出：

```text
SetInterval: 2026-12-18 15:20:50
SetTimeout: 2026-12-18 15:20:50
SetInterval: 2026-12-18 15:20:51
SetInterval: 2026-12-18 15:20:52
SetInterval: 2026-12-18 15:20:53
...
```

## `Exit` 退出

我们可以在定时任务中通过 `Exit` 方法强制退出定时任务的继续执行，该定时任务将会被从定时器中移除。

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtime"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx = gctx.New()
	)
	gtimer.SetInterval(ctx, time.Second, func(ctx context.Context) {
		fmt.Println("exit:", gtime.Now())
		gtimer.Exit()
	})
	select {}
}
```

执行后，终端输出：

```text
exit: 2026-12-18 15:31:24
```

## 自定义定时器（`TimerOptions` 与 `Quick` 模式）

当需要自定义定时器刻度精度、使用独立生命周期，或希望任务添加后立即在下一个 `tick` 执行而不等待首个周期时，可以通过 `gtimer.New(gtimer.TimerOptions{...})` 创建自定义定时器：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx   = gctx.New()
		start = time.Now()
		timer = gtimer.New(gtimer.TimerOptions{
			Interval: 100 * time.Millisecond,
			Quick:    true, // 任务添加后不等待首个 interval，在下一个 tick 立即执行
		})
	)
	defer timer.Close()

	timer.Add(ctx, time.Second, func(ctx context.Context) {
		fmt.Printf("quick job triggered after %dms\n", time.Since(start).Milliseconds())
	})

	time.Sleep(1500 * time.Millisecond)

	// 暂停整个自定义定时器
	timer.Stop()
	fmt.Println("timer stopped")
	time.Sleep(1500 * time.Millisecond)

	// 恢复自定义定时器
	timer.Start()
	fmt.Println("timer restarted")
	time.Sleep(1200 * time.Millisecond)
}
```

执行后，终端输出类似如下结果（首次触发无需等待 `1s`）：

```text
quick job triggered after 100ms
quick job triggered after 1100ms
timer stopped
timer restarted
quick job triggered after 3600ms
```

## `*Entry` 控制单个任务

`Add`、`AddSingleton`、`AddOnce`、`AddTimes`、`AddEntry` 都会返回对应的 `*gtimer.Entry` 对象。我们可以通过 `*Entry` 对单个任务进行暂停（`Stop`）、恢复（`Start`）、重置下次执行计时（`Reset`）、动态限次（`SetTimes`）、切换单例模式（`SetSingleton`）以及关闭移除（`Close`）：

```go
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/gogf/gf/v2/container/gtype"
	"github.com/gogf/gf/v2/os/gctx"
	"github.com/gogf/gf/v2/os/gtimer"
)

func main() {
	var (
		ctx   = gctx.New()
		count = gtype.NewInt()
		timer = gtimer.New(gtimer.TimerOptions{
			Interval: 50 * time.Millisecond,
		})
	)
	defer timer.Close()

	entry := timer.Add(ctx, 500*time.Millisecond, func(ctx context.Context) {
		fmt.Println("job run:", count.Add(1))
	})

	// 1. 暂停单个任务
	entry.Stop()
	fmt.Println("status after Stop:", entry.Status() == gtimer.StatusStopped)
	time.Sleep(700 * time.Millisecond)
	fmt.Println("count while stopped:", count.Val())

	// 2. 设置最多执行 2 次并重置计时后恢复运行
	entry.SetSingleton(true)
	entry.SetTimes(2)
	entry.Reset()
	entry.Start()
	time.Sleep(1300 * time.Millisecond)
	fmt.Println("count after SetTimes(2):", count.Val())

	// 3. 主动关闭并从队列移除任务
	entry.Close()
	fmt.Println("status after Close:", entry.Status() == gtimer.StatusClosed)
}
```

执行后，输出结果为：

```text
status after Stop: true
count while stopped: 0
job run: 1
job run: 2
count after SetTimes(2): 2
status after Close: true
```
